import * as THREE from 'https://artifactcdn.diabrowser.engineering/ajax/libs/three.js/three.module.js';

// Image-based light from the sky: the sky dome is rendered into a small prefiltered cube map
// (PMREM) and used as scene.environment. Wet roads, glass and car paint reflect the real sky,
// and shadows pick up a little of its colour. Refreshed only when the sky has changed enough.
export class SkyEnvironment {
  constructor(renderer, scene, skyMaterial) {
    this.renderer = renderer; this.scene = scene;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.env = new THREE.Scene();
    this.env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial));
    this.rt = null; this.key = null; this.enabled = true; this.t = 0;
    scene.environmentIntensity = .45;
  }

  // night 0..1, rain 0..1: re-bake when either moved by more than ~5%
  update(dt, night, rain) {
    if (!this.enabled) { if (this.scene.environment) this.scene.environment = null; return; }
    this.t -= dt;
    const key = Math.round(night * 20) + ':' + Math.round(rain * 20);
    if (key === this.key && this.rt) { if (!this.scene.environment) this.scene.environment = this.rt.texture; return; }
    if (this.t > 0 && this.rt) return;                     // at most one bake per second
    this.t = 1; this.key = key;
    const old = this.rt;
    this.rt = this.pmrem.fromScene(this.env, 0, .1, 100);
    this.scene.environment = this.rt.texture;
    this.scene.environmentIntensity = .45 - night * .3;
    old?.dispose();
  }
}
