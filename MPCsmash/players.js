
;// ==================== Pierre, Stitch and Pitaya ====================
// ===== Three new fighters: Pierre the world traveller, and his crew Stitch and Pitaya =====
// Pierre: a light blue crochet penguin shaped like a ball, with a big round white belly, a flat orange oval beak
//         and shiny black plastic eyes. He has been to every country in the world and loves taking photos.
// Stitch: a red crochet penguin shaped like a peanut; the bottom part has the same white belly as Pierre,
//         six very thin red hairs stand straight up, and her eyes are crocheted in black. Pierre's crew.
// Pitaya: a small green parrot with a yellow oval belly, yellow wings and the same plastic eyes as Pierre. Pierre's crew.

// ----- shared drawing bits -----
// crochet texture: little rows of "v" stitches over an oval
function crochet(c, x, y, rx, ry, col) {
  c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.clip();
  c.strokeStyle = col; c.lineWidth = 0.9; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  for (let yy = y - ry + 2, row = 0; yy < y + ry; yy += 4, row++)
    for (let xx = x - rx + (row % 2) * 2; xx < x + rx; xx += 4) { c.moveTo(xx - 1.4, yy - 1.2); c.lineTo(xx, yy + 1); c.lineTo(xx + 1.4, yy - 1.2); }
  c.stroke(); c.restore();
}
// shiny black plastic (safety) eyes, used by Pierre and Pitaya
function plasticEye(c, x, y, r, p) {
  if (p.hurt) return eye(c, x, y, r, p);
  if (((p.t + 80) % 210) < 6) return line(c, x - r, y, x + r, y, '#111', 1.5);
  ell(c, x, y, r, r, '#0d0d12');
  ell(c, x - r * 0.35, y - r * 0.38, r * 0.34, r * 0.3, '#ffffff');
  ell(c, x + r * 0.38, y + r * 0.36, r * 0.13, r * 0.13, 'rgba(255,255,255,.65)');
}
// crocheted black eyes for Stitch: a small black knot with visible stitches
function knitEye(c, x, y, r, p) {
  if (p.hurt) return eye(c, x, y, r, p);
  if (((p.t + 30) % 200) < 6) return line(c, x - r, y, x + r, y, '#111', 1.5);
  ell(c, x, y, r, r * 1.1, '#141418');
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.6; c.beginPath();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; c.moveTo(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8); c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); }
  c.stroke();
}
function pierreCamera(c, x, y, s) { // a little camera with a big lens
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#2b2d42'; c.beginPath(); c.roundRect(-8, -5, 16, 10, 2.5); c.fill();
  c.fillStyle = '#3d405b'; c.fillRect(-5, -7.5, 5, 3);
  ell(c, 2, 0, 4.2, 4.2, '#8d99ae'); ell(c, 2, 0, 2.6, 2.6, '#1d2340'); ell(c, 1.2, -0.8, 0.9, 0.9, '#ffffff');
  ell(c, -6, -3, 1, 1, '#f4b41a');
  c.restore();
}
function pierreSuitcase(c) { // brown suitcase covered in travel stickers
  c.fillStyle = '#8a5a2b'; c.beginPath(); c.roundRect(-11, 4, 22, 17, 3); c.fill();
  line(c, -4, 4, -4, 0, '#5a3b22', 2); line(c, 4, 4, 4, 0, '#5a3b22', 2); line(c, -4, 0, 4, 0, '#5a3b22', 2);
  ell(c, -5, 10, 3, 3, '#e63946'); ell(c, 5, 15, 3.2, 2.4, '#2a6fdb'); c.fillStyle = '#f4b41a'; c.fillRect(1, 7, 6, 4); ell(c, -4, 17, 2.4, 2, '#2a9d58');
}

// ---------- Pierre ----------
const PI_BLUE = '#6fb4ea', PI_DARK = '#4f97d2', PI_WHITE = '#fbfaf5';
function drawPierre(c, p) {
  const t = p.actT, an = p.anim, fs = p.run ? Math.sin(p.t * 0.33) * 5 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.33)) * 3 : Math.sin(p.t * 0.06) * 0.8;
  ell(c, -9 + fs, -2, 7, 3, '#f28c28'); ell(c, 10 - fs, -2, 7, 3, '#f28c28');
  c.save(); c.translate(0, bob);
  if (p.run) c.rotate(Math.sin(p.t * 0.33) * 0.05); // a round little waddle
  flipper(c, -23, -34, (an === 'flag' ? -2.4 : 0.5) + (p.air ? Math.sin(p.t * 0.45) * 0.5 : 0), 5, 11, PI_DARK);
  // ball-shaped body and the big round belly, both crocheted
  ell(c, 0, -30, 27, 28, PI_BLUE); crochet(c, 0, -30, 27, 28, 'rgba(40,95,135,.26)');
  ell(c, 5, -24, 19, 19, PI_WHITE); crochet(c, 5, -24, 19, 19, 'rgba(150,140,120,.28)');
  ell(c, -9, -46, 7, 4, 'rgba(255,255,255,.25)', -0.5);
  // plastic eyes and the flat oval beak
  plasticEye(c, 6, -42, 3.6, p); plasticEye(c, 16, -42, 3.6, p);
  ell(c, 15, -34, 9, 3.6, '#f28c28'); line(c, 7, -34, 23, -34, '#c4661a', 0.8);
  // camera: hangs on its strap, or goes up to his eye for a photo
  const photo = an === 'photo' && t < 22;
  if (!photo) {
    c.beginPath(); c.moveTo(-14, -48); c.quadraticCurveTo(-2, -26, 10, -18); c.strokeStyle = '#3d405b'; c.lineWidth = 1.4; c.stroke();
    pierreCamera(c, 10, -16, 0.8);
  }
  // front flipper: on the right side of his body (clear of the beak), hanging outward
  let a = p.atk ? limbAngle(p) : -0.35 - Math.sin(p.t * 0.08) * 0.08;
  if (photo) a = -2.6; else if (an === 'suitcase') a = t < 8 ? -1.1 : -0.35; else if (an === 'flag') a = -2.5; else if (an === 'balloon') a = -2.9;
  flipper(c, 25, -27, a, 5, 11, PI_DARK);
  if (photo) pierreCamera(c, 29, -42, 1);
  if (an === 'suitcase' && t < 8) { const [hx, hy] = limbEnd(25, -27, a, 16); c.save(); c.translate(hx, hy); c.rotate(a); pierreSuitcase(c); c.restore(); }
  c.restore();
}

// ---------- Stitch ----------
const ST_RED = '#d93a48', ST_DARK = '#a82633';
function drawStitch(c, p) {
  const t = p.actT, an = p.anim, fs = p.run ? Math.sin(p.t * 0.38) * 5 : 0;
  const bob = p.run ? -Math.abs(Math.sin(p.t * 0.38)) * 3 : Math.sin(p.t * 0.065) * 0.8;
  ell(c, -7 + fs, -2, 6, 2.6, '#f28c28'); ell(c, 8 - fs, -2, 6, 2.6, '#f28c28');
  c.save(); c.translate(0, bob);
  flipper(c, -16, -24, 0.45 + (p.air ? Math.sin(p.t * 0.45) * 0.5 : 0), 4, 9, ST_DARK);
  // peanut shape: a big bottom part, a narrower waist and a round top part
  ell(c, 0, -19, 18, 18, ST_RED); ell(c, 2, -48, 13.5, 13, ST_RED);
  crochet(c, 0, -19, 18, 18, 'rgba(90,10,20,.25)'); crochet(c, 2, -48, 13.5, 13, 'rgba(90,10,20,.25)');
  // the bottom part has the white belly, just like Pierre's
  ell(c, 4, -17, 13, 13, PI_WHITE); crochet(c, 4, -17, 13, 13, 'rgba(150,140,120,.28)');
  // six very thin red hairs standing straight up
  const sw = Math.sin(p.t * 0.09) * 0.4;
  for (let i = 0; i < 6; i++) {
    const x = -4.5 + i * 2.6, u = (x - 2) / 13.5, top = -48 - 13 * Math.sqrt(Math.max(0, 1 - u * u));
    line(c, x, top + 1.5, x + sw, top - 9, ST_DARK, 0.8);
  }
  // crocheted black eyes and a little beak
  knitEye(c, 6.5, -50, 1.8, p); knitEye(c, 13, -50, 1.8, p);
  poly(c, [[14, -45], [20.5, -43.5], [14, -41.5]], '#f28c28');
  // front flipper with her crochet hook or a ball of yarn
  let a = p.atk ? limbAngle(p) : 0.35 + Math.sin(p.t * 0.09) * 0.08;
  if (an === 'hook') a = -1.6; else if (an === 'yarn') a = t < 8 ? -2.5 : -1.3; else if (an === 'knot') a = -0.2;
  flipper(c, 13, -26, a, 4, 9, ST_DARK);
  const [hx, hy] = limbEnd(13, -26, a, 14);
  if (an === 'hook' && t < 26) { c.save(); c.translate(hx, hy); c.rotate(a); line(c, 0, 0, 0, 26, '#c0c7cf', 2.2); c.beginPath(); c.arc(-2, 26, 2.4, 0, Math.PI); c.strokeStyle = '#c0c7cf'; c.lineWidth = 2.2; c.stroke(); c.restore(); }
  if (an === 'yarn' && t < 8) { ell(c, hx, hy, 6, 6, ST_RED); c.beginPath(); c.arc(hx, hy, 4, 0.3, 2.6); c.strokeStyle = '#ffffff'; c.lineWidth = 0.8; c.stroke(); }
  c.restore();
}

// ---------- Pitaya ----------
const PT_GREEN = '#3dbb4f', PT_DARK = '#2a8a3a', PT_YEL = '#ffd23f';
function drawPitaya(c, p) {
  const an = p.anim, t = p.actT, fs = p.run ? Math.sin(p.t * 0.5) * 4 : 0;
  const fly = an === 'flutter' && t < 30, bob = fly ? 0 : p.run ? -Math.abs(Math.sin(p.t * 0.5)) * 3 : Math.sin(p.t * 0.08) * 0.8;
  [-4 + fs, 5 - fs].forEach(x => { line(c, x, -8, x, -2, '#9a8a7a', 2); line(c, x - 3, -1, x + 4, -1, '#9a8a7a', 1.8); });
  c.save(); c.translate(0, bob);
  if (an === 'peck' && t < 22) { c.translate(0, -16); c.rotate(0.5); c.translate(0, 16); } // leans forward, beak first
  const flap = fly ? Math.sin(p.t * 1.4) * 1.1 : 0;
  flipper(c, -8, -26, (fly ? -2.2 + flap : 0.45 + (p.air ? Math.sin(p.t * 0.5) * 0.6 : 0)), 4.5, 11, PT_YEL);
  // body with a yellow oval belly, and the head
  ell(c, 0, -20, 13, 17, PT_GREEN); ell(c, 3, -17, 8, 11.5, PT_YEL);
  ell(c, 4, -36, 11, 10, PT_GREEN);
  [[-1, -45, -0.6], [3, -47, -0.2], [7, -46, 0.3]].forEach(([x, y, r]) => ell(c, x, y, 2, 4.5, PT_DARK, r)); // little head tuft
  plasticEye(c, 5, -38, 2.8, p); plasticEye(c, 12, -38, 2.8, p);
  // hooked parrot beak
  c.fillStyle = '#3a3f4a'; c.beginPath(); c.moveTo(13, -36); c.quadraticCurveTo(22, -37, 20, -29); c.quadraticCurveTo(17, -31, 13, -31); c.closePath(); c.fill();
  let a = p.atk ? limbAngle(p) : 0.4 + Math.sin(p.t * 0.1) * 0.08;
  if (fly) a = -2.2 - flap; else if (an === 'toss') a = t < 8 ? -2.6 : -1.2; else if (an === 'drop') a = t < 8 ? -1.2 : -0.3;
  flipper(c, 6, -26, a, 4.5, 11, PT_YEL);
  if (an === 'toss' && t < 8) { const [hx, hy] = limbEnd(6, -26, a, 15); pitayaFruit(c, hx, hy, 0.8); }
  if (an === 'drop' && t < 8) { const [hx, hy] = limbEnd(6, -26, a, 15); pierreCamera(c, hx, hy + 3, 0.9); }
  c.restore();
}
function pitayaFruit(c, x, y, s) { // a pink dragon fruit with green leaf tips
  c.save(); c.translate(x, y); c.scale(s, s);
  ell(c, 0, 0, 8, 10, '#e83e8c');
  [[-6, -5, -0.8], [6, -4, 0.8], [-6, 4, -2.2], [6, 5, 2.2], [0, -10, 0]].forEach(([px, py, r]) => { c.save(); c.translate(px, py); c.rotate(r); poly(c, [[-2, 0], [2, 0], [0, -5]], '#7cc24a'); c.restore(); });
  ell(c, -2.5, -3, 2, 3, 'rgba(255,255,255,.35)');
  c.restore();
}

