// LANTERN LEAGUE — configuration for the Ember Cup night match.
// One place for every number the game tunes on: pitch, teams, physics,
// match length and the AI's habits. Nothing here is copied from any
// commercial game; the teams, names and numbers are our own.
export const CONFIG = {
  view: { width: 1280, height: 800 },
  // The pitch, in canvas pixels. The scoreboard strip lives above it.
  pitch: { x: 64, y: 104, width: 1152, height: 600 },
  goal: { mouth: 150, depth: 30 },
  matchSeconds: 120,
  ball: { radius: 7, friction: 0.42, maxSpeed: 900, shotPower: 780, passPower: 520 },
  player: {
    radius: 15,
    walkSpeed: 205,
    sprintSpeed: 305,
    staminaDrain: 30,
    staminaRegen: 14,
    tackleRange: 22,
    tackleCooldown: 0.9,
    kickCooldown: 0.35,
  },
  teams: {
    home: {
      name: 'Ember',
      short: 'EMB',
      shirt: '#f59e0b',
      shirtDark: '#b45309',
      shorts: '#1f2937',
      skin: '#f2c89b',
      socks: '#f59e0b',
      attackDir: 1, // attacks the right-hand goal
    },
    away: {
      name: 'Tide',
      short: 'TDE',
      shirt: '#14b8a6',
      shirtDark: '#0f766e',
      shorts: '#f8fafc',
      skin: '#8d5a3b',
      socks: '#14b8a6',
      attackDir: -1, // attacks the left-hand goal
    },
  },
  // 5-a-side formations: [x, y] in pitch fractions, x along the attack axis.
  formation: [
    { role: 'GK', x: 0.04, y: 0.5 },
    { role: 'DF', x: 0.28, y: 0.26 },
    { role: 'DF', x: 0.28, y: 0.74 },
    { role: 'FW', x: 0.58, y: 0.32 },
    { role: 'FW', x: 0.58, y: 0.68 },
  ],
  numbers: [1, 4, 5, 9, 10],
  names: {
    home: ['Asha', 'Bima', 'Citra', 'Dewi', 'Eka'],
    away: ['Fajar', 'Gita', 'Hana', 'Irfan', 'Joko'],
  },
};
