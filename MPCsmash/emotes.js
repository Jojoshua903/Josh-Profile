// ===== Emotes: a speech bubble with an emoji and a catchphrase above the fighter =====
// Keyboard: Player 1 uses 1 2 3 4, Player 2 uses 6 7 8 9. Controller: D-pad up / right / down / left.
// Every fighter has their own four: 1 = happy, 2 = show-off, 3 = angry, 4 = greeting.

// little sound effects; p shifts the pitch so two fighters with the same kind still sound different
const later = (ms, fn) => setTimeout(fn, ms);
const EMOTE_SND = {
  laugh: p => [0, 1, 2].forEach(k => later(k * 90, () => tone((700 - k * 60) * p, 0.07, 'square', 0.035))),
  giggle: p => [0, 1, 2, 3].forEach(k => later(k * 70, () => tone((900 + (k % 2) * 140) * p, 0.05, 'triangle', 0.04))),
  cool: p => { tone(400 * p, 0.12, 'triangle', 0.05); later(110, () => tone(600 * p, 0.2, 'triangle', 0.05)); },
  angry: p => tone(160 * p, 0.3, 'sawtooth', 0.05, -60),
  wave: p => { tone(880 * p, 0.08, 'sine', 0.05); later(100, () => tone(1100 * p, 0.12, 'sine', 0.05)); },
  honk: p => { tone(330 * p, 0.12, 'square', 0.05, -90); later(140, () => tone(300 * p, 0.16, 'square', 0.05, -110)); },
  squeak: p => { tone(1300 * p, 0.08, 'sine', 0.05, 500); later(110, () => tone(1500 * p, 0.1, 'sine', 0.05, 600)); },
  moo: p => tone(150 * p, 0.6, 'sawtooth', 0.05, -50),
  baa: p => [0, 1, 2, 3].forEach(k => later(k * 55, () => tone((k % 2 ? 380 : 420) * p, 0.07, 'square', 0.035))),
  boing: p => tone(250 * p, 0.3, 'sine', 0.08, 700),
  splash: p => { noise(0.3, 0.12, 3500); tone(500 * p, 0.15, 'sine', 0.04, -300); },
  roar: p => { noise(0.5, 0.18, 500); tone(95 * p, 0.5, 'sawtooth', 0.07, -30); },
  jingle: p => [1320, 1568, 1760, 2093].forEach((f, k) => later(k * 80, () => tone(f * p, 0.12, 'triangle', 0.04))),
  bass: p => [110, 147, 165].forEach((f, k) => later(k * 140, () => tone(f * p, 0.18, 'sine', 0.09))),
  bubble: p => [0, 1, 2].forEach(k => later(k * 90, () => tone((500 + k * 180) * p, 0.06, 'sine', 0.06, 400))),
  snore: p => { tone(120 * p, 0.5, 'sine', 0.06, -40); noise(0.5, 0.04, 400); },
  chomp: p => { noise(0.05, 0.12, 1500); later(120, () => noise(0.05, 0.12, 1200)); later(240, () => tone(500 * p, 0.06, 'square', 0.03)); },
  whistle: p => { tone(1200 * p, 0.15, 'sine', 0.04, 600); later(160, () => tone(1800 * p, 0.2, 'sine', 0.04, -900)); },
  drum: p => { noise(0.1, 0.15, 900); tone(110 * p, 0.12, 'square', 0.05, -40); later(150, () => { noise(0.1, 0.15, 900); tone(90 * p, 0.15, 'square', 0.05, -40); }); },
  sparkle: p => [0, 1, 2, 3, 4].forEach(k => later(k * 50, () => tone((1046 + k * 262) * p, 0.08, 'triangle', 0.035))),
  slurp: p => tone(300 * p, 0.35, 'sine', 0.05, 700),
  engine: p => { tone(80 * p, 0.25, 'sawtooth', 0.05, 120); later(220, () => tone(140 * p, 0.35, 'sawtooth', 0.05, 260)); },
  cluck: p => [0, 1, 2].forEach(k => later(k * 100, () => tone((620 - k * 40) * p, 0.05, 'square', 0.04, -120))),
  growl: p => { tone(85 * p, 0.5, 'sawtooth', 0.06, 20); noise(0.45, 0.06, 300); },
  ooh: p => [0, 1, 2].forEach(k => later(k * 150, () => tone((k < 2 ? 500 : 820) * p, k < 2 ? 0.1 : 0.2, 'sine', 0.06, k < 2 ? 80 : 200))),
  poof: p => { noise(0.25, 0.1, 600); tone(700 * p, 0.1, 'sine', 0.02, -300); }
};
// [emoji, catchphrase, sound] for slots 1 to 4
const FIGHTER_EMOTES = {
  nono: [['😂', 'Ha! Too slow', 'honk'], ['👑', 'Bow down!', 'cool'], ['😤', 'My ice!', 'angry'], ['🐧', 'Waddle on!', 'wave']],
  minnie: [['🧀', 'Say cheese!', 'squeak'], ['🎀', 'Too cute!', 'sparkle'], ['😠', 'Hmph!', 'angry'], ['💋', 'Toodles!', 'giggle']],
  gale: [['🎁', 'Gift for you!', 'jingle'], ['🎮', 'GG EZ', 'cool'], ['😡', 'LAG!!', 'angry'], ['🎄', 'Merry brawl!', 'jingle']],
  owen: [['🌈', 'So colourful!', 'sparkle'], ['😏', 'Round = strong', 'cool'], ['🌪️', 'Blown away!', 'whistle'], ['👋', 'Hiiii!', 'wave']],
  seahorse: [['🎸', 'Feel the bass', 'bass'], ['🎵', 'La la laaa', 'sparkle'], ['🫧', 'Blub blub!', 'bubble'], ['🌊', 'Ride the wave', 'splash']],
  mickey: [['😆', 'Ha-ha!', 'squeak'], ['🧀', 'Order up!', 'chomp'], ['👊', 'Kick first!', 'drum'], ['🎩', 'See ya, pal!', 'wave']],
  sheppard: [['🤫', '...', 'whistle'], ['🌀', 'Too fluffy', 'poof'], ['🐑', 'BAA!', 'baa'], ['💨', '*poof*', 'poof']],
  travelpen: [['😴', 'Zzz...', 'snore'], ['✈️', 'Next stop: you', 'whistle'], ['😪', 'Five more min', 'snore'], ['🧳', 'Bon voyage!', 'wave']],
  cocodun: [['🥥', 'Coco loco!', 'cluck'], ['🐔', 'Bawk bawk!', 'cluck'], ['😤', 'Crack me? No.', 'angry'], ['🌴', 'Aloha!', 'wave']],
  bagheera: [['🐾', 'Pounce time!', 'growl'], ['😺', 'Mrrp!', 'ooh'], ['😾', 'Hssss!', 'growl'], ['💤', 'Catnap time...', 'snore']],
  griella: [['😉', '*wink*', 'moo'], ['🌙', 'Over the moon!', 'sparkle'], ['🐮', 'MOOO!', 'moo'], ['🥛', 'Got milk?', 'slurp']],
  holliedee: [['🏁', 'On your marks!', 'engine'], ['😎', 'Mom wins.', 'cool'], ['😠', 'Room. Now.', 'angry'], ['🤗', 'Group hug!', 'wave']],
  owa: [['🍌', 'Banana plan!', 'ooh'], ['🐒', 'Ooh ooh aah!', 'ooh'], ['😡', 'MINE!', 'angry'], ['🌴', "Swingin'!", 'whistle']],
  waddles: [['☕', 'Coffee first', 'slurp'], ['🐟', 'Fresh fish', 'splash'], ['😒', 'Decaf?!', 'angry'], ['🎩', 'Good day.', 'wave']],
  pato: [['🤿', 'Dive in!', 'splash'], ['🥽', 'Goggles on', 'cool'], ['💦', 'SPLASH!', 'splash'], ['🫡', 'Over and out', 'wave']],
  verano: [['🏖️', 'Holiday mode', 'sparkle'], ['😎', "Sun's out", 'cool'], ['🥵', 'Too hot!', 'angry'], ['🛟', 'Float on!', 'boing']],
  rosa: [['🦩', 'Fabulous!', 'giggle'], ['💅', 'Pink wins', 'sparkle'], ['😤', 'Rude!', 'angry'], ['💖', 'Kisses!', 'giggle']],
  platana: [['💃', 'Serve!', 'sparkle'], ['🍌', 'Banana chic', 'cool'], ['🙄', 'So last season', 'angry'], ['😘', 'Ciao!', 'giggle']],
  mi: [['🍉', 'Juicy!', 'chomp'], ['🕶️', 'Too cool', 'cool'], ['😤', 'Seed you later', 'angry'], ['✌️', 'Peace!', 'wave']],
  peanut: [['🥜', 'Nuts!', 'squeak'], ['😁', 'Hee hee!', 'giggle'], ['😣', 'Shell shocked', 'angry'], ['👋', 'Hi hi!', 'wave']],
  ebidun: [['🍤', 'Shrimply best', 'sparkle'], ['🦐', 'Ebi ebi!', 'cluck'], ['😠', 'Fried?!', 'angry'], ['🔄', "Comin' back!", 'whistle']],
  sambammerham: [['🍅', 'Fresh veg!', 'chomp'], ['🍞', 'Toasted!', 'boing'], ['🥬', 'Lettuce fight', 'drum'], ['🧀', 'Cheesy grin', 'giggle']],
  pumpkindun: [['🎃', 'BOO!', 'honk'], ['🌱', 'Seeds planted', 'sparkle'], ['💥', 'POP!', 'drum'], ['🍂', 'Fall in line', 'wave']],
  pisangdun: [['🍌', 'Pisang power!', 'ooh'], ['😏', 'Slip up?', 'cool'], ['😡', 'Peeled!', 'angry'], ['🌞', 'Selamat!', 'wave']],
  happyping: [['🪅', '¡Fiesta!', 'jingle'], ['🌮', 'Taco time', 'chomp'], ['😠', 'Chabwick, go!', 'drum'], ['🎶', '¡Olé!', 'sparkle']],
  xping: [['🎅', 'Ho ho ho!', 'jingle'], ['🍬', 'Candy cane!', 'sparkle'], ['😤', 'Naughty list!', 'angry'], ['🛷', 'Sleigh ya!', 'jingle']],
  brocodun: [['🥦', 'Eat your greens', 'chomp'], ['💪', 'Floret flex', 'cool'], ['😡', 'Not a tree!', 'angry'], ['🌱', 'Sprout out!', 'wave']],
  trexie: [['🦖', 'RAWR!', 'roar'], ['🦴', 'Extinct? Nope', 'cool'], ['😤', 'Tiny arm rage', 'roar'], ['👋', '*tiny wave*', 'wave']],
  plattetys: [['🧸', 'Ty-ny but mighty', 'giggle'], ['🦉', 'Hoo hoo!', 'ooh'], ['🐓', 'COCK-A-DOODLE!', 'cluck'], ['💖', 'Collect us all!', 'sparkle']],
  heyman: [['👽', 'Hey man!', 'boing'], ['🛸', 'Beam me up', 'whistle'], ['😠', 'Not cool, man', 'angry'], ['🖖', 'Peace, man', 'wave']],
  artis: [['🎤', 'Welcome to the show!', 'jingle'], ['👏', 'Give it up, folks!', 'laugh'], ['😤', 'Cut to commercial!', 'angry'], ['👋', 'Goodnight, everybody!', 'wave']],
  cptdodo: [['🦸', 'Never fear!', 'jingle'], ['🥚', 'Egg-cellent!', 'cluck'], ['😡', 'Not extinct!', 'angry'], ['🫡', 'Hero out!', 'cool']],
  simo: [['🧀', 'Squeak squeak!', 'squeak'], ['🐀', 'Too quick', 'giggle'], ['😾', 'Hiss!', 'angry'], ['👋', 'Tiny hi!', 'squeak']],
  hope: [['🥋', 'Hai-yah!', 'drum'], ['🙇', 'Respect.', 'cool'], ['🔴', 'Hope for Japan!', 'sparkle'], ['🐧', 'Crane stance!', 'whistle']],
  pongo: [['⚽', 'GOAL!', 'whistle'], ['🏆', 'Champion!', 'jingle'], ['😤', 'Foul!!', 'whistle'], ['🏀', 'Swish!', 'boing']],
  celeste: [['🔭', 'Look up!', 'sparkle'], ['🌠', 'Make a wish', 'whistle'], ['😤', 'Hoo-mph!', 'angry'], ['🦉', 'Hoo hoo, hi!', 'ooh']],
  fonjum: [['🎶', 'One, two, three, four!', 'jingle'], ['🎸', 'Guitar solo!', 'bass'], ['😤', 'Off-key!', 'angry'], ['🐧', 'Hello, MPC!', 'wave']],
  leon: [['🦎', 'Now you see me...', 'slurp'], ['🌈', 'Colour me cool', 'sparkle'], ['😤', 'Seeing red!', 'angry'], ['👀', '*eyes roll around*', 'ooh']],
  slalie: [['💡', 'Big idea!', 'sparkle'], ['🧠', 'Galaxy brain', 'cool'], ['😤', 'Head-ache!', 'angry'], ['🐧', 'Hi hi!', 'wave']],
  ben: [['🥧', 'Pie for you!', 'chomp'], ['🍮', 'Jelly good!', 'boing'], ['😡', 'Dam it!', 'angry'], ['👋', 'Dinner is served!', 'wave']],
  koeguy: [['🐄', 'MOOOO!', 'moo'], ['🔦', 'Lights on!', 'sparkle'], ['😠', 'Down with the MPC!', 'angry'], ['👋', '*squeak squeak*', 'squeak']],
};
// anyone without their own set (a fighter added later) gets the classic four
const EMOTES = [['😂', 'Ha ha!', 'laugh'], ['😎', 'Too easy', 'cool'], ['😡', 'Grr!', 'angry'], ['👋', 'Hi!', 'wave']];
const emotesOf = def => FIGHTER_EMOTES[def.id] || EMOTES;
const emotePitch = def => { let h = 0; for (const ch of def.id) h = (h * 31 + ch.charCodeAt(0)) % 997; return 0.88 + (h % 27) / 100; };

