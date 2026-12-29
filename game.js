// Anemo — 2D Sunken Pirate Ship Tutorial Stage

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const anemoCanvas = document.getElementById('anemoGauge');
const anemoCtx = anemoCanvas.getContext('2d');

const speedValEl = document.getElementById('wind-speed-val');
const dirValEl = document.getElementById('wind-dir-val');

const levelTitleEl = document.getElementById('level-title');
const levelSubtitleEl = document.getElementById('level-subtitle');
const htpOverlayEl = document.getElementById('how-to-play-overlay');
const enterBtnEl = document.getElementById('enter-btn');

const pauseBtnEl = document.getElementById('pause-btn');

let gameStarted = false;
let isPaused = false;
let currentLevel = 1;
const MAX_LEVELS = 10;

const levelNames = [
  'Deck & Wind Currents',
  'Anemometers & Zero-Speed Fans',
  'Fast Moving Blocks',
  'Anti-Gravity Spaces',
  'Rotating Ship Wheels',
  'Wind Towers & Moving Blocks',
  'Anti-Gravity & Rotating Decks',
  'High-Speed Block Gauntlet',
  'Mastery of Wind & Gravity',
  "Captain's Final Escape",
];

pauseBtnEl.addEventListener('click', () => {
  if (!gameStarted) return;
  isPaused = !isPaused;
  pauseBtnEl.textContent = isPaused ? '▶ Resume' : '⏸ Pause';
});

function loadLevelMap(lvl) {
  // Distinct platform, fan (windTower), and electro-activator (anemometer) layouts per level
  const layouts = [
    // Level 1
    {
      platforms: [
        { x: 0, y: 530, w: 900, h: 90, type: 'deck' },
        { x: 350, y: 450, w: 120, h: 20, type: 'plank' },
        { x: 1050, y: 450, w: 300, h: 20, type: 'plank' },
        { x: 1500, y: 360, w: 400, h: 20, type: 'plank' },
        { x: 2050, y: 300, w: 750, h: 320, type: 'deck' },
      ],
      fans: [{ id: 'F1', x: 650, y: 530, baseSpeed: 40, angleIdx: 4, spin: 0, linkedIdx: null }],
      activators: [{ x: 410, y: 450, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null }],
    },
    // Level 2
    {
      platforms: [
        { x: 0, y: 530, w: 750, h: 90, type: 'deck' },
        { x: 880, y: 440, w: 260, h: 20, type: 'plank' },
        { x: 1280, y: 360, w: 320, h: 20, type: 'plank' },
        { x: 1750, y: 300, w: 1050, h: 320, type: 'deck' },
      ],
      fans: [
        { id: 'F1', x: 420, y: 530, baseSpeed: 60, angleIdx: 0, spin: 0, linkedIdx: null },
        { id: 'F2', x: 1000, y: 440, baseSpeed: 40, angleIdx: 1, spin: 0, linkedIdx: null },
      ],
      activators: [
        { x: 300, y: 530, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null },
        { x: 1420, y: 360, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null },
      ],
    },
  ];

  // Generate distinct procedural layouts for Levels 3–10
  const idx = (lvl - 1) % layouts.length;
  if (lvl <= 2) {
    platforms.splice(0, platforms.length, ...layouts[idx].platforms);
    windTowers.splice(0, windTowers.length, ...layouts[idx].fans);
    anemometers.splice(0, anemometers.length, ...layouts[idx].activators);
  } else {
    const stepY = 480 - (lvl % 3) * 35;
    platforms.splice(
      0,
      platforms.length,
      { x: 0, y: 530, w: 600 + lvl * 20, h: 90, type: 'deck' },
      { x: 740, y: stepY, w: 240, h: 20, type: 'plank' },
      { x: 1120, y: stepY - 70, w: 260, h: 20, type: 'mast' },
      { x: 1520, y: stepY - 120, w: 280, h: 20, type: 'plank' },
      { x: 1940, y: 300, w: 860, h: 320, type: 'deck' }
    );
    windTowers.splice(
      0,
      windTowers.length,
      { id: 'F1', x: 420 + lvl * 15, y: 530, baseSpeed: 60, angleIdx: lvl % 4, spin: 0, linkedIdx: 1 },
      { id: 'F2', x: 850, y: stepY, baseSpeed: 40, angleIdx: (lvl + 1) % 4, spin: 0, linkedIdx: 2 },
      { id: 'F3', x: 1240, y: stepY - 70, baseSpeed: 30, angleIdx: (lvl + 2) % 4, spin: 0, linkedIdx: null }
    );
    anemometers.splice(
      0,
      anemometers.length,
      { x: 300, y: 530, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null },
      { x: 1640, y: stepY - 120, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null }
    );
  }
}

function startLevel(lvl) {
  currentLevel = lvl;
  levelTitleEl.textContent = `⚓ Level ${currentLevel} of ${MAX_LEVELS}`;
  levelSubtitleEl.textContent = levelNames[currentLevel - 1] || '';
  tutorial.reachedGoal = false;
  loadLevelMap(lvl);
  resetGame();
}

enterBtnEl.addEventListener('click', () => {
  htpOverlayEl.classList.add('hidden');
  gameStarted = true;
  startLevel(1);
});

// World & Physics Constants
const WORLD_WIDTH = 2800;
const WORLD_HEIGHT = 620;
const GRAVITY = 1350;
const MOVE_ACCEL = 2200;
const MAX_SPEED = 270;
const FRICTION = 1800;
const JUMP_FORCE = -540;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER = 0.12;

// Input State
const keys = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
};

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = true;
  if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = true;
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
    if (!keys.jump) keys.jumpPressed = true;
    keys.jump = true;
    e.preventDefault();
  }
  if (e.code === 'Enter' && !gameStarted) {
    enterBtnEl.click();
  }
  if (e.code === 'Enter' && tutorial.reachedGoal && currentLevel < MAX_LEVELS) {
    startLevel(currentLevel + 1);
  }
  if (e.code === 'KeyE') activateNearestAnemometer();
  if (e.code === 'KeyF') adjustNearestTower();
  if (e.code === 'KeyR') resetGame();
});

window.addEventListener('keyup', (e) => {
  if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = false;
  if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = false;
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) keys.jump = false;
});

// Tutorial Progress
const tutorial = {
  moved: false,
  jumped: false,
  rodeWind: false,
  equalizedTowers: false,
  activatedAllAnemo: false,
  placedBallast: false,
  reachedGoal: false,
};

const tutorialPages = [
  {
    title: 'Move & Jump',
    desc: 'Use A / D (or ← / →) to move and Space / W / ↑ to jump.',
    isDone: () => tutorial.moved && tutorial.jumped,
  },
  {
    title: 'Ride a Wind Current',
    desc: 'Enter a glowing wind current to ride the updraft or tailwind.',
    isDone: () => tutorial.rodeWind,
  },
  {
    title: 'Equalize 5 Wind Towers',
    desc: 'Press F near each Wind Tower (T1–T5) to balance all 5 to 30 kt.',
    isDone: () => tutorial.equalizedTowers,
  },
  {
    title: 'Activate all Anemometers',
    desc: 'Press E near each Anemometer to spin its rotors and control conveyors/gravity.',
    isDone: () => tutorial.activatedAllAnemo,
  },
  {
    title: 'Place Cannon Ballast',
    desc: 'Guide B1 and B2 into their green target sockets while avoiding hazards.',
    isDone: () => tutorial.placedBallast,
  },
  {
    title: "Reach the Captain's Helm",
    desc: "Pass through the unlocked Main Gate to activate the ship's escape!",
    isDone: () => tutorial.reachedGoal,
  },
];