// ----- their moves -----
// Pierre's flags: every UN member state (193). They are tiny on screen, so each flag is a simplified version,
// written as layers: F fill · H / V equal stripes · D disc · S star · M crescent · T hoist triangle · N nordic cross
// X cross · Xs short cross · Y saltire · C canton · B middle band · G hoist band · P middle upright band · K middle box
// W rhombus · U union jack corner · Q / Qr diagonal halves · Q4 quarters · Z / Zr diagonal band · I side triangles
// A upright triangle · E two-colour disc · @ a flag the game already draws
const UN_COL = { r: '#ce1126', w: '#ffffff', b: '#0038a8', n: '#012169', l: '#6cace4', g: '#009739', G: '#00563f', y: '#fcd116', k: '#000000', o: '#ff8200', m: '#8a1538', t: '#00a3dd' };
const UN_FLAGS = [
  ['Afghanistan', 'V k r g|D w .2'], ['Albania', 'F r|S k .3'], ['Algeria', 'V g w|M r .3|S r .12 .56'], ['Andorra', 'V b y r'], ['Angola', 'H r k|D y .2'],
  ['Antigua and Barbuda', 'F r|A k .38|A l .3|A w .22|S y .1 .5 .3'], ['Argentina', 'H l w l|D y .1'], ['Armenia', 'H r b o'],
  ['Australia', 'F n|U|S w .14 .25 .75|S w .07 .75 .3|S w .07 .82 .6|S w .07 .7 .8'], ['Austria', 'H r w r'], ['Azerbaijan', 'H t r g|M w .17 .48|S w .07 .56'],
  ['the Bahamas', 'H t y t|T k .4'], ['Bahrain', 'F r|G w .3'], ['Bangladesh', 'F G|D r .3 .45'], ['Barbados', 'V n y n'], ['Belarus', 'H r r g|G w .08'],
  ['Belgium', 'V k y r'], ['Belize', 'H r b b b b b r|D w .3'], ['Benin', 'H y r|G g .4'], ['Bhutan', 'Q y o|D w .12'], ['Bolivia', 'H r y g'],
  ['Bosnia and Herzegovina', 'F b|Qr y b'], ['Botswana', 'F l|B w .3|B k .2'], ['Brazil', 'F g|W y|D n .25'], ['Brunei', 'F y|Z w .3|Z k .15|D r .18'],
  ['Bulgaria', 'H w g r'], ['Burkina Faso', 'H r g|S y .15'], ['Burundi', 'F r|Q4 r g g r|Y w|D w .25'], ['Cabo Verde', 'F b|B w .15|B r .07|S y .08 .38 .62'],
  ['Cambodia', 'H b r r b|D w .15'], ['Cameroon', 'V g r y|S y .12'], ['Canada', '@ canada'], ['the Central African Republic', 'H b w g y|P r'], ['Chad', 'V b y r'],
  ['Chile', 'H w r|C b .33 .5|S w .1 .17 .25'], ['China', '@ china'], ['Colombia', 'H y y b r'], ['Comoros', 'H y w r b|T g .4|M w .14 .15'],
  ['the Congo', 'Q g r|Z y .3'], ['Costa Rica', 'H b w r r w b'], ["Côte d'Ivoire", 'V o w g'], ['Croatia', 'H r w b|D r .17|D w .1'], ['Cuba', 'H b w b w b|T r .4|S w .1 .14'],
  ['Cyprus', 'F w|D o .2|B g .05'], ['Czechia', 'H w r|T b .5'], ['the DR Congo', 'F t|Z y .32|Z r .22|S y .14 .15 .25'], ['Denmark', 'F r|N w'],
  ['Djibouti', 'H t g|T w .45|S r .08 .15'], ['Dominica', 'F g|X y|D r .22|S g .08'], ['the Dominican Republic', 'Q4 b r r b|X w'], ['Ecuador', 'H y y b r|D o .15'],
  ['Egypt', '@ egypt'], ['El Salvador', 'H b w b|D y .1'], ['Equatorial Guinea', 'H g w r|T b .3'], ['Eritrea', 'H g t|T r .95|D y .15 .25'], ['Estonia', 'H b k w'],
  ['Eswatini', 'H b y r r y b|D w .12'], ['Ethiopia', 'H g y r|D b .25|S y .15'], ['Fiji', 'F l|U|D w .15 .72'], ['Finland', 'F w|N b'], ['France', '@ france'],
  ['Gabon', 'H g y b'], ['the Gambia', 'H r b g|B w .4|B b .25'], ['Georgia', 'F w|X r'], ['Germany', 'H k r y'], ['Ghana', 'H r y g|S k .15'],
  ['Greece', 'H b w b w b w b w b|C b .4 .55|Xs w'], ['Grenada', 'F r|K y .82 .74|Q4 y g g y|D r .12'], ['Guatemala', 'V l w l|D g .12'], ['Guinea', 'V r y g'],
  ['Guinea-Bissau', 'H y g|G r .35|S k .12 .17'], ['Guyana', 'F g|T w 1|T y .95|T k .5|T r .45'], ['Haiti', 'H b r|K w .3 .3'], ['Honduras', 'H b w b|S b .08'],
  ['Hungary', 'H r w g'], ['Iceland', 'F b|N w r'], ['India', 'H o w g|D b .12'], ['Indonesia', '@ indonesia'], ['Iran', 'H g w r|D r .1'], ['Iraq', 'H r w k|S g .1'],
  ['Ireland', 'V g w o'], ['Israel', 'H w b w w w b w|S b .17'], ['Italy', '@ italy'], ['Jamaica', 'F g|I k|Y y'], ['Japan', '@ cherry'],
  ['Jordan', 'H k w g|T r .45|S w .07 .15'], ['Kazakhstan', 'F t|D y .2'], ['Kenya', 'H k r g|B w .38|B r .28|D r .2|D k .1'], ['Kiribati', 'H r r b w|D y .15 .5 .35'],
  ['Kuwait', 'H g w r|T k .3'], ['Kyrgyzstan', 'F r|D y .25|D r .12'], ['Laos', 'H r b b r|D w .2'], ['Latvia', 'H m m w m m'], ['Lebanon', 'H r w w r|S g .15'],
  ['Lesotho', 'H b w w g|D k .12'], ['Liberia', 'H r w r w r w r w r w r|C n .4 .45|S w .12 .2 .23'], ['Libya', 'H r k k g|M w .18 .48|S w .07 .56'],
  ['Liechtenstein', 'H b r|S y .12 .2 .3'], ['Lithuania', 'H y g r'], ['Luxembourg', 'H r w l'], ['Madagascar', 'H r g|G w .35'], ['Malawi', 'H k r g|D r .15 .5 .17'],
  ['Malaysia', '@ malaysia'], ['the Maldives', 'F r|K g|M w .15 .52'], ['Mali', 'V g y r'], ['Malta', 'V w r'], ['the Marshall Islands', 'F b|Z o .2|S w .14 .2 .3'],
  ['Mauritania', 'F g|M y .25 .5 .55|S y .08 .5 .3'], ['Mauritius', 'H r b y g'], ['Mexico', '@ mexico'], ['Micronesia', 'F l|S w .1 .5 .25|S w .1 .3 .5|S w .1 .7 .5|S w .1 .5 .75'],
  ['Moldova', 'V b y r|D o .12'], ['Monaco', 'H r w'], ['Mongolia', 'V r b r|S y .1 .17'], ['Montenegro', 'F r|K y .9 .84|K r .86 .78|D y .22'], ['Morocco', '@ morocco'],
  ['Mozambique', 'H g k y|B w .38|B k .3|T r .4|S y .1 .15'], ['Myanmar', 'H y g r|S w .3'], ['Namibia', 'Q b g|Z w .35|Z r .25|D y .12 .18 .25'],
  ['Nauru', 'F n|B y .08|S w .12 .3 .7'], ['Nepal', 'F w|T n .95|T r .88|D w .1 .2 .35|D w .12 .2 .7'], ['the Netherlands', '@ netherlands'],
  ['New Zealand', 'F n|U|S r .1 .75 .3|S r .1 .7 .55|S r .1 .82 .5|S r .1 .75 .78'], ['Nicaragua', 'H b w b|D y .1'], ['Niger', 'H o w g|D o .13'], ['Nigeria', 'V g w g'],
  ['North Korea', 'H b r b|D w .18 .35|S r .15 .35'], ['North Macedonia', 'F r|Y y|X y|D y .2|D r .14|D y .1'], ['Norway', 'F r|N w b'], ['Oman', 'H w r g|G r .3'],
  ['Pakistan', 'F G|G w .25|M w .3 .62|S w .1 .7 .42'], ['Palau', 'F l|D y .3 .45'], ['Panama', 'Q4 w r b w|S b .1 .25 .25|S r .1 .75 .75'],
  ['Papua New Guinea', 'Qr r k|S w .1 .25 .7|S y .12 .7 .3'], ['Paraguay', 'H r w b|D y .1'], ['Peru', 'V r w r'], ['the Philippines', 'H b r|T w .45|D y .1 .15'],
  ['Poland', 'H w r'], ['Portugal', 'V g r r|D y .2 .4'], ['Qatar', 'F m|G w .35'], ['Romania', 'V b y r'], ['Russia', 'H w b r'], ['Rwanda', 'H l l y g|D y .12 .8 .3'],
  ['Saint Kitts and Nevis', 'Q g r|Z y .35|Z k .25|S w .07 .38 .62|S w .07 .62 .38'], ['Saint Lucia', 'F l|A w .22|A k .19|A y .14'], ['Saint Vincent and the Grenadines', 'V b y g|D g .12'],
  ['Samoa', 'F r|C b .5 .5|S w .08 .25 .25'], ['San Marino', 'H w l'], ['Sao Tome and Principe', 'H g y g|T r .3|S k .1 .45|S k .1 .7'], ['Saudi Arabia', 'F G|B w .05'],
  ['Senegal', 'V g y r|S g .13'], ['Serbia', 'H r b w'], ['Seychelles', 'H b y r w g'], ['Sierra Leone', 'H g w b'], ['Singapore', '@ singapore'],
  ['Slovakia', 'H w b r|D r .2 .35'], ['Slovenia', 'H w b r|D b .15 .3 .38'], ['the Solomon Islands', 'Q b g|Z y .12|S w .07 .15 .2'], ['Somalia', 'F l|S w .25'],
  ['South Africa', '@ southafrica'], ['South Korea', 'F w|E r b .25'], ['South Sudan', 'H k r g|B w .38|B r .3|T b .4|S y .1 .13'], ['Spain', 'H r y y r'],
  ['Sri Lanka', 'F y|G g .12|K m .6 .8'], ['Sudan', 'H r w k|T g .4'], ['Suriname', 'H g r g|B w .45|B r .35|S y .15'], ['Sweden', '@ sweden'],
  ['Switzerland', 'F r|Xs w'], ['Syria', 'H r w k|S g .1 .38|S g .1 .62'], ['Tajikistan', 'H r w g|D y .1'], ['Tanzania', 'Q g l|Z y .35|Z k .25'],
  ['Thailand', 'H r w b b w r'], ['Timor-Leste', 'F r|T y .5|T k .35|S w .08 .13'], ['Togo', 'H g y g y g|C r .4 .6|S w .12 .2 .3'], ['Tonga', 'F r|C w .4 .5'],
  ['Trinidad and Tobago', 'F r|Zr w .35|Zr k .25'], ['Tunisia', 'F r|D w .28|M r .2|S r .08 .54'], ['Türkiye', 'F r|M w .28 .42|S w .1 .55'], ['Turkmenistan', 'F g|G m .25'],
  ['Tuvalu', 'F l|U|S y .07 .65 .3|S y .07 .8 .6|S y .07 .7 .8'], ['Uganda', 'H k y r k y r|D w .2'], ['Ukraine', 'H b y'], ['the United Arab Emirates', 'H g w k|G r .25'],
  ['the United Kingdom', 'F n|U 1'], ['the United States', '@ usa'], ['Uruguay', 'H w b w b w b w b w|C w .4 .55|D y .12 .2 .28'], ['Uzbekistan', 'H t w g|M w .13 .15 .2'],
  ['Vanuatu', 'H r g|B k .1|T k .45|D y .1 .15'], ['Venezuela', 'H y b r|S w .08'], ['Viet Nam', 'F r|S y .3'], ['Yemen', 'H r w k'], ['Zambia', 'F g|K o .12 .4|S o .1 .85 .22'],
  ['Zimbabwe', 'H g y r k r y g|T w .45|S r .1 .15']
];
function drawUN(c, spec, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.lineCap = 'butt';
  const star = (sx, sy, r, col) => poly(c, [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; return [sx + Math.cos(a) * rr, sy + Math.sin(a) * rr]; }), col);
  const rect = (col, rx, ry, rw, rh) => { c.fillStyle = col; c.fillRect(rx, ry, rw, rh); };
  spec.split('|').forEach(seg => {
    const [op, ...a] = seg.trim().split(/\s+/), C = UN_COL[a[0]] || a[0], C2 = UN_COL[a[1]] || a[1];
    const n = (i, d) => a[i] !== undefined && !isNaN(+a[i]) ? +a[i] : d;
    const cx = x + w * n(2, 0.5), cy = y + h * n(3, 0.5);
    switch (op) {
      case '@': c.restore(); drawFlag(c, a[0], x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); break;
      case 'F': rect(C, x, y, w, h); break;
      case 'H': a.forEach((k, i) => rect(UN_COL[k], x, y + h * i / a.length, w, h / a.length + 0.5)); break;
      case 'V': a.forEach((k, i) => rect(UN_COL[k], x + w * i / a.length, y, w / a.length + 0.5, h)); break;
      case 'D': ell(c, cx, cy, h * n(1, 0.2), h * n(1, 0.2), C); break;
      case 'S': star(cx, cy, h * n(1, 0.2), C); break;
      case 'M': { const r = h * n(1, 0.3); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.clip(); c.beginPath(); c.rect(x, y, w, h); c.arc(cx + r * 0.35, cy, r * 0.82, 0, 6.283); c.fillStyle = C; c.fill('evenodd'); c.restore(); break; }
      case 'T': poly(c, [[x, y], [x + w * n(1, 0.4), y + h / 2], [x, y + h]], C); break;
      case 'N': { const vx = x + w * 0.36, t1 = h * 0.22; rect(C, vx - t1 / 2, y, t1, h); rect(C, x, y + h / 2 - t1 / 2, w, t1); if (a[1]) { const t2 = h * 0.11; rect(C2, vx - t2 / 2, y, t2, h); rect(C2, x, y + h / 2 - t2 / 2, w, t2); } break; }
      case 'X': { const t1 = h * 0.2; rect(C, x + w / 2 - t1 / 2, y, t1, h); rect(C, x, y + h / 2 - t1 / 2, w, t1); break; }
      case 'Xs': { const t1 = h * 0.18, L = h * 0.6; rect(C, x + w / 2 - t1 / 2, y + h / 2 - L / 2, t1, L); rect(C, x + w / 2 - L / 2, y + h / 2 - t1 / 2, L, t1); break; }
      case 'Y': line(c, x, y, x + w, y + h, C, h * 0.15); line(c, x + w, y, x, y + h, C, h * 0.15); break;
      case 'C': rect(C, x, y, w * n(1, 0.4), h * n(2, 0.5)); break;
      case 'B': { const t1 = h * n(1, 0.33); rect(C, x, y + h / 2 - t1 / 2, w, t1); break; }
      case 'G': rect(C, x, y, w * n(1, 0.25), h); break;
      case 'P': { const t1 = w * n(1, 0.2); rect(C, x + w / 2 - t1 / 2, y, t1, h); break; }
      case 'K': { const kw = w * n(1, 0.5), kh = h * n(2, 0.5); rect(C, x + w / 2 - kw / 2, y + h / 2 - kh / 2, kw, kh); break; }
      case 'W': poly(c, [[x + w * 0.08, y + h / 2], [x + w / 2, y + h * 0.1], [x + w * 0.92, y + h / 2], [x + w / 2, y + h * 0.9]], C); break;
      case 'U': { const s = a[0] !== undefined ? +a[0] : 0.5, uw = w * s, uh = h * s;
        c.save(); c.beginPath(); c.rect(x, y, uw, uh); c.clip(); rect(UN_COL.n, x, y, uw, uh);
        line(c, x, y, x + uw, y + uh, '#ffffff', uh * 0.2); line(c, x + uw, y, x, y + uh, '#ffffff', uh * 0.2);
        line(c, x, y, x + uw, y + uh, '#c8102e', uh * 0.07); line(c, x + uw, y, x, y + uh, '#c8102e', uh * 0.07);
        rect('#ffffff', x + uw / 2 - uh * 0.17, y, uh * 0.34, uh); rect('#ffffff', x, y + uh / 2 - uh * 0.17, uw, uh * 0.34);
        rect('#c8102e', x + uw / 2 - uh * 0.1, y, uh * 0.2, uh); rect('#c8102e', x, y + uh / 2 - uh * 0.1, uw, uh * 0.2); c.restore(); break; }
      case 'Q': poly(c, [[x, y], [x + w, y], [x, y + h]], C); poly(c, [[x + w, y], [x + w, y + h], [x, y + h]], C2); break;
      case 'Qr': poly(c, [[x, y], [x + w, y], [x + w, y + h]], C); poly(c, [[x, y], [x, y + h], [x + w, y + h]], C2); break;
      case 'Q4': a.forEach((k, i) => rect(UN_COL[k], x + (i % 2) * w / 2, y + (i >> 1) * h / 2, w / 2 + 0.5, h / 2 + 0.5)); break;
      case 'Z': line(c, x - 2, y + h + 2, x + w + 2, y - 2, C, h * n(1, 0.3)); break;
      case 'Zr': line(c, x - 2, y - 2, x + w + 2, y + h + 2, C, h * n(1, 0.3)); break;
      case 'I': poly(c, [[x, y], [x + w * 0.4, y + h / 2], [x, y + h]], C); poly(c, [[x + w, y], [x + w * 0.6, y + h / 2], [x + w, y + h]], C); break;
      case 'A': { const hw = w * n(1, 0.2); poly(c, [[x + w / 2, y + h * 0.12], [x + w / 2 + hw, y + h * 0.9], [x + w / 2 - hw, y + h * 0.9]], C); break; }
      case 'E': { const r = h * n(2, 0.25); c.beginPath(); c.arc(x + w / 2, y + h / 2, r, Math.PI, 0); c.fillStyle = C; c.fill(); c.beginPath(); c.arc(x + w / 2, y + h / 2, r, 0, Math.PI); c.fillStyle = C2; c.fill(); break; }
    }
  });
  c.restore(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.strokeRect(x, y, w, h);
}
const unPics = {};
function unPic(spec) { // each flag is painted once into a little picture and reused
  if (!unPics[spec]) { const cv2 = document.createElement('canvas'); cv2.width = 144; cv2.height = 92; const g = cv2.getContext('2d'); g.scale(2, 2); drawUN(g, spec, 0.5, 0.5, 71, 45); unPics[spec] = cv2; }
  return unPics[spec];
}
function unWavy(c, spec, x, y, w, h, t) { // the flag drawn in strips that ripple in the wind
  const pic = unPic(spec), k = 12, sw = pic.width / k;
  for (let i = 0; i < k; i++) { const dy = Math.sin(t * 0.12 - i * 0.55) * 3 * (i / k); c.drawImage(pic, i * sw, 0, sw + 0.5, pic.height, x + i * w / k, y + dy, w / k + 0.6, h); }
}
Object.assign(SPECIALS, {
  snapshot(f) { // Pierre: takes a photo; the polaroid slides out of the camera and the wind blows it at foes
    return {
      dur: 30, anim: 'photo', update(f, t) {
        f.vx *= 0.7; if (!f.ground) f.vy = Math.min(f.vy, 2);
        if (t === 5) tone(1400, 0.04, 'square', 0.03);
        if (t === 12) { // the flash (just for show)
          noise(0.06, 0.1, 5000); tone(1900, 0.1, 'sine', 0.04, -600);
          fx(f, { x: f.x + f.facing * 30, y: f.y - 42, vx: 0, vy: 0, life: 6, drawFn(c, p) {
            c.globalAlpha = p.life / 6; const g = c.createRadialGradient(0, 0, 1, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.fillRect(-30, -30, 60, 60); line(c, -20, 0, 20, 0, '#ffffff', 2); line(c, 0, -20, 0, 20, '#ffffff', 2);
          } });
        }
        if (t !== 15) return;
        tone(600, 0.15, 'square', 0.02, -200); // the printer whirr
        const dir = f.facing;
        fx(f, { kind: 'polaroid', x: f.x + dir * 30, y: f.y - 40, vx: dir * 0.6, vy: 0.5, life: 90, r: 11, dmg: 7, kb: 4.5, growth: 0.07, ang: 40, dir,
          upd(p) {
            if (p.t < 10) { p.vx = p.dir * 0.6; p.vy = 0.5; return; } // slides out of the camera
            p.vx += (p.dir * 6.5 - p.vx) * 0.15; p.vy = Math.sin(p.t * 0.22) * 1.8 - 0.25; // then the wind takes it
            if (p.t % 12 === 0) parts.push({ x: p.x - p.dir * 14, y: p.y + (Math.random() - 0.5) * 10, vx: -p.dir * 2, vy: 0, life: 10, max: 10, col: '#ffffff', size: 2, type: 'dot' });
          },
          onHit(o) { floatText(o.x, o.y - o.h - 22, 'Nice shot!', '#2a6fdb'); },
          drawFn(c, p) {
            c.rotate(p.t < 10 ? 0 : Math.sin(p.t * 0.3) * 0.5 + p.dir * 0.2);
            c.fillStyle = '#fbfaf5'; c.fillRect(-8, -9, 16, 19); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.8; c.strokeRect(-8, -9, 16, 19);
            // the picture slowly develops
            const dev = Math.min(1, p.t / 30);
            c.fillStyle = '#2b2d42'; c.fillRect(-6, -7, 12, 11);
            c.globalAlpha *= dev; c.fillStyle = '#8fd3ff'; c.fillRect(-6, -7, 12, 11);
            ell(c, 3, -4, 2, 2, '#ffd23f'); c.fillStyle = '#4caf50'; c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(-1, -3, 6, 4); c.fill();
          } });
      }, box: () => null, ctrl: true, cool: 40
    };
  },
  yarnball(f) { // Stitch: throws a ball of red yarn in an arc
    return {
      dur: 24, anim: 'yarn', update(f, t) {
        if (t !== 8) return;
        sfx.throw();
        fx(f, { kind: 'yarn', x: f.x + f.facing * 22, y: f.y - 40, vx: f.facing * 8, vy: -4.5, g: 0.33, life: 90, r: 10, dmg: 6, kb: 4.5, growth: 0.07, ang: 42,
          onHit(o) { burst(o.x, o.y - o.h * 0.6, ST_RED, 6, 3, 3); },
          drawFn(c, p) {
            c.rotate(p.t * 0.2 * Math.sign(p.vx || 1));
            ell(c, 0, 0, 9, 9, ST_RED); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.9;
            [0, 1, 2].forEach(k => { c.beginPath(); c.arc(0, 0, 3 + k * 2.5, 0.3 + k, 2.8 + k); c.stroke(); });
          } });
      }, box: () => null, ctrl: true, cool: 26
    };
  },
  pitayatoss(f) { // Pitaya: tosses a dragon fruit
    return {
      dur: 24, anim: 'toss', update(f, t) {
        if (t !== 8) return;
        sfx.throw();
        fx(f, { kind: 'pitaya', x: f.x + f.facing * 20, y: f.y - 28, vx: f.facing * 10, vy: 0, life: 60, r: 10, dmg: 7, kb: 5, growth: 0.08, ang: 35,
          onHit(o) { noise(0.1, 0.1, 900); burst(o.x, o.y - o.h * 0.6, '#e83e8c', 10, 3, 4); burst(o.x, o.y - o.h * 0.6, '#ffffff', 5, 2, 3); },
          drawFn(c, p) { c.rotate(p.t * 0.18 * Math.sign(p.vx || 1)); pitayaFruit(c, 0, 0, 1); } });
      }, box: () => null, ctrl: true, cool: 28
    };
  }
});
['snapshot', 'yarnball', 'pitayatoss'].forEach(s => RANGED.add(s));
SPC_DESC.snapshot = 'Takes a photo: the polaroid slides out of the camera and the wind blows it into foes';
SPC_DESC.yarnball = 'Throws a ball of red yarn in an arc';
SPC_DESC.pitayatoss = 'Launches a juicy dragon fruit straight ahead';

Object.assign(UPS, {
  balloon(f) { // Pierre: a hot-air balloon lifts him up
    return {
      dur: 44, anim: 'balloon', update(f, t) {
        if (t === 3) {
          tone(420, 0.35, 'sine', 0.04, 300);
          fx(f, { vx: 0, vy: 0, life: 40, upd: follow(f, 0, -100), drawFn(c, p) {
            c.globalAlpha = Math.min(1, p.life / 8, p.t / 4);
            line(c, -12, 18, -6, 42, '#6b4423', 1.2); line(c, 12, 18, 6, 42, '#6b4423', 1.2);
            ell(c, 0, -4, 25, 28, '#e63946'); ell(c, 0, -4, 14, 28, '#f4b41a'); ell(c, 0, -4, 5, 28, '#2a6fdb');
            ell(c, -11, -16, 5, 8, 'rgba(255,255,255,.35)', -0.4);
            c.fillStyle = '#8a5a2b'; c.fillRect(-7, 20, 14, 4);
          } });
        }
        if (t >= 3 && t < 34) { f.vy = -7.2; f.vx = f.facing * 2.2; }
      }, box: t => t >= 3 && t < 20 ? { ox: 0, oy: -104, w: 56, h: 60, dmg: 7, kb: 6, growth: 0.09, ang: 85 } : null, ctrl: true
    };
  },
  pompom(f) { // Stitch: bounces up off a big springy pom-pom of yarn
    return {
      dur: 34, anim: 'pompom', update(f, t) {
        if (t !== 3) return;
        sfx.boing(); f.vy = -15.5; f.vx = f.facing * 2;
        const x = f.x, y = f.y;
        fx(f, { x, y, vx: 0, vy: 0, life: 18, drawFn(c, p) {
          const sq = p.t < 4 ? 0.6 : 1; c.globalAlpha = Math.min(1, p.life / 6);
          ell(c, 0, -8 * sq, 16, 10 * sq, ST_RED); crochet(c, 0, -8 * sq, 16, 10 * sq, 'rgba(255,255,255,.5)');
        } });
      }, box: t => t >= 3 && t < 14 ? { ox: 0, oy: -22, w: 50, h: 58, dmg: 7, kb: 6, growth: 0.09, ang: 85 } : null, ctrl: true
    };
  },
  flutter(f) { // Pitaya: flaps up fast, pecking anyone on the way
    return {
      dur: 34, multi: 4, anim: 'flutter', update(f, t) {
        if (t >= 3 && t < 28) {
          f.vy = -6.8;
          if (t % 5 === 0) tone(1100 + t * 10, 0.03, 'triangle', 0.03);
          if (t % 4 === 0) parts.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - 10, vx: (Math.random() - 0.5) * 2, vy: 1.5, life: 20, max: 20, col: t % 8 ? PT_GREEN : PT_YEL, size: 3, type: 'dot' });
        }
        if (t === 27) this.hit.clear();
      }, box: t => t >= 3 && t < 26 ? { ox: 0, oy: -32, w: 50, h: 50, dmg: 2, kb: 2.5, growth: 0.02, ang: 80 } : t >= 27 && t < 31 ? { ox: 0, oy: -40, w: 56, h: 50, dmg: 4, kb: 6, growth: 0.08, ang: 85 } : null, ctrl: true
    };
  }
});
UP_DESC.balloon = 'A striped hot-air balloon lifts him up; the balloon hits foes above';
UP_DESC.pompom = 'Bounces high up off a big springy pom-pom of yarn';
UP_DESC.flutter = 'Flaps up fast, pecking everyone on the way';