const EMOTE_KEYS = [['Digit1', 'Digit2', 'Digit3', 'Digit4'], ['Digit6', 'Digit7', 'Digit8', 'Digit9']];
const EMOTE_PAD = ['dpU', 'dpR', 'dpD', 'dpL'];
const EMOTE_LIFE = 90;
function doEmote(i, k) {
  if (scr !== 'fight' || !game) return;
  const f = game.fighters[i];
  if (!f || f.dead || f.brain || (f.emoteCool || 0) > 0) return;
  f.emote = { k, t: EMOTE_LIFE }; f.emoteCool = 40; f.squash = 1.18;
  const [, , snd] = emotesOf(f.def)[k];
  (EMOTE_SND[snd] || EMOTE_SND.wave)(emotePitch(f.def));
}
addEventListener('keydown', e => {
  if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  EMOTE_KEYS.forEach((row, i) => { const k = row.indexOf(e.code); if (k >= 0) doEmote(i, k); });
});
{
  const base = step;
  step = function () {
    base();
    if (scr !== 'fight' || !game) return;
    [0, 1].forEach(i => { if (PAD.use[i]) EMOTE_PAD.forEach((b, k) => { if (padEdge(b, i)) doEmote(i, k); }); });
    game.fighters.forEach(f => {
      if (f.emoteCool > 0) f.emoteCool--;
      if (f.emote && --f.emote.t <= 0) f.emote = null;
      if (f.dead) f.emote = null;
    });
  };
}
{
  const base = drawFighter;
  const CAP_FONT = 'bold 11px "Cooper Black", Georgia, serif';
  drawFighter = function (f) {
    base(f);
    if (!f.emote || f.dead) return;
    const [emoji, cap] = emotesOf(f.def)[f.emote.k];
    const t = EMOTE_LIFE - f.emote.t, pop = t < 8 ? 0.4 + t / 8 * 0.75 : t < 12 ? 1.15 - (t - 8) / 4 * 0.15 : 1;
    const fade = Math.min(1, f.emote.t / 12), x = f.x, y = f.y - f.h - 40 + Math.sin(t * 0.15) * 2;
    cx.save(); cx.globalAlpha = fade; cx.translate(x, y); cx.scale(pop, pop);
    cx.font = CAP_FONT;
    const hw = Math.max(26, cx.measureText(cap).width / 2 + 10);
    cx.fillStyle = '#fffaf1'; cx.strokeStyle = '#1d2340'; cx.lineWidth = 3;
    cx.beginPath(); cx.roundRect(-hw, -30, hw * 2, 52, 14); cx.fill(); cx.stroke();
    cx.beginPath(); cx.moveTo(-6, 21); cx.lineTo(0, 31); cx.lineTo(6, 21); cx.closePath(); cx.fill(); cx.stroke();
    cx.fillRect(-7, 18, 14, 5); // hide the line where the tail joins the bubble
    cx.fillStyle = f.def.color || '#1d2340'; cx.fillRect(-hw + 10, 1, hw * 2 - 20, 2); // a stripe in the fighter's colour
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '24px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    cx.fillText(emoji, 0, -13);
    cx.font = CAP_FONT; cx.fillStyle = '#1d2340';
    cx.fillText(cap, 0, 12);
    cx.restore();
  };
}
// the pause screen's Moves panel lists each fighter's own emotes
{
  const base = movesHTML;
  const PAD_DIRS = ['D-pad ↑', 'D-pad →', 'D-pad ↓', 'D-pad ←'];
  movesHTML = function (f) {
    const p = f.idx ? 1 : 0, keys = PAD.use[p] ? PAD_DIRS : EMOTE_KEYS[p].map(c => c.replace('Digit', ''));
    const rows = emotesOf(f.def).map(([e, cap], k) => `<tr><td><kbd>${keys[k]}</kbd></td><td>${e} <b>${cap}</b></td></tr>`).join('');
    return base(f).replace('</table>', `<tr class="grp"><td colspan="2">Emotes</td></tr>${rows}</table>`);
  };
}