function updateTutorialHud() {}

function markStep(key) {
  if (!tutorial[key]) {
    tutorial[key] = true;
  }
}

// Player
const player = {
  x: 90,
  y: 440,
  w: 30,
  h: 44,
  vx: 0,
  vy: 0,
  onGround: false,
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  facing: 1,
  inWind: false,
};

// Platforms (Sunken Pirate Ship Deck, Crates, Broken Mast, Rigging)
const platforms = [
  // Lower hull floor (left section)
  { x: 0, y: 530, w: 680, h: 90, type: 'deck' },
  // Cargo crates (step up)
  { x: 280, y: 470, w: 70, h: 60, type: 'crate' },
  { x: 420, y: 420, w: 80, h: 110, type: 'crate' },
  // Mid-deck platform
  { x: 560, y: 360, w: 180, h: 24, type: 'plank' },

  // Hull breach gap here (x: 680 to 920) — bridged by Updraft + Tailwind!
  // Broken mast platform
  { x: 850, y: 270, w: 170, h: 24, type: 'mast' },

  // Lower sunken floor after gap
  { x: 920, y: 530, w: 500, h: 90, type: 'deck' },
  // Barrel stack
  { x: 1080, y: 465, w: 65, h: 65, type: 'crate' },

  // High rigging / crow's nest bridge
  { x: 1160, y: 210, w: 220, h: 22, type: 'plank' },

  // Ceiling platforms reachable via Anti-Gravity Zones
  { x: 380, y: 110, w: 180, h: 20, type: 'mast' },
  { x: 1060, y: 95, w: 180, h: 20, type: 'mast' },

  // Second wide gap (x: 1420 to 1650) with strong tailwind
  // Captain's Quarterdeck (Goal)
  { x: 1650, y: 320, w: 1150, h: 300, type: 'deck' },
  { x: 1650, y: 300, w: 1150, h: 20, type: 'plank' },
];

// Moving Platforms (pulley lifts & drifting planks)
const movingPlatforms = [
  { x: 710, y: 420, w: 110, h: 18, baseX: 710, baseY: 420, rangeX: 70, rangeY: 0, speed: 1.4, dx: 0, dy: 0 },
  { x: 1440, y: 380, w: 110, h: 18, baseX: 1440, baseY: 380, rangeX: 0, rangeY: 85, speed: 1.6, dx: 0, dy: 0 },
];

// Gravity-Switching Platforms (bridge dangerous gaps when linked anemometer is active)
const gravityPlatforms = [
  { x: 720, y: 490, w: 120, h: 18, normalY: 490, reverseY: 290, anemoIdx: 0, dy: 0 },
  { x: 1470, y: 480, w: 120, h: 18, normalY: 480, reverseY: 240, anemoIdx: 2, dy: 0 },
];

// Rotating Platforms (spinning ship-wheel paddle platforms)
const rotatingPlatforms = [
  { cx: 530, cy: 430, radius: 58, angle: 0, speed: 1.1, blades: 3, bladeW: 52, bladeH: 14 },
  { cx: 1170, cy: 350, radius: 62, angle: 0.8, speed: -1.2, blades: 3, bladeW: 52, bladeH: 14 },
];

// Moving Obstacles around the ship deck (patrolling hazards)
const movingObstacles = [
  { x: 450, y: 506, baseX: 450, rangeX: 90, speed: 2.0, w: 24, h: 24 },
  { x: 980, y: 506, baseX: 980, rangeX: 110, speed: 2.2, w: 24, h: 24 },
];

// Simple Obstacles around the Wind Speed Towers (sea-urchin / spiked barnacle clusters)
const obstacles = [
  { x: 270, y: 510, w: 26, h: 20 },
  { x: 400, y: 510, w: 26, h: 20 },
  { x: 960, y: 510, w: 26, h: 20 },
  { x: 1085, y: 510, w: 26, h: 20 },
  { x: 1700, y: 280, w: 26, h: 20 },
];

// Fast Conveyor Belts transporting heavy cannon ballast in different directions
const conveyors = [
  { x: 160, y: 518, w: 170, h: 12, dir: 1, speed: 165 },
  { x: 1160, y: 518, w: 220, h: 12, dir: -1, speed: 185 },
];

// Moving Cannon Ballast obstacles riding the conveyors
const cannonBallast = [
  { beltIdx: 0, x: 180, y: 494, r: 12 },
  { beltIdx: 0, x: 270, y: 494, r: 12 },
  { beltIdx: 1, x: 1210, y: 494, r: 12 },
  { beltIdx: 1, x: 1320, y: 494, r: 12 },
];

// Transportable Cannon Ballast Objects & Target Sockets
const ballastTargets = [
  { id: 'B1', x: 580, y: 502, w: 32, h: 28 },
  { id: 'B2', x: 990, y: 502, w: 32, h: 28 },
];

const ballastObjects = [
  { id: 'B1', x: 195, y: 502, startX: 195, startY: 502, w: 28, h: 28, locked: false },
  { id: 'B2', x: 1290, y: 502, startX: 1290, startY: 502, w: 28, h: 28, locked: false },
];

// Locked Exit Door (unlocks when all 3 Wind Speed Towers are equalized)
const exitDoor = {
  x: 1885,
  y: 200,
  w: 28,
  h: 100,
  unlocked: false,
  openOffset: 0,
};

// Wind Zones inside the sunken ship
const windZones = [
  {
    x: 660,
    y: 190,
    w: 170,
    h: 340,
    vx: 60,
    vy: -620, // Updraft from hull vent
    label: 'Updraft',
    color: 'rgba(100, 225, 255, 0.16)',
  },
  {
    x: 1000,
    y: 140,
    w: 180,
    h: 160,
    vx: 260,
    vy: -140, // Diagonal boost to rigging
    label: 'NE Gust',
    color: 'rgba(120, 240, 220, 0.14)',
  },
  {
    x: 1380,
    y: 150,
    w: 290,
    h: 220,
    vx: 440,
    vy: -80, // Strong tailwind across the breach
    label: 'Tailwind',
    color: 'rgba(90, 210, 255, 0.18)',
  },
];

// Anti-Gravity Zones (gravityDir: -1 floats upward, +1 normal downward; toggled by linked anemometer)
const antiGravityZones = [
  { x: 410, y: 130, w: 140, h: 290, gravityDir: -1, anemoIdx: 0 },
  { x: 1080, y: 115, w: 150, h: 320, gravityDir: -1, anemoIdx: 2 },
];