Object.assign(SIDE_SPC, {
  pierre: { name: 'Rolling Suitcase', desc: 'Sends his suitcase rolling down the stage on its wheels. Can be used once every second', make(f) {
    return { dur: 28, anim: 'suitcase', update(f, t) {
        f.vx *= 0.7;
        if (t !== 8) return;
        sfx.throw(); tone(300, 0.1, 'square', 0.03);
        const dir = f.facing;
        fx(f, { kind: 'suitcase', x: f.x + dir * 28, y: f.y - 14, vx: dir * 7.5, vy: 0, g: 0.45, roll: true, life: 150, r: 13, dmg: 10, kb: 6.5, growth: 0.12, ang: 38, dir,
          upd(p) { p.vx = p.dir * 7.5; if (p.t % 6 === 0) tone(180 + (p.t % 12) * 10, 0.03, 'square', 0.015); },
          onHit: o => floatText(o.x, o.y - o.h - 24, 'Bon voyage!', '#2a6fdb'),
          drawFn(c, p) {
            if (p.life < 30 && p.life % 6 < 3) c.globalAlpha = 0.45;
            c.scale(p.dir, 1); c.translate(0, -6);
            pierreSuitcase(c);
            line(c, -9, 2, -9, -10, '#5a3b22', 1.6); line(c, -9, -10, -5, -10, '#5a3b22', 1.6); // pulled-up handle
            [-6, 6].forEach(x => { ell(c, x, 22, 3, 3, '#1d2340'); line(c, x, 22, x + Math.cos(p.x * 0.3) * 2.4, 22 + Math.sin(p.x * 0.3) * 2.4, '#8d99ae', 1); }); // spinning wheels
          } });
      }, box: () => null, ctrl: false, cool: typeof COOL_SCALE !== 'undefined' && COOL_SCALE > 0 ? Math.round(60 / COOL_SCALE) : 60 };
  } },
  stitch: { name: 'Hook Lunge', desc: 'Lunges forward with her big crochet hook', make(f) {
    return { dur: 34, anim: 'hook', update(f, t) {
        if (t === 6) sfx.swing();
        if (t >= 6 && t < 16) f.vx = f.facing * 9; else f.vx *= 0.8;
      }, box: t => t >= 6 && t < 16 ? { ox: 34, oy: -30, w: 50, h: 30, dmg: 9, kb: 6, growth: 0.12, ang: 34 } : null, ctrl: false, cool: 30 };
  } },
  pitaya: { name: 'Peck Rush', desc: 'Darts forward beak first, pecking everything in the way', make(f) {
    return { dur: 30, multi: 3, anim: 'peck', update(f, t) {
        if (t >= 4 && t < 18) { f.vx = f.facing * 10.5; f.vy = Math.min(f.vy, 0.5); if (t % 3 === 0) tone(1500, 0.02, 'square', 0.02); } else f.vx *= 0.75;
        if (t === 18) this.hit.clear();
      }, box: t => t >= 4 && t < 18 ? { ox: 24, oy: -30, w: 40, h: 28, dmg: 2, kb: 2, growth: 0.02, ang: 30 } : t >= 18 && t < 22 ? { ox: 28, oy: -30, w: 44, h: 32, dmg: 5, kb: 6, growth: 0.1, ang: 36 } : null, ctrl: false, cool: 30 };
  } }
});
Object.assign(DOWN_SPC, {
  pierre: { name: 'Flag Plant', desc: 'Plants the flag of a country he visited. The next foe who walks into it is launched', make(f) {
    return { dur: 26, anim: 'flag', update(f, t) {
        f.vx *= 0.6;
        if (t !== 9) return;
        const x = f.x + f.facing * 32, s = floorUnder(x, f.y - 4);
        if (!s) return;
        capOwned(f, 'pflag', 2); tone(900, 0.06, 'triangle', 0.04); burst(x, s.y, '#c8b890', 6, 2, 3);
        const [nm, cc] = UN_FLAGS[Math.floor(Math.random() * UN_FLAGS.length)];
        floatText(x, s.y - 60, nm.replace(/^the /, '').replace(/^./, m => m.toUpperCase()), '#2a6fdb');
        fx(f, { kind: 'pflag', x, y: s.y - 4, vx: 0, vy: 0, trap: true, landed: true, life: 480, r: 18, dmg: 9, kb: 7, growth: 0.11, ang: 80, cc,
          onHit: o => { tone(700, 0.1, 'square', 0.04); floatText(o.x, o.y - o.h - 22, 'Greetings from ' + nm + '!', '#2a6fdb'); },
          drawFn(c, p) {
            if (p.life < 90 && frame % 10 < 5) c.globalAlpha = 0.45;
            line(c, 0, 4, 0, -40, '#8a8f98', 2.2); ell(c, 0, -41, 2, 2, '#f4b41a');
            unWavy(c, p.cc, 1, -40, 24, 15, p.t);
          } });
      }, box: () => null, ctrl: false, cool: 50 };
  } },
  stitch: { name: 'Knot Trap', desc: 'Drops a tangle of yarn on the floor. Whoever walks into it gets stuck for a moment', make(f) {
    return { dur: 22, anim: 'knot', update(f, t) {
        if (t !== 7) return;
        capOwned(f, 'knot', 1); sfx.throw();
        fx(f, { kind: 'knot', x: f.x + f.facing * 28, y: f.y - 20, vx: f.facing * 2, vy: -2, g: 0.4, life: 600, trap: true, dmg: 5, kb: 2, growth: 0.02, ang: 80, stun: 50, stunText: 'Tangled!',
          upd(p) { if (settle(p, 4)) p.r = 16; },
          drawFn(c, p) {
            if (p.landed && p.life < 120 && frame % 10 < 5) c.globalAlpha = 0.4;
            c.lineWidth = 1.6;
            [[ST_RED, 0], ['#ffffff', 1], [ST_RED, 2], [ST_DARK, 3]].forEach(([col, k]) => { c.strokeStyle = col; c.beginPath(); c.ellipse(-4 + k * 3, -3 - (k % 2) * 2, 7, 4, k * 0.7, 0, Math.PI * 2); c.stroke(); });
            line(c, 8, -2, 16, 1, ST_RED, 1.4);
          } });
      }, box: () => null, ctrl: true, cool: 34 };
  } },
  pitaya: { name: 'Camera Drop', desc: "Drops Pierre's camera on foes below. It breaks with a flash when it hits the floor", make(f) {
    return { dur: 26, anim: 'drop', update(f, t) {
        f.vx *= 0.7; if (!f.ground) f.vy = Math.min(f.vy, 1);
        if (t !== 8) return;
        capOwned(f, 'pcam', 1); tone(900, 0.06, 'triangle', 0.04);
        fx(f, { kind: 'pcam', x: f.x + f.facing * 8, y: f.y - (f.ground ? 46 : 8), vx: f.facing * 0.5, vy: f.ground ? -2 : 2, g: 0.5, life: 120, r: 11, dmg: 10, kb: 6, growth: 0.11, ang: -60,
          onHit(o) { floatText(o.x, o.y - o.h - 22, 'Click!', '#2a6fdb'); noise(0.08, 0.12, 2500); },
          upd(p) { // breaks with a flash on the floor
            const s = typeof floorUnder === 'function' ? floorUnder(p.x, p.y - 12) : null;
            if (p.vy > 0 && s && p.y + 6 >= s.y) {
              p.life = 0; noise(0.1, 0.12, 3500); tone(1900, 0.08, 'sine', 0.04, -900);
              burst(p.x, s.y - 4, '#2b2d42', 8, 3, 3); burst(p.x, s.y - 4, '#ffffff', 6, 3, 3); ring(p.x, s.y - 8, '#ffffff', 34);
            }
          },
          drawFn(c, p) { c.rotate(p.t * 0.15); pierreCamera(c, 0, 0, 1.3); } });
      }, box: () => null, ctrl: true, cool: 40 };
  } }
});

