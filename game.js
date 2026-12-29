(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Logical resolution for consistent 16:9 gameplay
  const W = 1280;
  const H = 720;
  const SHORE_X = 185;

  // UI Elements
  const hud = document.getElementById('hud');
  const hudLevel = document.getElementById('hud-level');
  const hudWave = document.getElementById('hud-wave');
  const hudTimerPill = document.getElementById('hud-timer-pill');
  const hudTimer = document.getElementById('hud-timer');
  const hudScore = document.getElementById('hud-score');
  const hudCoins = document.getElementById('hud-coins');
  const hudHealthBar = document.getElementById('hud-health-bar');
  const hudHealthText = document.getElementById('hud-health-text');
  const hudProtection = document.getElementById('hud-protection');
  const hudMangroves = document.getElementById('hud-mangroves');

  const screenStart = document.getElementById('screen-start');
  const screenLevels = document.getElementById('screen-levels');
  const screenInstructions = document.getElementById('screen-instructions');
  const screenSettings = document.getElementById('screen-settings');
  const screenExit = document.getElementById('screen-exit');
  const screenPause = document.getElementById('screen-pause');
  const screenLevelComplete = document.getElementById('screen-level-complete');
  const screenEnd = document.getElementById('screen-end');

  const levelCardsContainer = document.getElementById('level-cards');
  const abilityBtns = document.querySelectorAll('.ability-btn');
  const varietyBar = document.getElementById('variety-bar');
  const varietyBtns = document.querySelectorAll('.variety-btn');
  const tutorialBanner = document.getElementById('tutorial-banner');
  const tutorialText = document.getElementById('tutorial-text');
  let tutorialStep = 0; // 0: move, 1: shoot, 2: plant, 3: done

  // Four Mangrove Varieties
  const MANGROVE_VARIETIES = {
    small: { name: 'Small', cost: 25, hp: 50, protection: 0.2, scale: 0.72, canopy: '#2bb673', highlight: '#45d98e', roots: 2 },
    medium: { name: 'Medium', cost: 50, hp: 100, protection: 0.35, scale: 0.95, canopy: '#1b6b46', highlight: '#289662', roots: 3 },
    large: { name: 'Large', cost: 85, hp: 180, protection: 0.55, scale: 1.22, canopy: '#135236', highlight: '#1f7a50', roots: 4 },
    golden: { name: 'Golden', cost: 150, hp: 300, protection: 0.75, scale: 1.15, canopy: '#e6a817', highlight: '#ffd166', roots: 4, aura: true }
  };
  let selectedVariety = 'small';

  // Level definitions (5 playable levels)
  const LEVELS = [
    {
      num: 1,
      name: 'Calm Estuary',
      difficulty: 'Beginner',
      desc: 'Plastic debris is drifting toward the young mangrove roots.',
      waves: 3,
      spawnInterval: 1.35,
      enemies: ['plastic', 'driftwood'],
      waterTop: '#0d4f6b',
      waterBot: '#082c42',
      skyTop: '#4cc9f0',
      skyBot: '#ffe5b4',
      sunColor: '#fff3b0',
      rain: false,
      boss: false
    },
    {
      num: 2,
      name: 'Rising Tide',
      difficulty: 'Moderate',
      desc: 'Stronger waves, 5 mangroves, 7 planting spots, and a 90s countdown!',
      waves: 4,
      timeLimit: 90,
      spawnInterval: 1.15,
      enemies: ['plastic', 'driftwood', 'oil'],
      waterTop: '#0b445e',
      waterBot: '#062436',
      skyTop: '#2ec4b6',
      skyBot: '#ffd166',
      sunColor: '#ffe066',
      rain: false,
      boss: false
    },
    {
      num: 3,
      name: 'Industrial Coast',
      difficulty: 'Hard',
      desc: 'Shifting planting zones, stronger waves, 8 spots, 5 waves, and a 75s timer!',
      waves: 5,
      timeLimit: 75,
      spawnInterval: 1.0,
      enemies: ['plastic', 'oil', 'toxic', 'barge'],
      waterTop: '#113c4f',
      waterBot: '#071f2b',
      skyTop: '#8d5b4c',
      skyBot: '#f4a261',
      sunColor: '#ff9f1c',
      rain: false,
      boss: false
    },
    {
      num: 4,
      name: 'Storm Surge',
      difficulty: 'Extreme',
      desc: 'Thunderstorms, lightning, heavy rain, 10 spots, 6 waves, and a 60s timer!',
      waves: 6,
      timeLimit: 60,
      spawnInterval: 0.85,
      enemies: ['plastic', 'oil', 'toxic', 'barge'],
      waterTop: '#0d2b3e',
      waterBot: '#051521',
      skyTop: '#1b263b',
      skyBot: '#415a77',
      sunColor: null,
      rain: true,
      boss: false
    },
    {
      num: 5,
      name: 'Apex Dredger',
      difficulty: 'Apex',
      desc: 'Massive waves, 12 shifting spots, limited resources, 7 waves, and the Final Mega Wave!',
      waves: 7,
      spawnInterval: 0.85,
      enemies: ['oil', 'toxic', 'barge'],
      waterTop: '#152538',
      waterBot: '#060f1a',
      skyTop: '#0b0914',
      skyBot: '#3c162f',
      sunColor: '#e0e1dd',
      rain: true,
      boss: true
    }
  ];

  // Enemy archetypes
  const ENEMY_TYPES = {
    plastic: { hp: 20, speed: 95, radius: 18, damage: 6, score: 15, color: '#63d2ff', label: 'Plastic' },
    driftwood: { hp: 35, speed: 75, radius: 22, damage: 9, score: 25, color: '#b57c4a', label: 'Driftwood' },
    oil: { hp: 45, speed: 85, radius: 26, damage: 12, score: 35, color: '#2b2d42', label: 'Oil Slick' },
    toxic: { hp: 65, speed: 105, radius: 22, damage: 15, score: 50, color: '#a7e82e', label: 'Toxic Barrel' },
    barge: { hp: 140, speed: 52, radius: 34, damage: 22, score: 100, color: '#e05a47', label: 'Barge' },
    boss: { hp: 900, speed: 24, radius: 64, damage: 40, score: 500, color: '#d9383a', label: 'Mega-Dredger' }
  };

  // Web Audio API synth for crisp sound effects & ambient music
  let audioCtx = null;
  let soundEnabled = true;
  let musicEnabled = true;
  let musicVolume = 0.6;
  let sfxVolume = 0.8;
  let screenShakeEnabled = true;
  let musicInterval = null;

  const MUSIC_THEMES = {
    menu: [220, 261.63, 329.63, 392.0, 329.63, 261.63],
    lvl1: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0],
    lvl2: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23],
    lvl3: [196.0, 233.08, 261.63, 293.66, 261.63, 233.08],
    lvl4: [174.61, 207.65, 261.63, 311.13, 261.63, 207.65],
    lvl5: [146.83, 174.61, 220.0, 261.63, 293.66, 220.0],
    victory: [261.63, 329.63, 392.0, 523.25, 659.25, 523.25],
    defeat: [220.0, 196.0, 174.61, 164.81, 146.83, 130.81]
  };

  function getActiveTheme() {
    if (state === 'menu') return 'menu';
    if (state === 'levelComplete') return 'victory';
    if (state === 'end') return forestHealth > 0 ? 'victory' : 'defeat';
    return `lvl${currentLevelIdx + 1}`;
  }

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function startMusicLoop() {
    if (musicInterval) return;
    let step = 0;
    musicInterval = setInterval(() => {
      if (!musicEnabled || !audioCtx || audioCtx.state !== 'running') return;
      const notes = MUSIC_THEMES[getActiveTheme()] || MUSIC_THEMES.menu;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = state === 'playing' && currentLevelIdx >= 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      const peak = 0.05 * musicVolume;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, peak), now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
      step++;
    }, 800);
  }

  function playSound(type) {
    if (!soundEnabled) return;
    ensureAudio();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const volGain = audioCtx.createGain();
    volGain.gain.setValueAtTime(sfxVolume, now);
    osc.connect(gain);
    gain.connect(volGain);
    volGain.connect(audioCtx.destination);

    if (type === 'shoot') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'net') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (type === 'heal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'damage') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.2);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.04);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.06);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'wave') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.25);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'countdown') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'achievement') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'defeat') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.45);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  }

  // Game State
  let state = 'menu'; // menu | playing | paused | levelComplete | end
  let selectedStartLevel = 1;
  let currentLevelIdx = 0;
  let currentWave = 1;
  let levelTimer = 0;
  let score = 0;
  let coins = 120;
  let forestHealth = 100;
  let maxForestHealth = 100;
  let selectedTool = 0; // 0: Hydro-Pulse, 1: Bio-Net, 2: Seed-Pod Heal
  let shakeTime = 0;
  let waveEnemiesRemaining = 0;
  let spawnTimer = 0;
  let bossSpawned = false;
  let healCooldown = 0;

  const keys = {};
  const mouse = { x: W / 2, y: H / 2, down: false };

  const player = {
    x: 240,
    y: H / 2,
    radius: 22,
    speed: 310,
    fireCooldown: 0
  };

  let projectiles = [];
  let enemies = [];
  let oceanWaves = [];
  let waveHazardTimer = 3.5;
  let particles = [];
  let floatingTexts = [];
  let mangroves = [];
  let selectedMangrove = null;
  let raindrops = [];
  let lightningAlpha = 0;
  let lightningTimer = 3.5;
  let clouds = [];
  let birds = [];
  let floatingLeaves = [];

  function initScenery() {
    clouds = [];
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: Math.random() * W,
        y: 24 + Math.random() * 65,
        scale: 0.7 + Math.random() * 0.6,
        speed: 12 + Math.random() * 14
      });
    }
    birds = [];
    for (let i = 0; i < 5; i++) {
      birds.push({
        x: Math.random() * W,
        y: 35 + Math.random() * 75,
        speed: 38 + Math.random() * 25,
        flapOffset: Math.random() * Math.PI * 2,
        size: 6 + Math.random() * 4
      });
    }
    floatingLeaves = [];
    for (let i = 0; i < 14; i++) {
      floatingLeaves.push({
        x: Math.random() * W,
        y: 140 + Math.random() * (H - 160),
        vx: 18 + Math.random() * 24,
        vy: -6 + Math.random() * 12,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 2,
        color: i % 5 === 0 ? '#ffd166' : '#45d98e'
      });
    }
  }

  // Initialize mangrove trees along shoreline
  function initMangroves(levelIdx = 0) {
    mangroves = [];
    const count = levelIdx === 0 ? 3 : levelIdx === 1 ? 5 : 8;
    const spacing = (H - 220) / Math.max(1, count - 1);
    const v = MANGROVE_VARIETIES.medium;
    for (let i = 0; i < count; i++) {
      mangroves.push({
        variety: 'medium',
        x: 75 + (i % 2) * 32,
        y: 175 + i * spacing,
        hp: v.hp,
        maxHp: v.hp,
        protection: v.protection,
        scale: v.scale,
        swayOffset: Math.random() * Math.PI * 2
      });
    }
  }

  function initRain() {
    raindrops = [];
    for (let i = 0; i < 90; i++) {
      raindrops.push({
        x: Math.random() * W,
        y: Math.random() * H,
        len: 12 + Math.random() * 14,
        speed: 550 + Math.random() * 250
      });
    }
  }

  // Level Progress (persisted in localStorage)
  const PROGRESS_KEY = 'mangrove_defender_progress_v1';
  let levelProgress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null') || {
    unlocked: [true, false, false, false, false],
    completed: [false, false, false, false, false],
    bestScores: [0, 0, 0, 0, 0],
    stars: [0, 0, 0, 0, 0],
    totalPlanted: 0,
    totalWaves: 0,
    achievements: {}
  };
  if (!levelProgress.completed) levelProgress.completed = [false, false, false, false, false];
  if (!levelProgress.achievements) levelProgress.achievements = {};
  if (typeof levelProgress.totalPlanted !== 'number') levelProgress.totalPlanted = 0;
  if (typeof levelProgress.totalWaves !== 'number') levelProgress.totalWaves = 0;

  function unlockAchievement(id, title) {
    if (!levelProgress.achievements[id]) {
      levelProgress.achievements[id] = true;
      saveProgress();
      playSound('achievement');
      addFloatingText(W / 2, 110, `🏆 Achievement: ${title}`, '#ffd166', 2.0);
    }
  }

  function saveProgress() {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(levelProgress));
  }

  function renderLevelCards() {
    levelCardsContainer.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const unlocked = levelProgress.unlocked[idx];
      const starsCount = levelProgress.stars[idx] || 0;
      const best = levelProgress.bestScores[idx] || 0;
      const starsStr = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);

      const card = document.createElement('div');
      card.className = 'level-card-item' + (unlocked ? '' : ' locked');
      card.innerHTML = `
        <div class="level-card-info">
          <strong>Level ${lvl.num}: ${lvl.name}</strong>
          <span>${lvl.desc}</span>
          <div class="level-card-meta">
            <span class="diff-tag">${lvl.difficulty}</span>
            <span class="stars-display">${starsStr}</span>
            <span>Best: ${best}</span>
          </div>
        </div>
        <span class="level-card-play">${unlocked ? 'Play ▶' : '🔒 Locked'}</span>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          ensureAudio();
          startMusicLoop();
          score = 0;
          screenLevels.classList.add('hidden');
          startLevel(idx);
        });
      }
      levelCardsContainer.appendChild(card);
    });
  }
  renderLevelCards();

  // Responsive canvas scaling
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Input listeners
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === '1') selectTool(0);
    if (k === '2') selectTool(1);
    if (k === '3') selectTool(2);
    if (k === 'p' || k === 'escape') togglePause();
    if (k === 'm') toggleMute();
  });

  window.addEventListener('keyup', e => {
    keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * W;
    mouse.y = ((e.clientY - rect.top) / rect.height) * H;
  });

  canvas.addEventListener('mousedown', e => {
    if (e.button === 0) {
      mouse.down = true;
      if (state === 'playing' && selectedTool === 2) {
        handleMangroveClick(mouse.x, mouse.y);
      }
    }
  });

  canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (state !== 'playing') return;
    const hit = findMangroveAt(mouse.x, mouse.y);
    if (hit) {
      removeMangrove(hit);
    }
  });

  function findMangroveAt(x, y) {
    for (let i = mangroves.length - 1; i >= 0; i--) {
      const m = mangroves[i];
      if (Math.hypot(x - m.x, y - m.y) <= 28 * m.scale) {
        return m;
      }
    }
    return null;
  }

  function isValidPlantPos(x, y) {
    if (x < 30 || x > SHORE_X - 12 || y < 145 || y > H - 35) return false;
    for (const m of mangroves) {
      if (Math.hypot(x - m.x, y - m.y) < 44) return false;
    }
    return true;
  }

  function removeMangrove(m) {
    const idx = mangroves.indexOf(m);
    if (idx !== -1) {
      mangroves.splice(idx, 1);
      if (selectedMangrove === m) selectedMangrove = null;
      addParticles(m.x, m.y, '#289662', 12);
      addFloatingText(m.x, m.y - 20, 'Removed', '#ffb84d', 0.8);
      playSound('hit');
    }
  }

  function handleMangroveClick(x, y) {
    const hit = findMangroveAt(x, y);
    if (hit) {
      if (selectedMangrove === hit) {
        removeMangrove(hit);
      } else {
        selectedMangrove = hit;
        addFloatingText(hit.x, hit.y - 34, 'Selected (Click again to remove)', '#eef9f6', 1.1);
      }
      return;
    }

    selectedMangrove = null;
    const spec = MANGROVE_VARIETIES[selectedVariety];
    if (coins < spec.cost) {
      addFloatingText(x, y - 16, `Insufficient Coins! Need ${spec.cost}`, '#ff5c6c', 1.0);
      playSound('damage');
      return;
    }
    if (isValidPlantPos(x, y)) {
      coins -= spec.cost;
      mangroves.push({
        variety: selectedVariety,
        x,
        y,
        hp: spec.hp,
        maxHp: spec.hp,
        protection: spec.protection,
        scale: spec.scale,
        growProgress: 0.05,
        hitFlash: 0,
        destroying: false,
        fade: 1,
        swayOffset: Math.random() * Math.PI * 2
      });
      const plantBonus = Math.round(spec.cost * 0.4);
      score += plantBonus;
      levelProgress.totalPlanted += 1;
      if (levelProgress.totalPlanted >= 10) unlockAchievement('master_planter', 'Master Planter');
      if (selectedVariety === 'golden') unlockAchievement('golden_touch', 'Golden Touch');
      if (getCoastlineProtectionPct() >= 75) unlockAchievement('iron_coast', 'Iron Coastline');
      saveProgress();
      forestHealth = Math.min(maxForestHealth, forestHealth + 5);
      updateHUD();
      playSound('heal');
      addParticles(x, y, spec.highlight, 14);
      addFloatingText(x, y - 24, `${spec.name} +${plantBonus} pts`, spec.highlight, 1.0);
      if (currentLevelIdx === 0 && tutorialStep === 2) {
        tutorialStep = 3;
        tutorialText.textContent = 'Great job! Defend the shoreline for 3 calm waves!';
        setTimeout(() => tutorialBanner.classList.add('hidden'), 4000);
      }
    } else {
      addFloatingText(x, y - 16, 'Invalid Planting Zone!', '#ff5c6c', 0.8);
    }
  }

  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  function selectTool(idx) {
    selectedTool = idx;
    abilityBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
    if (state === 'playing') {
      varietyBar.classList.toggle('hidden', idx !== 2);
    }
  }

  abilityBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => selectTool(idx));
  });

  varietyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      selectedVariety = btn.dataset.variety;
      varietyBtns.forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  function syncAudioUI() {
    document.getElementById('btn-mute').textContent = soundEnabled ? '🔊' : '🔇';
    const menuSound = document.getElementById('btn-menu-sound');
    const setSound = document.getElementById('btn-set-sound');
    menuSound.textContent = soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    menuSound.classList.toggle('active', soundEnabled);
    setSound.textContent = soundEnabled ? 'ON' : 'OFF';
    setSound.classList.toggle('active', soundEnabled);

    const menuMusic = document.getElementById('btn-menu-music');
    const setMusic = document.getElementById('btn-set-music');
    menuMusic.textContent = musicEnabled ? '🎵 Music: ON' : '🎵 Music: OFF';
    menuMusic.classList.toggle('active', musicEnabled);
    setMusic.textContent = musicEnabled ? 'ON' : 'OFF';
    setMusic.classList.toggle('active', musicEnabled);

    const setShake = document.getElementById('btn-set-shake');
    setShake.textContent = screenShakeEnabled ? 'ON' : 'OFF';
    setShake.classList.toggle('active', screenShakeEnabled);
  }

  function toggleMute() {
    soundEnabled = !soundEnabled;
    syncAudioUI();
  }

  function toggleMusic() {
    ensureAudio();
    startMusicLoop();
    musicEnabled = !musicEnabled;
    syncAudioUI();
  }

  document.getElementById('btn-mute').addEventListener('click', toggleMute);
  document.getElementById('btn-menu-sound').addEventListener('click', toggleMute);
  document.getElementById('btn-set-sound').addEventListener('click', toggleMute);
  document.getElementById('btn-menu-music').addEventListener('click', toggleMusic);
  document.getElementById('btn-set-music').addEventListener('click', toggleMusic);
  document.getElementById('btn-set-shake').addEventListener('click', () => {
    screenShakeEnabled = !screenShakeEnabled;
    syncAudioUI();
  });
  document.getElementById('slider-music-vol').addEventListener('input', e => {
    musicVolume = Number(e.target.value) / 100;
  });
  document.getElementById('slider-sfx-vol').addEventListener('input', e => {
    sfxVolume = Number(e.target.value) / 100;
  });

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      screenPause.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      screenPause.classList.add('hidden');
    }
  }
  document.getElementById('btn-pause').addEventListener('click', togglePause);
  document.getElementById('btn-resume').addEventListener('click', togglePause);

  // Main Menu & Modal Buttons
  document.getElementById('btn-play').addEventListener('click', () => {
    ensureAudio();
    startMusicLoop();
    score = 0;
    startLevel(0);
  });

  document.getElementById('btn-level-select').addEventListener('click', () => {
    renderLevelCards();
    screenStart.classList.add('hidden');
    screenLevels.classList.remove('hidden');
  });
  document.getElementById('btn-levels-back').addEventListener('click', () => {
    screenLevels.classList.add('hidden');
    screenStart.classList.remove('hidden');
  });

  const TUTORIAL_SLIDES = [
    {
      title: '1. Mangrove Selection',
      art: '🌱 25c &nbsp;|&nbsp; 🌿 50c &nbsp;|&nbsp; 🌳 85c &nbsp;|&nbsp; ✨ 150c',
      desc: 'Press 3 (Plant) to open the variety bar. Choose Small, Medium, Large, or Golden mangroves—each with unique health, protection %, and coin cost.'
    },
    {
      title: '2. Planting Positions',
      art: '🟢 Valid Spot &nbsp;&nbsp; 🔴 Invalid &nbsp;&nbsp; 🖱️ Right-Click Remove',
      desc: 'Hover over the glowing dashed circles on the sandy beach to preview placement. Left-click a green spot to plant, or right-click any tree to remove it.'
    },
    {
      title: '3. Wave Protection',
      art: '🌊 ➔ 🛡️ 🌳 🌳 ➔ 🏖️',
      desc: 'Each mangrove projects a protection radius. Overlapping healthy mangroves block up to 90% of incoming ocean wave damage!'
    },
    {
      title: '4. Winning Objectives',
      art: '🏆 Survive Waves &nbsp;|&nbsp; ⏱️ Beat Timer &nbsp;|&nbsp; ★★★',
      desc: 'Clear all waves before the countdown ends while keeping Coastal Health above 0%. Finish with ≥85% health to earn 3 stars and unlock the next level!'
    }
  ];
  let tutSlideIdx = 0;

  function renderTutorialSlide() {
    const s = TUTORIAL_SLIDES[tutSlideIdx];
    document.getElementById('tut-slide-title').textContent = s.title;
    document.getElementById('tut-illustration').innerHTML = s.art;
    document.getElementById('tut-slide-desc').textContent = s.desc;
    document.getElementById('tut-step-indicator').textContent = `${tutSlideIdx + 1} / ${TUTORIAL_SLIDES.length}`;
    document.getElementById('btn-tut-prev').disabled = tutSlideIdx === 0;
    document.getElementById('btn-tut-next').textContent =
      tutSlideIdx === TUTORIAL_SLIDES.length - 1 ? 'Finish ✓' : 'Next →';
  }

  document.getElementById('btn-instructions').addEventListener('click', () => {
    playSound('click');
    tutSlideIdx = 0;
    renderTutorialSlide();
    screenStart.classList.add('hidden');
    screenInstructions.classList.remove('hidden');
  });
  document.getElementById('btn-tut-prev').addEventListener('click', () => {
    playSound('click');
    if (tutSlideIdx > 0) {
      tutSlideIdx--;
      renderTutorialSlide();
    }
  });
  document.getElementById('btn-tut-next').addEventListener('click', () => {
    playSound('click');
    if (tutSlideIdx < TUTORIAL_SLIDES.length - 1) {
      tutSlideIdx++;
      renderTutorialSlide();
    } else {
      screenInstructions.classList.add('hidden');
      screenStart.classList.remove('hidden');
    }
  });
  document.getElementById('btn-instructions-back').addEventListener('click', () => {
    playSound('click');
    screenInstructions.classList.add('hidden');
    screenStart.classList.remove('hidden');
  });

  document.getElementById('btn-settings').addEventListener('click', () => {
    screenStart.classList.add('hidden');
    screenSettings.classList.remove('hidden');
  });
  document.getElementById('btn-settings-back').addEventListener('click', () => {
    screenSettings.classList.add('hidden');
    screenStart.classList.remove('hidden');
  });

  document.getElementById('btn-exit').addEventListener('click', () => {
    screenStart.classList.add('hidden');
    screenExit.classList.remove('hidden');
  });
  document.getElementById('btn-exit-back').addEventListener('click', () => {
    screenExit.classList.add('hidden');
    screenStart.classList.remove('hidden');
  });

  document.getElementById('btn-restart-level').addEventListener('click', () => {
    screenPause.classList.add('hidden');
    startLevel(currentLevelIdx);
  });

  document.getElementById('btn-quit').addEventListener('click', () => {
    screenPause.classList.add('hidden');
    hud.classList.add('hidden');
    screenStart.classList.remove('hidden');
    state = 'menu';
  });

  document.getElementById('btn-next-level').addEventListener('click', () => {
    screenLevelComplete.classList.add('hidden');
    startLevel(currentLevelIdx + 1);
  });

  document.getElementById('btn-retry').addEventListener('click', () => {
    screenEnd.classList.add('hidden');
    score = 0;
    startLevel(currentLevelIdx);
  });

  document.getElementById('btn-end-menu').addEventListener('click', () => {
    screenEnd.classList.add('hidden');
    hud.classList.add('hidden');
    screenStart.classList.remove('hidden');
    state = 'menu';
  });

  function startLevel(idx) {
    currentLevelIdx = idx;
    currentWave = 1;
    levelTimer = LEVELS[idx].timeLimit || 0;
    if (idx === 0) coins = 120;
    if (idx === 4) coins = Math.min(coins, 75);
    forestHealth = maxForestHealth;
    projectiles = [];
    enemies = [];
    oceanWaves = [];
    waveHazardTimer = Math.max(2.2, 4.5 - idx * 0.5);
    particles = [];
    floatingTexts = [];
    bossSpawned = false;
    healCooldown = 0;
    player.x = 240;
    player.y = H / 2;
    player.fireCooldown = 0;

    initMangroves(idx);
    initRain();
    setupWave();

    if (idx === 0) {
      tutorialStep = 0;
      tutorialText.textContent = 'Step 1: Move your Guardian Boat with WASD or Arrow Keys';
      tutorialBanner.classList.remove('hidden');
    } else {
      tutorialStep = 3;
      tutorialBanner.classList.add('hidden');
    }

    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenLevelComplete.classList.add('hidden');
    screenEnd.classList.add('hidden');
    hud.classList.remove('hidden');

    state = 'playing';
    updateHUD();
  }

  function setupWave() {
    const lvl = LEVELS[currentLevelIdx];
    waveEnemiesRemaining = 7 + currentLevelIdx * 3 + currentWave * 2;
    spawnTimer = 0.6;
    addFloatingText(W / 2, H / 2 - 40, `Level ${lvl.num}: ${lvl.name} — Wave ${currentWave}`, '#2ee6a6', 1.6);
  }

  function getProtectionAt(y) {
    let total = 0;
    for (const m of mangroves) {
      const spec = MANGROVE_VARIETIES[m.variety || 'medium'];
      const radius = 90 + spec.protection * 110;
      const distY = Math.abs(m.y - y);
      if (distY <= radius) {
        const posFactor = 1 - (distY / radius) * 0.5;
        const hpFactor = Math.max(0.2, (m.hp || spec.hp) / (m.maxHp || spec.hp));
        total += spec.protection * posFactor * hpFactor;
      }
    }
    return Math.min(0.9, total);
  }

  function getCoastlineProtectionPct() {
    const samples = 8;
    let sum = 0;
    for (let i = 0; i < samples; i++) {
      const sy = 150 + (i / (samples - 1)) * (H - 180);
      sum += getProtectionAt(sy);
    }
    return Math.round((sum / samples) * 100);
  }

  function updateHUD() {
    const lvl = LEVELS[currentLevelIdx];
    hudLevel.textContent = `${lvl.num} / ${LEVELS.length}`;
    hudWave.textContent = `${currentWave} / ${lvl.waves}`;
    if (lvl.timeLimit) {
      hudTimerPill.classList.remove('hidden');
      hudTimer.textContent = `${Math.max(0, Math.ceil(levelTimer))}s`;
    } else {
      hudTimerPill.classList.add('hidden');
    }
    hudScore.textContent = score;
    hudCoins.textContent = coins;
    hudProtection.textContent = `${getCoastlineProtectionPct()}%`;
    hudMangroves.textContent = mangroves.filter(m => !m.destroying).length;
    const pct = Math.max(0, Math.round((forestHealth / maxForestHealth) * 100));
    hudHealthBar.style.width = `${pct}%`;
    hudHealthBar.style.background =
      pct > 50 ? 'linear-gradient(90deg, #2ee6a6, #18b882)' :
      pct > 25 ? 'linear-gradient(90deg, #ffb84d, #e68a00)' :
      'linear-gradient(90deg, #ff5c6c, #d92638)';
    hudHealthText.textContent = `${pct}%`;
  }

  function spawnEnemy(typeOverride) {
    const lvl = LEVELS[currentLevelIdx];
    const typeKey = typeOverride || lvl.enemies[Math.floor(Math.random() * lvl.enemies.length)];
    const spec = ENEMY_TYPES[typeKey];
    const margin = spec.radius + 20;
    enemies.push({
      type: typeKey,
      x: W + spec.radius + 10,
      y: margin + Math.random() * (H - margin * 2),
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed * (0.9 + Math.random() * 0.2),
      radius: spec.radius,
      damage: spec.damage,
      score: spec.score,
      color: spec.color,
      slowTimer: 0,
      wobble: Math.random() * Math.PI * 2
    });
  }

  function firePlayerTool() {
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    if (selectedTool === 0) {
      // Hydro-Pulse: fast, reliable
      player.fireCooldown = 0.18;
      projectiles.push({
        x: player.x + Math.cos(angle) * 24,
        y: player.y + Math.sin(angle) * 24,
        vx: Math.cos(angle) * 680,
        vy: Math.sin(angle) * 680,
        radius: 7,
        damage: 22,
        type: 'hydro',
        color: '#5ef2ff'
      });
      playSound('shoot');
    } else if (selectedTool === 1) {
      // Bio-Net: wider, slows enemies
      player.fireCooldown = 0.42;
      projectiles.push({
        x: player.x + Math.cos(angle) * 24,
        y: player.y + Math.sin(angle) * 24,
        vx: Math.cos(angle) * 480,
        vy: Math.sin(angle) * 480,
        radius: 16,
        damage: 14,
        type: 'net',
        color: '#2ee6a6'
      });
      playSound('net');
    } else if (selectedTool === 2) {
      // Seed-Pod Heal: restores forest health
      if (healCooldown > 0) return;
      healCooldown = 4.0;
      player.fireCooldown = 0.4;
      forestHealth = Math.min(maxForestHealth, forestHealth + 18);
      updateHUD();
      playSound('heal');
      addFloatingText(SHORE_X, player.y, '+18% Forest Restored!', '#2ee6a6', 1.2);
      for (let i = 0; i < 16; i++) {
        particles.push({
          x: SHORE_X - 40 + Math.random() * 60,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 40,
          vy: -40 - Math.random() * 60,
          life: 0.9,
          maxLife: 0.9,
          color: '#2ee6a6',
          size: 4
        });
      }
    }
  }

  function spawnOceanWave() {
    const lvlNum = currentLevelIdx + 1;
    const strength = lvlNum === 1 ? 1 : 1 + Math.floor(Math.random() * Math.min(3, lvlNum)) + (lvlNum >= 4 ? 1 : 0);
    const height = 70 + strength * 26;
    oceanWaves.push({
      x: W + 30,
      y: 145 + Math.random() * (H - 145 - height),
      width: 22 + strength * 6,
      height,
      speed: lvlNum === 1 ? 95 + strength * 12 : 135 + lvlNum * 28 + strength * 18,
      strength,
      damage: lvlNum === 1 ? 3 + strength * 2 : 4 + strength * 4,
      hitPlayer: false
    });
  }

  function addWaterSplash(x, y, count = 14) {
  function addParticles(x, y, color, count = 10) {
      const a = Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI;
      const sp = 60 + Math.random() * 150;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color: i % 2 === 0 ? '#ffffff' : '#72efdd',
        size: 3 + Math.random() * 3.5
      });
    }
  }
  function addParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        color,
        size: 3 + Math.random() * 3
      });
    }
  }

  function addFloatingText(x, y, text, color, duration = 1.0) {
    floatingTexts.push({ x, y, text, color, life: duration, maxLife: duration });
  }

  function endGame(victory) {
    state = 'end';
    hud.classList.add('hidden');
    screenEnd.classList.remove('hidden');

    const badge = document.getElementById('end-badge');
    const title = document.getElementById('end-title');
    const desc = document.getElementById('end-desc');

    if (victory) {
      playSound('victory');
      badge.textContent = 'VICTORY';
      badge.className = 'badge success';
      title.textContent = 'Mangroves Saved!';
      desc.textContent = 'You defeated the Mega-Dredger and protected all 5 coastal sectors!';
    } else {
      playSound('defeat');
      badge.textContent = 'GAME OVER';
      badge.className = 'badge danger';
      title.textContent = 'The Forest Fell';
      desc.textContent = 'Pollution overwhelmed the mangrove roots. Regroup and try again!';
    }
    document.getElementById('end-score').textContent = score;
    document.getElementById('end-waves').textContent = `${Math.max(0, currentWave - (victory ? 0 : 1))} / ${LEVELS[currentLevelIdx].waves}`;
    document.getElementById('end-health').textContent = `${Math.max(0, Math.round(forestHealth))}%`;
  }

  // Main Update Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (state === 'playing') {
      update(dt, now / 1000);
    }
    render(now / 1000);
    requestAnimationFrame(loop);
  }

  function update(dt, time) {
    const lvl = LEVELS[currentLevelIdx];

    if (shakeTime > 0) shakeTime -= dt;
    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (healCooldown > 0) healCooldown -= dt;

    if (lvl.timeLimit) {
      const prevSec = Math.ceil(levelTimer);
      levelTimer -= dt;
      const curSec = Math.max(0, Math.ceil(levelTimer));
      hudTimer.textContent = `${curSec}s`;
      if (curSec !== prevSec && curSec <= 10 && curSec > 0) {
        playSound('countdown');
      }
      if (levelTimer <= 0) {
        levelTimer = 0;
        endGame(false);
        return;
      }
    }

    // Player movement
    let dx = 0, dy = 0;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }
    player.x = Math.max(SHORE_X + 20, Math.min(W - 80, player.x + dx * player.speed * dt));
    player.y = Math.max(36, Math.min(H - 36, player.y + dy * player.speed * dt));

    if (currentLevelIdx === 0 && tutorialStep === 0 && (dx !== 0 || dy !== 0)) {
      tutorialStep = 1;
      tutorialText.textContent = 'Step 2: Aim with Mouse & Left-Click (or Space) to clear debris!';
    }

    // Firing
    if ((mouse.down || keys[' ']) && player.fireCooldown <= 0) {
      firePlayerTool();
      if (currentLevelIdx === 0 && tutorialStep === 1) {
        tutorialStep = 2;
        tutorialText.textContent = 'Step 3: Press 3 (Plant) and click a glowing beach spot!';
      }
    }

    // Spawning
    if (waveEnemiesRemaining > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemy();
        waveEnemiesRemaining--;
        spawnTimer = lvl.spawnInterval * (0.8 + Math.random() * 0.4);
      }
    } else if (lvl.boss && currentWave === lvl.waves && !bossSpawned) {
      bossSpawned = true;
      spawnEnemy('boss');
      addFloatingText(W / 2, H / 2, 'WARNING: MEGA-DREDGER APPROACHING!', '#ff5c6c', 2.0);
    } else if (enemies.length === 0) {
      // Wave cleared
      levelProgress.totalWaves += 1;
      if (levelProgress.totalWaves >= 10) unlockAchievement('wave_survivor', 'Wave Survivor');
      if (currentWave < lvl.waves) {
        const waveBonus = 50 * currentWave;
        score += waveBonus;
        addFloatingText(W / 2, H / 2 - 70, `Wave Survived! +${waveBonus} pts`, '#ffd166', 1.3);
        currentWave++;
        setupWave();
        updateHUD();
      } else {
        // Level complete
        const levelBonus = 200 * lvl.num;
        const healthBonus = Math.round(forestHealth * 3);
        const coinBonus = coins;
        score += levelBonus + healthBonus + coinBonus;
        updateHUD();

        // Save progress, completed status, stars, best score, achievements, and unlock next level
        const earnedStars = forestHealth >= 85 ? 3 : forestHealth >= 55 ? 2 : 1;
        levelProgress.completed[currentLevelIdx] = true;
        levelProgress.stars[currentLevelIdx] = Math.max(levelProgress.stars[currentLevelIdx], earnedStars);
        levelProgress.bestScores[currentLevelIdx] = Math.max(levelProgress.bestScores[currentLevelIdx], score);
        if (currentLevelIdx + 1 < LEVELS.length) {
          levelProgress.unlocked[currentLevelIdx + 1] = true;
        }
        if (currentLevelIdx === 0) unlockAchievement('first_win', 'Coastal Guardian');
        if (forestHealth >= 90) unlockAchievement('untouched', 'Untouched Forest');
        if (levelProgress.completed.every(Boolean)) unlockAchievement('apex_hero', 'Apex Hero');
        saveProgress();

        if (currentLevelIdx < LEVELS.length - 1) {
          state = 'levelComplete';
          playSound('victory');
          const confettiColors = ['#2ee6a6', '#ffd166', '#5ef2ff', '#ff5c6c', '#ffffff'];
          for (let c = 0; c < 65; c++) {
            particles.push({
              x: Math.random() * W,
              y: -10 - Math.random() * 80,
              vx: (Math.random() - 0.5) * 180,
              vy: 90 + Math.random() * 180,
              life: 2.5,
              maxLife: 2.5,
              color: confettiColors[c % confettiColors.length],
              size: 4 + Math.random() * 4
            });
          }
          document.getElementById('level-complete-title').textContent = `Level ${lvl.num} Complete!`;
          document.getElementById('lc-stars').textContent = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
          document.getElementById('level-complete-desc').textContent =
            `${lvl.name} secured! Rewards: +${levelBonus} Level, +${healthBonus} Health, +${coinBonus} Coins.`;
          document.getElementById('lc-score').textContent = score;
          document.getElementById('lc-health').textContent = `${Math.round(forestHealth)}%`;
          screenLevelComplete.classList.remove('hidden');
        } else {
          endGame(true);
        }
        return;
      }
    }

    // Animated Ocean Wave Hazards
    for (const w of oceanWaves) {
      ctx.save();
      ctx.fillStyle = `rgba(114, 239, 221, ${0.22 + w.strength * 0.08})`;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 3 + w.strength * 0.6;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.quadraticCurveTo(w.x - w.width, w.y + w.height * 0.5, w.x, w.y + w.height);
      ctx.lineTo(w.x + w.width * 0.6, w.y + w.height);
      ctx.quadraticCurveTo(w.x - w.width * 0.3, w.y + w.height * 0.5, w.x + w.width * 0.6, w.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) {
        projectiles.splice(i, 1);
      }
    }

    // Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.slowTimer > 0) e.slowTimer -= dt;
      const spd = e.slowTimer > 0 ? e.speed * 0.45 : e.speed;
      e.x -= spd * dt;
      e.y += Math.sin(time * 2.5 + e.wobble) * 18 * dt;

      // Check collision with projectiles
      for (let j = projectiles.length - 1; j >= 0; j--) {
        const p = projectiles[j];
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist < e.radius + p.radius) {
          e.hp -= p.damage;
          if (p.type === 'net') e.slowTimer = 2.5;
          addParticles(p.x, p.y, p.color, 6);
          projectiles.splice(j, 1);
          playSound('hit');

          if (e.hp <= 0) {
            score += e.score;
            const coinGain = Math.max(8, Math.round(e.score * 0.6));
            coins += coinGain;
            playSound('coin');
            addParticles(e.x, e.y, e.color, 14);
            addFloatingText(e.x, e.y - 10, `+${e.score} | +${coinGain}c`, '#ffd166', 0.85);
            enemies.splice(i, 1);
            updateHUD();
            break;
          }
        }
      }

      // Check if enemy reached shoreline
      if (enemies[i] && e.x - e.radius <= SHORE_X) {
        forestHealth -= e.damage;
        shakeTime = 0.25;
        playSound('damage');
        addParticles(SHORE_X, e.y, '#ff5c6c', 14);
        addFloatingText(SHORE_X + 20, e.y, `-${e.damage}%`, '#ff5c6c', 1.0);
        enemies.splice(i, 1);
        updateHUD();

        if (forestHealth <= 0) {
          forestHealth = 0;
          updateHUD();
          endGame(false);
          return;
        }
      }
    }

    // Ocean Wave Hazards (increasing difficulty across 5 levels)
    waveHazardTimer -= dt;
    if (waveHazardTimer <= 0) {
      spawnOceanWave();
      waveHazardTimer = Math.max(1.8, 4.4 - currentLevelIdx * 0.55) + Math.random() * 1.2;
    }

    for (let i = oceanWaves.length - 1; i >= 0; i--) {
      const w = oceanWaves[i];
      w.x -= w.speed * dt;

      // Collision with Player Boat
      if (!w.hitPlayer &&
          player.x + player.radius > w.x - w.width / 2 &&
          player.x - player.radius < w.x + w.width / 2 &&
          player.y + player.radius > w.y &&
          player.y - player.radius < w.y + w.height) {
        w.hitPlayer = true;
        player.x = Math.max(SHORE_X + 20, player.x - 18 * w.strength);
        addWaterSplash(player.x, player.y, 12);
        playSound('hit');
      }

      // Collision with Shoreline / Mangroves
      if (w.x - w.width / 2 <= SHORE_X) {
        const impactY = w.y + w.height / 2;
        const prot = getProtectionAt(impactY);
        const finalDmg = Math.max(1, Math.round(w.damage * (1 - prot)));
        forestHealth -= finalDmg;
        if (prot > 0) {
          score += Math.round(prot * 40);
        }

        // Damage nearby protecting mangroves slightly
        for (let mIdx = mangroves.length - 1; mIdx >= 0; mIdx--) {
          const m = mangroves[mIdx];
          const spec = MANGROVE_VARIETIES[m.variety || 'medium'];
          const radius = 90 + spec.protection * 110;
          if (Math.abs(m.y - impactY) <= radius) {
            m.hp -= Math.round(w.damage * 0.6);
            m.hitFlash = 0.25;
            if (m.hp <= 0 && !m.destroying) {
              m.destroying = true;
              m.fade = 1;
              addParticles(m.x, m.y, '#289662', 16);
              addParticles(m.x, m.y, '#5c4033', 8);
              addFloatingText(m.x, m.y - 24, 'Tree Destroyed!', '#ff5c6c', 0.95);
              playSound('damage');
              if (selectedMangrove === m) selectedMangrove = null;
            }
          }
        }

        addWaterSplash(SHORE_X + 6, impactY, 18);
        addFloatingText(SHORE_X + 28, impactY, `Wave -${finalDmg}% (${Math.round(prot * 100)}% blocked)`, '#72efdd', 0.95);
        oceanWaves.splice(i, 1);
        updateHUD();
        if (forestHealth <= 0) {
          forestHealth = 0;
          updateHUD();
          endGame(false);
          return;
        }
      }
    }

    // Update Mangrove Animations (growing, hit flash, destroying)
    for (let i = mangroves.length - 1; i >= 0; i--) {
      const m = mangroves[i];
      if (m.growProgress !== undefined && m.growProgress < 1) {
        m.growProgress = Math.min(1, m.growProgress + dt * 1.4);
      }
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.destroying) {
        m.fade -= dt * 2.5;
        if (m.fade <= 0) mangroves.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Floating Leaves
    for (const lf of floatingLeaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.color;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // Clouds & Birds
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x > W + 120) c.x = -120;
    }
    for (const b of birds) {
      b.x += b.speed * dt;
      if (b.x > W + 40) {
        b.x = -40;
        b.y = 30 + Math.random() * 80;
      }
    }
    for (const lf of floatingLeaves) {
      lf.x += lf.vx * dt;
      lf.y += (lf.vy + Math.sin(time * 2 + lf.rot) * 8) * dt;
      lf.rot += lf.rotSpeed * dt;
      if (lf.x > W + 20) {
        lf.x = -20;
        lf.y = 140 + Math.random() * (H - 160);
      }
    }

    // Rain & Thunderstorms
    if (lvl.rain) {
      for (const r of raindrops) {
        r.x -= 120 * dt;
        r.y += r.speed * dt;
        if (r.y > H) {
          r.y = -20;
          r.x = Math.random() * (W + 100);
        }
      }
      if (currentLevelIdx >= 3) {
        if (lightningAlpha > 0) lightningAlpha = Math.max(0, lightningAlpha - dt * 2.5);
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightningAlpha = 0.65;
          lightningTimer = 3.0 + Math.random() * 4.0;
          shakeTime = 0.18;
        }
      }
    }
  }

  function render(time) {
    const lvl = LEVELS[currentLevelIdx] || LEVELS[0];
    ctx.save();

    if (shakeTime > 0 && screenShakeEnabled) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }

    const SKY_H = 130;

    // Level-Specific Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, SKY_H);
    skyGrad.addColorStop(0, lvl.skyTop || '#4cc9f0');
    skyGrad.addColorStop(1, lvl.skyBot || '#ffe5b4');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, SKY_H);

    // Glowing Sun / Moon & Rays
    const sunX = W - 150;
    const sunY = 58;
    if (lvl.sunColor) {
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 95);
      sunGlow.addColorStop(0, lvl.sunColor);
      sunGlow.addColorStop(1, 'rgba(255, 214, 102, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lvl.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drifting Clouds
    for (const c of clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.arc(22, -6, 24, 0, Math.PI * 2);
      ctx.arc(46, 0, 18, 0, Math.PI * 2);
      ctx.arc(22, 6, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Flying Tropical Birds
    ctx.strokeStyle = '#1d3557';
    ctx.lineWidth = 2;
    for (const b of birds) {
      const flap = Math.sin(time * 7 + b.flapOffset) * 5;
      ctx.beginPath();
      ctx.moveTo(b.x - b.size, b.y - flap);
      ctx.quadraticCurveTo(b.x - b.size * 0.4, b.y - 4, b.x, b.y);
      ctx.quadraticCurveTo(b.x + b.size * 0.4, b.y - 4, b.x + b.size, b.y - flap);
      ctx.stroke();
    }

    // Tropical Ocean Gradient
    const oceanGrad = ctx.createLinearGradient(0, SKY_H, 0, H);
    oceanGrad.addColorStop(0, '#18b6c9');
    oceanGrad.addColorStop(0.35, lvl.waterTop);
    oceanGrad.addColorStop(1, lvl.waterBot);
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, SKY_H, W, H - SKY_H);

    // Sunlight Shimmer on Water
    ctx.fillStyle = 'rgba(255, 243, 176, 0.12)';
    for (let s = 0; s < 7; s++) {
      const sy = SKY_H + 18 + s * 28;
      const sw = 90 - s * 8 + Math.sin(time * 3 + s) * 14;
      ctx.fillRect(sunX - sw / 2, sy, sw, 5);
    }

    // Animated Ocean Waves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2.5;
    for (let y = SKY_H + 28; y < H; y += 64) {
      ctx.beginPath();
      for (let x = SHORE_X; x <= W; x += 35) {
        const wy = y + Math.sin(x * 0.025 + time * 2.4 + y * 0.1) * 6;
        if (x === SHORE_X) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Sandy Beach & Shoreline
    const sandGrad = ctx.createLinearGradient(0, 0, SHORE_X, 0);
    sandGrad.addColorStop(0, '#d4a373');
    sandGrad.addColorStop(0.6, '#e9c46a');
    sandGrad.addColorStop(1, '#f4d58d');
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, SKY_H - 10);
    ctx.lineTo(SHORE_X, SKY_H - 10);
    for (let y = SKY_H - 10; y <= H; y += 28) {
      ctx.lineTo(SHORE_X + Math.sin(y * 0.04) * 12, y);
    }
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Animated White Seafoam on Sand
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let y = SKY_H - 10; y <= H; y += 28) {
      const fx = SHORE_X + 5 + Math.sin(y * 0.04 + time * 2.2) * 10;
      if (y === SKY_H - 10) ctx.moveTo(fx, y);
      else ctx.lineTo(fx, y);
    }
    ctx.stroke();

    // Mangrove trees
    for (const m of mangroves) {
      const spec = MANGROVE_VARIETIES[m.variety || 'medium'];
      const grow = m.growProgress !== undefined ? m.growProgress : 1;
      const sway = Math.sin(time * 1.8 + m.swayOffset) * 3.5 + (m.hitFlash > 0 ? Math.sin(time * 45) * 4 : 0);
      const leafSway = Math.cos(time * 2.6 + m.swayOffset) * 2.5;

      ctx.save();
      ctx.globalAlpha = m.destroying ? Math.max(0, m.fade) : 1;
      ctx.translate(m.x, m.y);
      const animScale = m.scale * (0.2 + 0.8 * grow) * (m.destroying ? Math.max(0.2, m.fade) : 1);
      ctx.scale(animScale, animScale);

      if (spec.aura) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.22)';
        ctx.beginPath();
        ctx.arc(0, -8, 36 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (selectedMangrove === m) {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Expanding Prop Roots
      ctx.strokeStyle = m.hitFlash > 0 ? '#ff8fa3' : '#5c4033';
      ctx.lineWidth = 4;
      for (let r = -spec.roots; r <= spec.roots; r++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 9 * grow, 18 * grow, r * 14 * grow, 32 * grow);
        ctx.stroke();
      }

      // Swaying Canopy & Moving Leaves
      ctx.fillStyle = m.hitFlash > 0 ? '#ff5c6c' : spec.canopy;
      ctx.beginPath();
      ctx.arc(sway, -10, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.hitFlash > 0 ? '#ffb3c1' : spec.highlight;
      ctx.beginPath();
      ctx.arc(sway - 8 + leafSway, -16, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Mangrove Health Bar (when damaged)
      if (m.hp < m.maxHp) {
        const bw = 38;
        const pct = Math.max(0, m.hp / m.maxHp);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(m.x - bw / 2, m.y - 46 * m.scale, bw, 5);
        ctx.fillStyle = pct > 0.5 ? '#2ee6a6' : pct > 0.25 ? '#ffb84d' : '#ff5c6c';
        ctx.fillRect(m.x - bw / 2, m.y - 46 * m.scale, bw * pct, 5);
      }
    }

    // Level 1 (5), Level 2 (7), Level 3 (8 shifting), Level 4 (10), Level 5 (12 shifting)
    if (state === 'playing' && currentLevelIdx <= 4) {
      const spotCount =
        currentLevelIdx === 0 ? 5 :
        currentLevelIdx === 1 ? 7 :
        currentLevelIdx === 2 ? 8 :
        currentLevelIdx === 3 ? 10 : 12;
      const stepY = (H - 210) / (spotCount - 1);
      for (let i = 0; i < spotCount; i++) {
        const isShifting = currentLevelIdx === 2 || currentLevelIdx === 4;
        const shiftX = isShifting ? Math.sin(time * 0.9 + i) * 18 : 0;
        const shiftY = isShifting ? Math.cos(time * 0.7 + i) * 10 : 0;
        const sx = 128 + shiftX;
        const sy = 165 + i * stepY + shiftY;
        ctx.save();
        ctx.strokeStyle = currentLevelIdx === 2 ? 'rgba(255, 184, 77, 0.6)' : 'rgba(46, 230, 166, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(sx, sy, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Planting Zone Highlight (Tool 3)
    if (state === 'playing' && selectedTool === 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(46, 230, 166, 0.10)';
      ctx.strokeStyle = 'rgba(46, 230, 166, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.fillRect(30, 145, SHORE_X - 42, H - 180);
      ctx.strokeRect(30, 145, SHORE_X - 42, H - 180);
      ctx.restore();
    }

    // Mangrove Planting Preview & Protection Radius (Tool 3)
    if (state === 'playing' && selectedTool === 2 && !findMangroveAt(mouse.x, mouse.y)) {
      const spec = MANGROVE_VARIETIES[selectedVariety];
      const valid = isValidPlantPos(mouse.x, mouse.y) && coins >= spec.cost;
      const protRadius = 90 + spec.protection * 110;
      ctx.save();
      ctx.translate(mouse.x, mouse.y);
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = valid ? '#2ee6a6' : '#ff5c6c';
      ctx.beginPath();
      ctx.arc(0, 0, protRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(0, -10, 26 * spec.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = valid ? '#ffffff' : '#ff5c6c';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, protRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Player Guardian Boat
    if (state !== 'menu') {
      const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(angle);

      // Boat hull
      ctx.fillStyle = '#eef9f6';
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(-16, -15);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-16, 15);
      ctx.closePath();
      ctx.fill();

      // Accent stripe
      ctx.fillStyle = '#2ee6a6';
      ctx.fillRect(-8, -5, 20, 10);
      ctx.restore();
    }

    // Animated Ocean Wave Hazards
    for (const w of oceanWaves) {
      ctx.save();
      ctx.fillStyle = `rgba(114, 239, 221, ${0.22 + w.strength * 0.08})`;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 3 + w.strength * 0.6;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.quadraticCurveTo(w.x - w.width, w.y + w.height * 0.5, w.x, w.y + w.height);
      ctx.lineTo(w.x + w.width * 0.6, w.y + w.height);
      ctx.quadraticCurveTo(w.x - w.width * 0.3, w.y + w.height * 0.5, w.x + w.width * 0.6, w.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const p of projectiles) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);

      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();

      if (e.slowTimer > 0) {
        ctx.strokeStyle = '#2ee6a6';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Health bar for damaged or boss enemies
      if (e.hp < e.maxHp || e.type === 'boss') {
        const bw = e.radius * 1.8;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-bw / 2, -e.radius - 12, bw, 6);
        ctx.fillStyle = '#ff5c6c';
        ctx.fillRect(-bw / 2, -e.radius - 12, bw * (e.hp / e.maxHp), 6);
      }
      ctx.restore();
    }

    // Ocean Wave Hazards (increasing difficulty across 5 levels)
    waveHazardTimer -= dt;
    if (waveHazardTimer <= 0) {
      spawnOceanWave();
      waveHazardTimer = Math.max(1.8, 4.4 - currentLevelIdx * 0.55) + Math.random() * 1.2;
    }

    for (let i = oceanWaves.length - 1; i >= 0; i--) {
      const w = oceanWaves[i];
      w.x -= w.speed * dt;

      // Collision with Player Boat
      if (!w.hitPlayer &&
          player.x + player.radius > w.x - w.width / 2 &&
          player.x - player.radius < w.x + w.width / 2 &&
          player.y + player.radius > w.y &&
          player.y - player.radius < w.y + w.height) {
        w.hitPlayer = true;
        player.x = Math.max(SHORE_X + 20, player.x - 18 * w.strength);
        addWaterSplash(player.x, player.y, 12);
        playSound('hit');
      }

      // Collision with Shoreline / Mangroves
      if (w.x - w.width / 2 <= SHORE_X) {
        const impactY = w.y + w.height / 2;
        const prot = getProtectionAt(impactY);
        const finalDmg = Math.max(1, Math.round(w.damage * (1 - prot)));
        forestHealth -= finalDmg;
        if (prot > 0) {
          score += Math.round(prot * 40);
        }

        // Damage nearby protecting mangroves slightly
        for (let mIdx = mangroves.length - 1; mIdx >= 0; mIdx--) {
          const m = mangroves[mIdx];
          const spec = MANGROVE_VARIETIES[m.variety || 'medium'];
          const radius = 90 + spec.protection * 110;
          if (Math.abs(m.y - impactY) <= radius) {
            m.hp -= Math.round(w.damage * 0.6);
            m.hitFlash = 0.25;
            if (m.hp <= 0 && !m.destroying) {
              m.destroying = true;
              m.fade = 1;
              addParticles(m.x, m.y, '#289662', 16);
              addParticles(m.x, m.y, '#5c4033', 8);
              addFloatingText(m.x, m.y - 24, 'Tree Destroyed!', '#ff5c6c', 0.95);
              playSound('damage');
              if (selectedMangrove === m) selectedMangrove = null;
            }
          }
        }

        addWaterSplash(SHORE_X + 6, impactY, 18);
        addFloatingText(SHORE_X + 28, impactY, `Wave -${finalDmg}% (${Math.round(prot * 100)}% blocked)`, '#72efdd', 0.95);
        oceanWaves.splice(i, 1);
        updateHUD();
        if (forestHealth <= 0) {
          forestHealth = 0;
          updateHUD();
          endGame(false);
          return;
        }
      }
    }

    // Update Mangrove Animations (growing, hit flash, destroying)
    for (let i = mangroves.length - 1; i >= 0; i--) {
      const m = mangroves[i];
      if (m.growProgress !== undefined && m.growProgress < 1) {
        m.growProgress = Math.min(1, m.growProgress + dt * 1.4);
      }
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.destroying) {
        m.fade -= dt * 2.5;
        if (m.fade <= 0) mangroves.splice(i, 1);
      }
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Leaves
    for (const lf of floatingLeaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.color;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts
    ctx.font = 'bold 16px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // Clouds & Birds
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x > W + 120) c.x = -120;
    }
    for (const b of birds) {
      b.x += b.speed * dt;
      if (b.x > W + 40) {
        b.x = -40;
        b.y = 30 + Math.random() * 80;
      }
    }
    for (const lf of floatingLeaves) {
      lf.x += lf.vx * dt;
      lf.y += (lf.vy + Math.sin(time * 2 + lf.rot) * 8) * dt;
      lf.rot += lf.rotSpeed * dt;
      if (lf.x > W + 20) {
        lf.x = -20;
        lf.y = 140 + Math.random() * (H - 160);
      }
    }

    // Rain & Lightning overlay for storm levels
    if (lvl.rain && state === 'playing') {
      ctx.strokeStyle = 'rgba(180, 225, 255, 0.35)';
      ctx.lineWidth = currentLevelIdx >= 3 ? 2 : 1.5;
      ctx.beginPath();
      for (const r of raindrops) {
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 5, r.y + r.len);
      }
      ctx.stroke();

      if (lightningAlpha > 0) {
        ctx.fillStyle = `rgba(220, 240, 255, ${lightningAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    ctx.restore();
  }

  initMangroves();
  initScenery();
  requestAnimationFrame(loop);
})();