// Floating Cannonballs moving through anti-gravity areas (guided by wind & rotor timing)
const floatingCannonballs = [
  { x: 460, y: 340, r: 13, vx: 55, vy: -45, zoneIdx: 0 },
  { x: 1140, y: 280, r: 13, vx: -60, vy: -45, zoneIdx: 1 },
];

// In-world Anemometers (mounted near wind zones, activated with E)
// Linked to adjacent conveyor belts (beltIdx) to reverse their direction
const anemometers = [
  { x: 640, y: 530, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: 0 },
  { x: 900, y: 270, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null },
  { x: 1350, y: 210, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: 1 },
  { x: 1700, y: 300, angle: 0, speed: 0, active: false, knots: 0, dir: 'Calm', beltIdx: null },
];

// 3 Wind Speed Towers (adjust rotor angle with F to equalize all 3 to 30 kt)
const ROTOR_ANGLES = [
  { deg: 0, mult: 1.0 },
  { deg: 30, mult: 0.75 },
  { deg: 45, mult: 0.5 },
  { deg: 60, mult: 0.25 },
  { deg: 90, mult: 0 },
];

const windTowers = [
  { id: 'T1', x: 340, y: 530, baseSpeed: 60, angleIdx: 0, spin: 0, linkedIdx: 1 }, // 60 kt -> target 45° (30 kt)
  { id: 'T2', x: 935, y: 270, baseSpeed: 40, angleIdx: 3, spin: 0, linkedIdx: 2 }, // 10 kt -> target 30° (30 kt)
  { id: 'T3', x: 1030, y: 530, baseSpeed: 30, angleIdx: 2, spin: 0, linkedIdx: 3 }, // 15 kt -> target 0° (30 kt)
  { id: 'T4', x: 1270, y: 210, baseSpeed: 60, angleIdx: 1, spin: 0, linkedIdx: 4 }, // 45 kt -> target 45° (30 kt)
  { id: 'T5', x: 1760, y: 300, baseSpeed: 40, angleIdx: 0, spin: 0, linkedIdx: null }, // 40 kt -> target 30° (30 kt)
];

function getTowerReading(t) {
  return Math.round(t.baseSpeed * ROTOR_ANGLES[t.angleIdx].mult);
}

function adjustNearestTower() {
  if (currentLevel < 2) return;
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  for (const t of windTowers) {
    const dist = Math.hypot(px - t.x, py - (t.y - 45));
    if (dist < 90) {
      t.angleIdx = (t.angleIdx + 1) % ROTOR_ANGLES.length;
      if (t.linkedIdx !== null && windTowers[t.linkedIdx]) {
        const linked = windTowers[t.linkedIdx];
        linked.angleIdx = (linked.angleIdx + 1) % ROTOR_ANGLES.length;
      }
      const r0 = getTowerReading(windTowers[0]);
      if (windTowers.every((tw) => getTowerReading(tw) === r0)) {
        markStep('equalizedTowers');
      }
      break;
    }
  }
}

function activateNearestAnemometer() {
  if (currentLevel < 2) return;
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  for (let idx = 0; idx < anemometers.length; idx++) {
    const a = anemometers[idx];
    const dist = Math.hypot(px - a.x, py - (a.y - 25));
    if (dist < 85) {
      a.active = !a.active;
      if (a.beltIdx !== null && conveyors[a.beltIdx]) {
        conveyors[a.beltIdx].dir *= -1;
      }
      // Switch gravity direction in any anti-gravity zone linked to this anemometer
      for (const agz of antiGravityZones) {
        if (agz.anemoIdx === idx) {
          agz.gravityDir *= -1;
        }
      }
      if (anemometers.every((an) => an.active)) {
        markStep('activatedAllAnemo');
      }
      break;
    }
  }
}

// Wind Indicator Pennants / Seaweed Banners
const pennants = [
  { x: 200, y: 120, len: 55, phase: 0 },
  { x: 690, y: 180, len: 65, phase: 1.2 },
  { x: 1040, y: 130, len: 60, phase: 2.4 },
  { x: 1460, y: 140, len: 70, phase: 0.7 },
  { x: 1850, y: 130, len: 60, phase: 1.9 },
];

// In-world Tutorial Signs
const signs = [
  { x: 95, y: 470, title: 'MOVE', text: 'A / D or ← / →' },
  { x: 350, y: 410, title: 'JUMP', text: 'Space / W / ↑' },
  { x: 610, y: 300, title: 'UPDRAFT', text: 'Ride the current!' },
  { x: 1230, y: 150, title: 'ANEMOMETER', text: 'Check wind speed' },
];

// Goal: Captain's Helm
const goal = {
  x: 2560,
  y: 230,
  w: 64,
  h: 70,
};

// Particles: ambient bubbles + wind stream streaks
const bubbles = Array.from({ length: 45 }, () => ({
  x: Math.random() * WORLD_WIDTH,
  y: Math.random() * WORLD_HEIGHT,
  r: 2 + Math.random() * 4,
  speed: 18 + Math.random() * 28,
  wobble: Math.random() * Math.PI * 2,
}));

const windParticles = [];
for (const wz of windZones) {
  for (let i = 0; i < 22; i++) {
    windParticles.push({
      zone: wz,
      x: wz.x + Math.random() * wz.w,
      y: wz.y + Math.random() * wz.h,
      len: 14 + Math.random() * 20,
      alpha: 0.25 + Math.random() * 0.5,
    });
  }
}

let cameraX = 0;
let hudAnemoAngle = 0;
let currentWindVx = 0;
let currentWindVy = 0;
let timeElapsed = 0;
const victoryParticles = [];

function spawnVictoryBurst() {
  for (let i = 0; i < 65; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 60 + Math.random() * 220;
    victoryParticles.push({
      x: goal.x + goal.w / 2,
      y: goal.y + goal.h / 2,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 90,
      r: 2.5 + Math.random() * 4,
      color: Math.random() > 0.45 ? '#f4c97a' : '#7de2ff',
      life: 1.5 + Math.random() * 1.5,
    });
  }
}

function resetGame() {
  player.x = 90;
  player.y = 440;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.coyoteTimer = 0;
  player.jumpBufferTimer = 0;
  cameraX = 0;
}

function getWindAt(x, y) {
  let vx = 0;
  let vy = 0;
  let active = false;
  for (const wz of windZones) {
    if (x >= wz.x && x <= wz.x + wz.w && y >= wz.y && y <= wz.y + wz.h) {
      vx += wz.vx;
      vy += wz.vy;
      active = true;
    }
  }
  return { vx, vy, active };
}