// ----- the three fighters -----
const PIERRE_CREW = [
  { id: 'pierre', name: 'Pierre', tag: 'World traveller. Been to every country.', color: PI_BLUE, accent: '#f28c28', draw: drawPierre, dotColor: PI_BLUE,
    w: 54, h: 60, weight: 0.92, speed: 5.3, airSpeed: 4.8, jump: 13.2, airJumps: 1, fall: 0.6,
    special: 'snapshot', upSpecial: 'balloon', specialName: 'Snapshot', upName: 'Hot-Air Balloon', upDesc: 'A striped hot-air balloon lifts him up', jabName: 'Flipper Pat', sideName: 'Belly Bump',
    stats: { power: 3, speed: 4, weight: 2 },
    atk: { fwd: A(32, -30, 42, 32, 7, 5, 0.11, 38, 4, 4, 10), side: A(38, -26, 52, 36, 10, 6.5, 0.13, 32, 7, 5, 15), up: A(4, -70, 56, 36, 8, 6, 0.11, 86, 5, 4, 12), down: A(2, -2, 46, 30, 9, 5.5, 0.1, -72, 6, 5, 13, true) },
    skins: [['Classic', 'none', PI_BLUE], ['Mint', 'hue-rotate(-50deg)', '#8ee6c0'], ['Lilac', 'hue-rotate(60deg)', '#b79ce6'], ['Sunset', 'hue-rotate(160deg)', '#e6a88e']] },
  { id: 'stitch', name: 'Stitch', tag: "Pierre's crew. Crocheted with love.", color: ST_RED, accent: '#ffffff', draw: drawStitch, dotColor: ST_RED,
    w: 40, h: 64, weight: 0.92, speed: 5.2, airSpeed: 4.8, jump: 13.6, airJumps: 1, fall: 0.6,
    special: 'yarnball', upSpecial: 'pompom', specialName: 'Yarn Ball', upName: 'Pom-Pom Bounce', upDesc: 'Bounces high off a springy pom-pom of yarn', jabName: 'Hook Poke', sideName: 'Peanut Bump',
    stats: { power: 3, speed: 4, weight: 2 },
    atk: { fwd: A(28, -28, 38, 30, 6, 4.5, 0.1, 40, 3, 3, 9), side: A(36, -24, 50, 32, 9, 6, 0.12, 34, 6, 4, 13), up: A(4, -72, 50, 34, 7, 6, 0.11, 88, 4, 4, 10), down: A(2, -2, 42, 30, 8, 5, 0.1, -72, 5, 5, 12, true) },
    skins: [['Classic', 'none', ST_RED], ['Ocean', 'hue-rotate(200deg)', '#3a6fd9'], ['Lime', 'hue-rotate(100deg)', '#6cc24a'], ['Bubblegum', 'hue-rotate(320deg) brightness(1.15)', '#ff8fab']] },
  { id: 'pitaya', name: 'Pitaya', tag: "Pierre's crew. Small, green and loud.", color: PT_GREEN, accent: PT_YEL, draw: drawPitaya, dotColor: PT_GREEN, pscale: 1.15,
    w: 34, h: 44, weight: 0.72, speed: 6.0, airSpeed: 5.6, jump: 13.8, airJumps: 3, fall: 0.5,
    special: 'pitayatoss', upSpecial: 'flutter', specialName: 'Pitaya Toss', upName: 'Flutter Up', upDesc: 'Flaps up fast, pecking everyone on the way', jabName: 'Peck', sideName: 'Wing Slap',
    stats: { power: 2, speed: 5, weight: 1 },
    atk: { fwd: A(24, -22, 32, 24, 5, 4, 0.1, 40, 2, 3, 7), side: A(32, -22, 44, 26, 8, 5.5, 0.12, 34, 5, 4, 11), up: A(4, -52, 40, 30, 6, 5.5, 0.1, 88, 3, 4, 9), down: A(2, -2, 36, 26, 7, 4.5, 0.09, -70, 4, 4, 10, true) },
    skins: [['Classic', 'none', PT_GREEN], ['Macaw', 'hue-rotate(-120deg) saturate(1.3)', '#e04a3a'], ['Sky', 'hue-rotate(90deg)', '#3a9fe0'], ['Sunny', 'hue-rotate(-60deg) brightness(1.1)', '#f4b41a']] }
];
PIERRE_CREW.forEach(d => { d.skins = d.skins.map(([name, f, dot]) => ({ name, f, dot })); });
{ // into the roster, before the Random card if there is one (the remembered picks move along with it)
  const ri = CHARS.findIndex(c => c.id === 'random');
  if (ri >= 0) {
    CHARS.splice(ri, 0, ...PIERRE_CREW);
    if (typeof sel !== 'undefined') ['pick', 'cur'].forEach(k => { if (sel[k]) sel[k] = sel[k].map(v => v >= ri ? v + PIERRE_CREW.length : v); });
  } else CHARS.push(...PIERRE_CREW);
  if (typeof buildRoster === 'function' && $('roster') && $('roster').children.length) buildRoster();
}
// their Final Smashes and victory poses
if (typeof FS_LIST !== 'undefined') {
  FS_LIST.pierre = { type: 'trap', name: 'Photo Finish', desc: 'A giant camera flash freezes every foe for a world-famous photo, then the big finish', c1: PI_BLUE, c2: '#ffffff', icon: '📸' };
  FS_LIST.stitch = { type: 'rain', name: 'Yarn Storm', desc: 'Balls of yarn rain down all over the stage', c1: ST_RED, c2: '#ffffff', icon: '🧶', n: 15 };
  FS_LIST.pitaya = { type: 'summon', name: 'Parrot Flock', desc: 'A giant parrot swoops right through the stage', c1: PT_GREEN, c2: PT_YEL, icon: '🦜', s: 170, v: 19, face: 'l' };
}
if (typeof VICTORY !== 'undefined') {
  VICTORY.pierre = { in: 'rollIn', loop: 'bob', hit: [[40, 'spc']], beat: [90, 'spc'], rain: ['📸', '🌍', '✈️', '🗺️'], fx: 'flashes', snd: 'sparkle', quote: 'Every country in the world, and this is my favourite photo yet. Smile!' };
  VICTORY.stitch = { in: 'dropIn', loop: 'hop', hit: [[45, 'side']], beat: [80, 'spc'], rain: ['🧶', '🪡', '❤️'], fx: 'sparkle', snd: 'giggle', quote: 'All tied up! Pierre, did you get a photo of that?' };
  VICTORY.pitaya = { in: 'flipIn', loop: 'hop', hit: [[40, 'up']], beat: [70, 'side'], rain: ['🦜', '🪶', '🌴'], fx: 'aura', snd: 'ooh', quote: 'SQUAWK! Pitaya wins! Pitaya wins! Next stop: everywhere!' };
}


