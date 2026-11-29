// ===== Every fighter's own victory celebration =====
// in: entrance · loop: victory pose · hit: [frame, attack pose] during the entrance · beat: [every n frames, attack pose] after it
// rain: what falls from the sky · fx: extra effect · snd: sound when the banner lands · quote: their victory line
const VICTORY = {
  nono: { in: 'slideIn', loop: 'flex', hit: [[40, 'spc']], beat: [90, 'up'], rain: ['👑', '❄️'], fx: 'trophy', snd: 'honk', quote: 'The MPC has a leader for a reason.' },
  minnie: { in: 'spinIn', loop: 'sway', hit: [[50, 'fwd']], beat: [80, 'spc'], rain: ['🎀', '🧀', '💖'], fx: 'spot', snd: 'giggle', quote: 'Say cheese, darling. For the winner photo!' },
  gale: { in: 'dropIn', loop: 'hop', hit: [[30, 'side'], [55, 'up']], beat: [70, 'fwd'], rain: ['🎁', '🎄', '❄️'], fx: 'fireworks', snd: 'jingle', quote: 'GG! Respawning your dignity in 3… 2… 1…' },
  owen: { in: 'rollIn', loop: 'bob', hit: [[45, 'spc']], beat: [100, 'up'], rain: ['🌈', '🔴', '🟡', '🔵'], fx: 'rings', snd: 'whistle', quote: 'Round is the strongest shape. Science.' },
  seahorse: { in: 'riseUp', loop: 'float', hit: [[50, 'spc']], beat: [60, 'fwd'], rain: ['🫧', '🎵', '🎶'], fx: 'water', snd: 'bass', quote: 'That was the drop. You felt it.' },
  mickey: { in: 'slideIn', loop: 'kick', hit: [[38, 'side'], [60, 'side']], beat: [50, 'side'], rain: ['🧀', '🎩'], fx: 'spot', snd: 'squeak', quote: 'Ha-ha! Kicked first. Cheese is on me, pal!' },
  sheppard: { in: 'poofIn', loop: 'stand', hit: [[30, 'spc'], [70, 'side']], beat: [110, 'spc'], rain: ['🍃', '☁️'], fx: 'smoke', snd: 'poof', quote: '…'  },
  travelpen: { in: 'dropIn', loop: 'snooze', hit: [], beat: [0], rain: ['✈️', '🧳', '💤'], fx: 'zzz', snd: 'snore', quote: 'Wake me up at the next stop. Zzz…' },
  cocodun: { in: 'wobbleIn', loop: 'hop', hit: [[45, 'spc']], beat: [55, 'fwd'], rain: ['🥥', '🌴', '🪶'], fx: 'palm', snd: 'cluck', quote: 'Bawk! Nobody cracks this coconut!' },
  bagheera: { in: 'zipIn', loop: 'tilt', hit: [[24, 'side']], beat: [130, 'fwd'], rain: ['🍃', '🌿'], fx: 'aura', snd: 'growl', quote: 'Small paws, big win. Now... nap time.' },
  griella: { in: 'dropIn', loop: 'sway', hit: [[50, 'up']], beat: [100, 'fwd'], rain: ['🌙', '⭐', '🥛'], fx: 'moon', snd: 'moo', quote: '*wink* Over the moon about that one.' },
  holliedee: { in: 'rollIn', loop: 'flex', hit: [[48, 'spc']], beat: [90, 'side'], rain: ['🏁', '🏆'], fx: 'shockwave', snd: 'engine', quote: 'Mom wins. Now everyone tidy up the stage.' },
  owa: { in: 'flipIn', loop: 'bigHop', hit: [[50, 'spc']], beat: [70, 'up'], rain: ['🍌', '🍌', '🌴'], fx: 'vines', snd: 'ooh', quote: 'Ooh ooh! The banana plan worked!' },
  waddles: { in: 'slideIn', loop: 'bob', hit: [[45, 'fwd']], beat: [120, 'spc'], rain: ['☕', '🐟'], fx: 'steam', snd: 'slurp', quote: 'Victory, and the coffee is still hot. Good day.' },
  pato: { in: 'dropIn', loop: 'hop', hit: [[30, 'down'], [50, 'spc']], beat: [80, 'down'], rain: ['💦', '🤿', '🐠'], fx: 'water', snd: 'splash', quote: 'Goggles off. Mission complete.' },
  verano: { in: 'riseUp', loop: 'float', hit: [[50, 'spc']], beat: [0], rain: ['☀️', '🏖️', '🍹'], fx: 'aura', snd: 'boing', quote: 'Winning is better on holiday. Sunscreen, anyone?' },
  rosa: { in: 'spinIn', loop: 'spin', hit: [[50, 'spc']], beat: [0], rain: ['💖', '🌸', '💅'], fx: 'spot', snd: 'giggle', quote: 'Pink wins. Pink always wins.' },
  platana: { in: 'slideIn', loop: 'moonwalk', hit: [[40, 'up']], beat: [90, 'fwd'], rain: ['💃', '✨', '🍌'], fx: 'flashes', snd: 'sparkle', quote: 'The runway was the battlefield. I served.' },
  mi: { in: 'dropIn', loop: 'tilt', hit: [[40, 'spc']], beat: [80, 'spc'], rain: ['🍉', '🕶️'], fx: 'aura', snd: 'cool', quote: 'Too cool. Extra juicy. Seed you later.' },
  peanut: { in: 'rollIn', loop: 'hop', hit: [[50, 'fwd']], beat: [45, 'fwd'], rain: ['🥜', '⭐'], fx: 'sparkle', snd: 'giggle', quote: 'Hee hee! Not bad for a nut, right?' },
  ebidun: { in: 'flipIn', loop: 'spin', hit: [[50, 'spc']], beat: [0], rain: ['🍤', '🦐'], fx: 'rings', snd: 'cluck', quote: 'Shrimply the best. Crispy and undefeated!' },
  sambammerham: { in: 'dropIn', loop: 'bob', hit: [[35, 'spc'], [60, 'fwd']], beat: [75, 'spc'], rain: ['🍅', '🥬', '🍞', '🧀'], fx: 'sandwich', snd: 'chomp', quote: 'Stacked, toasted and served. Order up!' },
  pumpkindun: { in: 'riseUp', loop: 'wobble', hit: [[50, 'spc']], beat: [90, 'up'], rain: ['🎃', '🍂', '🦇'], fx: 'lightning', snd: 'honk', quote: 'BOO! Did I scare you? I scared you.' },
  pisangdun: { in: 'wobbleIn', loop: 'sway', hit: [[45, 'side']], beat: [85, 'spc'], rain: ['🍌', '🌞'], fx: 'aura', snd: 'ooh', quote: 'Slip up? Not today. Selamat!' },
  happyping: { in: 'slideIn', loop: 'hop', hit: [[40, 'spc'], [70, 'fwd']], beat: [60, 'spc'], rain: ['🪅', '🌮', '🎉', '🎶'], fx: 'fireworks', snd: 'jingle', quote: '¡Fiesta! Chabwick, bring the tacos!' },
  xping: { in: 'dropIn', loop: 'bob', hit: [[40, 'spc']], beat: [80, 'up'], rain: ['🎅', '🍬', '❄️', '🎁'], fx: 'fireworks', snd: 'jingle', quote: 'Ho ho ho! You are on the naughty list now.' },
  brocodun: { in: 'riseUp', loop: 'flex', hit: [[48, 'up']], beat: [70, 'up'], rain: ['🥦', '🌱', '💪'], fx: 'shockwave', snd: 'chomp', quote: 'Eat your greens. This is what happens if you don\'t.' },
  trexie: { in: 'dropIn', loop: 'shake', hit: [[34, 'spc']], beat: [80, 'spc'], rain: ['🦴', '🌋', '🦖'], fx: 'shockwave', snd: 'roar', quote: 'RAWR! Extinct? Not even close.', heavy: true },
  plattetys: { in: 'wobbleIn', loop: 'wobble', hit: [[50, 'spc']], beat: [100, 'up'], rain: ['🧸', '🦉', '🐓', '🦓'], fx: 'hearts', snd: 'cluck', quote: 'Four plushies, one tower, zero losses. Collect us all!' },
  heyman: { in: 'beamIn', loop: 'float', hit: [[60, 'spc']], beat: [90, 'spc'], rain: ['🛸', '⭐', '👽'], fx: 'beam', snd: 'boing', quote: 'Hey man! Came in peace. Left with the win.' },
  artis: { in: 'stretchIn', loop: 'stretch', hit: [[40, 'up']], beat: [80, 'side'], rain: ['🎤', '👏', '✨'], fx: 'spot', snd: 'jingle', quote: 'Thank you, thank you! We will be right back after this victory.' },
  cptdodo: { in: 'flipIn', loop: 'tilt', hit: [[45, 'up']], beat: [110, 'spc'], rain: ['🦸', '🥚', '⭐'], fx: 'aura', snd: 'jingle', quote: 'Never fear! Cpt. Dodo is here. On foot. As always.' },
  simo: { in: 'zipIn', loop: 'hop', hit: [[20, 'side'], [36, 'side']], beat: [40, 'fwd'], rain: ['🧀', '🧀', '🧀'], fx: 'afterimage', snd: 'squeak', quote: 'Squeak! Too quick. The cheese is mine.' },
  hope: { in: 'flipIn', loop: 'bow', hit: [[42, 'side'], [56, 'up']], beat: [0], rain: ['🌸', '🌸'], fx: 'risingSun', snd: 'drum', quote: 'Hope for Japan! Kung-Fu is about balance... and winning.' },
  pongo: { in: 'slideIn', loop: 'kick', hit: [[40, 'spc']], beat: [40, 'side'], rain: ['⚽', '🏆', '🏅'], fx: 'ball', snd: 'whistle', quote: 'GOAL! And that is why I never skip leg day.' },
  celeste: { in: 'riseUp', loop: 'float', hit: [[50, 'spc']], beat: [90, 'up'], rain: ['⭐', '🌙', '🪐', '☄️'], fx: 'constellation', snd: 'sparkle', quote: 'The stars said I would win tonight. The stars are never wrong.' },
  fonjum: { in: 'slideIn', loop: 'hop', hit: [[40, 'spc']], beat: [60, 'side'], rain: ['🎸', '🎤', '🎶', '🎵'], fx: 'spot', snd: 'jingle', quote: 'Thank you, MPC! You have been a wonderful crowd. One more song?' },
  leon: { in: 'poofIn', loop: 'sway', hit: [[30, 'spc']], beat: [90, 'side'], rain: ['🦎', '🌈', '🍃'], fx: 'aura', snd: 'slurp', quote: 'You never saw me coming. That was the whole plan.' },
  slalie: { in: 'dropIn', loop: 'bob', hit: [[40, 'side']], beat: [80, 'up'], rain: ['💡', '🧠', '⭐'], fx: 'sparkle', snd: 'boing', quote: 'Big head, big brain, big win. Simple maths.' },
  ben: { in: 'dropIn', loop: 'flex', hit: [[40, 'side']], beat: [80, 'spc'], rain: ['🥧', '🥖', '🍮', '🍝'], fx: 'sandwich', snd: 'chomp', quote: 'Dinner is served. And so are you.' },
  koeguy: { in: 'dropIn', loop: 'flex', hit: [[40, 'spc']], beat: [90, 'side'], rain: ['🐄', '🔦', '🥛'], fx: 'flashes', snd: 'moo', heavy: true, quote: 'The MPC is finished! Koefort rules Maastricht now. MOOOO!' }
};
// a fallback for any fighter added later
const VICTORY_DEFAULT = { in: 'dropIn', loop: 'hop', hit: [[40, 'up']], beat: [80, 'fwd'], rain: ['⭐', '🎉'], fx: 'fireworks', snd: 'sparkle', quote: 'Too easy!' };
const victoryOf = d => VICTORY[d.id] || VICTORY_DEFAULT;
