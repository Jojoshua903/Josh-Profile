import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// Post-processing without add-ons: the scene renders into an HDR target (4x MSAA against jaggies),
// a threshold pass keeps only what is brighter than white (neon, lamps, headlights, lit windows at night),
// a dual-filter blur spreads that glow over four mip levels, and the composite adds it back before
// ACES tone mapping and sRGB output. Bloom off = the renderer draws straight to the screen as before.
const LEVELS = 4;
const QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class PostProcessing {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = true;
    this.strength = .55; this.threshold = .95; this.knee = .45;
    this.grade = 1; this.grey = 0; this.speed = 0;                     // the GTA look (main.js sets them)
    const opt = { type: THREE.HalfFloatType, depthBuffer: false };
    this.scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.down = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(1, 1, opt));
    this.up = Array.from({ length: LEVELS - 1 }, () => new THREE.WebGLRenderTarget(1, 1, opt));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.fs = new THREE.Scene(); this.fs.add(this.quad);
    const mat = (fs, uniforms, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped });

    // bright pass with a soft knee, folded into the first downsample
    this.bright = mat(`uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThr, uKnee; varying vec2 vUv;
      vec3 pick(vec2 o) { vec3 c = texture2D(tSrc, vUv + o * uTexel).rgb; float l = max(c.r, max(c.g, c.b));
        float s = clamp(l - uThr + uKnee, 0., 2. * uKnee); s = s * s / (4. * uKnee + 1e-4);
        return c * max(s, l - uThr) / max(l, 1e-4); }
      void main() { vec3 c = pick(vec2(0)) * 4. + pick(vec2(-1, -1)) + pick(vec2(1, -1)) + pick(vec2(-1, 1)) + pick(vec2(1, 1));
        gl_FragColor = vec4(min(c / 8., vec3(24.)), 1.); }`,
      { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 1 }, uKnee: { value: .5 } });
    this.dn = mat(`uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
      void main() { vec2 h = uTexel;
        vec3 c = texture2D(tSrc, vUv).rgb * 4. + texture2D(tSrc, vUv + vec2(-h.x, -h.y)).rgb + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb
          + texture2D(tSrc, vUv + vec2(-h.x, h.y)).rgb + texture2D(tSrc, vUv + vec2(h.x, h.y)).rgb;
        gl_FragColor = vec4(c / 8., 1.); }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.upm = mat(`uniform sampler2D tSrc, tAdd; uniform vec2 uTexel; varying vec2 vUv;
      void main() { vec2 h = uTexel; vec3 c =
          texture2D(tSrc, vUv + vec2(-h.x * 2., 0.)).rgb + texture2D(tSrc, vUv + vec2(h.x * 2., 0.)).rgb
        + texture2D(tSrc, vUv + vec2(0., -h.y * 2.)).rgb + texture2D(tSrc, vUv + vec2(0., h.y * 2.)).rgb
        + (texture2D(tSrc, vUv + vec2(-h.x, h.y)).rgb + texture2D(tSrc, vUv + vec2(h.x, h.y)).rgb
        +  texture2D(tSrc, vUv + vec2(-h.x, -h.y)).rgb + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb) * 2.;
        gl_FragColor = vec4(c / 12. + texture2D(tAdd, vUv).rgb, 1.); }`,
      { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() } });
    // composite: scene + bloom, then the renderer's tone mapping and colour space (like three's OutputPass),
    // then the GTA look: a radial speed blur (uSpeed), warm highlights and teal shadows, more colour and
    // contrast (uGrade), a vignette, and a grey, slow-motion picture when you're busted (uGrey)
    this.comp = mat(`uniform sampler2D tScene, tBloom; uniform float uStrength, uGrade, uGrey, uSpeed; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tScene, vUv).rgb;
        if (uSpeed > .01) { vec2 d = (vUv - .5) * uSpeed * .035; c = (c + texture2D(tScene, vUv - d).rgb + texture2D(tScene, vUv - d * 2.).rgb + texture2D(tScene, vUv - d * 3.).rgb) * .25; }
        gl_FragColor = vec4(c + texture2D(tBloom, vUv).rgb * uStrength, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 o = gl_FragColor.rgb; float l = dot(o, vec3(.2126, .7152, .0722));
        vec3 g = mix(vec3(l), o, 1. + .28 * uGrade);                                          // saturation
        g = mix(g, g * vec3(1.06, .99, .9), smoothstep(.35, 1., l) * uGrade);                 // warm, sunny highlights
        g = mix(g, g * vec3(.9, 1.0, 1.1), (1. - smoothstep(0., .4, l)) * uGrade);            // teal shadows
        g = mix(g, (g - .5) * 1.08 + .5, uGrade);                                             // contrast
        float v = smoothstep(.95, .3, length((vUv - .5) * vec2(1.2, 1.)));                   // vignette
        g *= mix(1., .72 + .28 * v, uGrade);
        float gl = dot(g, vec3(.2126, .7152, .0722));
        gl_FragColor.rgb = clamp(mix(g, vec3(gl * .9 + .04), uGrey), 0., 1.);
      }`, { tScene: { value: null }, tBloom: { value: null }, uStrength: { value: 1 }, uGrade: { value: 1 }, uGrey: { value: 0 }, uSpeed: { value: 0 } }, true);
    this.resize();
  }

  resize() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.w = Math.max(1, s.x); this.h = Math.max(1, s.y);
    this.scene.setSize(this.w, this.h);
    let w = this.w, h = this.h;
    for (let i = 0; i < LEVELS; i++) {
      w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
      this.down[i].setSize(w, h);
      if (i < LEVELS - 1) this.up[i].setSize(w, h);
    }
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fs, this.cam);
  }

  render(scene, camera) {
    const r = this.renderer;
    // without bloom (low quality) the look comes from a CSS filter on the canvas
    const css = this.enabled ? '' : `saturate(${1 + .25 * this.grade - this.grey}) contrast(${1 + .07 * this.grade})`;
    if (r.domElement.style.filter !== css) r.domElement.style.filter = css;
    if (!this.enabled) { r.setRenderTarget(null); r.render(scene, camera); return; }
    r.setRenderTarget(this.scene);
    r.render(scene, camera);
    // threshold + first downsample
    let src = this.scene.texture, tw = this.w, th = this.h;
    this.bright.uniforms.tSrc.value = src; this.bright.uniforms.uTexel.value.set(1 / tw, 1 / th);
    this.bright.uniforms.uThr.value = this.threshold; this.bright.uniforms.uKnee.value = this.knee;
    this.pass(this.bright, this.down[0]);
    for (let i = 1; i < LEVELS; i++) {
      const prev = this.down[i - 1];
      this.dn.uniforms.tSrc.value = prev.texture; this.dn.uniforms.uTexel.value.set(1 / prev.width, 1 / prev.height);
      this.pass(this.dn, this.down[i]);
    }
    // upsample, adding each level on the way back up
    let cur = this.down[LEVELS - 1];
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.upm.uniforms.tSrc.value = cur.texture; this.upm.uniforms.tAdd.value = this.down[i].texture;
      this.upm.uniforms.uTexel.value.set(1 / cur.width, 1 / cur.height);
      this.pass(this.upm, this.up[i]);
      cur = this.up[i];
    }
    this.comp.uniforms.tScene.value = this.scene.texture;
    this.comp.uniforms.tBloom.value = cur.texture;
    this.comp.uniforms.uStrength.value = this.strength;
    const u = this.comp.uniforms; u.uGrade.value = this.grade; u.uGrey.value = this.grey; u.uSpeed.value = this.speed;
    this.pass(this.comp, null);
  }
}