;// ==================== players.js ====================
// ===== Up to 6 fighters: one "Smash" button, and a + on fighter select to add a player (− removes one) =====
// Player 1 and 2 use the keyboard or their own controller as before. Players 3 to 6 join with a controller:
// press A on a free controller on fighter select. Any extra slot can also be a CPU (Player 1 picks its fighter).
const MAXP = 6, XS = [2, 3, 4, 5]; // the most fighters in a match, and the extra slots (players 3 to 6)
const PCOL = ['#e63946', '#2a6fdb', '#e0a100', '#2a9d58', '#8e44ad', '#ff7f11'], LVN = ['Easy', 'Normal', 'Hard'];
const PL = { n: 2, cpu: [false, false, true, true, true, true], lv: [1, 1, 1, 1, 1, 1], pad: [null, null, null, null, null, null], cur: XS.concat([0, 1]).map(() => ({})), prev: XS.concat([0, 1]).map(() => ({})), raw: {} };
try {
  const s = JSON.parse(localStorage.getItem('mpc_players') || 'null');
  if (s) {
    PL.n = Math.max(2, Math.min(MAXP, s.n || 2));
    PL.cpu = PL.cpu.map((v, i) => i === 0 ? false : i === 1 ? !!s.cpu[1] : s.cpu[i] !== false);
    PL.lv = PL.lv.map((v, i) => Math.max(0, Math.min(2, ((s.lv || [])[i] ?? v) | 0)));
  }
} catch (e) { }
const plSave = () => { try { localStorage.setItem('mpc_players', JSON.stringify({ n: PL.n, cpu: PL.cpu, lv: PL.lv })); } catch (e) { } };
const plArc = () => typeof ARC !== 'undefined' && (ARC.picking || ARC.on);
const plN = () => plArc() ? 2 : PL.n;
const plCol = (f, i) => f && f.brain ? '#6b7280' : PCOL[i] || PCOL[1];
const rndIdx = () => Math.max(0, CHARS.findIndex(c => c.id === 'random'));
['pick', 'cur', 'skin'].forEach(k => { while (sel[k].length < MAXP) sel[k].push(rndIdx()); });
XS.forEach(i => { sel.skin[i] = 0; KEYS[i] = { atk: 'A', spc: 'B', smash: 'R-stick', shield: 'ZL', grab: 'L', l: '←', r: '→', u: '↑', d: '↓', gp: 'ZL+ZR' }; });
const plExtraReset = () => {
  ['ready', 'hidden', 'rndCard'].forEach(k => { sel[k] = sel[k] || []; XS.forEach(i => { sel[k][i] = false; }); });
  XS.forEach(i => { if (!CHARS[sel.cur[i]] || isLocked(CHARS[sel.cur[i]])) sel.cur[i] = rndIdx(); });
};
plExtraReset();
const allReady = () => { for (let i = 0; i < plN(); i++) if (!sel.ready[i]) return false; return true; };
// which CPU slot (3 to 6) Player 1 is picking for right now, or -1
const plTarget = () => {
  if (plArc() || !sel.ready[0] || (cfg.mode === 'bot' && !sel.ready[1])) return -1;
  for (let i = 2; i < PL.n; i++) if (PL.cpu[i] && !sel.ready[i]) return i;
  return -1;
};

// ----- title screen: one Smash button instead of 2 Players and Vs Bot -----
{
  const b = $('btn2p');
  b.innerHTML = '<span class="tNum">1</span><span class="tTxt"><b>Smash</b><small>2 to 6 fighters · players or CPUs</small></span>';
  b.onclick = () => { ac(); flowStagesFor(PL.cpu[1] ? 'bot' : '2p'); };
  $('btnBot').style.display = 'none';
  const arc = document.querySelector('#btnArcade .tNum'); if (arc) arc.textContent = '2';
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'title' && !(typeof settingsOpen === 'function' && settingsOpen()) && !(typeof howOpen === 'function' && howOpen()) && !(typeof achOpen === 'function' && achOpen())) {
      if (code === 'Digit1' || code === 'Enter') return flowStagesFor(PL.cpu[1] ? 'bot' : '2p');
      if (code === 'Digit2') return arcOpen();
    }
    base(code);
  };
}

