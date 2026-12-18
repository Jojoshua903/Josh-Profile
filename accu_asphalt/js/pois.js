// Points of Interest: hand-placed landmarks with their own look, sound and gameplay.
// world.js builds them and registers each one with world.poi({...}); this file says what a type means.
//
//   icon/color  minimap + phone map
//   amb         ambience levels while you are inside (audio.js beds and events)
//   cool        hiding bonus: how much faster the BOAs give up searching when they can't see you
//   echo        reverb amount (covered, hard surfaces)
//   risk        0-3 pakkans shown on the place card
export const POI_TYPES = {
  station:  { label: 'Centraal Station',  icon: '🚉', color: '#003082', risk: 3, amb: { crowd: .8, announce: 1, bells: 1 }, sub: 'Omroep, haast en camera\'s' },
  cinema:   { label: 'Bioscoop',          icon: '🎬', color: '#b3261e', risk: 2, amb: { crowd: .4, music: .25 }, cool: 1.5, sub: 'Na de film: drukte en verse e-bikes' },
  shops:    { label: 'Winkelpassage',     icon: '🛍️', color: '#c98f2a', risk: 2, amb: { crowd: .55, music: .8 }, cool: 1.4, echo: .25, sub: 'Bochtige passage · etalages' },
  pretpark: { label: 'Pretpark',          icon: '🎡', color: '#d94f8a', risk: 2, amb: { crowd: .8, music: 1 }, cool: 1.3, sub: "Kermis · draaimolen · reuzenrad · botsauto's" },
  club:     { label: 'Stripclub',         icon: '💃', color: '#ff3fa4', risk: 2, amb: { music: 1.3, crowd: .5 }, cool: 1.6, echo: .4, sub: 'Club Flamingo · dag en nacht open · donker en druk' },
  casino:   { label: 'Casino',            icon: '🎰', color: '#d9a400', risk: 2, amb: { music: .7, crowd: .6 }, cool: 1.4, echo: .35, sub: 'De Gouden Gulden · gokkast, roulette, blackjack · 24/7' },
  depot:    { label: 'Centraal Depot',    icon: '🏭', color: '#5a6b7c', risk: 4, amb: { metal: .6, rumble: 1.2, wind: .3 }, sub: "Hekken · camera's · bewaking" },
  bikeshop: { label: 'Fietsenmaker',      icon: '🔧', color: '#2f6c8f', risk: 3, amb: { crowd: .3, music: .4 }, sub: 'Dure e-bikes · alarm en camera' },
  phoneshop: { label: 'Telefoonwinkel',    icon: '📱', color: '#2fb3ff', risk: 2, amb: { crowd: .3, music: .5 }, echo: .25, sub: 'Camera-jammer · relaisbox (keyless auto\'s)' },
  gunshop:  { label: 'Wapenwinkel',       icon: '🔫', color: '#c0392b', risk: 3, amb: { metal: .3 }, sub: 'Messen · pistolen · kogels · geen vragen' },
  hardware: { label: 'Bouwmarkt',         icon: '🔨', color: '#ff6a00', risk: 1, amb: { metal: .4, crowd: .2 }, sub: 'Betonscharen · slijptollen · rugzakken' },
  shoes:    { label: 'Schoenenwinkel',    icon: '👟', color: '#d71920', risk: 1, amb: { crowd: .35, music: .9 }, cool: 1.2, echo: .2, sub: 'We Have Shoes · sneakers, slippers, boots' },
  market:   { label: 'Marktplein',        icon: '🧺', color: '#3c7a4d', risk: 2, amb: { crowd: 1, bells: .5 }, sub: 'Overdag druk · verdwijn in de menigte' },
  park:     { label: 'Park',              icon: '🌳', color: '#4c7a36', risk: 1, amb: { birds: 1, crowd: .15 }, cool: 1.8, sub: 'Bosjes breken het zicht · smalle paadjes' },
  sluis:    { label: 'Oude Sluis',        icon: '🌉', color: '#6a4a40', risk: 1, amb: { water: 1 }, sub: 'Smalle brug · BOA\'s achter elkaar' },
  garage:   { label: 'Fietsenstalling',   icon: '🅿️', color: '#2f4a5c', risk: 2, amb: { crowd: .15 }, cool: 2, echo: .7, sub: 'Halfdonker · pilaren · echo' },
  trucks:   { label: 'Truckparking',      icon: '🚛', color: '#0a3d8f', risk: 0, amb: { rumble: .9, metal: .3, wind: .4 }, cool: 1.6, sub: 'Simon Loos · rijen trailers · verstoppen tussen de wielen' },
  tankstation: { label: 'Tankstation', icon: '⛽', color: '#d4231a', risk: 3, amb: { rumble: .5, crowd: .1 }, sub: 'Tank & Go · 24/7 · G met een wapen bij de kassa = overval' },
  parking:  { label: 'Parkeerplaats',     icon: '🅿️', color: '#1f5fbf', risk: 2, amb: { rumble: .4, crowd: .1 }, sub: "P-Centrum · auto's in en uit · stelen met een relaisbox" },
  gym:      { label: 'Sportschool',       icon: '🏋️', color: '#e3b11c', risk: 1, amb: { music: .6, crowd: .2 }, sub: 'E · trainen · sneller rennen, hoger springen' },
  cafe:     { label: 'Café',              icon: '🎯', color: '#2c6e49', risk: 1, amb: { crowd: .4, music: .4 }, sub: 'E · 301 darten met Ome Joop · met inzet' },
  barber:   { label: 'Kapper',            icon: '💈', color: '#c0392b', risk: 1, amb: { music: .5 }, sub: 'E · nieuw kapsel of baard · minder herkenbaar' },
  boutique: { label: 'Kledingwinkel',     icon: '👕', color: '#7d5ba6', risk: 1, amb: { music: .6, crowd: .2 }, sub: 'E · nieuwe outfit' },
  race:     { label: 'Tijdrit',           icon: '🏁', color: '#ff5a00', risk: 1, amb: {}, sub: 'In een auto · E · checkpoints tegen de klok' },
  house:    { label: 'Huis',              icon: '🏠', color: '#1d3f8f', risk: 0, amb: {}, cool: 1.5, sub: 'E · kopen · slapen en opslaan · garage' },
  maze:     { label: 'Containerdoolhof',  icon: '📦', color: '#a63a3a', risk: 0, amb: { metal: 1, wind: .6 }, cool: 2.2, echo: .15, sub: 'Dode hoeken · afkoelen na een achtervolging' },
};

export function poiAt(world, x, z, y = 0) {
  for (const p of world.pois) if (x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ && !(y > p.maxY)) return p;
  return null;
}
