// Classic mode routes, easiest first.
const ROUTES = [
  { name: 'Cold Start', par: 7.9, door: 24, side: -1, ice: [[6, 7.5, 'right']], vending: 12, theme: 0 },
  { name: 'Second Coffee', par: 8.1, door: 26, side: -1, ice: [[8, 9, 'left']], theme: 1 },
  { name: 'Thin Ice', par: 7.6, door: 25, side: 1, ice: [[9, 10, 'right']], theme: 2 },
  { name: 'Frostbite', par: 10.1, door: 28, side: 1, ice: [[8, 9.5, 'left'], [16, 17, 'right']], vending: 20, theme: 3 },
  { name: 'Iced Over', par: 12.9, door: 32, side: 1, ice: [[9.5, 11, 'left'], [19, 20, 'right'], [27, 28.5, 'left']], theme: 4 },
  { name: 'Deadline', par: 10.2, door: 28, side: -1, ice: [[12, 13, 'right'], [21, 22, 'left']], vending: 17, theme: 5 },
  { name: 'Black Ice', par: 10.6, door: 29, side: 1, ice: [[9, 10.5, 'left'], [18, 19.5, 'right']], theme: 6 },
  { name: 'Boss Text', par: 9.5, door: 27, side: -1, ice: [[10, 11, 'right'], [19, 20, 'left']], vending: 15, theme: 7 },
  { name: 'White Knuckles', par: 9.9, door: 30, side: 1, ice: [[11, 12, 'left'], [22, 23, 'right']], theme: 0 },
  { name: 'Early Winter', par: 9.6, door: 27, side: 1, ice: [[13, 14, 'right'], [23, 24, 'left']], theme: 1 },
  { name: 'Slip Hazard', par: 10.2, door: 29, side: -1, ice: [[10, 11.5, 'right'], [20, 21, 'left']], vending: 15, theme: 2 },
  { name: 'Crunch Time', par: 11.6, door: 30, side: 1, ice: [[9, 10, 'left'], [17, 18, 'right'], [24, 25, 'left']], theme: 3 },
  { name: 'Mind the Gap', par: 11.7, door: 31, side: -1, ice: [[9, 10, 'right'], [18, 19, 'left'], [26, 27, 'right']], vending: 14, theme: 4 },
  { name: 'Overtime', par: 11.1, door: 30, side: 1, ice: [[10, 11, 'left'], [20, 21, 'right'], [28.5, 30, 'left']], theme: 5 },
  { name: 'Last Train', par: 11.4, door: 32, side: -1, ice: [[12, 13, 'right'], [22, 23, 'left'], [30, 31.5, 'right']], theme: 6 },
  { name: 'Home Straight', par: 11.4, door: 31, side: 1, ice: [[11, 12, 'left'], [21, 22.5, 'right'], [29, 30.5, 'left']], theme: 7 },
];
if (typeof module !== 'undefined') module.exports = ROUTES;