// ----- the extra player panels, the + tile and the per-slot buttons -----
{
  const st = document.createElement('style');
  st.textContent = `
.slots:not(.many){grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) auto}
.slots.many{grid-template-columns:repeat(var(--n),minmax(0,1fr)) auto;gap:clamp(6px,1vw,14px)}
.slots.many .mid{display:none}
.slots.many .slot{flex-wrap:wrap;align-content:flex-start;padding:8px 10px;gap:6px 10px}
.slots.many .slot canvas{width:clamp(46px,8.5vh,84px);height:clamp(46px,8.5vh,84px)}
.slots.many #slot2{flex-direction:row;text-align:left;border-right-width:3px;border-left:12px solid var(--p2)}
.slots.many #slot2>div{align-items:flex-start}.slots.many #slot2 .skins,.slots.many #slot2 .nameRow{flex-direction:row}
.slots.many .slot>.sStats,.slots.many #slot2>.sStats{width:100%;flex:1 1 100%;padding:5px 0 0;border:0;border-top:2px dashed rgba(29,35,64,.22)}
.slots.many .slot .nameRow select{max-width:110px}
.slots.many .nstats{display:none}
/* 5 or 6 fighters: even more compact panels */
.slots.lots{gap:clamp(4px,.6vw,10px)}
.slots.lots .slot{padding:6px 7px;gap:4px 6px;border-left-width:8px!important}
.slots.lots .slot canvas{width:clamp(34px,6.5vh,62px);height:clamp(34px,6.5vh,62px)}
.slots.lots .slot .nm{font-size:16px}
.slots.lots .slot .who,.slots.lots .slot .ctl,.slots.lots .slot .st{font-size:10px;letter-spacing:.08em}
.slots.lots .sStats .srow{font-size:8px}.slots.lots .sStats .srow span{width:34px}.slots.lots .sStats .srow em{display:none}
.slots.lots .sBar .chip{padding:1px 6px;font-size:10px}
.slots.lots #slotBtns{min-width:clamp(54px,6vw,86px)}.slots.lots #slotAdd,.slots.lots #slotDel{font-size:26px;padding:3px 6px}
${XS.map(i => `#slot${i + 1}{border-left:12px solid ${PCOL[i]}}#slot${i + 1} .who{color:${PCOL[i]}}`).join('')}
.slot .ctl{font-size:11px;font-weight:700;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.slot .ctl.none{color:var(--red);opacity:1}
.sBar{display:flex;gap:5px;flex-wrap:wrap;margin:2px 0}
#slot2 .sBar{justify-content:flex-end}.slots.many #slot2 .sBar{justify-content:flex-start}
.sBar .chip{padding:2px 9px;font-size:11px}
.sBar .sType.cpu{background:var(--cpu);color:#fff}
#slotBtns{display:flex;flex-direction:column;gap:8px;min-width:clamp(70px,8vw,110px)}
#slotAdd,#slotDel{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 10px;border-style:dashed;font-size:34px;line-height:1;border-radius:18px;min-height:0}
#slotDel{background:#ffe1d6}
#slotAdd small,#slotDel small{font-family:var(--body);font-size:11px;font-weight:700;text-align:center;line-height:1.2}
/* cursor badges for players 3 to 6: P3 and P4 under the card's corners, P5 and P6 under its middle and top middle */
.card .cur.c3,.card .cur.c4,.card .cur.c5{top:auto;bottom:-11px}
.card .cur.c3{left:4px;background:${PCOL[2]}}.card .cur.c4{right:4px;background:${PCOL[3]}}
.card .cur.c5{left:50%;transform:translateX(-50%);background:${PCOL[4]}}.card .cur.c6{left:50%;transform:translateX(-50%);background:${PCOL[5]}}
${XS.map(i => `.card.h${i + 1} .cur.c${i + 1}{display:block}.card.h${i + 1}${[...Array(i).keys()].map(j => `:not(.h${j + 1})`).join('')}{outline:4px solid ${PCOL[i]};outline-offset:2px;z-index:1}`).join('\n')}
#pause .mvBox{overflow-y:auto}`;
  document.head.appendChild(st);
  const slots = document.querySelector('#select .slots');
  XS.forEach(i => { const k = i + 1;
    const el = document.createElement('div'); el.className = 'slot sticker'; el.id = 'slot' + k; el.style.display = 'none';
    el.innerHTML = `<canvas width="192" height="192"></canvas><div><div class="who">Player ${k}</div><div class="nm">?</div><div class="info"></div><div class="skins"></div><div class="st"></div></div>`;
    slots.appendChild(el);
  });
  const add = document.createElement('button'); add.id = 'slotAdd'; add.className = 'sticker'; add.type = 'button';
  add.innerHTML = '+<small>Add a player · ZR</small>';
  const del = document.createElement('button'); del.id = 'slotDel'; del.className = 'sticker'; del.type = 'button';
  del.innerHTML = '−<small>Remove a player · ZL</small>';
  const wrap = document.createElement('div'); wrap.id = 'slotBtns'; wrap.append(add, del); slots.appendChild(wrap);
  for (let k = 1; k <= MAXP; k++) {
    const col = $('slot' + k).querySelector(':scope > div'), who = col.querySelector('.who');
    const bar = document.createElement('div'); bar.className = 'sBar'; bar.dataset.s = k - 1; who.after(bar);
    const ctl = document.createElement('div'); ctl.className = 'ctl'; col.appendChild(ctl);
  }
}
// ----- controllers: what each slot is using -----
const plPadOf = i => { if (PL.pad[i] === null) return null; const g = padList().find(g => g.index === PL.pad[i]); if (!g) PL.pad[i] = null; return g || null; };
function plCtlText(i) {
  if (i >= 1 && (i === 1 ? cfg.mode === 'bot' : PL.cpu[i])) return ['🤖 Computer', false];
  if (i < 2) {
    if (!PAD.use[i]) return ['No controller connected', true];
    const g = padFor(i, padList());
    return g ? ['🎮 ' + padName(g), false] : ['No controller connected', true];
  }
  const g = plPadOf(i);
  return g ? ['🎮 ' + padName(g), false] : ['No controller connected', true];
}
// ----- adding, removing and switching slots -----
const SEL_KEYS = ['cur', 'pick', 'ready', 'skin', 'hidden', 'rndCard'];
function plAdd(human, padIdx) {
  if (plArc() || PL.n >= MAXP) return -1;
  const i = PL.n++;
  PL.cpu[i] = !human; PL.pad[i] = human && padIdx !== undefined ? padIdx : null;
  sel.cur[i] = rndIdx(); sel.skin[i] = 0; sel.ready[i] = sel.hidden[i] = sel.rndCard[i] = false;
  plSave(); tone(660, 0.08, 'triangle', 0.05); plLayout(); refreshSelect(); return i;
}
function plRemove(i) {
  if (plArc() || PL.n <= 2 || i < 2 || i >= PL.n) return;
  for (let j = i; j < PL.n - 1; j++) {
    PL.cpu[j] = PL.cpu[j + 1]; PL.lv[j] = PL.lv[j + 1]; PL.pad[j] = PL.pad[j + 1];
    SEL_KEYS.forEach(k => { sel[k][j] = sel[k][j + 1]; });
  }
  PL.n--; const k = PL.n;
  PL.cpu[k] = true; PL.pad[k] = null; sel.cur[k] = rndIdx(); sel.ready[k] = sel.hidden[k] = sel.rndCard[k] = false;
  plSave(); tone(440, 0.08, 'triangle', 0.05); plLayout(); refreshSelect();
}
function plToggleCpu(i) {
  if (plArc()) return;
  if (i === 1) {
    cfg.mode = cfg.mode === 'bot' ? '2p' : 'bot'; PL.cpu[1] = cfg.mode === 'bot';
    sel.ready[1] = sel.hidden[1] = false; if (sel.rndCard) sel.rndCard[1] = false;
    $('botGrp').style.display = cfg.mode === 'bot' ? '' : 'none'; renderNameRow(0); renderNameRow(1);
  } else if (i >= 2) {
    PL.cpu[i] = !PL.cpu[i]; if (PL.cpu[i]) PL.pad[i] = null;
    sel.ready[i] = sel.hidden[i] = sel.rndCard[i] = false; sel.cur[i] = rndIdx();
  }
  plSave(); tone(620, 0.06, 'triangle', 0.04); refreshSelect();
}
function plCycleLv(i) {
  if (i === 1) { cfg.botLevel = (cfg.botLevel + 1) % 3; chips('botChips', [0, 1, 2], 'botLevel', LVN); }
  else PL.lv[i] = (PL.lv[i] + 1) % 3;
  plSave(); tone(700, 0.05, 'triangle', 0.04); refreshSelect();
}
// ----- keyboard or controller: chosen on fighter select (only with 2 fighters), no longer on the start screen -----
// The old picker on the start screen stays hidden; its buttons still do the real switching.
$('ctrlPick').style.display = 'none';
const plCtlRow = i => document.querySelector(`#ctrlPick .ctrlRow[data-p="${i}"]`);
const plUsesKb = i => { const r = plCtlRow(i), s = r && r.querySelector('.chip.sel'); return s ? s.dataset.c === 'kb' : !PAD.use[i]; };
const plKbShown = i => i < 2 && !plArc() && plN() === 2 && !(i === 1 && cfg.mode === 'bot');
function plToggleKb(i) {
  const r = plCtlRow(i); if (!r) return;
  const b = r.querySelector(`.chip[data-c="${plUsesKb(i) ? 'pad' : 'kb'}"]`); if (b) b.click();
  tone(620, 0.06, 'triangle', 0.04); refreshSelect();
}
{
  const st = document.createElement('style');
  st.textContent = '.sBar .sCtl.kb{background:var(--ink);color:var(--cream)}';
  document.head.appendChild(st);
}
function plLayout() { // how many panels show, and how compact they are
  const n = plN(), slots = document.querySelector('#select .slots');
  slots.classList.toggle('many', n > 2); slots.classList.toggle('lots', n > 4); slots.style.setProperty('--n', n);
  XS.forEach(i => { $('slot' + (i + 1)).style.display = n > i ? '' : 'none'; });
  $('slotBtns').style.display = plArc() ? 'none' : '';
  $('slotAdd').style.display = PL.n < MAXP ? '' : 'none';
  $('slotDel').style.display = PL.n > 2 ? '' : 'none';
  if (scr === 'select' && typeof layoutRoster === 'function') requestAnimationFrame(layoutRoster);
}
$('slotAdd').onclick = () => { ac(); plAdd(false); };
$('slotDel').onclick = () => { ac(); plRemove(PL.n - 1); };
document.querySelector('#select .slots').addEventListener('click', e => {
  const b = e.target.closest('.sBar button'); if (!b) return;
  e.stopPropagation(); const i = +b.closest('.sBar').dataset.s;
  if (b.classList.contains('sCtl')) plToggleKb(i); else if (b.classList.contains('sType')) plToggleCpu(i); else if (b.classList.contains('sLv')) plCycleLv(i);
});
{ // opening fighter select: the extra slots start fresh; slot 2 follows the CPU / player choice
  const base = openSelect;
  openSelect = function (mode) {
    if (!mode) cfg.mode = PL.cpu[1] ? 'bot' : '2p'; // the arcade passes its own mode and is left alone
    base(mode);
    plExtraReset(); plLayout(); refreshSelect();
  };
}
// fighter stats in the panels: only the bars, no moves
{ const base = slotStatsHTML; slotStatsHTML = c => base(c).replace(/<div class="smv">[\s\S]*?<\/div>/g, ''); }
// the P3 to P6 cursor badges on the fighter cards
{
  const base = buildRoster;
  buildRoster = function () {
    base();
    document.querySelectorAll('#roster .card').forEach(el => el.insertAdjacentHTML('afterbegin', XS.map(i => `<span class="cur c${i + 1}">P${i + 1}</span>`).join('')));
  };
}
const plShowCur = i => i < plN() && !isHidden(i) && (PL.cpu[i] ? plTarget() === i || sel.ready[i] : PL.pad[i] !== null || sel.ready[i]);
{
  const base = refreshSelect;
  refreshSelect = function () {
    base();
    const n = plN(), tg = plTarget();
    document.querySelectorAll('#roster .card').forEach((el, ci) => {
      XS.forEach(i => {
        el.classList.toggle('h' + (i + 1), plShowCur(i) && (sel.ready[i] ? sel.pick[i] : sel.cur[i]) === ci);
        const b = el.querySelector('.c' + (i + 1)); if (b) b.textContent = PL.cpu[i] ? 'CPU' : 'P' + (i + 1);
      });
    });
    for (let i = 0; i < MAXP; i++) {
      const slot = $('slot' + (i + 1)), bar = slot.querySelector('.sBar'), ctl = slot.querySelector('.ctl');
      const cpu = i === 1 ? cfg.mode === 'bot' : i > 1 && PL.cpu[i], lv = i === 1 ? cfg.botLevel : PL.lv[i];
      const kbH = plKbShown(i) ? `<button class="chip sCtl${plUsesKb(i) ? ' kb' : ''}" type="button" title="Play with the keyboard or a controller">${plUsesKb(i) ? '⌨️ Keyboard' : '🎮 Controller'}</button>` : '';
      const barH = plArc() || i === 0 ? kbH : kbH + `<button class="chip sType${cpu ? ' cpu' : ''}" type="button" title="Switch between a player and a CPU">${cpu ? 'CPU' : 'Player'}</button>` +
        (cpu ? `<button class="chip sLv" type="button" title="CPU level">${LVN[lv]}</button>` : '');
      if (bar.innerHTML !== barH) bar.innerHTML = barH;
      const [txt, bad] = plArc() ? ['', false] : plCtlText(i);
      ctl.textContent = txt; ctl.classList.toggle('none', bad);
      if (i < 2 || i >= n) continue;
      // Player 3 to 6: name, skins, hint and stats
      const c = CHARS[sel.ready[i] ? sel.pick[i] : sel.cur[i]] || CHARS[0], wait = cpu && !sel.ready[i] && tg !== i, hid = isHidden(i), lk = isLocked(c);
      slot.classList.toggle('ready', !!sel.ready[i]);
      const who = slot.querySelector('.who'); who.textContent = cpu ? 'CPU · ' + LVN[lv] : 'Player ' + (i + 1); who.style.color = cpu ? 'var(--cpu)' : '';
      slot.style.borderLeftColor = cpu ? 'var(--cpu)' : PCOL[i];
      const nm = slot.querySelector('.nm'); nm.textContent = hid ? 'Random' : wait ? '?' : lk ? '???' : c.name; nm.style.color = hid ? 'var(--ink)' : c.color;
      const sk = slot.querySelector('.skins');
      sk.innerHTML = hid || wait || lk ? '' : c.skins.map((k, j) => `<span class="dot${j === sel.skin[i] ? ' on' : ''}" data-j="${j}" title="${k.name}" style="${k.dot ? `background:${k.dot}` : `background:${c.dotColor || c.color};filter:${k.f}`}"></span>`).join('') + `<em>${c.skins[sel.skin[i]] ? c.skins[sel.skin[i]].name : ''}</em>`;
      sk.querySelectorAll('.dot').forEach(dn => dn.onclick = e => { e.stopPropagation(); sel.skin[i] = +dn.dataset.j; refreshSelect(); });
      const stEl = slot.querySelector('.st');
      stEl.innerHTML = sel.ready[i] ? (hid ? '✓ Ready! (secret random pick)' : '✓ Ready!') : lk ? '🔒 ' + c.lock.text
        : cpu ? (tg === i ? 'P1 picks the CPU: <kbd>A</kbd><kbd>D</kbd> <kbd>W</kbd><kbd>S</kbd> <kbd>F</kbd>' : 'Waiting for P1…')
        : PL.pad[i] !== null ? 'stick fighter · <kbd>D-pad</kbd> skin · <kbd>A</kbd> lock' : '';
      let box = slot.querySelector('.sStats');
      if (!box) { box = document.createElement('div'); box.className = 'sStats'; slot.appendChild(box); }
      const html = hid || wait ? '' : slotStatsHTML(c);
      if (box.innerHTML !== html) box.innerHTML = html;
    }
    // the ready box only comes up once every player is locked in
    const go = $('fightGo'); if (go) go.classList.toggle('on', fightReady() && allReady());
    if (scr === 'select') document.querySelectorAll(XS.map(i => `#slot${i + 1} .nm`).join(', ')).forEach(el => fitText(el, n > 4 ? 16 : 22, 9));
  };
}
// the pictures in the Player 3 and 4 panels (redrawn only when they change), and the controller status
setInterval(() => {
  if (scr !== 'select') return;
  for (let i = 2; i < plN(); i++) {
    const cvs = document.querySelector('#slot' + (i + 1) + ' canvas'), c = CHARS[sel.ready[i] ? sel.pick[i] : sel.cur[i]] || CHARS[0];
    const wait = PL.cpu[i] && !sel.ready[i] && plTarget() !== i;
    const key = isHidden(i) ? 'hidden' : wait ? 'empty' : c.id + ':' + sel.skin[i] + ':' + isLocked(c);
    if (cvs.dataset.key === key) continue;
    cvs.dataset.key = key; cvs.style.filter = isLocked(c) && !isHidden(i) ? 'brightness(0) opacity(.45)' : '';
    const g = cvs.getContext('2d');
    if (key === 'hidden') { g.clearRect(0, 0, 192, 192); g.font = '120px "Cooper Black", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#1d2340'; g.strokeText('?', 96, 100); g.fillStyle = '#f4b41a'; g.fillText('?', 96, 100); }
    else if (key === 'empty') g.clearRect(0, 0, 192, 192);
    else drawPortrait(cvs, c, 0, false, sel.skin[i]);
  }
}, 60);
{
  let was = '';
  setInterval(() => {
    if (scr !== 'select') return;
    const now = [...Array(MAXP).keys()].map(i => plCtlText(i)[0]).join('|');
    if (now !== was) { was = now; refreshSelect(); }
  }, 400);
}
{ // the layout follows arcade / player count changes
  let lk = '';
  const base = refreshSelect;
  refreshSelect = function () { const k = plN() + '|' + PL.n + '|' + plArc(); if (k !== lk) { lk = k; plLayout(); } base(); };
}

// ----- keyboard: Player 1 picks for the CPUs in slots 3 and 4; + / − add and remove a player -----
function plRow(s, dir) {
  const r = $('roster'), n = CHARS.length, cols = Math.max(1, +(r && r.dataset.cols) || 1);
  let i = sel.cur[s] + dir * cols;
  if (i >= n) { if (Math.floor(sel.cur[s] / cols) < Math.floor((n - 1) / cols)) i = n - 1; else return; }
  if (i < 0) return;
  sel.cur[s] = i; sel.skin[s] = 0; refreshSelect();
}
{
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'select' && !plArc() && !(typeof settingsOpen === 'function' && settingsOpen())) {
      if (code === 'Equal' || code === 'NumpadAdd') { plAdd(false); return; }
      if (code === 'Minus' || code === 'NumpadSubtract') { plRemove(PL.n - 1); return; }
      const t = plTarget();
      if (t >= 0) {
        if (code === 'KeyA') return moveCur(t, -1);
        if (code === 'KeyD') return moveCur(t, 1);
        if (code === 'KeyW') return cycleSkin(t, -1);
        if (code === 'KeyS') return cycleSkin(t, 1);
        if (code === 'KeyF') return lock(t);
      }
      if (code === 'KeyG') { for (let i = PL.n - 1; i >= 2; i--) if (PL.cpu[i] && sel.ready[i]) return unlockSlot(i); }
      // players 1 and 2 are ready but someone else isn't: no stocks / bot level changes yet
      if (fightReady() && !allReady() && ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) return;
    }
    base(code);
  };
}
{ // a controller's stick up / down for Player 1 also moves the CPU cursor
  const base = rosterRow;
  rosterRow = function (p, dir) { const t = p === 0 ? plTarget() : -1; if (t >= 0) return plRow(t, dir); return base(p, dir); };
}
// ----- mouse: once players 1 and 2 are locked in, clicking a card picks for the next player -----
{
  const r = $('roster');
  const next = () => { for (let i = 2; i < plN(); i++) if (!sel.ready[i] && (PL.cpu[i] ? plTarget() === i : true)) return i; return -1; };
  r.addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card || scr !== 'select' || activeSlot() >= 0) return;
    const s = next(); if (s < 0) return;
    ac(); sel.cur[s] = +card.dataset.i; lock(s);
  }, true);
  r.addEventListener('mouseover', e => {
    const card = e.target.closest('.card'); if (!card || scr !== 'select' || activeSlot() >= 0) return;
    const s = next(); if (s < 0 || sel.cur[s] === +card.dataset.i) return;
    sel.cur[s] = +card.dataset.i; sel.skin[s] = 0; refreshSelect();
  });
}
// ----- controllers for players 3 and 4 -----
{ // Player 1 and 2 never take a controller that belongs to Player 3 or 4
  const base = padClaim;
  padClaim = function (list) { return base(list.filter(g => !PL.pad.includes(g.index))); };
}
function plClaimed() { // every controller already in use, and the button pattern of each (some browsers list one controller twice)
  const list = padList(), idx = [];
  [0, 1].forEach(p => { if (PAD.slot[p] !== null) idx.push(PAD.slot[p], ...(PAD.twin[p] || [])); });
  PL.pad.forEach(x => { if (x !== null) idx.push(x); });
  return { list, idx, sigs: list.filter(g => idx.includes(g.index) && padPressed(g)).map(padSig) };
}
function plPoll() {
  const list = padList();
  PL.prev = PL.cur; PL.cur = PL.pad.map(() => ({}));
  for (let i = 2; i < MAXP; i++) { const g = PL.pad[i] !== null && list.find(g => g.index === PL.pad[i]); if (g) PL.cur[i] = readOne(g); else if (PL.pad[i] !== null && !g) PL.pad[i] = null; }
  // a free controller pressing A or + on fighter select joins as a new player
  const C = plClaimed();
  list.forEach(g => {
    const a = !!(g.buttons[1] && g.buttons[1].pressed), pl = !!(g.buttons[9] && g.buttons[9].pressed), was = PL.raw[g.index] || {};
    PL.raw[g.index] = { a, pl };
    if (scr !== 'select' || plArc() || !(a && !was.a || pl && !was.pl)) return;
    if (C.idx.includes(g.index) || C.sigs.includes(padSig(g))) return;
    let i = -1;
    for (let k = 2; k < PL.n; k++) if (!PL.cpu[k] && PL.pad[k] === null) { i = k; break; }
    if (i >= 0) { PL.pad[i] = g.index; tone(880, 0.08, 'triangle', 0.05); }
    else i = plAdd(true, g.index);
    if (i >= 0) { PL.cur[i] = PL.prev[i] = readOne(g); refreshSelect(); toast(`Player ${i + 1} joined with a ${padName(g)}`); }
  });
}
function plPads() { // what players 3 to 6 do with their controllers
  for (let i = 2; i < MAXP; i++) {
    if (PL.pad[i] === null || i >= plN()) continue;
    const c = PL.cur[i], p = PL.prev[i], e = k => !!c[k] && !p[k];
    if (scr === 'fight') {
      if (e('plus')) onMenuKey('Escape');
      EMOTE_PAD.forEach((b, k) => { if (e(b)) doEmote(i, k); });
      continue;
    }
    if (scr !== 'select' || PL.cpu[i]) continue;
    if (!sel.ready[i]) {
      if (e('l')) moveCur(i, -1); if (e('r')) moveCur(i, 1);
      if (e('u')) plRow(i, -1); if (e('d')) plRow(i, 1);
      if (e('dpU') || e('dpL')) cycleSkin(i, -1); if (e('dpD') || e('dpR')) cycleSkin(i, 1);
      if (e('atk')) lock(i);
    } else {
      if (e('spc')) unlockSlot(i);
      if ((e('plus') || e('jump')) && allReady()) flowStart();
    }
  }
}
// with players 1 and 2 locked in but someone else still picking, their controllers keep the normal picking controls
function plBasicPads() {
  PAD.prev = PAD.cur; PAD.cur = readPads();
  if (NAV.el) navClear();
  [0, 1].forEach(p => {
    if (!PAD.use[p]) return;
    const e = k => padEdge(k, p), M = MENU_CODES[p], send = code => onMenuKey(code);
    if (e('l')) send(M.l); if (e('r')) send(M.r);
    if (e('u')) rosterRow(p, -1); if (e('d')) rosterRow(p, 1);
    if (e('dpU') || e('dpL')) send(M.u); if (e('dpD') || e('dpR')) send(M.d);
    if (e('atk')) send(M.atk); if (e('spc')) send(M.spc);
  });
}
{
  const base = pollPad;
  pollPad = function () {
    if (scr === 'select' && !plArc() && fightReady() && !allReady()) plBasicPads(); else base();
    plPoll(); plPads();
    // on fighter select ZR adds a player (a CPU, switchable to a player) and ZL removes the last one, on any joined controller
    if (scr === 'select' && !plArc() && !(typeof settingsOpen === 'function' && settingsOpen())) {
      let add = false, del = false;
      [0, 1].forEach(p => { if (PAD.use[p]) { if (padEdge('zr', p)) add = true; if (padEdge('zl', p)) del = true; } });
      for (let i = 2; i < MAXP; i++) { if (PL.pad[i] === null) continue; const c = PL.cur[i] || {}, q = PL.prev[i] || {}; if (c.zr && !q.zr) add = true; if (c.zl && !q.zl) del = true; }
      if (add && !del) { ac(); plAdd(false); } else if (del && !add) { ac(); plRemove(PL.n - 1); }
    }
  };
}
{ // the controller cursor on fighter select can also reach the Player / CPU, level, − and + buttons
  const base = navLayer;
  navLayer = function () {
    const L = base();
    if (L && scr === 'select' && L[0] === $('select')) return [L[0], L[1] + ', .sBar button, #slotAdd, #slotDel'];
    return L;
  };
}
// ----- the fight: 3 or 4 fighters, last one standing wins -----
// With more than 2 fighters someone running out of stocks only drops out; the match ends when one is left.
class FList extends Array {
  find(fn, t) {
    const r = super.find(fn, t);
    if (typeof game === 'undefined' || !game || game.fighters !== this || game.over) return r;
    const alive = []; for (const f of this) if (f.stocks > 0) alive.push(f);
    if (r && r.stocks <= 0 && alive.length >= 2) return undefined;
    if (alive.length === 1 && r && r.stocks <= 0 && fn.call(t, alive[0])) return alive[0];
    return r;
  }
}
{
  const base = startMatch;
  startMatch = function () {
    if (scr === 'select' && !plArc() && !allReady()) { tone(110, 0.2, 'square', 0.05); return; }
    const r = base.apply(this, arguments);
    if (!game || game.arcade || plArc() || PL.n <= 2) return r;
    const L = new FList(); L.push(...game.fighters);
    for (let i = 2; i < PL.n; i++) {
      const d = CHARS[sel.pick[i]]; if (!d || d.id === 'random') continue;
      const f = new Fighter(d, i, cfg.stocks, PL.cpu[i], sel.skin[i] || 0);
      if (PL.cpu[i]) f.brain = new Bot(f, PL.lv[i]);
      f.tag = null; L.push(f);
    }
    game.fighters = L;
    // spread everyone out: P1 on the far left, P2 on the far right, everyone else in between
    const m = STAGE.main, N = L.length, order = { 3: [0, 2, 1], 4: [0, 3, 1, 2], 5: [0, 4, 1, 3, 2], 6: [0, 5, 1, 4, 2, 3] }[N] || L.map((_, i) => i);
    L.forEach((f, i) => { const k = order[i] !== undefined ? order[i] : i; f.x = m.x1 + (m.x2 - m.x1) * (0.12 + 0.76 * k / (N - 1)); f.facing = f.x < STAGE.cx ? 1 : -1; });
    return r;
  };
}
{ // Players 3 and 4 play with their own controller
  const base = readHuman;
  readHuman = function (i) {
    if (i < 2) return base(i);
    const c = PL.cur[i] || {}, p = PL.prev[i] || {}, e = k => !!c[k] && !p[k], both = !!(c.zl && c.zr);
    return { l: !!(c.l || c.sl), r: !!(c.r || c.sr), u: !!(c.u || c.su), d: !!(c.d || c.sd), jumpP: e('jump'), downP: e('d'), atkP: e('atk'), spcP: e('spc'),
      smash: !!c.smash, smashP: e('smash'), shield: !!c.shield && !both, shieldP: e('shield') && !both, grabP: e('grab'), lP: e('l') || e('sl'), rP: e('r') || e('sr'),
      gpP: both && !(p.zl && p.zr) };
  };
}
{ // CPUs go after the nearest fighter still in the match
  const near = f => { let b = null, bd = 1e9; for (const o of game.fighters) { if (o === f || o.dead) continue; const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; b = o; } } return b; };
  const base = Bot.prototype.think;
  Bot.prototype.think = function (o) {
    if (game && game.fighters.length > 2) o = near(this.f) || game.fighters.find(x => x !== this.f && x.stocks > 0) || o;
    if (!o) return {};
    return base.call(this, o);
  };
}
// ----- player cards: with 3 or 4 fighters they shrink and move to the bottom, so they don't cover the timer -----
const plHud = [{}, {}, {}, {}];
function plCard(c, f, i) { // the normal card, in this player's colour
  const col = plCol(f, i); let n = 0;
  const g = Object.create(f); if (!f.brain && !f.tag) g.tag = 'Player ' + (i + 1);
  const P = new Proxy(c, {
    get(t, k) { const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; },
    set(t, k, v) { if (k === 'fillStyle' && !n && (v === '#2a6fdb' || v === '#e63946')) { n = 1; v = col; } t[k] = v; return true; }
  });
  drawHUDCard(P, g, 1);
}
{
  const base = drawHUD;
  drawHUD = function () {
    if (!game || game.fighters.length <= 2) return base();
    const r = Math.min(3, window.devicePixelRatio || 1), pw = Math.round(innerWidth * r), ph = Math.round(innerHeight * r);
    if (HUDL.el.width !== pw || HUDL.el.height !== ph) { HUDL.el.width = pw; HUDL.el.height = ph; }
    HUDL.used = true; HUDL.c.setTransform(1, 0, 0, 1, 0, 0); HUDL.c.clearRect(0, 0, pw, ph);
    if (FS.cut) return;
    const n = game.fighters.length, gap = 12, cw = HUD_W + 5, s = Math.min(0.92, (W - 48 - gap * (n - 1)) / (n * cw));
    const k = pw / cv.width, hs = SC * k * s, x0 = (W - (n * cw * s + gap * (n - 1))) / 2, y = H - (HUD_H() + 5) * s - 36;
    game.fighters.forEach((f, i) => {
      const x = x0 + i * (cw * s + gap), ch = f.act && f.act.kind === 'charge' ? f.act.charge / 60 : -1;
      const key = [hs, Math.floor(f.dmg), f.stocks, cfg.stocks, f.hitstun > 0, f.shakeDmg > 0 ? frame : 0, ch < 0 ? -1 : ch >= 1 ? 'max' + (frame % 8 < 4) : Math.round(ch * 40),
        frame >> 2, f.skin, f.def.id, f.tag, !!f.brain, cfg.finalSmash, Math.floor(f.fsMeter || 0), !!f.fsReady, !!(f.act && f.act.final)].join('|');
      const hc = plHud[i] || (plHud[i] = {});
      if (!hc.cv) hc.cv = document.createElement('canvas');
      if (hc.key !== key) {
        hc.key = key;
        const w2 = Math.ceil((cw + HUD_PAD * 2) * hs), h2 = Math.ceil((HUD_H() + 5 + HUD_PAD * 2) * hs);
        if (hc.cv.width !== w2 || hc.cv.height !== h2) { hc.cv.width = w2; hc.cv.height = h2; }
        const c = hc.cv.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w2, h2);
        c.setTransform(hs, 0, 0, hs, Math.round(HUD_PAD * hs), Math.round(HUD_PAD * hs));
        if (f.stocks <= 0) c.globalAlpha = 0.45; // out of the match
        if (i < 2 && !f.brain) drawHUDCard(c, f, i); else plCard(c, f, i);
        c.globalAlpha = 1;
      }
      HUDL.c.drawImage(hc.cv, Math.round(OX * k + (x - HUD_PAD * s) * SC * k), Math.round(OY * k + (y - HUD_PAD * s) * SC * k));
    });
  };
}
{ // bubbles for fighters off screen: in each player's colour, and kept clear of the cards at the bottom
  const base = drawOffscreen;
  drawOffscreen = function () {
    if (!game || game.fighters.length <= 2) return base();
    const bottom = H - (HUD_H() + 5) * 0.8 - 70;
    game.fighters.forEach((f, i) => {
      if (f.dead) return;
      const sx = (f.x - cam.x) * cam.z + W / 2, sy = (f.y - f.h / 2 - cam.y) * cam.z + H / 2;
      if (sx > 0 && sx < W && sy > 0 && sy < H) return;
      const px = Math.max(40, Math.min(W - 40, sx)), py = Math.max(80, Math.min(bottom, sy));
      ell(cx, px, py, 28, 28, '#fffaf1'); cx.beginPath(); cx.arc(px, py, 28, 0, Math.PI * 2); cx.strokeStyle = plCol(f, i); cx.lineWidth = 4; cx.stroke();
      cx.save(); cx.beginPath(); cx.arc(px, py, 26, 0, Math.PI * 2); cx.clip(); cx.translate(px, py + 22); cx.scale(0.55 * f.facing, 0.55); cx.filter = f.def.skins[f.skin].f; f.def.draw(cx, f.pose()); cx.restore(); cx.filter = 'none';
    });
  };
}
{ // the P3 / P4 tag over the fighter's head in their own colour
  const base = drawFighter;
  drawFighter = function (f) {
    base(f);
    if (f.idx < 2 || f.brain || f.dead || (f.act && f.act.vanish && f.act.t < f.act.vanish)) return;
    const col = PCOL[f.idx], ty = f.y - f.h - 24 + Math.sin(frame * 0.1) * 2;
    poly(cx, [[f.x - 7, ty], [f.x + 7, ty], [f.x, ty + 9]], col);
    cx.fillStyle = col; cx.font = 'bold 15px Bahnschrift, "Trebuchet MS", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
    cx.fillText('P' + (f.idx + 1), f.x, ty - 3);
  };
}
{ // the pause screen line lists everyone
  const base = openPause;
  openPause = function () {
    base();
    if (!game || game.fighters.length <= 2) return;
    const nm = f => (f.brain ? 'CPU' : f.tag || 'P' + (f.idx + 1)) + ' ' + f.def.name;
    $('pauseInfo').textContent = `${STAGE.name} · ${fmtTime(game.timeF || 0)} · ` + game.fighters.map(f => `${nm(f)} ${Math.floor(f.dmg)}% (${f.stocks})`).join(' · ');
  };
}
plLayout();

