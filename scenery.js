// Which street you see when. Plain rules, no DOM. Themes are the eight winter looks, places the streets Ben kept.
const Scenery = (() => {
const node = typeof require !== 'undefined', Looks = node ? require('./themes.js') : THEMES, Kept = node ? require('./kept.js') : window.KEPT;
const streets = Kept.places.filter(p => !p.season), seasons = Kept.places.filter(p => p.season).sort((a, b) => a.season - b.season);
const SEASONS_FROM = 8;                                     // the eighth change of scenery in Arcade: corner 24
// Arcade: winter looks and kept streets in turn, then the year moves on, and round again.
const arcade = () => {
  const winter = [0, 4, 2, 3, 5, 1, 6, 7].map(i => Looks[i]), mixed = [];
  winter.forEach((look, i) => { mixed.push(look); if (streets[i]) mixed.push(streets[i]); });
  return [...mixed.slice(0, SEASONS_FROM), ...seasons, ...mixed.slice(SEASONS_FROM)];
};
// Work Week: the usual look of the day at first. From week 2 some days move to a kept street, and from week 4 a season passes every 2 weeks.
const workday = (week, day) => {
  if (week >= 4 && seasons.length && day % 2 === 0) return seasons[Math.floor((week - 4) / 2) % seasons.length];
  if (week >= 2 && streets.length && (week + day) % 3 === 0) return streets[(week * 5 + day) % streets.length];
  return Looks[day];
};
// An errand names its street: a theme number, or the id of a kept place.
const street = look => typeof look === 'number' ? Looks[look] : Kept.places.find(p => p.id === look) || Looks[0];
return { arcade, workday, street };
})();
if (typeof module !== 'undefined') module.exports = Scenery;
