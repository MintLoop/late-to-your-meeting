// Street pieces for Arcade: 10 m of sidewalk each, joined into streets. Distances are from the start of the piece.
// tier 1 is easy, 4 is brutal. Ice is [start, end, slush side]. `vending` is a machine you can buy coffee from.
const PIECES = [
  { name: 'Clear Run', tier: 1, ice: [] },
  { name: 'One Patch', tier: 1, ice: [[4, 5.5, 'right']] },
  { name: 'Coffee Stop', tier: 1, ice: [], vending: 5 },
  { name: 'Late Patch', tier: 2, ice: [[6, 8, 'left']] },
  { name: 'Early Patch', tier: 2, ice: [[2, 4.5, 'right']] },
  { name: 'Coffee Trap', tier: 2, ice: [[6.5, 8.5, 'left']], vending: 4 },
  { name: 'Long Slide', tier: 3, ice: [[3.5, 7, 'left']] },
  { name: 'Two Step', tier: 3, ice: [[1.5, 3, 'right'], [7, 8.5, 'left']] },
  { name: 'The Rink', tier: 4, ice: [[2.5, 7.5, 'right']] },
  { name: 'Zigzag', tier: 4, ice: [[1, 3.5, 'left'], [6, 8.5, 'right']] },
];
if (typeof window !== 'undefined') window.PIECES = PIECES;
if (typeof module !== 'undefined') module.exports = PIECES;
