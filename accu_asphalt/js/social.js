// Social media (GTA 6 style): people who see you do something film it on their phone, and when the
// upload is done the clip shows up in the feed in the corner. Every clip makes you better known in
// that part of town (viral): witnesses there phone it in faster, and with a few clips online the
// BOA's recognise you from the video and know where you are. It wears off: one clip less per minute.
const PLACE = { stad: 'De Rijke Stad', dorp: 'Het Dorp', villa: 'De Vrijstaande Huizen', snelweg: 'De Snelweg', lowpoly: 'Blokstad' };
const TITLES = {
  bike:     ['Fietsendief gespot in {p}! 🚲', 'Weer eentje bezig met een fiets in {p} 😡', 'Live: iemand sloopt een fietsslot in {p}'],
  weapon:   ['Gast loopt met een wapen door {p} 😳', 'Gevaarlijke situatie in {p} ⚠️', 'Wie is deze gast in {p}?? 😨'],
  rob:      ['Beroving op klaarlichte dag in {p}! 💶', 'Overval op straat in {p} 😱'],
  shot:     ['Schoten gehoord in {p}!! 😱', 'Paniek in {p}, iedereen rent 🏃'],
  crash:    ['Chaos! Auto knalt tegen een muur in {p} 🔥', 'Wat een klap in {p} 💥'],
  smoke:    ['Rokend wrak scheurt door {p} 💨', 'Die auto gaat zo ontploffen in {p} 🔥'],
  reckless: ['Gek scheurt rakelings langs mensen in {p} 🚗💨', 'Bijna aangereden in {p}!! 😤'],
  threat:   ['Hij bedreigt mensen die filmen in {p} 😳', 'Filmen = wegjagen?? {p} 📵'],
  jack:     ['Gast trekt iemand uit zijn auto in {p}!! 😱', 'Carjacking op klaarlichte dag in {p} 🚗', 'Auto gekaapt in {p}, niet normaal 😳'],
};
const USERS = ['sanne.vlog', 'kevin_010', 'buurtapp_' , 'mo.films', 'xx.lotte.xx', 'dennis_prank', 'oma.truus', 'dorpsnieuws', 'rijkestad.live', 'fietsfan88', 'jaydenn', 'nieuwtjes.nl'];
const pick = a => a[Math.floor(Math.random() * a.length)];

export const placeName = d => PLACE[d] || 'de stad';

export class SocialFeed {
  constructor(hud) {
    this.hud = hud;
    this.viral = {};                // clips online per district
    this.decay = 0;
    this.last = null;               // { title, place, t } for the radio DJ
  }
  level(d) { return this.viral[d] || 0; }
  total() { return Object.values(this.viral).reduce((s, v) => s + v, 0); }

  // a finished upload: returns how viral you now are in that district
  post(kind, d) {
    const p = placeName(d), title = pick(TITLES[kind] || TITLES.weapon).replace('{p}', p);
    let user = pick(USERS); if (user.endsWith('_')) user += d;
    this.viral[d] = this.level(d) + 1;
    this.last = { title, place: p, kind, t: performance.now() };
    this.hud.post?.(user, title, this.viral[d]);
    return this.viral[d];
  }

  update(dt) {
    if ((this.decay += dt) < 60) return;
    this.decay = 0;
    for (const d in this.viral) this.viral[d] = Math.max(0, this.viral[d] - 1);
  }
}