function rectIntersect(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function update(dt) {
  timeElapsed += dt;

  // Horizontal movement
  if (keys.left) {
    player.vx -= MOVE_ACCEL * dt;
    player.facing = -1;
    markStep('moved');
  } else if (keys.right) {
    player.vx += MOVE_ACCEL * dt;
    player.facing = 1;
    markStep('moved');
  } else {
    // Friction
    if (Math.abs(player.vx) <= FRICTION * dt) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * FRICTION * dt;
    }
  }

  // Clamp horizontal speed (allow wind to push faster)
  const wind = getWindAt(player.x + player.w / 2, player.y + player.h / 2);
  player.inWind = wind.active;
  if (wind.active) {
    markStep('rodeWind');
    player.vx += wind.vx * 1.4 * dt;
    player.vy += wind.vy * 1.5 * dt;
  } else {
    if (player.vx > MAX_SPEED) player.vx = MAX_SPEED;
    if (player.vx < -MAX_SPEED) player.vx = -MAX_SPEED;
  }

  // Coyote time & jump buffer
  if (player.onGround) {
    player.coyoteTimer = COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (keys.jumpPressed) {
    player.jumpBufferTimer = JUMP_BUFFER;
    keys.jumpPressed = false;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = JUMP_FORCE;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    markStep('jumped');
  }

  // Gravity (check if player is inside an Anti-Gravity Zone — Levels 7, 8, 9, 10)
  let gravMult = 1;
  if (currentLevel >= 7) {
    const pCx = player.x + player.w / 2;
    const pCy = player.y + player.h / 2;
    for (const agz of antiGravityZones) {
      if (pCx >= agz.x && pCx <= agz.x + agz.w && pCy >= agz.y && pCy <= agz.y + agz.h) {
        gravMult = agz.gravityDir * 0.65;
        break;
      }
    }
  }
  player.vy += GRAVITY * gravMult * dt;
  if (player.vy > 750) player.vy = 750;
  if (player.vy < -650) player.vy = -650;

  // Move X & resolve collisions
  player.x += player.vx * dt;
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  }
  if (player.x + player.w > WORLD_WIDTH) {
    player.x = WORLD_WIDTH - player.w;
    player.vx = 0;
  }

  const allSolids = [...platforms];
  if (currentLevel >= 4) {
    allSolids.push(...gravityPlatforms);
    for (const rp of rotatingPlatforms) {
      for (let i = 0; i < rp.blades; i++) {
        const a = rp.angle + (i * Math.PI * 2) / rp.blades;
        const bx = rp.cx + Math.cos(a) * rp.radius - rp.bladeW / 2;
        const by = rp.cy + Math.sin(a) * rp.radius - rp.bladeH / 2;
        allSolids.push({ x: bx, y: by, w: rp.bladeW, h: rp.bladeH });
      }
    }
  }
  if (currentLevel >= 2 && !exitDoor.unlocked) allSolids.push(exitDoor);

  for (const p of allSolids) {
    if (rectIntersect(player, p)) {
      if (player.vx > 0) {
        player.x = p.x - player.w;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = p.x + p.w;
        player.vx = 0;
      }
    }
  }

  // Move Y & resolve collisions
  player.y += player.vy * dt;
  player.onGround = false;

  for (const p of allSolids) {
    if (rectIntersect(player, p)) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        if (p.dx) player.x += p.dx;
        if (p.dy) player.y += p.dy;
      } else if (player.vy < 0) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }

  // Obstacle collision (Level 3+)
  if (currentLevel >= 3) {
    for (const obs of obstacles) {
      if (rectIntersect(player, obs)) {
        resetGame();
        break;
      }
    }

    // Conveyor belt push when standing on belt
    if (player.onGround) {
      for (const c of conveyors) {
        if (
          player.x + player.w > c.x &&
          player.x < c.x + c.w &&
          Math.abs(player.y + player.h - c.y) < 16
        ) {
          player.x += c.dir * c.speed * dt;
        }
      }
    }

    // Moving cannon ballast collision
    for (const cb of cannonBallast) {
      const box = { x: cb.x - cb.r, y: cb.y - cb.r, w: cb.r * 2, h: cb.r * 2 };
      if (rectIntersect(player, box)) {
        resetGame();
        break;
      }
    }
  }

  // Moving obstacle & floating cannonball collision (Level 4+)
  if (currentLevel >= 4) {
    for (const mo of movingObstacles) {
      if (rectIntersect(player, mo)) {
        resetGame();
        break;
      }
    }

    for (const fc of floatingCannonballs) {
      const box = { x: fc.x - fc.r, y: fc.y - fc.r, w: fc.r * 2, h: fc.r * 2 };
      if (rectIntersect(player, box)) {
        resetGame();
        break;
      }
    }
  }

  // Respawn if fallen into the abyss
  if (player.y > WORLD_HEIGHT + 80) {
    resetGame();
  }

  // Goal check (Escape Mechanism at Captain's Helm)
  if (rectIntersect(player, goal) && !tutorial.reachedGoal) {
    markStep('reachedGoal');
    spawnVictoryBurst();
  }

  // Update victory particles
  for (let i = victoryParticles.length - 1; i >= 0; i--) {
    const vp = victoryParticles[i];
    vp.x += vp.vx * dt;
    vp.y += vp.vy * dt;
    vp.vy += 180 * dt;
    vp.life -= dt;
    if (vp.life <= 0) victoryParticles.splice(i, 1);
  }

  // Smooth camera follow
  const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - canvas.width, player.x - canvas.width * 0.38));
  cameraX += (targetCamX - cameraX) * Math.min(1, dt * 7);

  // Update HUD anemometer values
  currentWindVx += (wind.vx - currentWindVx) * Math.min(1, dt * 8);
  currentWindVy += (wind.vy - currentWindVy) * Math.min(1, dt * 8);
  const windMag = Math.hypot(currentWindVx, currentWindVy);
  const knots = Math.round(windMag / 15);
  hudAnemoAngle += (1.2 + windMag * 0.025) * dt;

  speedValEl.textContent = `${knots} kt`;
  if (knots < 2) {
    dirValEl.textContent = 'Calm';
  } else {
    const angle = Math.atan2(currentWindVy, currentWindVx);
    const deg = Math.round((angle * 180) / Math.PI);
    if (deg >= -120 && deg <= -60) dirValEl.textContent = 'Updraft ↑';
    else if (deg > -60 && deg < 30) dirValEl.textContent = 'East →';
    else if (deg >= 30 && deg <= 120) dirValEl.textContent = 'Down ↓';
    else dirValEl.textContent = 'West ←';
  }

  // Update in-world anemometers
  for (const a of anemometers) {
    if (a.active) {
      // Sample nearby wind zone (check at anemometer or slightly ahead)
      let localWind = getWindAt(a.x, a.y - 30);
      if (!localWind.active) localWind = getWindAt(a.x + 45, a.y - 30);
      const mag = Math.hypot(localWind.vx, localWind.vy);
      const targetSpeed = 4 + mag * 0.028;
      a.speed += (targetSpeed - a.speed) * Math.min(1, dt * 4);
      a.angle += a.speed * dt;
      a.knots = Math.max(8, Math.round(mag / 15));
      if (Math.abs(localWind.vy) > Math.abs(localWind.vx)) {
        a.dir = localWind.vy < 0 ? '↑' : '↓';
      } else {
        a.dir = localWind.vx >= 0 ? '→' : '←';
      }
    } else {
      a.speed *= Math.max(0, 1 - dt * 4);
      a.angle += a.speed * dt;
    }
  }

  // Update wind speed towers & exit door based on currentLevel
  if (currentLevel >= 2) {
    let allEqual = true;
    const firstReading = getTowerReading(windTowers[0]);
    for (const t of windTowers) {
      const reading = getTowerReading(t);
      if (reading !== firstReading) allEqual = false;
      t.spin += (reading === 0 ? 0 : 1.5 + reading * 0.14) * dt;

      // On Level 2, if a fan's speed is not 0, crossing it resets the player
      if (
        currentLevel === 2 &&
        reading > 0 &&
        Math.abs(player.x + player.w / 2 - t.x) < 22 &&
        player.y + player.h > t.y - 100 &&
        player.y < t.y
      ) {
        resetGame();
      }
    }

    const allBallastSafe = currentLevel < 3 || ballastObjects.every((bo) => bo.locked);
    const allAnemoActive = (currentLevel === 2 || currentLevel >= 5) ? anemometers.every((an) => an.active) : true;
    const towersSolved = currentLevel === 2 ? windTowers.every((tw) => getTowerReading(tw) === 0) : allEqual;

    exitDoor.unlocked = towersSolved && allBallastSafe && allAnemoActive;
    if (exitDoor.unlocked && exitDoor.openOffset < exitDoor.h) {
      exitDoor.openOffset = Math.min(exitDoor.h, exitDoor.openOffset + 120 * dt);
    }
  } else {
    exitDoor.unlocked = true;
  }

  // Skip conveyors & cannon ballast; focus on wind, towers, anti-gravity & fast moving blocks
  if (currentLevel >= 3) {
    for (const mp of movingPlatforms) {
      const speedMult = 1 + (currentLevel - 3) * 0.25;
      const prevX = mp.x;
      const prevY = mp.y;
      mp.x = mp.baseX + Math.sin(timeElapsed * mp.speed * speedMult) * mp.rangeX;
      mp.y = mp.baseY + Math.sin(timeElapsed * mp.speed * speedMult) * mp.rangeY;
      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
    }
  }

  // Update gravity-switching platforms
  for (const gp of gravityPlatforms) {
    const prevY = gp.y;
    const isReverse = anemometers[gp.anemoIdx] && anemometers[gp.anemoIdx].active;
    const targetY = isReverse ? gp.reverseY : gp.normalY;
    gp.y += (targetY - gp.y) * Math.min(1, dt * 4);
    gp.dy = gp.y - prevY;
  }

  // Update rotating platforms & moving obstacles
  for (const rp of rotatingPlatforms) {
    rp.angle += rp.speed * dt;
  }
  for (const mo of movingObstacles) {
    mo.x = mo.baseX + Math.sin(timeElapsed * mo.speed) * mo.rangeX;
  }

  // Update floating cannonballs in anti-gravity areas (guided by wind & rotor activation)
  for (const fc of floatingCannonballs) {
    const agz = antiGravityZones[fc.zoneIdx];
    const w = getWindAt(fc.x, fc.y);
    const windPushX = w.active ? w.vx * 0.2 : 0;
    fc.x += (fc.vx + windPushX) * dt;
    fc.y += agz.gravityDir * 55 * dt;

    // Bounce horizontally within anti-gravity zone
    if (fc.x - fc.r < agz.x) {
      fc.x = agz.x + fc.r;
      fc.vx = Math.abs(fc.vx);
    } else if (fc.x + fc.r > agz.x + agz.w) {
      fc.x = agz.x + agz.w - fc.r;
      fc.vx = -Math.abs(fc.vx);
    }

    // Clamp vertically within anti-gravity zone
    if (fc.y - fc.r < agz.y + 18) fc.y = agz.y + 18 + fc.r;
    if (fc.y + fc.r > agz.y + agz.h - 10) fc.y = agz.y + agz.h - 10 - fc.r;
  }

  // Update cannon ballast on conveyors
  for (const cb of cannonBallast) {
    const c = conveyors[cb.beltIdx];
    cb.x += c.dir * c.speed * dt;
    if (c.dir > 0 && cb.x > c.x + c.w - cb.r) cb.x = c.x + cb.r;
    if (c.dir < 0 && cb.x < c.x + cb.r) cb.x = c.x + c.w - cb.r;
  }

  // Update transportable cannon ballast objects (conveyors + wind pressure + player push)
  let allBallastPlaced = true;
  for (const bo of ballastObjects) {
    if (bo.locked) continue;
    allBallastPlaced = false;

    // Conveyor movement
    for (const c of conveyors) {
      if (bo.x + bo.w > c.x && bo.x < c.x + c.w && Math.abs(bo.y + bo.h - c.y) < 20) {
        bo.x += c.dir * c.speed * 0.75 * dt;
      }
    }

    // Wind pressure
    const bw = getWindAt(bo.x + bo.w / 2, bo.y + bo.h / 2);
    if (bw.active) {
      bo.x += bw.vx * 0.25 * dt;
    }

    // Anti-gravity float for ballast objects
    let inAntiGrav = false;
    for (const agz of antiGravityZones) {
      if (
        bo.x + bo.w / 2 >= agz.x &&
        bo.x + bo.w / 2 <= agz.x + agz.w &&
        bo.y + bo.h / 2 >= agz.y &&
        bo.y + bo.h / 2 <= agz.y + agz.h &&
        agz.gravityDir < 0
      ) {
        inAntiGrav = true;
        bo.y = Math.max(agz.y + 10, bo.y - 65 * dt);
        break;
      }
    }
    if (!inAntiGrav && bo.y < bo.startY) {
      bo.y = Math.min(bo.startY, bo.y + 140 * dt);
    }

    // Player push
    if (rectIntersect(player, bo)) {
      bo.x += Math.sign(player.vx || player.facing) * 140 * dt;
    }

    // Clamp to deck bounds
    bo.x = Math.max(40, Math.min(WORLD_WIDTH - 60, bo.x));

    // Protect ballast: reset if it hits a hazard or moving obstacle
    const hitHazard = [...obstacles, ...movingObstacles].some((h) => rectIntersect(bo, h));
    if (hitHazard) {
      bo.x = bo.startX;
      bo.y = bo.startY;
      continue;
    }

    // Check target socket
    const target = ballastTargets.find((t) => t.id === bo.id);
    if (target && Math.abs(bo.x - target.x) < 18) {
      bo.x = target.x + 2;
      bo.y = target.y;
      bo.locked = true;
    }
  }
  if (allBallastPlaced) {
    markStep('placedBallast');
  }

  // Update bubbles
  for (const b of bubbles) {
    b.y -= b.speed * dt;
    b.wobble += dt * 2;
    b.x += Math.sin(b.wobble) * 10 * dt;
    if (b.y < -10) {
      b.y = WORLD_HEIGHT + 10;
      b.x = Math.random() * WORLD_WIDTH;
    }
  }

  // Update wind particles
  for (const wp of windParticles) {
    const wz = wp.zone;
    wp.x += wz.vx * 0.65 * dt;
    wp.y += wz.vy * 0.65 * dt;
    if (wp.x > wz.x + wz.w) wp.x = wz.x;
    if (wp.x < wz.x) wp.x = wz.x + wz.w;
    if (wp.y > wz.y + wz.h) wp.y = wz.y;
    if (wp.y < wz.y) wp.y = wz.y + wz.h;
  }
}

