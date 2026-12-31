// Errands: short trips against the clock, with medals. Distances in metres, times in seconds.
//   to        where it ends: bus, tour, station, office, mart, cafe, home, restaurant or karaoke
//   look      which street: a number is a theme from themes.js, a word is a place Ben kept (falls back to theme 0)
//   routes    one version, or two called A and B. Half the players get each, and votes are counted apart
//   legs      streets joined by corners. The last one ends at the door. side: -1 left, 1 right
//             ice [start, end, slush side], obstacles [kind, metres, lane], where lane is -1, 0 or 1 (for crossing: the way it walks)
//   medals    gold, silver, bronze. Measured by tools/medals.js, not chosen by hand
const ERRANDS = [
  { id: 'first-bus', name: 'The First Bus', from: 'Home', to: 'bus', look: 0, line: 'The driver saw you. The driver sees everyone.',
    routes: {
      A: { medals: [8.7, 9.6, 11.8], style: 'dash', legs: [{ door: 30, side: -1, ice: [[11, 12.5, 'right']] }] },
      B: { medals: [10.4, 12.4, 15.2], style: 'winding', legs: [{ door: 18, side: 1, ice: [] }, { door: 20, side: -1, ice: [[8, 9.5, 'right']] }] } } },
  { id: 'gate-to-desk', name: 'Gate to Desk', from: 'Station', to: 'office', look: 1, line: 'Badge in. Breathe out.',
    routes: { A: { medals: [11.6, 12.8, 15.7], style: 'dash', legs: [{ door: 34, side: 1, ice: [[8, 10, 'left'], [20, 22, 'right']] }] } } },
  { id: 'chiki-run', name: 'Chiki Run', from: 'FriendlyMart', to: 'office', look: 2, line: 'The chicken arrived warm. So did you.',
    routes: {
      A: { medals: [12.4, 13.7, 16.8], style: 'dash', legs: [{ door: 38, side: -1, ice: [[9, 11, 'right'], [26, 28, 'left']], obstacles: [['still', 18, 0]] }] },
      B: { medals: [13.4, 15.2, 18.6], style: 'winding', legs: [{ door: 18, side: -1, ice: [] }, { door: 18, side: -1, ice: [[7, 8.5, 'right']] }, { door: 16, side: 1, ice: [] }] } } },
  { id: 'last-train', name: 'Last Train Home', from: 'Office', to: 'station', look: 5, line: 'Mind the gap between work and life.',
    routes: { A: { medals: [16.7, 18.7, 22.9], style: 'winding', legs: [{ door: 24, side: 1, ice: [[8, 9.5, 'left']] }, { door: 30, side: 1, ice: [[9, 11, 'right'], [27.5, 29.5, 'left']] }] } } },
  { id: 'follow-the-flag', name: 'Follow the Flag', from: 'FriendlyMart', to: 'tour', look: 0, line: 'The guide counted twice. You were the difference.',
    routes: {
      A: { medals: [12, 13.2, 16.2], style: 'dash', legs: [{ door: 42, side: 1, ice: [[10, 12, 'left']], obstacles: [['stopping', 20, 0], ['still', 33, 1]] }] },
      B: { medals: [16.3, 18, 22], style: 'winding', legs: [{ door: 26, side: -1, ice: [[8, 10, 'right']] }, { door: 30, side: 1, ice: [], obstacles: [['stopping', 10, 0]] }] } } },
  { id: 'coffee-for-six', name: 'Coffee for Six', from: 'Office', to: 'cafe', look: 4, line: 'Six orders. You remember four.',
    routes: { A: { medals: [18.2, 22, 26.9], style: 'winding', legs: [{ door: 22, side: 1, ice: [[8, 10, 'right']] }, { door: 22, side: -1, ice: [[8, 10, 'left']] }, { door: 20, side: 1, ice: [] }] } } },
  { id: 'airport-bus', name: 'Airport Bus', from: 'Hotel', to: 'bus', look: 3, line: 'Next bus in fifty minutes. This one is yours.',
    routes: { A: { medals: [14.3, 15.8, 19.3], style: 'dash', legs: [{ door: 46, side: -1, ice: [[8, 10, 'right'], [33, 35, 'left']], vending: 14, obstacles: [['crossing', 22, 1]] }] } } },
  { id: 'team-dinner', name: 'Team Dinner', from: 'Office', to: 'restaurant', look: 5, line: 'They ordered for you. It is mostly squid.',
    routes: {
      A: { medals: [14, 15.5, 19], style: 'dash', legs: [{ door: 44, side: 1, ice: [[9, 11.5, 'left'], [28, 30.5, 'right']], obstacles: [['sliding', 21, -1]] }] },
      B: { medals: [19.6, 21.6, 26.4], style: 'winding', legs: [{ door: 24, side: -1, ice: [[8, 10, 'left']] }, { door: 26, side: 1, ice: [[14, 16, 'right']] }, { door: 18, side: 1, ice: [] }] } } },
  { id: 'night-works', name: 'Night Works', from: 'Station', to: 'home', look: 7, line: 'Home. The kettle is already judging you.',
    routes: { A: { medals: [18.5, 21.5, 26.3], style: 'winding', legs: [{ door: 34, side: -1, ice: [[8, 10, 'right']], obstacles: [['works', 22, 1]] }, { door: 32, side: -1, ice: [[9, 11, 'left']], obstacles: [['works', 21, -1]] }] } } },
  { id: 'second-party', name: 'The Second Party', from: 'Restaurant', to: 'karaoke', look: 6, line: 'Your song is next. Nobody asked you.',
    routes: { A: { medals: [28.7, 31.9, 39], style: 'winding', legs: [{ door: 28, side: 1, ice: [[8, 11, 'left']] }, { door: 34, side: 1, ice: [[8, 9.5, 'right'], [22, 24, 'left']], obstacles: [['crossing', 16, -1]] }, { door: 30, side: -1, ice: [[9, 11, 'right'], [27.5, 29.5, 'left']] }] } } },
  ...(typeof require !== 'undefined' ? require('./kept.js') : window.KEPT).errands,
];
if (typeof window !== 'undefined') window.ERRANDS = ERRANDS;
if (typeof module !== 'undefined') module.exports = ERRANDS;
