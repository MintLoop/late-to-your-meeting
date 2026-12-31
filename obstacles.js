// Things in the way in Arcade: five plain ones, plus every model Ben kept (kept.js).
// `line` is shown when you run into it. Boxes are { size, at, color, glow }, in metres, facing the player.
const OBSTACLES = [
  { name: 'Caution Tape', line: 'It is protecting a small puddle.', kind: 'still', boxes: [
    { size: [0.24, 0.05, 0.24], at: [-0.4, 0.03, -0.35], color: '#22222c', glow: false }, { size: [0.15, 0.3, 0.15], at: [-0.4, 0.2, -0.35], color: '#ff6a1f', glow: false }, { size: [0.11, 0.12, 0.11], at: [-0.4, 0.4, -0.35], color: '#f7f7ff', glow: false },
    { size: [0.07, 0.18, 0.07], at: [-0.4, 0.54, -0.35], color: '#ff6a1f', glow: false }, { size: [0.24, 0.05, 0.24], at: [-0.4, 0.03, 0.35], color: '#22222c', glow: false }, { size: [0.15, 0.3, 0.15], at: [-0.4, 0.2, 0.35], color: '#ff6a1f', glow: false },
    { size: [0.11, 0.12, 0.11], at: [-0.4, 0.4, 0.35], color: '#f7f7ff', glow: false }, { size: [0.07, 0.18, 0.07], at: [-0.4, 0.54, 0.35], color: '#ff6a1f', glow: false }, { size: [0.24, 0.05, 0.24], at: [0.4, 0.03, -0.35], color: '#22222c', glow: false },
    { size: [0.15, 0.3, 0.15], at: [0.4, 0.2, -0.35], color: '#ff6a1f', glow: false }, { size: [0.11, 0.12, 0.11], at: [0.4, 0.4, -0.35], color: '#f7f7ff', glow: false }, { size: [0.07, 0.18, 0.07], at: [0.4, 0.54, -0.35], color: '#ff6a1f', glow: false },
    { size: [0.24, 0.05, 0.24], at: [0.4, 0.03, 0.35], color: '#22222c', glow: false }, { size: [0.15, 0.3, 0.15], at: [0.4, 0.2, 0.35], color: '#ff6a1f', glow: false }, { size: [0.11, 0.12, 0.11], at: [0.4, 0.4, 0.35], color: '#f7f7ff', glow: false },
    { size: [0.07, 0.18, 0.07], at: [0.4, 0.54, 0.35], color: '#ff6a1f', glow: false }, { size: [0.74, 0.08, 0.02], at: [0, 0.5, -0.35], color: '#ffd400', glow: false }, { size: [0.07, 0.081, 0.024], at: [-0.2, 0.5, -0.35], color: '#22222c', glow: false },
    { size: [0.07, 0.081, 0.024], at: [0.05, 0.5, -0.35], color: '#22222c', glow: false }, { size: [0.07, 0.081, 0.024], at: [0.27, 0.5, -0.35], color: '#22222c', glow: false }, { size: [0.74, 0.08, 0.02], at: [0, 0.5, 0.35], color: '#ffd400', glow: false },
    { size: [0.07, 0.081, 0.024], at: [-0.2, 0.5, 0.35], color: '#22222c', glow: false }, { size: [0.07, 0.081, 0.024], at: [0.05, 0.5, 0.35], color: '#22222c', glow: false }, { size: [0.07, 0.081, 0.024], at: [0.27, 0.5, 0.35], color: '#22222c', glow: false },
    { size: [0.02, 0.08, 0.64], at: [-0.4, 0.5, 0], color: '#ffd400', glow: false }, { size: [0.02, 0.08, 0.64], at: [0.4, 0.5, 0], color: '#ffd400', glow: false }, { size: [0.5, 0.02, 0.4], at: [0, 0.02, 0], color: '#3a3f58', glow: false } ] },
  { name: 'Parcel Tower', line: 'He could not see you either.', kind: 'crossing', boxes: [
    { size: [0.14, 0.1, 0.28], at: [-0.11, 0.05, 0.03], color: '#22222c', glow: false }, { size: [0.14, 0.1, 0.28], at: [0.11, 0.05, 0.03], color: '#22222c', glow: false },
    { size: [0.15, 0.7, 0.18], at: [-0.11, 0.45, 0], color: '#3a4468', glow: false }, { size: [0.15, 0.7, 0.18], at: [0.11, 0.45, 0], color: '#3a4468', glow: false },
    { size: [0.46, 0.62, 0.28], at: [0, 1.1, 0], color: '#2f8a5a', glow: false }, { size: [0.24, 0.26, 0.24], at: [0, 1.54, -0.02], color: '#e8b98f', glow: false }, { size: [0.28, 0.1, 0.3], at: [0, 1.7, 0], color: '#2f8a5a', glow: false },
    { size: [0.5, 0.3, 0.36], at: [0, 1.02, 0.34], color: '#c8965a', glow: false }, { size: [0.42, 0.26, 0.32], at: [0.03, 1.3, 0.34], color: '#b07c44', glow: false }, { size: [0.34, 0.24, 0.28], at: [-0.03, 1.55, 0.34], color: '#d8a868', glow: false } ] },
  { name: 'Runaway Chair', line: 'It left the meeting early.', kind: 'sliding', boxes: [
    { size: [0.56, 0.06, 0.1], at: [0, 0.08, 0], color: '#22222c', glow: false }, { size: [0.1, 0.06, 0.56], at: [0, 0.08, 0], color: '#22222c', glow: false }, { size: [0.08, 0.4, 0.08], at: [0, 0.3, 0], color: '#8b8fa6', glow: false },
    { size: [0.56, 0.12, 0.54], at: [0, 0.55, 0], color: '#d8502a', glow: false }, { size: [0.54, 0.62, 0.1], at: [0, 0.98, -0.24], color: '#d8502a', glow: false }, { size: [0.06, 0.2, 0.36], at: [-0.29, 0.72, 0], color: '#22222c', glow: false }, { size: [0.06, 0.2, 0.36], at: [0.29, 0.72, 0], color: '#22222c', glow: false } ] },
  { name: 'Tourist', line: 'One more. The tower was blinking.', kind: 'stopping', boxes: [
    { size: [0.15, 0.12, 0.28], at: [-0.12, 0.06, 0], color: '#8a5a34', glow: false }, { size: [0.15, 0.12, 0.28], at: [0.12, 0.06, 0], color: '#8a5a34', glow: false }, { size: [0.16, 0.66, 0.18], at: [-0.12, 0.45, 0], color: '#5a6a8a', glow: false }, { size: [0.16, 0.66, 0.18], at: [0.12, 0.45, 0], color: '#5a6a8a', glow: false },
    { size: [0.52, 0.66, 0.3], at: [0, 1.1, 0], color: '#f0b030', glow: false }, { size: [0.4, 0.5, 0.22], at: [0, 1.12, 0.25], color: '#c03a5a', glow: false }, { size: [0.24, 0.26, 0.24], at: [0, 1.56, 0], color: '#e8b98f', glow: false }, { size: [0.29, 0.14, 0.29], at: [0, 1.73, 0], color: '#f4f4fa', glow: false }, { size: [0.1, 0.1, 0.1], at: [0, 1.84, 0], color: '#c03a5a', glow: false },
    { size: [0.1, 0.1, 0.4], at: [0.24, 1.5, -0.2], color: '#f0b030', glow: false }, { size: [0.2, 0.13, 0.04], at: [0.2, 1.66, -0.4], color: '#dff4ff', glow: true } ] },
  { name: 'Road Works', line: 'Finished by March. It is always March.', kind: 'works', boxes: [
    { size: [1.8, 0.2, 0.06], at: [0, 0.85, 0.2], color: '#ffc23a', glow: false }, { size: [1.8, 0.2, 0.06], at: [0, 0.5, 0.2], color: '#ffc23a', glow: false }, { size: [0.22, 0.21, 0.07], at: [-0.55, 0.85, 0.2], color: '#22222c', glow: false }, { size: [0.22, 0.21, 0.07], at: [0, 0.85, 0.2], color: '#22222c', glow: false }, { size: [0.22, 0.21, 0.07], at: [0.55, 0.85, 0.2], color: '#22222c', glow: false },
    { size: [0.08, 1, 0.3], at: [-0.8, 0.5, 0.2], color: '#e8eef8', glow: false }, { size: [0.08, 1, 0.3], at: [0.8, 0.5, 0.2], color: '#e8eef8', glow: false }, { size: [0.16, 0.16, 0.16], at: [-0.8, 1.08, 0.2], color: '#ff5a2a', glow: true }, { size: [0.16, 0.16, 0.16], at: [0.8, 1.08, 0.2], color: '#ff5a2a', glow: true },
    { size: [1.4, 0.35, 0.9], at: [0, 0.18, -0.5], color: '#6a5a50', glow: false }, { size: [0.4, 0.5, 0.26], at: [0.2, 0.95, -0.7], color: '#3a68b0', glow: false }, { size: [0.22, 0.24, 0.22], at: [0.2, 1.32, -0.7], color: '#e8b98f', glow: false }, { size: [0.32, 0.12, 0.34], at: [0.2, 1.48, -0.7], color: '#fff2a0', glow: false } ] },
  ...(typeof require !== 'undefined' ? require('./kept.js') : window.KEPT).obstacles,
];
if (typeof window !== 'undefined') window.OBSTACLES = OBSTACLES;
if (typeof module !== 'undefined') module.exports = OBSTACLES;