function drawBackground() {
  // Deep underwater gradient
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  grad.addColorStop(0, '#0a2738');
  grad.addColorStop(0.55, '#071b27');
  grad.addColorStop(1, '#041018');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-cameraX, 0);

  // Wooden ship hull ribs in background
  ctx.strokeStyle = 'rgba(72, 46, 28, 0.45)';
  ctx.lineWidth = 18;
  for (let x = 80; x < WORLD_WIDTH; x += 220) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + 30, 310, x, WORLD_HEIGHT);
    ctx.stroke();
  }

  // Horizontal hull planks
  ctx.strokeStyle = 'rgba(42, 28, 18, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 70; y < WORLD_HEIGHT; y += 55) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
    ctx.stroke();
  }

  // Portholes with faint light rays
  for (let x = 220; x < WORLD_WIDTH; x += 440) {
    // Light ray
    const rayGrad = ctx.createLinearGradient(x, 120, x + 90, 420);
    rayGrad.addColorStop(0, 'rgba(110, 220, 255, 0.12)');
    rayGrad.addColorStop(1, 'rgba(110, 220, 255, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(x - 24, 120);
    ctx.lineTo(x + 24, 120);
    ctx.lineTo(x + 140, 450);
    ctx.lineTo(x - 60, 450);
    ctx.closePath();
    ctx.fill();

    // Porthole frame
    ctx.fillStyle = '#113a4d';
    ctx.beginPath();
    ctx.arc(x, 120, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#6b4c2b';
    ctx.stroke();
  }

  // Ambient bubbles removed per user request

  ctx.restore();
}

function drawWindZones() {
  ctx.save();
  ctx.translate(-cameraX, 0);

  for (const wz of windZones) {
    ctx.fillStyle = wz.color;
    ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

    // Subtle dashed border
    ctx.strokeStyle = 'rgba(125, 226, 255, 0.25)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(wz.x, wz.y, wz.w, wz.h);
    ctx.setLineDash([]);
  }

  // Anti-Gravity Zones (Levels 7, 8, 9, 10)
  if (currentLevel >= 7) {
    for (const agz of antiGravityZones) {
    const isUp = agz.gravityDir < 0;
    ctx.fillStyle = isUp ? 'rgba(168, 85, 247, 0.16)' : 'rgba(100, 116, 139, 0.12)';
    ctx.fillRect(agz.x, agz.y, agz.w, agz.h);
    ctx.strokeStyle = isUp ? 'rgba(192, 132, 252, 0.55)' : 'rgba(148, 163, 184, 0.35)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(agz.x, agz.y, agz.w, agz.h);
    ctx.setLineDash([]);

    ctx.fillStyle = isUp ? '#d8b4fe' : '#94a3b8';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isUp ? 'ANTI-GRAV ↑' : 'NORMAL GRAV ↓', agz.x + agz.w / 2, agz.y + 14);
    }
  }

  // Wind stream particles
  ctx.lineCap = 'round';
  for (const wp of windParticles) {
    const wz = wp.zone;
    const mag = Math.hypot(wz.vx, wz.vy) || 1;
    const dx = (wz.vx / mag) * wp.len;
    const dy = (wz.vy / mag) * wp.len;

    ctx.strokeStyle = `rgba(145, 235, 255, ${wp.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wp.x, wp.y);
    ctx.lineTo(wp.x + dx, wp.y + dy);
    ctx.stroke();
  }

  // Hanging Pennant Wind Indicators
  for (const pen of pennants) {
    const w = getWindAt(pen.x, pen.y);
    const sway = Math.sin(timeElapsed * 4 + pen.phase) * 8;
    const dx = w.active ? Math.sign(w.vx) * 28 + sway * 0.4 : 12 + sway;
    const dy = w.active ? Math.max(-25, Math.min(25, w.vy * 0.05)) : 28;

    // Rope
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pen.x, 0);
    ctx.lineTo(pen.x, pen.y);
    ctx.stroke();

    // Tattered cloth pennant
    ctx.fillStyle = '#c84b31';
    ctx.beginPath();
    ctx.moveTo(pen.x, pen.y);
    ctx.lineTo(pen.x + dx, pen.y + dy * 0.5);
    ctx.lineTo(pen.x + dx * 0.7, pen.y + dy);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawPlatforms() {
  ctx.save();
  ctx.translate(-cameraX, 0);

  for (const p of platforms) {
    if (p.type === 'deck') {
      ctx.fillStyle = '#4a3121';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#6b472f';
      ctx.fillRect(p.x, p.y, p.w, 10);
    } else if (p.type === 'crate') {
      ctx.fillStyle = '#734b2c';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#3d2514';
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      // Cross brace
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y + p.h);
      ctx.stroke();
    } else {
      // Plank or mast
      ctx.fillStyle = '#7c5334';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#3d2514';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }
  }

  // Moving Platforms (Level 3+)
  if (currentLevel >= 3) {
    for (const mp of movingPlatforms) {
    ctx.fillStyle = '#8c6239';
    ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
    ctx.strokeStyle = '#f4c97a';
    ctx.lineWidth = 2;
    ctx.strokeRect(mp.x, mp.y, mp.w, mp.h);
    }
  }

  // Gravity-Switching Platforms (Level 4+)
  if (currentLevel >= 4) {
    for (const gp of gravityPlatforms) {
    const isReverse = anemometers[gp.anemoIdx] && anemometers[gp.anemoIdx].active;
    ctx.fillStyle = isReverse ? '#581c87' : '#334155';
    ctx.fillRect(gp.x, gp.y, gp.w, gp.h);
    ctx.strokeStyle = isReverse ? '#d8b4fe' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(gp.x, gp.y, gp.w, gp.h);

    ctx.fillStyle = isReverse ? '#e9d5ff' : '#cbd5e1';
    ctx.font = 'bold 9px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isReverse ? 'REV GRAV ↑' : 'NORM GRAV ↓', gp.x + gp.w / 2, gp.y + 12);
    }
  }

  // Rotating Platforms (Level 4+)
  if (currentLevel >= 4) {
    for (const rp of rotatingPlatforms) {
    ctx.strokeStyle = 'rgba(200, 155, 84, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rp.cx, rp.cy, rp.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#6b472f';
    ctx.beginPath();
    ctx.arc(rp.cx, rp.cy, 8, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < rp.blades; i++) {
      const a = rp.angle + (i * Math.PI * 2) / rp.blades;
      const bx = rp.cx + Math.cos(a) * rp.radius - rp.bladeW / 2;
      const by = rp.cy + Math.sin(a) * rp.radius - rp.bladeH / 2;

      ctx.strokeStyle = '#8c6239';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rp.cx, rp.cy);
      ctx.lineTo(bx + rp.bladeW / 2, by + rp.bladeH / 2);
      ctx.stroke();

      ctx.fillStyle = '#7c5334';
      ctx.fillRect(bx, by, rp.bladeW, rp.bladeH);
      ctx.strokeStyle = '#f4c97a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, rp.bladeW, rp.bladeH);
    }
  }

  // Moving Obstacles (patrolling sea mines)
  for (const mo of movingObstacles) {
    ctx.fillStyle = '#b83b2b';
    ctx.beginPath();
    ctx.arc(mo.x + mo.w / 2, mo.y + mo.h / 2, mo.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4c97a';
    ctx.lineWidth = 2;
    ctx.stroke();
    }
  }

  // Floating Cannonballs (Level 4+)
  if (currentLevel >= 4) {
    for (const fc of floatingCannonballs) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(fc.x, fc.y, fc.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Conveyor Belts with directional chevrons & FWD/REV indicator
  for (const c of conveyors) {
    const isFwd = c.dir > 0;
    ctx.fillStyle = '#243440';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = isFwd ? '#7de2ff' : '#f4a261';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(c.x, c.y, c.w, c.h);

    ctx.fillStyle = isFwd ? '#7de2ff' : '#f4a261';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const offset = ((timeElapsed * c.speed * c.dir) % 24 + 24) % 24;
    for (let x = c.x + 12 + offset; x < c.x + c.w - 8; x += 24) {
      ctx.fillText(isFwd ? '›' : '‹', x, c.y + 9);
    }

    // Forward / Reverse badge
    const badgeX = c.x + c.w / 2;
    const badgeY = c.y - 10;
    ctx.fillStyle = 'rgba(10, 24, 34, 0.85)';
    ctx.fillRect(badgeX - 30, badgeY - 12, 60, 15);
    ctx.fillStyle = isFwd ? '#7de2ff' : '#f4a261';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.fillText(isFwd ? 'FWD →' : 'REV ←', badgeX, badgeY - 1);
    }
  }

  // Moving Cannon Ballast (Level 3+)
  if (currentLevel >= 3) {
    for (const cb of cannonBallast) {
    ctx.fillStyle = '#1b242b';
    ctx.beginPath();
    ctx.arc(cb.x, cb.y, cb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7de2ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    }
  }

  // Ballast Target Sockets (Level 3+)
  if (currentLevel >= 3) {
    for (const bt of ballastTargets) {
    ctx.strokeStyle = '#7ee8a6';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2;
    ctx.strokeRect(bt.x, bt.y, bt.w, bt.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#7ee8a6';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bt.id, bt.x + bt.w / 2, bt.y - 5);
    }
  }

  // Transportable Cannon Ballast Objects (Level 3+)
  if (currentLevel >= 3) {
    for (const bo of ballastObjects) {
    ctx.fillStyle = bo.locked ? '#3d6b52' : '#4a3f35';
    ctx.fillRect(bo.x, bo.y, bo.w, bo.h);
    ctx.strokeStyle = bo.locked ? '#7ee8a6' : '#f4c97a';
    ctx.lineWidth = 2;
    ctx.strokeRect(bo.x, bo.y, bo.w, bo.h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bo.id, bo.x + bo.w / 2, bo.y + 18);
    }
  }

  // Obstacles (Level 3+)
  if (currentLevel >= 3) {
    for (const obs of obstacles) {
    ctx.fillStyle = 'rgba(184, 59, 43, 0.22)';
    ctx.fillRect(obs.x - 6, obs.y - 14, obs.w + 12, obs.h + 14);
    ctx.fillStyle = '#b83b2b';
    ctx.beginPath();
    ctx.moveTo(obs.x, obs.y + obs.h);
    ctx.lineTo(obs.x + obs.w * 0.25, obs.y);
    ctx.lineTo(obs.x + obs.w * 0.5, obs.y + obs.h * 0.6);
    ctx.lineTo(obs.x + obs.w * 0.75, obs.y);
    ctx.lineTo(obs.x + obs.w, obs.y + obs.h);
    ctx.closePath();
    ctx.fill();
  }

  // Locked Exit Door
  const doorY = exitDoor.y - exitDoor.openOffset;
  ctx.fillStyle = exitDoor.unlocked ? '#3d6b52' : '#5e2c24';
  ctx.fillRect(exitDoor.x, doorY, exitDoor.w, exitDoor.h);
  ctx.strokeStyle = exitDoor.unlocked ? '#7ee8a6' : '#f4c97a';
  ctx.lineWidth = 2;
  ctx.strokeRect(exitDoor.x, doorY, exitDoor.w, exitDoor.h);
  if (!exitDoor.unlocked) {
    ctx.fillStyle = '#f4c97a';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCKED', exitDoor.x + exitDoor.w / 2, exitDoor.y - 8);
    }
  }

  // Tutorial Signs
  for (const s of signs) {
    ctx.fillStyle = 'rgba(20, 32, 42, 0.85)';
    ctx.strokeStyle = '#a87a48';
    ctx.lineWidth = 2;
    ctx.fillRect(s.x - 55, s.y - 42, 110, 38);
    ctx.strokeRect(s.x - 55, s.y - 42, 110, 38);

    ctx.fillStyle = '#f4c97a';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.title, s.x, s.y - 26);

    ctx.fillStyle = '#d7ecf2';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.fillText(s.text, s.x, s.y - 11);
  }

  // In-world Anemometers (Level 2+)
  if (currentLevel >= 2) {
    const pxCenter = player.x + player.w / 2;
  const pyCenter = player.y + player.h / 2;

  for (const a of anemometers) {
    // Post
    ctx.strokeStyle = a.active ? '#f4c97a' : '#8a6b42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x, a.y - 42);
    ctx.stroke();

    // Spinning cups
    const cx = a.x;
    const cy = a.y - 44;
    for (let i = 0; i < 3; i++) {
      const ang = a.angle + (i * Math.PI * 2) / 3;
      const armX = cx + Math.cos(ang) * 14;
      const armY = cy + Math.sin(ang) * 5; // perspective ellipse
      ctx.strokeStyle = a.active ? '#d9b372' : '#6c5a44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(armX, armY);
      ctx.stroke();

      ctx.fillStyle = a.active ? '#7de2ff' : '#9e8a6e';
      ctx.beginPath();
      ctx.arc(armX, armY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Display wind speed reading when rotors are spinning
    if (a.active && a.speed > 0.5) {
      ctx.fillStyle = 'rgba(10, 24, 34, 0.88)';
      ctx.strokeStyle = '#7de2ff';
      ctx.lineWidth = 1.5;
      ctx.fillRect(a.x - 36, a.y - 82, 72, 22);
      ctx.strokeRect(a.x - 36, a.y - 82, 72, 22);

      ctx.fillStyle = '#7de2ff';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${a.knots} kt ${a.dir}`, a.x, a.y - 67);
    }

    // Show [E] prompt when player is nearby
    const dist = Math.hypot(pxCenter - a.x, pyCenter - (a.y - 25));
    if (dist < 85) {
      ctx.fillStyle = '#f4c97a';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      const label = a.active ? '[E] Stop' : '[E] Activate';
      ctx.fillText(label, a.x, a.y - 92);
    }
    }
  }

  // Wind Speed Towers (Level 2+)
  if (currentLevel >= 2) {
    const pxCenterT = player.x + player.w / 2;
    const pyCenterT = player.y + player.h / 2;
    const allEqual = windTowers.every((tw) => getTowerReading(tw) === getTowerReading(windTowers[0]));
  for (const t of windTowers) {
    const reading = getTowerReading(t);
    const angleDeg = ROTOR_ANGLES[t.angleIdx].deg;
    const tiltRad = (angleDeg * Math.PI) / 180;

    // Tower mast
    ctx.fillStyle = '#3b2b1e';
    ctx.fillRect(t.x - 6, t.y - 95, 12, 95);
    ctx.strokeStyle = allEqual ? '#7ee8a6' : '#a87a48';
    ctx.lineWidth = 2;
    ctx.strokeRect(t.x - 6, t.y - 95, 12, 95);

    // Tilted rotor hub
    const hx = t.x;
    const hy = t.y - 95;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tiltRad);

    // Rotor blades
    for (let i = 0; i < 3; i++) {
      const bAng = t.spin + (i * Math.PI * 2) / 3;
      const bx = Math.cos(bAng) * 22;
      const by = Math.sin(bAng) * 22;
      ctx.strokeStyle = allEqual ? '#7ee8a6' : '#f4c97a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.fillStyle = '#d9b372';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tower Gauge Readout
    ctx.fillStyle = 'rgba(10, 24, 34, 0.9)';
    ctx.strokeStyle = allEqual ? '#7ee8a6' : '#f4c97a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(t.x - 42, t.y - 142, 84, 34);
    ctx.strokeRect(t.x - 42, t.y - 142, 84, 34);

    ctx.fillStyle = allEqual ? '#7ee8a6' : '#7de2ff';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.id}: ${reading} kt`, t.x, t.y - 127);

    ctx.fillStyle = '#c2dae6';
    ctx.font = '10px Segoe UI, sans-serif';
    const linkText = t.linkedIdx !== null ? `→${windTowers[t.linkedIdx].id}` : '';
    ctx.fillText(`${angleDeg}° ${linkText}`, t.x, t.y - 114);

    // [F] Adjust prompt when nearby
    const dist = Math.hypot(pxCenterT - t.x, pyCenterT - (t.y - 45));
    if (dist < 90) {
      ctx.fillStyle = '#f4c97a';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText('[F] Adjust Rotor', t.x, t.y - 150);
    }
    }
  }

  // Goal: Captain's Helm
  const gx = goal.x + goal.w / 2;
  const gy = goal.y + goal.h / 2;
  ctx.strokeStyle = '#c89b54';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(gx, gy, 24, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + timeElapsed * 0.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(ang) * 32, gy + Math.sin(ang) * 32);
    ctx.stroke();
  }
  ctx.fillStyle = '#f4c97a';
  ctx.font = 'bold 12px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("CAPTAIN'S HELM", gx, goal.y - 12);

  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(-cameraX, 0);

  const px = player.x;
  const py = player.y;

  // Diver / Pirate silhouette
  ctx.fillStyle = player.inWind ? '#7de2ff' : '#e8b86d';
  ctx.fillRect(px, py + 12, player.w, player.h - 12);

  // Head / Pirate bandana
  ctx.fillStyle = '#f2d3b1';
  ctx.beginPath();
  ctx.arc(px + player.w / 2, py + 10, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b83b2b';
  ctx.fillRect(px + 4, py + 1, player.w - 8, 6);

  // Eye
  ctx.fillStyle = '#1b2631';
  const eyeX = player.facing === 1 ? px + 19 : px + 8;
  ctx.fillRect(eyeX, py + 8, 3, 3);

  ctx.restore();
}

function drawHudAnemometer() {
  const w = anemoCanvas.width;
  const h = anemoCanvas.height;
  const cx = w / 2;
  const cy = h / 2;

  anemoCtx.clearRect(0, 0, w, h);

  // Brass dial
  anemoCtx.fillStyle = '#0e1d28';
  anemoCtx.beginPath();
  anemoCtx.arc(cx, cy, 38, 0, Math.PI * 2);
  anemoCtx.fill();

  anemoCtx.strokeStyle = '#c89b54';
  anemoCtx.lineWidth = 4;
  anemoCtx.stroke();

  // Spinning 3-cup rotor
  for (let i = 0; i < 3; i++) {
    const ang = hudAnemoAngle + (i * Math.PI * 2) / 3;
    const ax = cx + Math.cos(ang) * 22;
    const ay = cy + Math.sin(ang) * 22;

    anemoCtx.strokeStyle = '#8fb0c0';
    anemoCtx.lineWidth = 2;
    anemoCtx.beginPath();
    anemoCtx.moveTo(cx, cy);
    anemoCtx.lineTo(ax, ay);
    anemoCtx.stroke();

    anemoCtx.fillStyle = '#7de2ff';
    anemoCtx.beginPath();
    anemoCtx.arc(ax, ay, 5, 0, Math.PI * 2);
    anemoCtx.fill();
  }

  // Center cap
  anemoCtx.fillStyle = '#f4c97a';
  anemoCtx.beginPath();
  anemoCtx.arc(cx, cy, 5, 0, Math.PI * 2);
  anemoCtx.fill();
}

function drawVictoryBanner() {
  if (!tutorial.reachedGoal) return;

  // Background celebration glow & particles
  ctx.save();
  ctx.translate(-cameraX, 0);
  for (const vp of victoryParticles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, vp.life));
    ctx.fillStyle = vp.color;
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Final Game Completion Screen
  ctx.fillStyle = 'rgba(6, 18, 28, 0.88)';
  ctx.fillRect(canvas.width / 2 - 250, canvas.height / 2 - 80, 500, 160);
  ctx.strokeStyle = '#f4c97a';
  ctx.lineWidth = 3;
  ctx.strokeRect(canvas.width / 2 - 250, canvas.height / 2 - 80, 500, 160);

  ctx.fillStyle = '#f4c97a';
  ctx.font = 'bold 26px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  const isFinal = currentLevel >= MAX_LEVELS;
  ctx.fillText(isFinal ? '⚓ SHIP ESCAPE ACTIVATED!' : `⚓ LEVEL ${currentLevel} COMPLETE!`, canvas.width / 2, canvas.height / 2 - 30);

  ctx.fillStyle = '#7ee8a6';
  ctx.font = 'bold 13px Segoe UI, sans-serif';
  ctx.fillText('5/5 Wind Towers Balanced  •  4/4 Anemometers Active  •  Ballast Secured', canvas.width / 2, canvas.height / 2 + 6);

  ctx.fillStyle = '#c2dae6';
  ctx.font = '14px Segoe UI, sans-serif';
  ctx.fillText(isFinal ? 'Press R to Play Again' : `Press Enter for Level ${currentLevel + 1}`, canvas.width / 2, canvas.height / 2 + 44);
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  drawBackground();
  drawWindZones();
  drawPlatforms();
  drawPlayer();
  drawHudAnemometer();
  drawVictoryBanner();

  updateTutorialHud();
requestAnimationFrame(loop);
}

updateTutorialHud();
requestAnimationFrame(loop);
