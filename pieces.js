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
  { name: 'Soft Landing', tier: 1, ice: [[3, 4, 'right']] },
  { name: 'First Frost', tier: 1, ice: [[6.5, 7.5, 'left']] },
  { name: 'Short Slush', tier: 1, ice: [[7, 8, 'right']] },
  { name: 'Machine Stop', tier: 1, ice: [[5, 6, 'left']], vending: 2 },
  { name: 'Pick A Side', tier: 2, ice: [[4, 6, 'left']] },
  { name: 'Two Shorts', tier: 3, ice: [[2.5, 3.5, 'right'], [6, 7, 'left']] },
  { name: 'Coffee Rush', tier: 2, ice: [[3, 5, 'right']], vending: 7 },
  { name: 'Last Mile', tier: 2, ice: [[6.5, 9, 'left']] },
  { name: 'Frozen Gate', tier: 3, ice: [[4.5, 5.5, 'left'], [7.5, 8.5, 'right']] },
  { name: 'Cold Stretch', tier: 3, ice: [[2, 6, 'left']] },
  { name: 'Tap And Go', tier: 4, ice: [[1.5, 3.5, 'right'], [6, 8, 'right']] },
  { name: 'Steady Rhythm', tier: 3, ice: [[3, 4.5, 'right'], [6.5, 8, 'left']] },
  { name: 'Late Brake', tier: 3, ice: [[5, 8.5, 'left']] },
  { name: 'Cold Shoulder', tier: 4, ice: [[1, 3, 'left'], [5.5, 7.5, 'left']] },
  { name: 'Black Ice', tier: 4, ice: [[3, 8, 'left']] },
  { name: 'No Warm Up', tier: 4, ice: [[0.5, 3, 'right'], [5, 7.5, 'left']] },
  { name: 'The Gauntlet', tier: 4, ice: [[1.5, 3, 'right'], [4.5, 6, 'left'], [7.5, 9, 'right']] },
  { name: 'Slip Street', tier: 4, ice: [[2, 7, 'right']] },
];
if (typeof window !== 'undefined') window.PIECES = PIECES;
if (typeof module !== 'undefined') module.exports = PIECES;