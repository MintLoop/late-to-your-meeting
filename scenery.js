// Which street you see when. Plain rules, no DOM. Themes are the eight winter looks, places the streets Ben kept.
const Scenery = (() => {
const node = typeof require !== 'undefined', Looks = node ? require('./themes.js') : THEMES, Kept = node ? require('./kept.js') : window.KEPT;
const streets = Kept.places.filter(p => !p.season), seasons = Kept.places.filter(p => p.season).sort((a, b) => a.season - b.season);
const SEASONS_FROM = 8;                                     // the eighth change of scenery in Arcade: corner 24
// Kept streets in an order that belongs to this seed, so every run shows different ones and the same run always looks the same.
const shuffled = seed => {
  const list = [...streets]; let n = (seed >>> 0) || 1;
  for (let i = list.length - 1; i > 0; i--) { n = (Math.imul(n ^ n >>> 15, 0x2c1b3c6d) + 0x9e3779b9) >>> 0; const j = (n ^ n >>> 13) >>> 0; const k = j % (i + 1); [list[i], list[k]] = [list[k], list[i]]; }
  return list;
};
// Arcade: a winter look, then two kept streets, and so on until every street has had a turn. The year moves on in between.
const arcade = (seed = 1) => {
  const winter = [0, 4, 2, 3, 5, 1, 6, 7].map(i => Looks[i]), kept = shuffled(seed), mixed = [];
  for (let i = 0; i < winter.length || i * 2 < kept.length; i++) mixed.push(winter[i % winter.length], ...kept.slice(i * 2, i * 2 + 2));
  return [...mixed.slice(0, SEASONS_FROM), ...seasons, ...mixed.slice(SEASONS_FROM)];
};
// Work Week: the usual look of the day at first. From week 2 some days move to a kept street, and from week 4 a season passes every 2 weeks.
const workday = (week, day, seed = 1) => {
  if (week >= 4 && seasons.length && day % 2 === 0) return seasons[Math.floor((week - 4) / 2) % seasons.length];
  if (week >= 2 && streets.length && (week + day) % 3 === 0) return shuffled(seed)[(week * 5 + day) % streets.length];
  return Looks[day];
};
// An errand names its street: a theme number, or the id of a kept place.
const street = look => typeof look === 'number' ? Looks[look] : Kept.places.find(p => p.id === look) || Looks[0];
return { arcade, workday, street };
})();
if (typeof module !== 'undefined') module.exports = Scenery;
