// BANNERCLASH data: four fighters with genuinely different bodies, speeds,
// reaches and specials, and three arenas. Moves are data rows: startup,
// active and recovery in seconds; range in world pixels from the fighter's
// centre to the tip of the strike; damage on a clean hit.

export const ARENA = { w: 1280, h: 720, floor: 618, minX: 70, maxX: 1210 };

export const FIGHTERS = [
  {
    id: 'rook', name: 'ROOK', role: 'ARMORED KNIGHT', weapon: 'longsword',
    hp: 112, speed: 235, jumpVel: 800, width: 46, height: 118,
    colors: { main: '#AFC8E0', trim: '#E8B6C0', skin: '#d9a066', dark: '#5B7DA3' },
    head: 'helm',
    moves: {
      light: { name: 'Oath Slash', dmg: 6, range: 98, startup: 0.10, active: 0.09, recover: 0.20, push: 130, meter: 7 },
      heavy: { name: 'Cleave of the Gate', dmg: 12, range: 108, startup: 0.24, active: 0.11, recover: 0.34, push: 260, meter: 11 },
      special: { name: 'Shield Charge', kind: 'dash', dmg: 11, range: 64, startup: 0.08, active: 0.30, recover: 0.30, push: 340, cost: 50, dashSpeed: 780 },
    },
    blurb: 'Slow, iron-hard, and the longest blade in the arena. Wins by owning the mid-range.',
  },
  {
    id: 'vale', name: 'VALE', role: 'DUELIST ROGUE', weapon: 'twin daggers',
    hp: 90, speed: 330, jumpVel: 880, width: 40, height: 110,
    colors: { main: '#E8B6C0', trim: '#343B4A', skin: '#e8b088', dark: '#B97F8E' },
    head: 'hood',
    moves: {
      light: { name: 'Needle Jab', dmg: 4, range: 64, startup: 0.06, active: 0.07, recover: 0.13, push: 80, meter: 6 },
      heavy: { name: 'Cross Cut', dmg: 9, range: 74, startup: 0.17, active: 0.09, recover: 0.26, push: 170, meter: 10 },
      special: { name: 'Knife Throw', kind: 'projectile', dmg: 9, range: 900, startup: 0.14, active: 0.05, recover: 0.28, push: 120, cost: 50, projSpeed: 760, projR: 9 },
    },
    blurb: 'The fastest feet and hands here. Wins by darting inside longer weapons and never stopping.',
  },
  {
    id: 'bramm', name: 'BRAMM', role: 'PIT BRAWLER', weapon: 'iron maul',
    hp: 132, speed: 195, jumpVel: 740, width: 54, height: 122,
    colors: { main: '#EBC3B5', trim: '#343B4A', skin: '#c98a5a', dark: '#A97E6B' },
    head: 'bare',
    moves: {
      light: { name: 'Hook', dmg: 7, range: 60, startup: 0.09, active: 0.08, recover: 0.19, push: 150, meter: 7 },
      heavy: { name: 'Pit Slam', dmg: 15, range: 70, startup: 0.27, active: 0.11, recover: 0.38, push: 330, meter: 12 },
      special: { name: 'Shockwave', kind: 'wave', dmg: 12, range: 700, startup: 0.22, active: 0.05, recover: 0.34, push: 300, cost: 50, projSpeed: 430, projR: 20 },
    },
    blurb: 'Shortest reach, heaviest hands. One clean Pit Slam turns a round around.',
  },
  {
    id: 'solenne', name: 'SOLENNE', role: 'STORM ADEPT', weapon: 'storm staff',
    hp: 86, speed: 285, jumpVel: 840, width: 42, height: 114,
    colors: { main: '#C8B8E3', trim: '#E8B6C0', skin: '#eec39a', dark: '#8A76B8' },
    head: 'hair',
    moves: {
      light: { name: 'Staff Poke', dmg: 5, range: 86, startup: 0.08, active: 0.08, recover: 0.16, push: 100, meter: 7 },
      heavy: { name: 'Arc Swing', dmg: 10, range: 96, startup: 0.20, active: 0.10, recover: 0.30, push: 210, meter: 10 },
      special: { name: 'Storm Bolt', kind: 'projectile', dmg: 11, range: 1000, startup: 0.16, active: 0.05, recover: 0.30, push: 160, cost: 50, projSpeed: 900, projR: 11 },
    },
    blurb: 'A staff that out-ranges fists and a bolt that out-ranges everything. Fragile up close.',
  },
];

export const STAGES = [
  { id: 'courtyard', name: 'Vale Courtyard', sky: ['#f2b879', '#e88ca0', '#7a5a8e'], far: '#6b4a72', mid: '#4c3554', ground: '#5d4a3a', groundTop: '#7a6248', mood: 'dusk' },
  { id: 'rooftop', name: 'Storm Rooftop', sky: ['#46536B', '#343B4A', '#252B45'], far: '#1E2431', mid: '#171C26', ground: '#232936', groundTop: '#3D4657', mood: 'rain' },
  { id: 'foundry', name: 'Iron Foundry', sky: ['#4A3542', '#343B4A', '#241E26'], far: '#2A2129', mid: '#1B161D', ground: '#2B2126', groundTop: '#6B4A42', mood: 'foundry' },
];

export const CONTROLS_TEXT = {
  p1: 'P1 — A/D move · W jump · S block · F light · G heavy · H special',
  p2: 'P2 — ←/→ move · ↑ jump · ↓ block · K light · L heavy · O special',
};