;// ==================== ground pound switch ====================
// ===== Stage select: turn ground pound on or off for the match =====
// The choice is remembered. With it off, nobody (players or CPUs) can start a ground pound.
let gpOn = true;
try { gpOn = localStorage.getItem('mpc_gp') !== 'off'; } catch (e) { }
{
  const bar = document.createElement('div');
  bar.className = 'musicBar sticker'; bar.id = 'gpBar';
  bar.innerHTML = '<span>Ground pound:</span> <span id="gpChips" style="display:flex;gap:6px">' +
    '<button class="chip" type="button" data-v="on">On</button><button class="chip" type="button" data-v="off">Off</button></span> <kbd>5</kbd>';
  const music = $('btnMusic').closest('.musicBar');
  music.after(bar);
  const tip = document.querySelector('#stages .stBottom .tip');
  if (tip) tip.insertAdjacentHTML('beforeend', ' · <kbd>5</kbd> ground pound');
}
function gpRender() {
  document.querySelectorAll('#gpChips .chip').forEach(b => b.classList.toggle('sel', (b.dataset.v === 'on') === gpOn));
}
function gpSet(on) {
  gpOn = !!on;
  try { localStorage.setItem('mpc_gp', gpOn ? 'on' : 'off'); } catch (e) { }
  tone(gpOn ? 700 : 500, 0.06, 'triangle', 0.04); gpRender();
}
document.querySelectorAll('#gpChips .chip').forEach(b => b.onclick = e => { e.stopPropagation(); ac(); gpSet(b.dataset.v === 'on'); });
gpRender();
{ // keyboard: 5 switches it on stage select (not while the music list is open)
  const base = onMenuKey;
  onMenuKey = function (code) {
    if (scr === 'stages' && (code === 'Digit5' || code === 'Numpad5') && $('musicMenu').style.display === 'none') { gpSet(!gpOn); return; }
    base(code);
  };
}
{ // controller: the options cursor on stage select (X) can reach the On / Off buttons
  const base = navLayer;
  navLayer = function () {
    const L = base();
    if (L && scr === 'stages' && L[0] && L[0].contains && L[0].contains($('gpBar')) && !/gpChips/.test(L[1])) return [L[0], L[1] + ', #gpChips button'];
    return L;
  };
}
{ // with ground pound off, the ground pound input is ignored for every fighter
  const base = Fighter.prototype.update;
  Fighter.prototype.update = function (inp) {
    if (!gpOn && inp && inp.gpP) inp = Object.assign({}, inp, { gpP: false });
    return base.call(this, inp);
  };
}
