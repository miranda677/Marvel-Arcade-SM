const thorScreen = document.querySelector("#thor-screen");
const thorCanvas = document.querySelector("#thor-canvas");
const thorContext = thorCanvas.getContext("2d");
const thorJoystick = document.querySelector("#thor-joystick");
const thorJoystickThumb = thorJoystick.querySelector(".thor-joystick-thumb");
const thorMenu = document.querySelector("#thor-menu");
const thorPause = document.querySelector("#thor-pause");
const thorGameOver = document.querySelector("#thor-game-over");
const thorDifficultyButtons = document.querySelectorAll("[data-thor-difficulty]");
const thorScoreElement = document.querySelector("#thor-score");
const thorWaveElement = document.querySelector("#thor-wave");
const thorHealthFill = document.querySelector("#thor-health-fill");
const thorHealthTrack = document.querySelector(".thor-health-track");
const thorHealthValue = document.querySelector("#thor-health-value");
const thorShieldValue = document.querySelector("#thor-shield-value");
const thorComboValue = document.querySelector("#thor-combo-value");
const thorFuryValue = document.querySelector("#thor-fury-value");
const thorFuryTrack = document.querySelector(".thor-special-track span");
const thorBossHealth = document.querySelector("#thor-boss-health");
const thorBossName = document.querySelector("#thor-boss-name");
const thorBossValue = document.querySelector("#thor-boss-value");
const thorBossFill = document.querySelector("#thor-boss-fill");
const thorBossTrack = document.querySelector(".thor-boss-track");
const thorBestElement = document.querySelector("#thor-best");
const thorDifficultyLabel = document.querySelector("#thor-record-difficulty");
const thorDifficultyNames = { easy: "FÁCIL", medium: "MÉDIO", hard: "DIFÍCIL" };
const thorDifficultySettings = {
  easy: {
    playerSpeed: 300, playerHealth: 5, enemySpeed: 0.78, enemyFireDelay: 2.5,
    spawnDelay: 1.1, maxEnemies: 3, baseEnemies: 3, bossHealth: 32, bossFireDelay: 1.55
  },
  medium: {
    playerSpeed: 320, playerHealth: 5, enemySpeed: 1, enemyFireDelay: 1.8,
    spawnDelay: 0.82, maxEnemies: 4, baseEnemies: 4, bossHealth: 44, bossFireDelay: 1.2
  },
  hard: {
    playerSpeed: 340, playerHealth: 5, enemySpeed: 1.28, enemyFireDelay: 1.2,
    spawnDelay: 0.58, maxEnemies: 6, baseEnemies: 6, bossHealth: 58, bossFireDelay: 0.88
  }
};
const thorRecordsKey = "marvelArcadeThorRecords";
const thorKeys = new Set();
const thorTouchControls = new Set();
let thorJoystickInput = { x: 0, y: 0 };
let thorJoystickPointerId = null;
const thorEnemies = [];
const thorFriendlyBolts = [];
const thorEnemyBolts = [];
const thorParticles = [];
const thorStars = [];
const thorBossMarks = [];
const thorBossWarnings = [];
const thorRecoveryItems = [];
const thorFuryEffects = [];
const thorWeaponDrops = [];
const thorHammer = { active: false, x: 0, y: 0, vx: 0, phase: 0, life: 0, cooldown: 0, hitIds: new Set(), returning: false };
const thorTransition = document.querySelector("#thor-transition");
const thorTransitionKicker = document.querySelector("#thor-transition-kicker");
const thorTransitionTitle = document.querySelector("#thor-transition-title");
const thorTransitionDetail = document.querySelector("#thor-transition-detail");

let thorDifficulty = "medium";
let thorState = "menu";
let thorFrameId = 0;
let thorLastFrame = 0;
let thorWidth = 0;
let thorHeight = 0;
let thorPixelRatio = 1;
let thorPlayer = { x: 0, y: 0, radius: 16, health: 5, maxHealth: 5, invulnerable: 0, shotTimer: 0, phase: 0, tilt: 0, shieldTime: 0, shieldCooldown: 0, shieldActivating: 0 };
let thorFuryEnergy = 0;
let thorCombo = 1;
let thorComboTimer = 0;
let thorBoss = null;
let thorWorldWidth = 0;
let thorWorldHeight = 0;
let thorCameraX = 0;
let thorCameraY = 0;
let thorFormationIndex = 0;
let thorWeaponUpgrade = { type: "standard", level: 0, time: 0 };
let thorScore = 0;
let thorWave = 1;
let thorSpawnsRemaining = 0;
let thorSpawnTimer = 0;
let thorBossSpawnTimer = 0;
let thorBossPending = false;
let thorIntermission = null;
let thorBannerTimer = 0;
let thorBannerText = "";
let thorWavePlanned = 0;
let thorWaveEliminated = 0;
let thorWaveRestTimer = 0;
let thorWaveRestActive = false;
let thorBossTransitionTimer = 0;
let thorBossTransitionActive = false;
let thorStarOffset = 0;
let thorShake = 0;
let thorRecordWarningShown = false;

function emptyThorRecords() {
  return { easy: 0, medium: 0, hard: 0 };
}

function readThorRecords() {
  let saved;
  try {
    saved = window.localStorage.getItem(thorRecordsKey);
  } catch (error) {
    showMessage("Não foi possível acessar o armazenamento dos recordes do Thor neste navegador.");
    return emptyThorRecords();
  }

  if (!saved) return emptyThorRecords();

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    if (!thorRecordWarningShown) {
      showMessage("Os recordes do Thor estão inválidos; novos recordes serão iniciados.");
      thorRecordWarningShown = true;
    }
    return emptyThorRecords();
  }

  const records = emptyThorRecords();
  let invalidRecord = !parsed || typeof parsed !== "object" || Array.isArray(parsed);
  Object.keys(thorDifficultyNames).forEach((difficulty) => {
    const value = parsed && parsed[difficulty];
    if (Number.isSafeInteger(value) && value >= 0) {
      records[difficulty] = value;
    } else if (value !== undefined) {
      invalidRecord = true;
    }
  });
  if (invalidRecord && !thorRecordWarningShown) {
    showMessage("Alguns recordes do Thor estão inválidos e foram reiniciados.");
    thorRecordWarningShown = true;
  }
  return records;
}

function updateThorRecord() {
  thorDifficultyLabel.textContent = thorDifficultyNames[thorDifficulty];
  thorBestElement.textContent = readThorRecords()[thorDifficulty].toLocaleString("pt-BR");
}

function saveThorRecord() {
  const records = readThorRecords();
  const isNewRecord = thorScore > records[thorDifficulty];
  if (isNewRecord) {
    records[thorDifficulty] = thorScore;
    try {
      window.localStorage.setItem(thorRecordsKey, JSON.stringify(records));
    } catch (error) {
      showMessage("A batalha terminou, mas o navegador não permitiu salvar o recorde do Thor.");
      updateThorRecord();
      return false;
    }
  }
  updateThorRecord();
  return isNewRecord;
}

function setThorDifficulty(difficulty) {
  if (!Object.prototype.hasOwnProperty.call(thorDifficultySettings, difficulty)) return;
  thorDifficulty = difficulty;
  thorDifficultyButtons.forEach((button) => {
    const selected = button.dataset.thorDifficulty === difficulty;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  updateThorRecord();
  if (thorState === "menu") {
    thorPlayer.maxHealth = 5;
    thorPlayer.health = thorPlayer.maxHealth;
    updateThorHealth();
  }
}

function resizeThorCanvas() {
  const bounds = thorCanvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
  if (bounds.width === thorWidth && bounds.height === thorHeight && ratio === thorPixelRatio) return;
  const previousWidth = thorWidth;
  const previousHeight = thorHeight;
  thorWidth = bounds.width;
  thorHeight = bounds.height;
  thorPixelRatio = ratio;
  thorCanvas.width = Math.round(thorWidth * ratio);
  thorCanvas.height = Math.round(thorHeight * ratio);
  thorContext.setTransform(ratio, 0, 0, ratio, 0, 0);

  const pocket = thorWidth < 600;
  const nextWorldWidth = pocket ? Math.max(thorWidth * 1.08, 520) : Math.max(thorWidth * 1.5, 1150);
  const nextWorldHeight = pocket ? Math.max(thorHeight * 1.12, 430) : Math.max(thorHeight * 1.28, 620);
  const previousWorldWidth = thorWorldWidth || nextWorldWidth;
  const previousWorldHeight = thorWorldHeight || nextWorldHeight;
  thorWorldWidth = nextWorldWidth;
  thorWorldHeight = nextWorldHeight;

  if (previousWidth && previousHeight) {
    thorPlayer.x *= thorWorldWidth / previousWorldWidth;
    thorPlayer.y *= thorWorldHeight / previousWorldHeight;
    thorEnemies.forEach((enemy) => {
      enemy.x *= thorWorldWidth / previousWorldWidth;
      enemy.y *= thorWorldHeight / previousWorldHeight;
    });
    thorFriendlyBolts.concat(thorEnemyBolts).forEach((bolt) => {
      bolt.x *= thorWorldWidth / previousWorldWidth;
      bolt.y *= thorWorldHeight / previousWorldHeight;
    });
    if (thorBoss) {
      thorBoss.x *= thorWorldWidth / previousWorldWidth;
      thorBoss.y *= thorWorldHeight / previousWorldHeight;
    }
  } else {
    thorPlayer.x = thorWorldWidth * 0.18;
    thorPlayer.y = thorWorldHeight * 0.5;
  }
  thorCameraX = thorClamp(thorPlayer.x - thorWidth * 0.36, 0, Math.max(0, thorWorldWidth - thorWidth));
  thorCameraY = thorClamp(thorPlayer.y - thorHeight * 0.5, 0, Math.max(0, thorWorldHeight - thorHeight));
  createThorStars();
}

function createThorStars() {
  thorStars.length = 0;
  const count = Math.max(70, Math.floor((thorWorldWidth * thorWorldHeight) / 5200));
  for (let index = 0; index < count; index += 1) {
    const depth = Math.random();
    thorStars.push({
      x: Math.random() * thorWorldWidth,
      y: Math.random() * thorWorldHeight,
      size: 0.45 + depth * 2.15,
      speed: 8 + depth * depth * 48,
      alpha: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      depth
    });
  }
}

function openThor() {
  thorScreen.hidden = false;
  thorScreen.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  resizeThorCanvas();
  resetThor(false);
  updateThorRecord();
  thorFrameId = window.requestAnimationFrame(thorFrame);
  document.querySelector("#thor-start").focus();
}

function closeThor() {
  thorScreen.hidden = true;
  thorScreen.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  window.cancelAnimationFrame(thorFrameId);
  thorFrameId = 0;
  clearThorControls();
}

function resetThor(startImmediately) {
  thorEnemies.length = 0;
  thorFriendlyBolts.length = 0;
  thorEnemyBolts.length = 0;
  thorParticles.length = 0;
  thorWeaponDrops.length = 0;
  thorRecoveryItems.length = 0;
  thorFuryEffects.length = 0;
  thorWeaponUpgrade = { type: "standard", level: 0, time: 0 };
  thorHammer.active = false;
  thorHammer.cooldown = 0;
  thorHammer.hitIds.clear();
  thorBossMarks.length = 0;
  thorBossWarnings.length = 0;
  if (thorTransition) {
    thorTransition.hidden = false;
    thorTransition.className = "thor-transition";
    thorTransitionKicker.textContent = "WAVE COMPLETED";
    thorTransitionTitle.textContent = `ONDA ${thorWave}`;
    thorTransitionDetail.textContent = "PREPARE FOR THE NEXT WAVE";
  }
  thorFuryEnergy = 0;
  thorCombo = 1;
  thorComboTimer = 0;
  thorBoss = null;
  thorScore = 0;
  thorWave = 1;
  thorSpawnsRemaining = 0;
  thorSpawnTimer = 0;
  thorBossSpawnTimer = 0;
  thorBossPending = false;
  thorIntermission = null;
  thorBannerTimer = 0;
  thorShake = 0;
  thorWavePlanned = 0;
  thorWaveEliminated = 0;
  thorWaveRestTimer = 0;
  thorWaveRestActive = false;
  thorBossTransitionTimer = 0;
  thorBossTransitionActive = false;
  if (thorTransition) thorTransition.hidden = true;
  const settings = thorDifficultySettings[thorDifficulty];
  thorPlayer = {
    x: thorWorldWidth ? thorWorldWidth * 0.18 : thorWidth * 0.18,
    y: thorWorldHeight ? thorWorldHeight * 0.5 : thorHeight * 0.5,
    radius: 16,
    health: settings.playerHealth,
    maxHealth: settings.playerHealth,
    invulnerable: 0,
    shotTimer: 0,
    phase: 0,
    tilt: 0,
    shieldTime: 0,
    shieldCooldown: 0,
    shieldActivating: 0
  };
  thorMenu.hidden = startImmediately;
  thorPause.hidden = true;
  thorGameOver.hidden = true;
  thorBossHealth.hidden = true;
  thorState = startImmediately ? "playing" : "menu";
  thorKeys.clear();
  thorTouchControls.clear();
  resetThorJoystick();
  thorBannerText = startImmediately ? `ONDA ${thorWave}` : "";
  thorBannerTimer = startImmediately ? 1.7 : 0;
  const pauseButton = document.querySelector("#thor-pause-button");
  pauseButton.disabled = !startImmediately;
  pauseButton.textContent = "PAUSAR";
  updateThorScoreboard();
  updateThorHealth();
  if (startImmediately) prepareThorWave();
  thorLastFrame = 0;
}

function prepareThorWave() {
  thorEnemies.length = 0;
  thorFriendlyBolts.length = 0;
  thorEnemyBolts.length = 0;
  thorBossMarks.length = 0;
  thorBossWarnings.length = 0;
  thorIntermission = null;
  const cycleWave = ((thorWave - 1) % 7) + 1;
  if (cycleWave === 7) {
    thorSpawnsRemaining = 0;
    thorWavePlanned = 1;
    thorWaveEliminated = 0;
    thorBossPending = true;
    thorBossSpawnTimer = 1.4;
    thorBossTransitionActive = true;
    thorBossTransitionTimer = 2.8;
    if (thorTransition) {
      thorTransition.hidden = false;
      thorTransition.className = "thor-transition is-boss";
      thorTransitionKicker.textContent = "WARNING";
      thorTransitionTitle.textContent = "BOSS APPROACHING";
      thorTransitionDetail.textContent = "THE VOID TITAN";
    }
    thorBannerText = "";
    thorBannerTimer = 0;
  } else {
    const settings = thorDifficultySettings[thorDifficulty];
    const cycle = Math.floor((thorWave - 1) / 7);
    const pocket = thorWidth < 600;
    const baseCount = pocket
      ? Math.min(settings.baseEnemies, cycleWave <= 2 ? 3 : 4)
      : settings.baseEnemies;
    thorSpawnsRemaining = baseCount + Math.floor((cycleWave - 1) * 0.75) + cycle * (pocket ? 1 : 2);
    thorSpawnsRemaining = pocket ? Math.min(thorSpawnsRemaining, 10) : thorSpawnsRemaining;
    thorWavePlanned = thorSpawnsRemaining;
    thorWaveEliminated = 0;
    thorSpawnTimer = pocket ? 0.78 : 0.55;
    thorBossPending = false;
    const waveNames = {
      1: "DRONES DE NIDAVELLIR",
      2: "DRONES E INTERCEPTADORES",
      3: "CRUZADORES DE KREE",
      4: "CONJURADORES E INTERCEPTADORES",
      5: "SENTINELAS E SERPENTES",
      6: "ALIANÇA DAS SOMBRAS"
    };
    thorBannerText = waveNames[cycleWave] || `ONDA ${thorWave}`;
    thorBannerTimer = 1.5;
  }
  updateThorScoreboard();
}

function updateThorScoreboard() {
  thorScoreElement.textContent = thorScore.toLocaleString("pt-BR");
  thorWaveElement.textContent = thorWave;
  const hudRecord = document.querySelector("#thor-hud-record");
  if (hudRecord) hudRecord.textContent = readThorRecords()[thorDifficulty].toLocaleString("pt-BR");
  const progressValue = document.querySelector("#thor-wave-progress-value");
  const progressFill = document.querySelector("#thor-wave-progress-fill");
  if (progressValue) progressValue.textContent = `${thorWaveEliminated}/${thorWavePlanned}`;
  if (progressFill) {
    const ratio = thorWavePlanned > 0 ? thorWaveEliminated / thorWavePlanned : 0;
    progressFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
  }
  updateThorPowerInterface();
}

function updateThorHealth() {
  const maxHealth = 5;
  thorPlayer.maxHealth = 5;
  const health = Math.max(0, thorPlayer.health);
  const ratio = Math.max(0, health / maxHealth);
  thorHealthFill.style.width = `${ratio * 100}%`;
  thorHealthTrack.setAttribute("aria-valuemax", String(maxHealth));
  thorHealthTrack.setAttribute("aria-valuenow", String(health));
  thorHealthValue.textContent = `${health} / ${maxHealth}`;
  const healthIcons = document.querySelector("#thor-health-icons");
  if (healthIcons) {
    healthIcons.replaceChildren();
    for (let index = 0; index < maxHealth; index += 1) {
      const icon = document.createElement("i");
      if (index >= health) icon.className = "is-empty";
      healthIcons.appendChild(icon);
    }
  }
  updateThorPowerInterface();
}

function updateThorPowerInterface() {
  if (thorShieldValue) {
    thorShieldValue.textContent = thorPlayer.shieldTime > 0
      ? `${thorPlayer.shieldTime.toFixed(1)} s`
      : thorPlayer.shieldCooldown > 0
        ? `REC. ${thorPlayer.shieldCooldown.toFixed(1)} s`
        : "PRONTO";
  }
  if (thorFuryValue) {
    thorFuryValue.textContent = thorHammer.active
      ? "LANÇADO"
      : thorHammer.cooldown > 0
        ? `REC. ${thorHammer.cooldown.toFixed(1)} s`
        : `${Math.floor(thorFuryEnergy)}%`;
  }
  if (thorFuryTrack) thorFuryTrack.style.width = `${thorFuryEnergy}%`;
  const furyTrack = document.querySelector(".thor-special-track");
  if (furyTrack) furyTrack.setAttribute("aria-valuenow", String(Math.floor(thorFuryEnergy)));
  if (thorComboValue) thorComboValue.textContent = `X${thorCombo}`;
  const weaponValue = document.querySelector("#thor-weapon-value");
  if (weaponValue) {
    const weaponNames = {
      standard: "PADRÃO",
      double: "DISPARO DUPLO",
      triple: "DISPARO TRIPLO",
      concentrated: "CONCENTRADO",
      rapid: "RAJADA RÁPIDA",
      energy: "ENERGIA"
    };
    weaponValue.textContent = thorWeaponUpgrade.time > 0
      ? `${weaponNames[thorWeaponUpgrade.type]} ${Math.ceil(thorWeaponUpgrade.time)}s`
      : "PADRÃO";
  }
  const furyButton = document.querySelector("#thor-fury-button");
  if (furyButton) furyButton.disabled = thorState !== "playing" || thorFuryEnergy < 100 || thorHammer.active || thorHammer.cooldown > 0;
  const shieldButton = document.querySelector("#thor-shield-button");
  if (shieldButton) shieldButton.disabled = thorState !== "playing" || thorPlayer.shieldTime > 0 || thorPlayer.shieldCooldown > 0;
}

function updateThorBossHealth() {
  if (!thorBoss) {
    thorBossHealth.hidden = true;
    return;
  }
  const ratio = Math.max(0, thorBoss.hp / thorBoss.maxHp);
  thorBossHealth.hidden = false;
  thorBossName.textContent = thorBoss.name;
  thorBossValue.textContent = `${thorBoss.hp} / ${thorBoss.maxHp}`;
  thorBossFill.style.width = `${ratio * 100}%`;
  thorBossTrack.setAttribute("aria-valuemax", String(thorBoss.maxHp));
  thorBossTrack.setAttribute("aria-valuenow", String(thorBoss.hp));
}

function thorClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function thorDistanceSquared(first, second) {
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  return dx * dx + dy * dy;
}

function defeatThorEnemy(enemy, enemyIndex) {
  thorWaveEliminated = Math.min(thorWavePlanned, thorWaveEliminated + 1);
  thorScore += enemy.score * thorCombo;
  thorFuryEnergy = Math.min(100, thorFuryEnergy + 10);
  thorCombo = Math.min(5, thorCombo + 1);
  thorComboTimer = 5;
  addThorRecoveryItem(enemy);
  addThorWeaponDrop(enemy);
  if (enemyIndex >= 0) thorEnemies.splice(enemyIndex, 1);
  else {
    const index = thorEnemies.indexOf(enemy);
    if (index >= 0) thorEnemies.splice(index, 1);
  }
  updateThorScoreboard();
}

function spawnThorEnemy() {
  const cycleWave = ((thorWave - 1) % 7) + 1;
  const cycle = Math.floor((thorWave - 1) / 7);
  const roll = Math.random();
  let visualType = "nidavellir";
  if (cycleWave === 1) visualType = "nidavellir";
  if (cycleWave === 2) visualType = roll < 0.55 ? "nidavellir" : "sakaar";
  if (cycleWave === 3) visualType = "kree";
  if (cycleWave === 4) visualType = roll < 0.55 ? "void" : "sakaar";
  if (cycleWave === 5) visualType = roll < 0.55 ? "corrupted" : "serpent";
  if (cycleWave === 6) {
    if (roll < 0.18) visualType = "nidavellir";
    else if (roll < 0.36) visualType = "sakaar";
    else if (roll < 0.54) visualType = "kree";
    else if (roll < 0.72) visualType = "void";
    else if (roll < 0.86) visualType = "corrupted";
    else visualType = "serpent";
  }
  if (cycleWave >= 8) {
    const classes = ["nidavellir", "sakaar", "kree", "void", "corrupted", "serpent"];
    visualType = classes[Math.floor(Math.random() * classes.length)];
  }

  const enemySettings = {
    nidavellir: { radius: 19, hp: 2, speed: 95, score: 100, fireDelay: 1.8, collisionDamage: 1 },
    sakaar: { radius: 15, hp: 1, speed: 190, score: 150, fireDelay: 2.1, collisionDamage: 1 },
    kree: { radius: 25, hp: 10, speed: 45, score: 300, fireDelay: 2.5, collisionDamage: 2 },
    void: { radius: 21, hp: 5, speed: 65, score: 250, fireDelay: 2.8, collisionDamage: 1 },
    corrupted: { radius: 23, hp: 8, speed: 80, score: 400, fireDelay: 2, collisionDamage: 2 },
    serpent: { radius: 17, hp: 6, speed: 125, score: 500, fireDelay: 2.4, collisionDamage: 2 }
  }[visualType];
  const healthScale = cycle > 0 ? cycle : 0;
  const radius = enemySettings.radius;
  const spawnPadding = radius + 12;
  const pocket = thorWidth < 600;
  const formations = pocket
    ? ["horizontal", "diagonal", "top", "lateral", "center"]
    : ["horizontal", "diagonal", "center", "surround", "top", "lateral", "mixed"];
  const formation = formations[thorFormationIndex % formations.length];
  thorFormationIndex += 1;
  let x;
  let y;
  let targetX;
  let targetY;

  if (formation === "horizontal") {
    targetX = thorWorldWidth * (pocket ? 0.78 : 0.68 + Math.random() * 0.18);
    targetY = thorWorldHeight * (0.22 + Math.random() * 0.56);
    x = thorCameraX + thorWidth + radius + 28;
    y = targetY;
  } else if (formation === "diagonal") {
    targetX = thorWorldWidth * (0.62 + Math.random() * 0.22);
    targetY = roll < 0.5 ? thorWorldHeight * 0.24 : thorWorldHeight * 0.76;
    x = thorCameraX + thorWidth + radius + 28;
    y = roll < 0.5 ? thorCameraY - radius - 28 : thorCameraY + thorHeight + radius + 28;
  } else if (formation === "center") {
    targetX = thorWorldWidth * (0.66 + Math.random() * 0.16);
    targetY = thorWorldHeight * (0.38 + Math.random() * 0.24);
    x = thorCameraX + thorWidth + radius + 28;
    y = targetY;
  } else if (formation === "surround") {
    targetX = thorWorldWidth * (0.58 + Math.random() * 0.28);
    targetY = thorPlayer.y + (roll < 0.5 ? -1 : 1) * (120 + Math.random() * 150);
    x = thorCameraX + thorWidth + radius + 28;
    y = roll < 0.5 ? thorCameraY - radius - 28 : thorCameraY + thorHeight + radius + 28;
  } else if (formation === "top") {
    targetX = thorWorldWidth * (0.48 + Math.random() * 0.48);
    targetY = thorWorldHeight * (0.18 + Math.random() * 0.36);
    x = targetX;
    y = thorCameraY - radius - 32;
  } else if (formation === "lateral") {
    targetX = thorWorldWidth * (0.68 + Math.random() * 0.18);
    targetY = thorWorldHeight * (0.18 + Math.random() * 0.64);
    x = thorCameraX + thorWidth + radius + 28;
    y = targetY;
  } else {
    targetX = thorWorldWidth * (0.52 + Math.random() * 0.44);
    targetY = spawnPadding + Math.random() * Math.max(1, thorWorldHeight - spawnPadding * 2);
    x = thorCameraX + thorWidth + radius + 28;
    y = targetY;
  }

  targetY = thorClamp(targetY, spawnPadding, thorWorldHeight - spawnPadding);
  if (Math.abs(targetY - thorPlayer.y) < (pocket ? 90 : 68)) {
    targetY = targetY < thorPlayer.y
      ? thorClamp(targetY - (pocket ? 105 : 80), spawnPadding, thorWorldHeight - spawnPadding)
      : thorClamp(targetY + (pocket ? 105 : 80), spawnPadding, thorWorldHeight - spawnPadding);
  }
  thorEnemies.push({
    visualType,
    formation,
    x,
    y,
    targetX,
    targetY,
    entered: false,
    entryTimer: visualType === "kree" ? 2.1 : visualType === "serpent" ? 1.75 : visualType === "void" || visualType === "corrupted" ? 1.55 : 1.15,
    entryDuration: visualType === "kree" ? 2.1 : visualType === "serpent" ? 1.75 : visualType === "void" || visualType === "corrupted" ? 1.55 : 1.15,
    teleporting: false,
    teleportTimer: 0,
    teleportDuration: 0.55,
    radius,
    hp: enemySettings.hp + healthScale,
    maxHp: enemySettings.hp + healthScale,
    speed: enemySettings.speed * (pocket ? 0.82 : 1),
    score: enemySettings.score,
    collisionDamage: enemySettings.collisionDamage,
    fireTimer: enemySettings.fireDelay,
    fireDelay: enemySettings.fireDelay,
    chargeTimer: 0,
    chargeReady: false,
    phase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    history: []
  });
}

function spawnThorBoss() {
  thorBoss = {
    kind: "titan",
    name: "THE VOID TITAN",
    x: thorWorldWidth * 1.05,
    y: thorWorldHeight * 0.5,
    entryX: thorWorldWidth * 1.05,
    radius: 62,
    hp: 300,
    maxHp: 300,
    phase: 0,
    fireTimer: 2.2,
    hitFlash: 0,
    specialTimer: 3,
    special: null,
    specialTimerLeft: 0,
    entering: true,
    defeated: false
  };
  thorBossPending = false;
  thorBannerText = "THE VOID TITAN";
  thorBannerTimer = 2;
  updateThorBossHealth();
}

function createThorBurst(x, y, color, amount, speed = 180) {
  const available = Math.max(0, 500 - thorParticles.length);
  for (let index = 0; index < Math.min(amount, available); index += 1) {
    const angle = (Math.PI * 2 * index) / amount + Math.random() * 0.2;
    const velocity = speed * (0.45 + Math.random() * 0.65);
    const life = 0.28 + Math.random() * 0.4;
    thorParticles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life,
      maxLife: life,
      size: 1.5 + Math.random() * 3,
      color
    });
  }
}

function addThorRecoveryItem(enemy) {
  if (thorPlayer.health >= thorPlayer.maxHealth) return;
  if (Math.random() > 0.12) return;
  if (thorRecoveryItems.length >= 6) return;
  thorRecoveryItems.push({
    x: enemy.x,
    y: enemy.y,
    radius: 10,
    phase: 0,
    life: 8
  });
}

function addThorWeaponDrop(enemy) {
  if (thorWeaponDrops.length >= 4) return;
  const resistanceBonus = enemy.visualType === "kree" || enemy.visualType === "corrupted" ? 0.1 : 0;
  if (Math.random() > 0.09 + resistanceBonus) return;
  const types = ["double", "triple", "concentrated", "rapid", "energy"];
  thorWeaponDrops.push({
    x: enemy.x,
    y: enemy.y,
    type: types[Math.floor(Math.random() * types.length)],
    radius: 11,
    phase: Math.random() * Math.PI * 2,
    life: 18
  });
}

function fireThorPlayerBolt() {
  const weapon = thorWeaponUpgrade;
  const addBolt = (yOffset, vx, vy, radius, damage, kind) => {
    thorFriendlyBolts.push({
      x: thorPlayer.x + thorPlayer.radius + 3,
      y: thorPlayer.y + yOffset,
      vx,
      vy,
      radius,
      damage,
      kind,
      life: 1.8
    });
  };
  if (weapon.type === "double") {
    addBolt(-7, 650, -18, 5, 1, "double");
    addBolt(7, 650, 18, 5, 1, "double");
  } else if (weapon.type === "triple") {
    addBolt(-9, 650, -85, 5, 1, "triple");
    addBolt(0, 650, 0, 5, 1, "triple");
    addBolt(9, 650, 85, 5, 1, "triple");
  } else if (weapon.type === "concentrated") {
    addBolt(0, 720, 0, 9, 3, "concentrated");
  } else if (weapon.type === "rapid") {
    addBolt(0, 700, Math.sin(thorPlayer.phase * 3) * 12, 4, 1, "rapid");
  } else if (weapon.type === "energy") {
    addBolt(0, 680, Math.sin(thorPlayer.phase * 3) * 12, 6, 2, "energy");
  } else {
    addBolt(0, 650, Math.sin(thorPlayer.phase * 3) * 12, 5, 1, "standard");
  }
  createThorBurst(thorPlayer.x + thorPlayer.radius, thorPlayer.y, "#ffe16b", 4, 56);
}

function fireThorEnemyBolt(enemy) {
  const angle = Math.atan2(thorPlayer.y - enemy.y, thorPlayer.x - enemy.x);
  const speedScale = thorWidth < 600 ? 0.82 : 1;
  const visualType = enemy.visualType;
  if (visualType === "nidavellir") {
    thorEnemyBolts.push({ x: enemy.x + enemy.radius, y: enemy.y, vx: Math.cos(angle) * 210 * speedScale, vy: Math.sin(angle) * 210 * speedScale, radius: 5, life: 3.2, kind: "red" });
  } else if (visualType === "sakaar") {
    for (let index = -1; index <= 1; index += 1) {
      thorEnemyBolts.push({ x: enemy.x + enemy.radius, y: enemy.y, vx: Math.cos(angle + index * 0.08) * 260 * speedScale, vy: Math.sin(angle + index * 0.08) * 260 * speedScale, radius: 4, life: 2.8, kind: "rapid" });
    }
  } else if (visualType === "kree") {
    for (let index = -1; index <= 1; index += 1) {
      const spread = angle + index * 0.28;
      thorEnemyBolts.push({ x: enemy.x + enemy.radius, y: enemy.y, vx: Math.cos(spread) * 180 * speedScale, vy: Math.sin(spread) * 180 * speedScale, radius: 7, life: 4, kind: "kree" });
    }
  } else if (visualType === "void") {
    for (let index = -1; index <= 1; index += 1) {
      const spread = angle + index * 0.22;
      thorEnemyBolts.push({ x: enemy.x + enemy.radius, y: enemy.y, vx: Math.cos(spread) * 190 * speedScale, vy: Math.sin(spread) * 190 * speedScale, radius: 6, life: 3.8, kind: "void" });
    }
  } else if (visualType === "corrupted") {
    for (let index = -1; index <= 1; index += 2) {
      thorEnemyBolts.push({ x: enemy.x + enemy.radius, y: enemy.y + index * 7, vx: Math.cos(angle) * 225 * speedScale, vy: Math.sin(angle) * 225 * speedScale, radius: 5, life: 3.5, kind: "corrupted" });
    }
  } else if (visualType === "serpent") {
    for (let index = -2; index <= 2; index += 1) {
      const spread = angle + index * 0.12;
      thorEnemyBolts.push({ x: enemy.x + enemy.radius, y: enemy.y, vx: Math.cos(spread) * 155 * speedScale, vy: Math.sin(spread) * 155 * speedScale, radius: 5, life: 3.5, kind: "serpent" });
    }
  }
}

function fireThorBossTitanPattern(phase) {
  if (!thorBoss || thorBoss.defeated) return;
  const aim = Math.atan2(thorPlayer.y - thorBoss.y, thorPlayer.x - thorBoss.x);
  const speedScale = thorWidth < 600 ? 0.78 : 1;
  if (phase === 1) {
    for (let index = -1; index <= 1; index += 1) {
      const angle = aim + index * 0.16;
      thorEnemyBolts.push({ x: thorBoss.x - thorBoss.radius, y: thorBoss.y, vx: Math.cos(angle) * 210 * speedScale, vy: Math.sin(angle) * 210 * speedScale, radius: 6, life: 4, kind: "titan" });
    }
    thorBoss.fireTimer = 2.5;
  } else if (phase === 2) {
    for (let index = -2; index <= 2; index += 1) {
      const angle = aim + index * 0.13;
      thorEnemyBolts.push({ x: thorBoss.x - thorBoss.radius, y: thorBoss.y, vx: Math.cos(angle) * 235 * speedScale, vy: Math.sin(angle) * 235 * speedScale, radius: 6, life: 4, kind: "titan" });
    }
    thorBoss.fireTimer = 1.75;
  } else {
    for (let index = -3; index <= 3; index += 1) {
      const angle = aim + index * 0.105;
      thorEnemyBolts.push({ x: thorBoss.x - thorBoss.radius, y: thorBoss.y, vx: Math.cos(angle) * 270 * speedScale, vy: Math.sin(angle) * 270 * speedScale, radius: 7, life: 4, kind: "titan" });
    }
    thorBoss.fireTimer = 1.15;
  }
}

function damageThor(amount = 1) {
  if (thorPlayer.invulnerable > 0 || thorState !== "playing") return;
  if (thorPlayer.shieldTime > 0) return;
  thorPlayer.health = Math.max(0, thorPlayer.health - amount);
  thorPlayer.invulnerable = 1;
  thorShake = 8;
  createThorBurst(thorPlayer.x, thorPlayer.y, "#75d9ff", 16, 200);
  updateThorHealth();
  if (thorPlayer.health <= 0) endThorGame();
}

function activateThorFury() {
  if (thorState !== "playing" || thorFuryEnergy < 100 || thorHammer.active || thorHammer.cooldown > 0) return;
  thorFuryEnergy = 0;
  thorHammer.active = true;
  thorHammer.returning = false;
  thorHammer.x = thorPlayer.x + 18;
  thorHammer.y = thorPlayer.y;
  thorHammer.phase = 0;
  thorHammer.life = thorWidth < 600 ? 1.05 : 1.25;
  thorHammer.cooldown = 2.5;
  thorHammer.hitIds.clear();
  thorFuryEffects.push({ x: thorPlayer.x, y: thorPlayer.y, life: 0.35, maxLife: 0.35 });
  thorShake = Math.max(thorShake, 5);
  updateThorScoreboard();
  updateThorBossHealth();
}

function activateThorShield() {
  if (thorState !== "playing" || thorPlayer.shieldTime > 0 || thorPlayer.shieldCooldown > 0) return;
  thorPlayer.shieldTime = 3;
  thorPlayer.shieldCooldown = 0;
  thorPlayer.shieldActivating = 0.35;
  updateThorPowerInterface();
}

function endThorGame() {
  if (thorState !== "playing") return;
  thorState = "over";
  clearThorControls();
  thorMenu.hidden = true;
  thorPause.hidden = true;
  thorGameOver.hidden = false;
  document.querySelector("#thor-final-score").textContent = thorScore.toLocaleString("pt-BR");
  const isNewRecord = saveThorRecord();
  window.MarvelArcadeHighScores.submit("thor", thorScore, thorDifficulty);
  document.querySelector("#thor-record-message").textContent = isNewRecord
    ? "NOVO RECORDE CÓSMICO!"
    : `Melhor nesta dificuldade: ${thorBestElement.textContent} pontos.`;
  document.querySelector("#thor-pause-button").disabled = true;
}

function startThorEnemyTeleport(enemy) {
  if (enemy.teleporting || !enemy.entered) return;
  enemy.teleporting = true;
  enemy.teleportTimer = enemy.teleportDuration;
  enemy.fireTimer = enemy.fireDelay;
  enemy.entered = false;

  const candidates = [
    { x: thorCameraX + thorWidth - enemy.radius - 18, y: thorCameraY + thorHeight * 0.22 },
    { x: thorCameraX + thorWidth - enemy.radius - 18, y: thorCameraY + thorHeight * 0.78 },
    { x: thorCameraX + thorWidth * 0.55, y: thorCameraY + enemy.radius + 18 },
    { x: thorCameraX + thorWidth * 0.55, y: thorCameraY + thorHeight - enemy.radius - 18 }
  ];
  let chosen = candidates[0];
  let bestDistance = -1;
  for (const candidate of candidates) {
    candidate.x = thorClamp(candidate.x, enemy.radius + 12, thorWorldWidth - enemy.radius - 12);
    candidate.y = thorClamp(candidate.y, enemy.radius + 12, thorWorldHeight - enemy.radius - 12);
    if (thorDistanceSquared(candidate, thorPlayer) < (140 ** 2)) continue;
    let clear = true;
    for (const other of thorEnemies) {
      if (other !== enemy && thorDistanceSquared(candidate, other) < ((enemy.radius + other.radius + 30) ** 2)) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    const distance = thorDistanceSquared(candidate, thorPlayer);
    if (distance > bestDistance) {
      bestDistance = distance;
      chosen = candidate;
    }
  }
  enemy.targetX = chosen.x;
  enemy.targetY = chosen.y;
  enemy.teleportEntryX = thorClamp(
    thorCameraX + thorWidth + enemy.radius + 20,
    enemy.radius + 5,
    thorWorldWidth - enemy.radius - 5
  );
  enemy.teleportEntryY = chosen.y;
  enemy.entryDuration = enemy.visualType === "kree" ? 2.1 :
    enemy.visualType === "serpent" ? 1.75 :
      enemy.visualType === "void" || enemy.visualType === "corrupted" ? 1.55 : 1.15;
  enemy.entryTimer = enemy.entryDuration;
  enemy.history.length = 0;
}

function updateThorEnemies(delta) {
  const pocket = thorWidth < 600;
  thorEnemies.forEach((enemy) => {
    if (thorState !== "playing") return;
    enemy.phase += delta * (enemy.visualType === "sakaar" || enemy.visualType === "serpent" ? 3.8 : 2.2);
    enemy.hitFlash = Math.max(0, enemy.hitFlash - delta);

    if (enemy.teleporting) {
      enemy.teleportTimer -= delta;
      enemy.fireTimer = enemy.fireDelay;
      if (enemy.teleportTimer <= 0) {
        enemy.teleporting = false;
        enemy.entered = false;
        enemy.history.length = 0;
        enemy.entryTimer = enemy.entryDuration;
        enemy.x = enemy.teleportEntryX;
        enemy.y = enemy.teleportEntryY;
      }
      return;
    }

    if (!enemy.entered) {
      enemy.entryTimer = Math.max(0, enemy.entryTimer - delta);
      const progress = 1 - enemy.entryTimer / enemy.entryDuration;
      const eased = 1 - (1 - progress) * (1 - progress);
      enemy.x += (enemy.targetX - enemy.x) * Math.min(1, eased * delta * 3.4 + 0.04);
      enemy.y += (enemy.targetY - enemy.y) * Math.min(1, eased * delta * 3.4 + 0.04);
      if (enemy.entryTimer <= 0) {
        enemy.entered = true;
        enemy.x = enemy.targetX;
        enemy.y = enemy.targetY;
        enemy.fireTimer = 0.55;
      }
      enemy.y = thorClamp(enemy.y, enemy.radius + 5, thorWorldHeight - enemy.radius - 5);
      enemy.movementX = 0;
      enemy.movementY = 0;
      return;
    }
    const previousX = enemy.x;
    const previousY = enemy.y;
    enemy.x -= enemy.speed * delta;
    if (enemy.formation === "top") {
      enemy.y += enemy.speed * 0.58 * delta;
      enemy.x -= enemy.speed * 0.12 * delta;
    } else if (enemy.formation === "diagonal") {
      enemy.y += Math.sin(enemy.phase) * enemy.speed * 0.2 * delta;
    } else if (enemy.formation === "lateral") {
      enemy.y += Math.sin(enemy.phase) * enemy.speed * 0.32 * delta;
    } else if (enemy.formation === "surround") {
      enemy.y += Math.sign(thorPlayer.y - enemy.y) * enemy.speed * 0.18 * delta;
    }

    if (enemy.visualType === "nidavellir") {
      enemy.y += Math.sin(enemy.phase * 1.2) * 16 * delta;
    } else if (enemy.visualType === "sakaar") {
      enemy.y += Math.sin(enemy.phase * 2.4) * 78 * delta;
      enemy.x -= Math.sin(enemy.phase) * 8 * delta;
    } else if (enemy.visualType === "kree") {
      enemy.y += Math.sin(enemy.phase * 0.7) * 10 * delta;
    } else if (enemy.visualType === "void") {
      enemy.y += Math.sin(enemy.phase) * 28 * delta;
      if (enemy.chargeTimer > 0) enemy.chargeTimer = Math.max(0, enemy.chargeTimer - delta);
    } else if (enemy.visualType === "corrupted") {
      const difference = thorPlayer.y - enemy.y;
      enemy.y += thorClamp(difference, -enemy.speed * 0.45 * delta, enemy.speed * 0.45 * delta);
    } else if (enemy.visualType === "serpent") {
      enemy.y += Math.sin(enemy.phase * 2.1) * 95 * delta;
      enemy.history.unshift({ x: enemy.x, y: enemy.y });
      enemy.history = enemy.history.slice(0, 10);
    }
    enemy.x = thorClamp(enemy.x, enemy.radius + 5, thorWorldWidth - enemy.radius - 5);
    enemy.y = thorClamp(enemy.y, enemy.radius + 5, thorWorldHeight - enemy.radius - 5);
    enemy.fireTimer -= delta;
    if (enemy.entered && enemy.fireTimer <= 0) {
      if (enemy.visualType === "void") {
        if (!enemy.chargeReady) {
          enemy.chargeReady = true;
          enemy.chargeTimer = 0.6;
        } else if (enemy.chargeTimer <= 0) {
          fireThorEnemyBolt(enemy);
          enemy.chargeReady = false;
          enemy.fireTimer = enemy.fireDelay * (pocket ? 1.12 : 1);
        }
      } else {
        fireThorEnemyBolt(enemy);
        enemy.fireTimer = enemy.fireDelay * (pocket ? 1.12 : 1);
      }
    }
    if (thorPlayer.invulnerable <= 0 &&
        thorDistanceSquared(enemy, thorPlayer) < (enemy.radius + thorPlayer.radius) ** 2) {
      damageThor(enemy.collisionDamage);
      enemy.x -= enemy.radius + 14;
      enemy.y = thorClamp(enemy.y + (enemy.y < thorPlayer.y ? -12 : 12),
        enemy.radius + 5, thorWorldHeight - enemy.radius - 5);
    }
    enemy.movementX = enemy.x - previousX;
    enemy.movementY = enemy.y - previousY;
  });
  const cameraRight = thorCameraX + thorWidth;
  const cameraBottom = thorCameraY + thorHeight;
  const leftWorldEdgeVisible = thorCameraX <= 1;
  const rightWorldEdgeVisible = cameraRight >= thorWorldWidth - 1;
  const topWorldEdgeVisible = thorCameraY <= 1;
  const bottomWorldEdgeVisible = cameraBottom >= thorWorldHeight - 1;
  thorEnemies.forEach((enemy) => {
    const outsideCamera =
      enemy.x + enemy.radius < thorCameraX ||
      enemy.x - enemy.radius > cameraRight ||
      enemy.y + enemy.radius < thorCameraY ||
      enemy.y - enemy.radius > cameraBottom;
    const approachingCameraEdge =
      (enemy.movementX < 0 && enemy.x - enemy.radius <= thorCameraX + 8) ||
      (enemy.movementX > 0 && enemy.x + enemy.radius >= cameraRight - 8) ||
      (enemy.movementY < 0 && enemy.y - enemy.radius <= thorCameraY + 8) ||
      (enemy.movementY > 0 && enemy.y + enemy.radius >= cameraBottom - 8);
    const stuckAtVisibleWorldEdge =
      (leftWorldEdgeVisible && enemy.x <= enemy.radius + 6) ||
      (rightWorldEdgeVisible && enemy.x >= thorWorldWidth - enemy.radius - 6) ||
      (topWorldEdgeVisible && enemy.y <= enemy.radius + 6) ||
      (bottomWorldEdgeVisible && enemy.y >= thorWorldHeight - enemy.radius - 6);
    if (enemy.entered && (outsideCamera || approachingCameraEdge || stuckAtVisibleWorldEdge)) {
      startThorEnemyTeleport(enemy);
    }
  });
}

function updateThorBoss(delta) {
  if (thorBossPending && !thorBossTransitionActive) {
    thorBossSpawnTimer -= delta;
    if (thorBossSpawnTimer <= 0) spawnThorBoss();
  }
  if (!thorBoss || thorBoss.defeated) return;
  for (let index = thorBossWarnings.length - 1; index >= 0; index -= 1) {
    thorBossWarnings[index].timer -= delta;
    if (thorBossWarnings[index].timer <= 0) thorBossWarnings.splice(index, 1);
  }
  thorBoss.phase += delta;
  thorBoss.hitFlash = Math.max(0, thorBoss.hitFlash - delta);
  if (thorBoss.entering) {
    thorBoss.x += (thorWorldWidth * 0.78 - thorBoss.x) * Math.min(1, delta * 1.1);
    if (thorBoss.x < thorWorldWidth * 0.79) thorBoss.entering = false;
  } else {
    const phase = thorBoss.hp >= 211 ? 1 : thorBoss.hp >= 106 ? 2 : 3;
    const movementSpeed = phase === 1 ? 0.55 : phase === 2 ? 0.82 : 1.12;
    thorBoss.x = thorWorldWidth * 0.78 + Math.sin(thorBoss.phase * 0.72 * movementSpeed) * Math.min(70, thorWorldWidth * 0.075);
    thorBoss.y = thorWorldHeight * 0.5 + Math.sin(thorBoss.phase * 0.9 * movementSpeed) * thorWorldHeight * 0.27;
  }

  thorBoss.specialTimerLeft = Math.max(0, thorBoss.specialTimerLeft - delta);
  const pocketSpeedScale = thorWidth < 600 ? 0.78 : 1;
  if (thorBoss.special && thorBoss.specialTimerLeft <= 0) {
    if (thorBoss.special === "rain") {
      thorBossMarks.forEach((mark) => {
        thorEnemyBolts.push({ x: mark.x, y: thorCameraY - 12, vx: 0, vy: 330 * pocketSpeedScale, radius: 8, life: 3.5, kind: "rain" });
      });
    } else if (thorBoss.special === "wave") {
      const gap = thorPlayer.y;
      for (let y = thorCameraY + 18; y < thorCameraY + thorHeight; y += 42) {
        if (Math.abs(y - gap) > 52) {
          thorEnemyBolts.push({ x: thorWorldWidth + 20, y, vx: -320 * pocketSpeedScale, vy: 0, radius: 13, life: 4, kind: "voidwave" });
        }
      }
    } else if (thorBoss.special === "explosion") {
      for (let index = 0; index < 16; index += 1) {
        const angle = (Math.PI * 2 * index) / 16 + thorBoss.phase * 0.08;
        thorEnemyBolts.push({ x: thorBoss.x - 20, y: thorBoss.y, vx: Math.cos(angle) * 230 * pocketSpeedScale, vy: Math.sin(angle) * 230 * pocketSpeedScale, radius: 7, life: 4, kind: "explosion" });
      }
    }
    thorBoss.special = null;
    thorBossMarks.length = 0;
  }

  thorBoss.fireTimer -= delta;
  thorBoss.specialTimer -= delta;
  if (thorBoss.specialTimer <= 0 && !thorBoss.entering) {
    const phase = thorBoss.hp >= 211 ? 1 : thorBoss.hp >= 106 ? 2 : 3;
    const specials = phase === 1 ? ["rain", "wave"] : phase === 2 ? ["rain", "wave", "explosion"] : ["explosion", "rain", "wave"];
    thorBoss.special = specials[Math.floor(Math.random() * specials.length)];
    thorBoss.specialTimerLeft = 0.8;
    thorBoss.specialTimer = phase === 1 ? 5.2 : phase === 2 ? 3.8 : 2.7;
    if (thorBoss.special === "rain") {
      const count = phase === 1 ? 3 : phase === 2 ? 5 : 7;
      thorBossMarks.length = 0;
      for (let index = 0; index < count; index += 1) {
        thorBossMarks.push({
          x: thorCameraX + 42 + Math.random() * Math.max(1, thorWidth - 84),
          y: thorCameraY + thorHeight - 38,
          timer: 0.8
        });
      }
    } else if (thorBoss.special === "wave") {
      thorBossWarnings.push({ kind: "wave", timer: 0.8 });
    } else {
      thorBossWarnings.push({ kind: "charge", timer: 0.8 });
    }
  }
  if (thorBoss.fireTimer <= 0 && !thorBoss.entering) {
    const phase = thorBoss.hp >= 211 ? 1 : thorBoss.hp >= 106 ? 2 : 3;
    fireThorBossTitanPattern(phase);
  }
  if (thorPlayer.invulnerable <= 0 &&
      thorDistanceSquared(thorBoss, thorPlayer) < (thorBoss.radius + thorPlayer.radius) ** 2) {
    damageThor();
  }
}

function updateThorBolts(delta) {
  thorFriendlyBolts.forEach((bolt) => {
    bolt.x += bolt.vx * delta;
    bolt.y += bolt.vy * delta;
    bolt.life -= delta;
  });
  for (let index = thorFriendlyBolts.length - 1; index >= 0; index -= 1) {
    const bolt = thorFriendlyBolts[index];
    let hit = false;
    for (let enemyIndex = thorEnemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = thorEnemies[enemyIndex];
      if (thorDistanceSquared(bolt, enemy) >= (bolt.radius + enemy.radius) ** 2) continue;
      enemy.hp = Math.max(0, enemy.hp - (bolt.damage || 1));
      enemy.hitFlash = 0.1;
      createThorBurst(bolt.x, bolt.y, enemy.visualType === "kree" ? "#ff9d59" : "#8ceaff", enemy.hp <= 0 ? 13 : 4, 130);
      hit = true;
      if (enemy.hp <= 0) {
        defeatThorEnemy(enemy, enemyIndex);
      }
      break;
    }
    if (!hit && thorBoss && thorDistanceSquared(bolt, thorBoss) < (bolt.radius + thorBoss.radius) ** 2) {
      thorBoss.hp = Math.max(0, thorBoss.hp - (bolt.damage || 1));
      thorBoss.hitFlash = 0.09;
      createThorBurst(bolt.x, bolt.y, "#ffe17b", 4, 115);
      hit = true;
      if (thorBoss.hp <= 0) {
        createThorBurst(thorBoss.x, thorBoss.y, "#b18cff", 44, 260);
        thorWaveEliminated = Math.min(thorWavePlanned, thorWaveEliminated + 1);
        thorScore += 5000 * thorCombo;
        thorFuryEnergy = Math.min(100, thorFuryEnergy + 10);
        thorCombo = Math.min(5, thorCombo + 1);
        thorComboTimer = 5;
        thorBannerText = "THE VOID TITAN DERROTADO";
        thorBannerTimer = 2.4;
        thorBoss.defeated = true;
        thorEnemyBolts.length = 0;
        thorBossMarks.length = 0;
        thorBossWarnings.length = 0;
        thorBoss = null;
        thorShake = 12;
        updateThorBossHealth();
        updateThorScoreboard();
      } else {
        updateThorBossHealth();
      }
    }
    if (hit || bolt.life <= 0 || bolt.x > thorWorldWidth + 20 ||
        bolt.y < -20 || bolt.y > thorWorldHeight + 20) {
      thorFriendlyBolts.splice(index, 1);
    }
  }

  thorEnemyBolts.forEach((bolt) => {
    bolt.x += bolt.vx * delta;
    bolt.y += bolt.vy * delta;
    bolt.life -= delta;
  });
  if (thorEnemyBolts.length > 320) {
    thorEnemyBolts.splice(0, thorEnemyBolts.length - 320);
  }
  for (let index = thorEnemyBolts.length - 1; index >= 0; index -= 1) {
    const bolt = thorEnemyBolts[index];
    if (thorPlayer.shieldTime > 0 &&
        thorDistanceSquared(bolt, thorPlayer) < (bolt.radius + thorPlayer.radius * 1.8) ** 2) {
      createThorBurst(bolt.x, bolt.y, "#65cfff", 5, 90);
      thorEnemyBolts.splice(index, 1);
    } else if (thorPlayer.invulnerable <= 0 &&
        thorDistanceSquared(bolt, thorPlayer) < (bolt.radius + thorPlayer.radius * 0.78) ** 2) {
      damageThor();
      thorEnemyBolts.splice(index, 1);
    } else if (bolt.life <= 0 || bolt.x < -24 || bolt.y < -24 || bolt.y > thorWorldHeight + 24) {
      thorEnemyBolts.splice(index, 1);
    }
  }
}

function updateThorParticles(delta) {
  thorParticles.forEach((particle) => {
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vx *= 0.985;
    particle.vy *= 0.985;
    particle.life -= delta;
  });
  for (let index = thorParticles.length - 1; index >= 0; index -= 1) {
    if (thorParticles[index].life <= 0) thorParticles.splice(index, 1);
  }
}

function updateThorRecoveryItems(delta) {
  thorRecoveryItems.forEach((item) => {
    item.phase += delta * 4;
    item.x -= 55 * delta;
    item.life -= delta;
  });
  for (let index = thorRecoveryItems.length - 1; index >= 0; index -= 1) {
    const item = thorRecoveryItems[index];
    if (thorDistanceSquared(item, thorPlayer) < (item.radius + thorPlayer.radius) ** 2) {
      if (thorPlayer.health < thorPlayer.maxHealth) {
        thorPlayer.health = Math.min(thorPlayer.maxHealth, thorPlayer.health + 1);
        updateThorHealth();
        createThorBurst(item.x, item.y, "#78d6ff", 12, 150);
      }
      thorRecoveryItems.splice(index, 1);
    } else if (item.life <= 0 || item.x + item.radius < 0) {
      thorRecoveryItems.splice(index, 1);
    }
  }
}

function updateThorWeaponDrops(delta) {
  for (let index = thorWeaponDrops.length - 1; index >= 0; index -= 1) {
    const item = thorWeaponDrops[index];
    item.phase += delta * 3;
    item.y += Math.sin(item.phase) * 12 * delta;
    item.life -= delta;
    const dx = thorPlayer.x - item.x;
    const dy = thorPlayer.y - item.y;
    const distanceSquared = dx * dx + dy * dy;
    const pickupDistance = item.radius + thorPlayer.radius + 12;
    if (distanceSquared < pickupDistance ** 2) {
      thorWeaponUpgrade = { type: item.type, level: 1, time: 20 };
      createThorBurst(item.x, item.y, item.type === "concentrated" ? "#ffd86a" : "#78dfff", 18, 180);
      thorWeaponDrops.splice(index, 1);
      const upgradeNames = {
        double: "DISPARO DUPLO",
        triple: "DISPARO TRIPLO",
        concentrated: "DISPARO CONCENTRADO",
        rapid: "RAJADA RAPIDA",
        energy: "PROJETIL DE ENERGIA"
      };
      thorBannerText = `UPGRADE: ${upgradeNames[item.type]}`;
      thorBannerTimer = 1.5;
      updateThorPowerInterface();
    } else if (item.life <= 0 || item.x + item.radius < 0) {
      thorWeaponDrops.splice(index, 1);
    } else if (distanceSquared < 180 ** 2) {
      const distance = Math.sqrt(distanceSquared);
      const pullDistance = Math.min(distance - pickupDistance, 420 * delta);
      if (pullDistance > 0) {
        item.x += (dx / distance) * pullDistance;
        item.y += (dy / distance) * pullDistance;
      }
    }
  }
}

function updateThorHammer(delta) {
    if (thorHammer.cooldown > 0) thorHammer.cooldown = Math.max(0, thorHammer.cooldown - delta);
    if (!thorHammer.active) return;
    thorHammer.phase += delta * 8;
    thorHammer.life -= delta;

    if (!thorHammer.returning) {
      thorHammer.x += (650 * (thorWidth < 600 ? 0.82 : 1)) * delta;
      thorHammer.y = thorPlayer.y + Math.sin(thorHammer.phase) * 24;
      if (thorHammer.life <= 0) {
        thorHammer.returning = true;
        thorHammer.life = 0.85;
      }
    } else {
      const dx = thorPlayer.x - thorHammer.x;
      const dy = thorPlayer.y - thorHammer.y;
      thorHammer.x += dx * Math.min(1, delta * 5);
      thorHammer.y += dy * Math.min(1, delta * 5);
      if (thorHammer.life <= 0 || thorDistanceSquared(thorHammer, thorPlayer) < 25 * 25) {
        thorHammer.active = false;
        thorHammer.returning = false;
      }
    }

    for (let index = thorEnemies.length - 1; index >= 0; index -= 1) {
      const enemy = thorEnemies[index];
      if (thorHammer.hitIds.has(enemy) || !enemy.entered) continue;
      if (thorDistanceSquared(thorHammer, enemy) >= (40 + enemy.radius) ** 2) continue;
      thorHammer.hitIds.add(enemy);
      const resistant = enemy.visualType === "kree" || enemy.visualType === "void" ||
        enemy.visualType === "corrupted" || enemy.visualType === "serpent";
      const damage = resistant ? 6 : 4;
      enemy.hp = Math.max(0, enemy.hp - damage);
      enemy.hitFlash = 0.14;
      createThorBurst(thorHammer.x, thorHammer.y, "#73dfff", 16, 210);
      if (enemy.hp <= 0) {
        defeatThorEnemy(enemy, index);
      }
    }

    if (thorBoss && !thorHammer.hitIds.has(thorBoss) &&
        thorDistanceSquared(thorHammer, thorBoss) < (48 + thorBoss.radius) ** 2) {
      thorHammer.hitIds.add(thorBoss);
      thorBoss.hp = Math.max(0, thorBoss.hp - 12);
      thorBoss.hitFlash = 0.16;
      createThorBurst(thorHammer.x, thorHammer.y, "#b18cff", 24, 260);
      if (thorBoss.hp <= 0) {
        thorScore += 5000 * thorCombo;
        thorWaveEliminated = Math.min(thorWavePlanned, thorWaveEliminated + 1);
        thorCombo = Math.min(5, thorCombo + 1);
        thorComboTimer = 5;
        thorBannerText = "THE VOID TITAN DERROTADO";
        thorBannerTimer = 2.4;
        thorBoss.defeated = true;
        thorEnemyBolts.length = 0;
        thorBossMarks.length = 0;
        thorBossWarnings.length = 0;
        thorBoss = null;
        thorShake = 12;
      }
      updateThorBossHealth();
    }
  }

function updateThorWeaponUpgrade(delta) {
  if (thorWeaponUpgrade.time > 0) {
    thorWeaponUpgrade.time = Math.max(0, thorWeaponUpgrade.time - delta);
    if (thorWeaponUpgrade.time <= 0) thorWeaponUpgrade = { type: "standard", level: 0, time: 0 };
  }
}

function updateThor(delta) {
  if (thorState !== "playing") {
    if (thorState === "over") {
      updateThorParticles(delta);
      thorShake = Math.max(0, thorShake - delta * 26);
    }
    return;
  }
  const settings = thorDifficultySettings[thorDifficulty];
  const pocket = thorWidth < 600;
  const pocketMax = pocket
    ? Math.min(settings.maxEnemies, thorDifficulty === "hard" ? 5 : thorDifficulty === "medium" ? 4 : 3)
    : settings.maxEnemies;
  thorPlayer.phase += delta * 8;
  thorPlayer.invulnerable = Math.max(0, thorPlayer.invulnerable - delta);
  thorPlayer.shotTimer = Math.max(0, thorPlayer.shotTimer - delta);
  thorPlayer.shieldActivating = Math.max(0, thorPlayer.shieldActivating - delta);
  if (thorPlayer.shieldTime > 0) {
    thorPlayer.shieldTime = Math.max(0, thorPlayer.shieldTime - delta);
    if (thorPlayer.shieldTime <= 0) {
      thorPlayer.shieldCooldown = 15;
    }
  } else if (thorPlayer.shieldCooldown > 0) {
    thorPlayer.shieldCooldown = Math.max(0, thorPlayer.shieldCooldown - delta);
  }
  thorComboTimer = Math.max(0, thorComboTimer - delta);
  if (thorComboTimer <= 0) thorCombo = 1;
  updateThorPowerInterface();
  thorShake = Math.max(0, thorShake - delta * 26);
  thorBannerTimer = Math.max(0, thorBannerTimer - delta);
  thorStarOffset += delta;

  let moveX = (thorKeys.has("a") || thorKeys.has("arrowleft") ? -1 : 0)
    + (thorKeys.has("d") || thorKeys.has("arrowright") ? 1 : 0)
    + thorJoystickInput.x;
  let moveY = (thorKeys.has("w") || thorKeys.has("arrowup") ? -1 : 0)
    + (thorKeys.has("s") || thorKeys.has("arrowdown") ? 1 : 0)
    + thorJoystickInput.y;
  const movementMagnitude = Math.hypot(moveX, moveY);
  if (movementMagnitude > 1) {
    moveX /= movementMagnitude;
    moveY /= movementMagnitude;
  }
  thorPlayer.tilt += ((moveY * 0.18) - thorPlayer.tilt) * Math.min(1, delta * 9);
  thorPlayer.x += moveX * settings.playerSpeed * delta;
  thorPlayer.y += moveY * settings.playerSpeed * delta;
  thorPlayer.x = thorClamp(thorPlayer.x, thorPlayer.radius + 4, thorWorldWidth - thorPlayer.radius - 4);
  thorPlayer.y = thorClamp(thorPlayer.y, thorPlayer.radius + 4, thorWorldHeight - thorPlayer.radius - 4);

  const desiredCameraX = thorClamp(thorPlayer.x - thorWidth * 0.36, 0, Math.max(0, thorWorldWidth - thorWidth));
  const desiredCameraY = thorClamp(thorPlayer.y - thorHeight * 0.5, 0, Math.max(0, thorWorldHeight - thorHeight));
  thorCameraX += (desiredCameraX - thorCameraX) * Math.min(1, delta * 5);
  thorCameraY += (desiredCameraY - thorCameraY) * Math.min(1, delta * 5);

  if (thorBossTransitionActive) {
    thorBossTransitionTimer = Math.max(0, thorBossTransitionTimer - delta);
    thorEnemies.length = 0;
    thorEnemyBolts.length = 0;
    thorBossMarks.length = 0;
    thorBossWarnings.length = 0;
    if (thorBossTransitionTimer > 1.8) thorBannerText = "WARNING";
    else if (thorBossTransitionTimer > 0.8) thorBannerText = "BOSS APPROACHING";
    else if (thorBossTransitionTimer > 0) thorBannerText = "THE VOID TITAN";
    thorBannerTimer = Math.max(thorBannerTimer, delta * 2);
    if (thorBossTransitionTimer <= 0) {
      thorBossTransitionActive = false;
      thorBossSpawnTimer = 1.4;
      if (thorTransition) thorTransition.hidden = true;
    }
  }

  if (!thorBossTransitionActive && (thorKeys.has(" ") || thorTouchControls.has("fire")) && thorPlayer.shotTimer <= 0) {
    fireThorPlayerBolt();
    thorPlayer.shotTimer = thorWeaponUpgrade.type === "rapid" ? 0.105 : 0.18;
  }

  if (!thorBossTransitionActive && !thorBossPending && thorSpawnsRemaining > 0 && thorEnemies.length < pocketMax) {
    thorSpawnTimer -= delta;
    if (thorSpawnTimer <= 0) {
      spawnThorEnemy();
      thorSpawnsRemaining -= 1;
      thorSpawnTimer = Math.max(0.32, settings.spawnDelay - (thorWave - 1) * 0.025);
    }
  }
  updateThorEnemies(delta);
  if (thorState !== "playing") return;
  updateThorBoss(delta);
  if (thorState !== "playing") return;
  updateThorBolts(delta);
  updateThorParticles(delta);
  updateThorRecoveryItems(delta);
  updateThorWeaponDrops(delta);
  updateThorWeaponUpgrade(delta);
  updateThorHammer(delta);
  thorFuryEffects.forEach((effect) => {
    effect.life -= delta;
  });
  for (let index = thorFuryEffects.length - 1; index >= 0; index -= 1) {
    if (thorFuryEffects[index].life <= 0) thorFuryEffects.splice(index, 1);
  }
  if (thorState !== "playing") return;

  if (thorSpawnsRemaining <= 0 &&
      thorEnemies.length === 0 &&
      !thorBoss &&
      !thorBossPending &&
      thorWaveEliminated >= thorWavePlanned &&
      !thorWaveRestActive) {
    thorWaveRestActive = true;
    thorWaveRestTimer = 4;
    thorEnemyBolts.length = 0;
    thorBossMarks.length = 0;
    thorBossWarnings.length = 0;
    thorBannerText = `WAVE COMPLETED  •  ONDA ${thorWave}`;
    thorBannerTimer = 2.2;
    thorScore += 100;
    updateThorScoreboard();
  }
  if (thorWaveRestActive) {
    thorWaveRestTimer = Math.max(0, thorWaveRestTimer - delta);
    thorEnemyBolts.length = 0;
    if (thorWaveRestTimer <= 1.1) thorBannerText = "PREPARE FOR THE NEXT WAVE";
    if (thorWaveRestTimer <= 0) {
      thorWaveRestActive = false;
      thorWave += 1;
      prepareThorWave();
      thorBannerText = `WAVE ${String(thorWave).padStart(2, "0")}`;
      thorBannerTimer = 1.8;
      if (thorTransition) thorTransition.hidden = true;
    }
  }
  updateThorBossHealth();
  if (thorPlayer.invulnerable <= 0) updateThorHealth();
}

function drawThorBackground() {
  const sky = thorContext.createLinearGradient(0, 0, 0, thorHeight);
  sky.addColorStop(0, "#080a17");
  sky.addColorStop(0.48, "#13152d");
  sky.addColorStop(0.78, "#0d1022");
  sky.addColorStop(1, "#070811");
  thorContext.fillStyle = sky;
  thorContext.fillRect(0, 0, thorWidth, thorHeight);

  const nebula = thorContext.createRadialGradient(thorWidth * 0.62, thorHeight * 0.43, 4, thorWidth * 0.62, thorHeight * 0.43, thorWidth * 0.58);
  nebula.addColorStop(0, "rgba(112, 91, 213, 0.28)");
  nebula.addColorStop(0.35, "rgba(69, 73, 179, 0.14)");
  nebula.addColorStop(0.65, "rgba(66, 54, 145, 0.07)");
  nebula.addColorStop(1, "rgba(66, 54, 145, 0)");
  thorContext.fillStyle = nebula;
  thorContext.fillRect(0, 0, thorWidth, thorHeight);

  const blueNebula = thorContext.createRadialGradient(thorWidth * 0.14, thorHeight * 0.78, 2, thorWidth * 0.14, thorHeight * 0.78, thorWidth * 0.32);
  blueNebula.addColorStop(0, "rgba(70, 141, 215, 0.14)");
  blueNebula.addColorStop(1, "rgba(70, 141, 215, 0)");
  thorContext.fillStyle = blueNebula;
  thorContext.fillRect(0, 0, thorWidth, thorHeight);

  thorContext.save();
  const planetX = thorWidth * 0.88;
  const planetY = thorHeight * 0.18;
  const planetRadius = Math.max(22, Math.min(42, thorWidth * 0.045));
  const planetGlow = thorContext.createRadialGradient(planetX - planetRadius * 0.35, planetY - planetRadius * 0.35, 2, planetX, planetY, planetRadius * 1.4);
  planetGlow.addColorStop(0, "rgba(255, 229, 168, 0.95)");
  planetGlow.addColorStop(0.28, "rgba(184, 174, 255, 0.92)");
  planetGlow.addColorStop(0.72, "rgba(74, 67, 145, 0.86)");
  planetGlow.addColorStop(1, "rgba(25, 28, 78, 0)");
  thorContext.fillStyle = planetGlow;
  thorContext.beginPath();
  thorContext.arc(planetX, planetY, planetRadius * 1.35, 0, Math.PI * 2);
  thorContext.fill();
  thorContext.restore();

  thorContext.save();
  for (let index = 0; index < 5; index += 1) {
    const baseX = ((index * 247 - thorCameraX * (0.18 + index * 0.025) + thorWorldWidth) % thorWorldWidth) - thorCameraX;
    const baseY = 78 + index * 74 - thorCameraY * (0.1 + index * 0.015);
    thorContext.strokeStyle = index % 2 ? "rgba(161, 174, 214, 0.18)" : "rgba(203, 166, 112, 0.16)";
    thorContext.lineWidth = 1;
    thorContext.beginPath();
    thorContext.moveTo(baseX - 24, baseY);
    thorContext.lineTo(baseX - 8, baseY - 18);
    thorContext.lineTo(baseX + 19, baseY - 12);
    thorContext.lineTo(baseX + 31, baseY + 14);
    thorContext.lineTo(baseX - 13, baseY + 20);
    thorContext.closePath();
    thorContext.stroke();
  }
  thorContext.restore();

  thorStars.forEach((star) => {
    const parallaxX = (star.x - thorCameraX * (0.15 + star.depth * 0.35) - thorStarOffset * star.speed + thorWorldWidth) % thorWorldWidth;
    const x = parallaxX - thorCameraX;
    const pulse = 0.65 + Math.sin(thorStarOffset * 2 + star.phase) * 0.35;
    thorContext.globalAlpha = star.alpha * pulse;
    thorContext.fillStyle = star.size > 1.7 ? "#c4d2ff" : "#fff3c4";
    thorContext.fillRect(x, star.y - thorCameraY * (0.08 + star.depth * 0.12), star.size, star.size);
  });
  thorContext.globalAlpha = 1;

  thorContext.save();
  thorContext.strokeStyle = "rgba(141, 122, 245, 0.16)";
  thorContext.lineWidth = 1;
  for (let ring = 0; ring < 3; ring += 1) {
    thorContext.beginPath();
    thorContext.ellipse(thorWidth * 0.83, thorHeight * 0.25, 82 + ring * 20, 25 + ring * 7, -0.3, 0, Math.PI * 2);
    thorContext.stroke();
  }
  thorContext.restore();
}

function drawThorShip() {
  const flashing = thorPlayer.invulnerable > 0 && Math.floor(thorPlayer.invulnerable * 16) % 2 === 0;
  if (flashing) return;
  thorContext.save();
  thorContext.translate(thorPlayer.x, thorPlayer.y);
  thorContext.rotate(thorPlayer.tilt + Math.sin(thorPlayer.phase) * 0.012);

  if (thorPlayer.shieldTime > 0) {
    const shieldPulse = 38 + Math.sin(thorPlayer.phase * 1.8) * 4;
    const activationScale = thorPlayer.shieldActivating > 0
      ? 0.55 + (1 - thorPlayer.shieldActivating / 0.35) * 0.45
      : 1;
    const weakAlpha = thorPlayer.shieldTime < 1
      ? 0.45 + Math.max(0, Math.sin(thorPlayer.phase * 6)) * 0.55
      : 1;
    thorContext.save();
    thorContext.globalAlpha = weakAlpha;
    thorContext.strokeStyle = "#8cdfff";
    thorContext.lineWidth = 2.5;
    thorContext.shadowColor = "#69d2ff";
    thorContext.shadowBlur = 18;
    thorContext.beginPath();
    thorContext.arc(0, 0, shieldPulse * activationScale, 0, Math.PI * 2);
    thorContext.stroke();
    thorContext.restore();
  }

  const movementPulse = thorKeys.size || thorTouchControls.size || Math.hypot(thorJoystickInput.x, thorJoystickInput.y) > 0
    ? 1
    : 0.35;
  const flameLength = 12 + Math.sin(thorPlayer.phase * 3.2) * 4 + movementPulse * 5;
  thorContext.save();
  thorContext.globalCompositeOperation = "lighter";
  for (const flameY of [-10, 10]) {
    const flame = thorContext.createLinearGradient(-44, flameY, -10, flameY);
    flame.addColorStop(0, "rgba(38, 92, 255, 0)");
    flame.addColorStop(0.48, "rgba(66, 170, 255, 0.9)");
    flame.addColorStop(1, "rgba(238, 255, 255, 1)");
    thorContext.fillStyle = flame;
    thorContext.shadowColor = "#63cfff";
    thorContext.shadowBlur = 16;
    thorContext.beginPath();
    thorContext.moveTo(-14, flameY - 5);
    thorContext.lineTo(-14 - flameLength, flameY);
    thorContext.lineTo(-14, flameY + 5);
    thorContext.closePath();
    thorContext.fill();
  }
  thorContext.restore();

  thorContext.save();
  thorContext.fillStyle = "#748ba4";
  thorContext.strokeStyle = "#bddbeb";
  thorContext.lineWidth = 1.5;
  thorContext.beginPath();
  thorContext.moveTo(-10, -11);
  thorContext.lineTo(-31, -30);
  thorContext.lineTo(-40, -20);
  thorContext.lineTo(-33, 0);
  thorContext.lineTo(-40, 20);
  thorContext.lineTo(-31, 30);
  thorContext.lineTo(-10, 11);
  thorContext.closePath();
  thorContext.fill();
  thorContext.stroke();
  thorContext.fillStyle = "#cda64f";
  thorContext.beginPath();
  thorContext.moveTo(-29, -26);
  thorContext.lineTo(-35, -18);
  thorContext.lineTo(-27, -9);
  thorContext.lineTo(-20, -14);
  thorContext.closePath();
  thorContext.fill();
  thorContext.beginPath();
  thorContext.moveTo(-29, 26);
  thorContext.lineTo(-35, 18);
  thorContext.lineTo(-27, 9);
  thorContext.lineTo(-20, 14);
  thorContext.closePath();
  thorContext.fill();
  thorContext.restore();

  const armor = thorContext.createLinearGradient(-18, -20, 28, 20);
  armor.addColorStop(0, "#e8f2f5");
  armor.addColorStop(0.34, "#7b91a8");
  armor.addColorStop(0.68, "#38485d");
  armor.addColorStop(1, "#d1aa4f");
  thorContext.save();
  thorContext.fillStyle = armor;
  thorContext.strokeStyle = "#bfeaff";
  thorContext.lineWidth = 1.8;
  thorContext.shadowColor = "#66a8d7";
  thorContext.shadowBlur = 8;
  thorContext.beginPath();
  thorContext.moveTo(-18, -14);
  thorContext.lineTo(2, -22);
  thorContext.lineTo(22, -10);
  thorContext.lineTo(34, 0);
  thorContext.lineTo(22, 10);
  thorContext.lineTo(2, 22);
  thorContext.lineTo(-18, 14);
  thorContext.lineTo(-9, 0);
  thorContext.closePath();
  thorContext.fill();
  thorContext.stroke();
  thorContext.restore();

  thorContext.save();
  thorContext.fillStyle = "#d3ac55";
  thorContext.strokeStyle = "#ffe796";
  thorContext.lineWidth = 1;
  thorContext.beginPath();
  thorContext.moveTo(5, -13);
  thorContext.lineTo(17, 0);
  thorContext.lineTo(5, 13);
  thorContext.lineTo(-4, 0);
  thorContext.closePath();
  thorContext.fill();
  thorContext.stroke();
  const core = thorContext.createRadialGradient(7, 0, 1, 7, 0, 10);
  core.addColorStop(0, "#ffffff");
  core.addColorStop(0.28, "#91e4ff");
  core.addColorStop(1, "rgba(43, 126, 255, 0)");
  thorContext.fillStyle = core;
  thorContext.shadowColor = "#62d5ff";
  thorContext.shadowBlur = 17;
  thorContext.beginPath();
  thorContext.arc(7, 0, 10 + Math.sin(thorPlayer.phase * 4) * 1.5, 0, Math.PI * 2);
  thorContext.fill();
  thorContext.restore();

  thorContext.save();
  thorContext.strokeStyle = "rgba(160, 220, 255, 0.82)";
  thorContext.lineWidth = 1;
  thorContext.beginPath();
  thorContext.moveTo(-12, -7);
  thorContext.lineTo(14, -5);
  thorContext.moveTo(-12, 7);
  thorContext.lineTo(14, 5);
  thorContext.moveTo(-8, 0);
  thorContext.lineTo(19, 0);
  thorContext.stroke();
  thorContext.restore();
  thorContext.restore();
  return;

  if (thorPlayer.shieldTime > 0) {
    thorContext.save();
    const shieldPulse = 31 + Math.sin(thorPlayer.phase * 1.8) * 3;
    const shield = thorContext.createRadialGradient(0, 0, 18, 0, 0, shieldPulse);
    shield.addColorStop(0, "rgba(72, 190, 255, 0.08)");
    shield.addColorStop(0.72, "rgba(96, 199, 255, 0.28)");
    shield.addColorStop(1, "rgba(161, 221, 255, 0.72)");
    thorContext.fillStyle = shield;
    thorContext.beginPath();
    thorContext.arc(0, 0, shieldPulse, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.strokeStyle = "#a6e2ff";
    thorContext.lineWidth = 2;
    thorContext.stroke();
    thorContext.restore();
  }

  const enginePulse = 8 + Math.sin(thorPlayer.phase * 2.4) * 3;
  thorContext.save();
  thorContext.globalCompositeOperation = "lighter";
  const engineGlow = thorContext.createLinearGradient(-38, 0, -8, 0);
  engineGlow.addColorStop(0, "rgba(48, 132, 255, 0)");
  engineGlow.addColorStop(0.55, "rgba(74, 183, 255, 0.82)");
  engineGlow.addColorStop(1, "rgba(229, 251, 255, 0.95)");
  thorContext.fillStyle = engineGlow;
  thorContext.shadowColor = "#67cfff";
  thorContext.shadowBlur = 14;
  thorContext.beginPath();
  thorContext.moveTo(-12, -7);
  thorContext.lineTo(-12 - enginePulse, -3);
  thorContext.lineTo(-16, 0);
  thorContext.lineTo(-12 - enginePulse * 0.82, 4);
  thorContext.lineTo(-12, 7);
  thorContext.closePath();
  thorContext.fill();
  thorContext.restore();

  thorContext.save();
  thorContext.globalAlpha = 0.28 + Math.sin(thorPlayer.phase * 0.7) * 0.06;
  const aura = thorContext.createRadialGradient(0, 0, 8, 0, 0, 38);
  aura.addColorStop(0, "rgba(255, 224, 112, 0.8)");
  aura.addColorStop(0.38, "rgba(119, 194, 255, 0.34)");
  aura.addColorStop(1, "rgba(119, 194, 255, 0)");
  thorContext.fillStyle = aura;
  thorContext.beginPath();
  thorContext.arc(0, 0, 38, 0, Math.PI * 2);
  thorContext.fill();
  thorContext.restore();

  thorContext.save();
  thorContext.strokeStyle = "rgba(130, 205, 255, 0.42)";
  thorContext.lineWidth = 2;
  thorContext.shadowColor = "#70caff";
  thorContext.shadowBlur = 10;
  thorContext.beginPath();
  thorContext.moveTo(-18, 0);
  thorContext.lineTo(-34 - Math.sin(thorPlayer.phase) * 4, -5);
  thorContext.moveTo(-18, 3);
  thorContext.lineTo(-31 - Math.cos(thorPlayer.phase) * 5, 7);
  thorContext.stroke();
  thorContext.restore();

  thorContext.fillStyle = "rgba(192, 65, 77, 0.88)";
  thorContext.beginPath();
  thorContext.moveTo(-12, -9);
  thorContext.lineTo(-27, -18);
  thorContext.lineTo(-22, 1);
  thorContext.lineTo(-29, 17);
  thorContext.lineTo(-7, 11);
  thorContext.closePath();
  thorContext.fill();

  thorContext.fillStyle = "#315786";
  thorContext.beginPath();
  thorContext.moveTo(-14, -12);
  thorContext.lineTo(9, -15);
  thorContext.lineTo(20, 0);
  thorContext.lineTo(9, 15);
  thorContext.lineTo(-14, 12);
  thorContext.closePath();
  thorContext.fill();
  thorContext.strokeStyle = "#8fc7ff";
  thorContext.lineWidth = 2;
  thorContext.stroke();

  thorContext.fillStyle = "#d9b752";
  thorContext.fillRect(-6, -11, 7, 22);
  thorContext.fillRect(-14, -4, 24, 8);

  thorContext.fillStyle = "#e9c765";
  thorContext.beginPath();
  thorContext.moveTo(-9, -13);
  thorContext.lineTo(-12, -23);
  thorContext.lineTo(-2, -17);
  thorContext.lineTo(4, -18);
  thorContext.lineTo(12, -23);
  thorContext.lineTo(9, -12);
  thorContext.closePath();
  thorContext.fill();
  thorContext.fillStyle = "#e9f4ff";
  thorContext.fillRect(3, -3, 15, 6);
  thorContext.fillStyle = "#91cfff";
  thorContext.fillRect(14, -5, 6, 10);
  thorContext.strokeStyle = "#ffe477";
  thorContext.lineWidth = 2;
  thorContext.beginPath();
  thorContext.moveTo(20, 0);
  thorContext.lineTo(25, -5);
  thorContext.lineTo(22, 1);
  thorContext.lineTo(28, 4);
  thorContext.stroke();
  thorContext.restore();
}

function drawThorEnemy(enemy) {
  thorContext.save();
  thorContext.translate(enemy.x, enemy.y);
  if (enemy.teleporting) {
    const progress = 1 - enemy.teleportTimer / enemy.teleportDuration;
    const color = enemy.visualType === "void" ? "#c76cff" : "#62caff";
    thorContext.strokeStyle = color;
    thorContext.shadowColor = color;
    thorContext.shadowBlur = 16;
    thorContext.lineWidth = 2;
    thorContext.globalAlpha = Math.max(0.15, 1 - progress);
    thorContext.beginPath();
    thorContext.arc(0, 0, enemy.radius + 12 + progress * 18, 0, Math.PI * 2);
    thorContext.stroke();
    thorContext.setLineDash([4, 6]);
    thorContext.beginPath();
    thorContext.arc(0, 0, enemy.radius + 4, 0, Math.PI * 2);
    thorContext.stroke();
    thorContext.translate(enemy.teleportEntryX - enemy.x, enemy.teleportEntryY - enemy.y);
    thorContext.globalAlpha = 0.25 + progress * 0.65;
    thorContext.setLineDash([5, 6]);
    thorContext.beginPath();
    thorContext.arc(0, 0, enemy.radius + 10 - progress * 5, 0, Math.PI * 2);
    thorContext.stroke();
    thorContext.restore();
    return;
  }
  if (!enemy.entered) {
    thorContext.strokeStyle = enemy.visualType === "void" ? "#c76cff" : "rgba(125, 205, 255, 0.72)";
    thorContext.lineWidth = 2;
    thorContext.setLineDash([5, 7]);
    thorContext.beginPath();
    thorContext.arc(0, 0, enemy.radius + 12 + Math.sin(enemy.phase * 3) * 3, 0, Math.PI * 2);
    thorContext.stroke();
  }
  const aimAngle = Math.atan2(thorPlayer.y - enemy.y, thorPlayer.x - enemy.x);
  const entryAngle = Math.atan2(enemy.targetY - enemy.y, enemy.targetX - enemy.x);
  thorContext.rotate(enemy.entered ? aimAngle : entryAngle);
  const visualType = enemy.visualType || (enemy.type === "basic" ? "nidavellir" :
    enemy.type === "swift" ? "sakaar" : "kree");
  thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#8f62cc";
  thorContext.strokeStyle = "#d7b5ff";
  thorContext.lineWidth = 2;

  if (visualType === "nidavellir") {
    thorContext.shadowColor = "#42aaff";
    thorContext.shadowBlur = 8;
    thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#242832";
    thorContext.strokeStyle = "#8ea4ba";
    thorContext.beginPath();
    thorContext.arc(0, 0, enemy.radius * 0.82, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = "#ff354e";
    thorContext.shadowColor = "#ff354e";
    thorContext.shadowBlur = 10;
    thorContext.beginPath();
    thorContext.arc(enemy.radius * 0.18, 0, enemy.radius * 0.22, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.strokeStyle = "#58bfff";
    thorContext.beginPath();
    thorContext.moveTo(-enemy.radius * 0.55, 7);
    thorContext.lineTo(-enemy.radius, 12);
    thorContext.moveTo(-enemy.radius * 0.55, -7);
    thorContext.lineTo(-enemy.radius, -12);
    thorContext.stroke();
  } else if (visualType === "sakaar") {
    thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#7550a8";
    thorContext.strokeStyle = "#ca98ff";
    thorContext.shadowColor = "#8f65ff";
    thorContext.shadowBlur = 8;
    thorContext.beginPath();
    thorContext.moveTo(-enemy.radius, 0);
    thorContext.lineTo(-enemy.radius * 0.15, -enemy.radius);
    thorContext.lineTo(enemy.radius, 0);
    thorContext.lineTo(-enemy.radius * 0.15, enemy.radius);
    thorContext.closePath();
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = "#58cfff";
    thorContext.shadowColor = "#58cfff";
    thorContext.fillRect(-enemy.radius - 5, -7, 9, 4);
    thorContext.fillRect(-enemy.radius - 5, 3, 9, 4);
  } else if (visualType === "kree") {
    thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#555c67";
    thorContext.strokeStyle = "#b2bbca";
    thorContext.shadowColor = "#4fbfff";
    thorContext.shadowBlur = 7;
    thorContext.beginPath();
    thorContext.moveTo(-enemy.radius * 0.8, -enemy.radius * 0.55);
    thorContext.lineTo(0, -enemy.radius);
    thorContext.lineTo(enemy.radius * 0.8, -enemy.radius * 0.55);
    thorContext.lineTo(enemy.radius, enemy.radius * 0.45);
    thorContext.lineTo(0, enemy.radius);
    thorContext.lineTo(-enemy.radius, enemy.radius * 0.45);
    thorContext.closePath();
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = "#79cbff";
    thorContext.beginPath();
    thorContext.arc(0, 0, 7, 0, Math.PI * 2);
    thorContext.fill();
    if (enemy.hp <= enemy.maxHp / 2) {
      thorContext.strokeStyle = "#ff9d59";
      thorContext.lineWidth = 2;
      thorContext.beginPath();
      thorContext.moveTo(-12, -12);
      thorContext.lineTo(-2, -4);
      thorContext.lineTo(-9, 5);
      thorContext.moveTo(10, -8);
      thorContext.lineTo(3, 2);
      thorContext.stroke();
    }
  } else if (visualType === "void") {
    thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#251638";
    thorContext.strokeStyle = "#a86dce";
    thorContext.shadowColor = "#a14cff";
    thorContext.shadowBlur = 12;
    thorContext.beginPath();
    thorContext.moveTo(0, -enemy.radius);
    thorContext.quadraticCurveTo(enemy.radius, -enemy.radius * 0.5, enemy.radius * 0.55, enemy.radius);
    thorContext.quadraticCurveTo(0, enemy.radius * 0.65, -enemy.radius * 0.55, enemy.radius);
    thorContext.quadraticCurveTo(-enemy.radius, -enemy.radius * 0.5, 0, -enemy.radius);
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = "#c866ff";
    thorContext.beginPath();
    thorContext.arc(0, 0, 7, 0, Math.PI * 2);
    thorContext.fill();
    if (enemy.chargeReady) {
      thorContext.strokeStyle = "#d497ff";
      thorContext.lineWidth = 3;
      thorContext.beginPath();
      thorContext.arc(0, 0, enemy.radius * (0.9 + (1 - enemy.chargeTimer / 0.6) * 0.35), 0, Math.PI * 2);
      thorContext.stroke();
    }
  } else if (visualType === "corrupted") {
    thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#76632f";
    thorContext.strokeStyle = "#d9b75a";
    thorContext.shadowColor = "#efb63e";
    thorContext.shadowBlur = 8;
    thorContext.fillRect(-enemy.radius * 0.55, -enemy.radius, enemy.radius * 1.1, enemy.radius * 1.9);
    thorContext.strokeRect(-enemy.radius * 0.55, -enemy.radius, enemy.radius * 1.1, enemy.radius * 1.9);
    thorContext.fillStyle = "#ff4058";
    thorContext.shadowColor = "#ff4058";
    thorContext.fillRect(-enemy.radius * 0.3, -7, enemy.radius * 0.6, 5);
  } else {
    const segments = 5;
    thorContext.strokeStyle = "#75dcff";
    thorContext.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : "#1c2831";
    thorContext.shadowColor = "#67cfff";
    thorContext.shadowBlur = 8;
    for (let segment = segments - 1; segment >= 0; segment -= 1) {
      const historyPoint = enemy.history[Math.min(enemy.history.length - 1, segment * 2)];
      const segmentX = historyPoint ? historyPoint.x - enemy.x : -enemy.radius + segment * (enemy.radius * 0.42);
      const segmentY = historyPoint ? historyPoint.y - enemy.y : Math.sin(enemy.phase * 2 + segment) * 5;
      thorContext.beginPath();
      thorContext.arc(segmentX, segmentY, enemy.radius * 0.34, 0, Math.PI * 2);
      thorContext.fill();
      thorContext.stroke();
    }
    thorContext.fillStyle = "#d7f7ff";
    thorContext.beginPath();
    thorContext.arc(enemy.radius * 0.58, -enemy.radius * 0.25, 3, 0, Math.PI * 2);
    thorContext.fill();
  }
  thorContext.restore();
}

function drawThorBoss() {
  if (!thorBoss) return;
  thorContext.save();
  thorContext.translate(thorBoss.x, thorBoss.y);
  thorContext.rotate(Math.sin(thorBoss.phase) * 0.035);
  thorContext.save();
  thorContext.rotate(-thorBoss.phase * 0.28);
  thorContext.strokeStyle = thorBoss.kind === "wolf" ? "rgba(179, 112, 255, 0.34)" : "rgba(255, 182, 78, 0.34)";
  thorContext.lineWidth = 2;
  thorContext.setLineDash([7, 9]);
  thorContext.beginPath();
  thorContext.arc(0, 0, thorBoss.radius + 18 + Math.sin(thorBoss.phase * 2) * 3, 0, Math.PI * 2);
  thorContext.stroke();
  thorContext.restore();
  thorContext.fillStyle = thorBoss.hitFlash > 0 ? "#ffffff" :
    thorBoss.kind === "wolf" ? "#642b9d" : "#4246a5";
  thorContext.strokeStyle = thorBoss.kind === "wolf" ? "#e1a2ff" : "#ffd86e";
  thorContext.lineWidth = 3;

  if (thorBoss.kind === "wolf") {
    thorContext.strokeStyle = "#b98cff";
    thorContext.fillStyle = thorBoss.hitFlash > 0 ? "#ffffff" : "#2b183d";
    thorContext.shadowColor = "#a56cff";
    thorContext.shadowBlur = 12;
    thorContext.lineWidth = 2;
    for (let segment = 0; segment < 7; segment += 1) {
      const segmentX = -36 + segment * 11;
      const segmentY = Math.sin(thorBoss.phase * 2 + segment * 0.9) * 16;
      thorContext.beginPath();
      thorContext.arc(segmentX, segmentY, 13 - Math.abs(3 - segment) * 0.8, 0, Math.PI * 2);
      thorContext.fill();
      thorContext.stroke();
    }
    thorContext.beginPath();
    thorContext.moveTo(28, -25);
    thorContext.quadraticCurveTo(thorBoss.radius, -16, 43, 0);
    thorContext.quadraticCurveTo(thorBoss.radius, 18, 25, 27);
    thorContext.lineTo(5, 16);
    thorContext.lineTo(8, -17);
    thorContext.closePath();
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = "#75dfff";
    thorContext.shadowColor = "#75dfff";
    thorContext.beginPath();
    thorContext.arc(31, -7, 4, 0, Math.PI * 2);
    thorContext.arc(31, 7, 4, 0, Math.PI * 2);
    thorContext.fill();
  } else {
    thorContext.fillStyle = thorBoss.hitFlash > 0 ? "#ffffff" : "#17151d";
    thorContext.strokeStyle = "#c99a45";
    thorContext.shadowColor = thorBoss.special ? "#b65cff" : "#d7af57";
    thorContext.shadowBlur = thorBoss.special ? 24 : 12;
    thorContext.beginPath();
    thorContext.moveTo(-34, -48);
    thorContext.lineTo(34, -48);
    thorContext.lineTo(48, -25);
    thorContext.lineTo(58, 8);
    thorContext.lineTo(42, 48);
    thorContext.lineTo(18, 58);
    thorContext.lineTo(-18, 58);
    thorContext.lineTo(-42, 48);
    thorContext.lineTo(-58, 8);
    thorContext.lineTo(-48, -25);
    thorContext.closePath();
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = "#2d2617";
    thorContext.fillRect(-24, -54, 48, 12);
    thorContext.strokeRect(-24, -54, 48, 12);
    thorContext.fillStyle = "#d7ad56";
    thorContext.fillRect(-31, -35, 62, 7);
    thorContext.fillStyle = "#ff4058";
    thorContext.shadowColor = "#ff4058";
    thorContext.fillRect(-18, -44, 36, 5);
    thorContext.beginPath();
    thorContext.arc(-26, 2, 8, 0, Math.PI * 2);
    thorContext.arc(26, 2, 8, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.fillStyle = "#261b19";
    thorContext.beginPath();
    thorContext.moveTo(-42, -12);
    thorContext.lineTo(-68, 24);
    thorContext.lineTo(-44, 10);
    thorContext.closePath();
    thorContext.fill();
    thorContext.beginPath();
    thorContext.moveTo(42, -12);
    thorContext.lineTo(68, 24);
    thorContext.lineTo(44, 10);
    thorContext.closePath();
    thorContext.fill();
    const corePulse = 11 + Math.sin(thorBoss.phase * 5) * 4;
    const core = thorContext.createRadialGradient(0, 5, 2, 0, 5, corePulse);
    core.addColorStop(0, "#f7e3ff");
    core.addColorStop(0.35, "#c766ff");
    core.addColorStop(1, "rgba(123, 48, 213, 0)");
    thorContext.fillStyle = core;
    thorContext.shadowColor = "#b760ff";
    thorContext.shadowBlur = 20;
    thorContext.beginPath();
    thorContext.arc(0, 5, corePulse, 0, Math.PI * 2);
    thorContext.fill();
  }
  thorContext.restore();
}

function drawThorBossTelegraphs() {
  thorBossMarks.forEach((mark) => {
    thorContext.save();
    thorContext.strokeStyle = "rgba(255, 92, 92, 0.9)";
    thorContext.fillStyle = "rgba(255, 72, 72, 0.11)";
    thorContext.lineWidth = 2;
    thorContext.shadowColor = "#ff4d69";
    thorContext.shadowBlur = 12;
    thorContext.beginPath();
    thorContext.arc(mark.x - thorCameraX, mark.y - thorCameraY, 22 + Math.sin(thorPlayer.phase * 2.2) * 3, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.stroke();
    thorContext.restore();
  });
  thorWeaponDrops.forEach((item) => {
    thorContext.save();
    thorContext.translate(item.x, item.y);
    thorContext.rotate(item.phase);
    const colors = {
      double: "#75dfff",
      triple: "#8faeff",
      concentrated: "#ffd96b",
      rapid: "#65ffcc",
      energy: "#c48cff"
    };
    thorContext.strokeStyle = colors[item.type];
    thorContext.fillStyle = "rgba(18, 25, 45, 0.94)";
    thorContext.shadowColor = colors[item.type];
    thorContext.shadowBlur = 16;
    thorContext.beginPath();
    thorContext.moveTo(0, -12);
    thorContext.lineTo(11, -5);
    thorContext.lineTo(9, 9);
    thorContext.lineTo(0, 13);
    thorContext.lineTo(-9, 9);
    thorContext.lineTo(-11, -5);
    thorContext.closePath();
    thorContext.fill();
    thorContext.stroke();
    thorContext.fillStyle = colors[item.type];
    thorContext.beginPath();
    thorContext.arc(0, 0, 4, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.restore();
  });
  thorBossWarnings.forEach((warning) => {
    if (warning.kind === "wave") {
      thorContext.save();
      thorContext.fillStyle = "rgba(180, 91, 255, 0.08)";
      thorContext.strokeStyle = "rgba(210, 134, 255, 0.72)";
      thorContext.setLineDash([12, 10]);
      thorContext.lineWidth = 3;
      thorContext.fillRect(thorWidth * 0.18, 0, thorWidth * 0.64, thorHeight);
      thorContext.strokeRect(thorWidth * 0.18, 0, thorWidth * 0.64, thorHeight);
      thorContext.restore();
    } else {
      thorContext.save();
      thorContext.strokeStyle = "rgba(189, 111, 255, 0.86)";
      thorContext.lineWidth = 4;
      thorContext.beginPath();
      thorContext.arc(thorBoss.x - thorCameraX, thorBoss.y - thorCameraY, 76 + Math.sin(thorBoss.phase * 2.4) * 8, 0, Math.PI * 2);
      thorContext.stroke();
      thorContext.restore();
    }
  });
}

function drawThorBolts() {
  thorFriendlyBolts.forEach((bolt) => {
    thorContext.save();
    const boltColor = bolt.kind === "concentrated" ? "#ffe58a" :
      bolt.kind === "energy" ? "#b89cff" : bolt.kind === "rapid" ? "#74ffd4" : "#73dfff";
    thorContext.shadowColor = boltColor;
    thorContext.shadowBlur = bolt.kind === "concentrated" ? 22 : 14;
    const boltGradient = thorContext.createLinearGradient(bolt.x - 22, bolt.y, bolt.x + 10, bolt.y);
    boltGradient.addColorStop(0, "rgba(58, 137, 255, 0)");
    boltGradient.addColorStop(0.55, boltColor);
    boltGradient.addColorStop(1, "#efffff");
    thorContext.strokeStyle = boltGradient;
    thorContext.lineWidth = bolt.kind === "concentrated" ? 9 : bolt.kind === "energy" ? 7 : 5;
    thorContext.beginPath();
    thorContext.moveTo(bolt.x - 24, bolt.y);
    thorContext.quadraticCurveTo(bolt.x - 8, bolt.y - 5, bolt.x + 10, bolt.y);
    thorContext.stroke();
    thorContext.fillStyle = "#fff6bd";
    thorContext.beginPath();
    thorContext.arc(bolt.x + 8, bolt.y, 3.2, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.restore();
  });
  thorEnemyBolts.forEach((bolt) => {
    thorContext.save();
    const color = bolt.radius > 5 ? "#ffcf63" : "#ee77ff";
    thorContext.fillStyle = color;
    thorContext.shadowColor = color;
    thorContext.shadowBlur = 16;
    thorContext.beginPath();
    thorContext.arc(bolt.x, bolt.y, bolt.radius, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.globalAlpha = 0.38;
    thorContext.beginPath();
    thorContext.arc(bolt.x - bolt.vx * 0.018, bolt.y - bolt.vy * 0.018, bolt.radius * 1.8, 0, Math.PI * 2);
    thorContext.fill();
    thorContext.restore();
  });
}

function drawThor() {
  thorContext.clearRect(0, 0, thorWidth, thorHeight);
  thorContext.save();
  if (thorShake > 0) {
    thorContext.translate((Math.random() - 0.5) * thorShake, (Math.random() - 0.5) * thorShake);
  }
  drawThorBackground();
  drawThorBossTelegraphs();
  thorContext.save();
  thorContext.translate(-thorCameraX, -thorCameraY);
  drawThorBolts();
  thorEnemies.forEach(drawThorEnemy);
  drawThorBoss();
  thorRecoveryItems.forEach((item) => {
    thorContext.save();
    thorContext.translate(item.x, item.y);
    thorContext.rotate(item.phase);
    thorContext.shadowColor = "#78dfff";
    thorContext.shadowBlur = 14;
    thorContext.fillStyle = "#73d7ff";
    thorContext.beginPath();
    thorContext.moveTo(0, -11);
    thorContext.lineTo(9, -3);
    thorContext.lineTo(7, 8);
    thorContext.lineTo(-7, 8);
    thorContext.lineTo(-9, -3);
    thorContext.closePath();
    thorContext.fill();
    thorContext.fillStyle = "#efffff";
    thorContext.fillRect(-2, -7, 4, 14);
    thorContext.fillRect(-7, -2, 14, 4);
    thorContext.restore();
  });
  thorFuryEffects.forEach((effect) => {
    thorContext.save();
    thorContext.strokeStyle = "#70d8ff";
    thorContext.lineWidth = 3;
    thorContext.shadowColor = "#58cfff";
    thorContext.shadowBlur = 18;
    const intensity = effect.life / effect.maxLife;
    for (let ray = 0; ray < 16; ray += 1) {
      const angle = (Math.PI * 2 * ray) / 16;
      thorContext.beginPath();
      thorContext.moveTo(effect.x + Math.cos(angle) * 12, effect.y + Math.sin(angle) * 12);
      thorContext.lineTo(effect.x + Math.cos(angle) * thorWidth * 0.7 * (1 - intensity * 0.15),
        effect.y + Math.sin(angle) * thorHeight * 0.7);
      thorContext.stroke();
    }
    thorContext.restore();
  });
  thorParticles.forEach((particle) => {
    thorContext.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    thorContext.fillStyle = particle.color;
    thorContext.beginPath();
    thorContext.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    thorContext.fill();
  });
  thorContext.globalAlpha = 1;
  drawThorShip();
  thorContext.restore();

  if (thorHammer.active) {
    const hammerX = thorHammer.x - thorCameraX;
    const hammerY = thorHammer.y - thorCameraY;
    thorContext.save();
    thorContext.translate(hammerX, hammerY);
    thorContext.rotate(thorHammer.phase);
    thorContext.strokeStyle = "#78dfff";
    thorContext.fillStyle = "#d9bb67";
    thorContext.lineWidth = 4;
    thorContext.shadowColor = "#66d6ff";
    thorContext.shadowBlur = 22;
    thorContext.beginPath();
    thorContext.moveTo(-18, 0);
    thorContext.lineTo(18, 0);
    thorContext.stroke();
    thorContext.fillRect(-8, -13, 16, 26);
    thorContext.strokeRect(-8, -13, 16, 26);
    thorContext.restore();

    thorContext.save();
    thorContext.strokeStyle = "rgba(112, 210, 255, 0.72)";
    thorContext.lineWidth = 2;
    thorContext.beginPath();
    thorContext.moveTo(thorHammer.returning ? hammerX : hammerX - 70, hammerY);
    thorContext.lineTo(thorHammer.returning ? hammerX - 70 : hammerX + 70, hammerY);
    thorContext.stroke();
    thorContext.restore();
  }

  if (thorBannerTimer > 0) {
    thorContext.save();
    thorContext.globalAlpha = Math.min(1, thorBannerTimer * 2);
    thorContext.fillStyle = "#fff0a8";
    thorContext.font = "bold 22px Impact, sans-serif";
    thorContext.textAlign = "center";
    thorContext.shadowColor = "#788bff";
    thorContext.shadowBlur = 16;
    thorContext.fillText(thorBannerText, thorWidth / 2, 46);
    thorContext.restore();
  }
  thorContext.restore();
}

function thorFrame(timestamp) {
  resizeThorCanvas();
  const delta = thorLastFrame ? Math.min((timestamp - thorLastFrame) / 1000, 0.033) : 0;
  thorLastFrame = timestamp;
  updateThor(delta);
  drawThor();
  if (!thorScreen.hidden) thorFrameId = window.requestAnimationFrame(thorFrame);
}

function clearThorControls() {
  thorKeys.clear();
  thorTouchControls.clear();
  resetThorJoystick();
}

function resetThorJoystick() {
  thorJoystickInput = { x: 0, y: 0 };
  thorJoystickPointerId = null;
  thorJoystickThumb.style.transform = "translate(-50%, -50%)";
  thorJoystick.setAttribute("aria-pressed", "false");
}

function updateThorJoystick(event) {
  const bounds = thorJoystick.getBoundingClientRect();
  const maxRadius = (Math.min(bounds.width, bounds.height) - thorJoystickThumb.offsetWidth) / 2 - 4;
  const offsetX = event.clientX - (bounds.left + bounds.width / 2);
  const offsetY = event.clientY - (bounds.top + bounds.height / 2);
  const distance = Math.hypot(offsetX, offsetY);

  if (maxRadius <= 0) return;

  const clampedDistance = Math.min(distance, maxRadius);
  const thumbX = distance > 0 ? (offsetX / distance) * clampedDistance : 0;
  const thumbY = distance > 0 ? (offsetY / distance) * clampedDistance : 0;
  const normalizedDistance = clampedDistance / maxRadius;
  const deadZone = 0.14;
  const strength = normalizedDistance <= deadZone
    ? 0
    : (normalizedDistance - deadZone) / (1 - deadZone);

  thorJoystickInput = distance > 0
    ? { x: (offsetX / distance) * strength, y: (offsetY / distance) * strength }
    : { x: 0, y: 0 };
  thorJoystickThumb.style.transform =
    `translate(-50%, -50%) translate(${thumbX}px, ${thumbY}px)`;
}

thorJoystick.addEventListener("pointerdown", (event) => {
  if (thorScreen.hidden || thorState !== "playing") return;
  event.preventDefault();
  thorJoystickPointerId = event.pointerId;
  thorJoystick.setAttribute("aria-pressed", "true");
  thorJoystick.setPointerCapture(event.pointerId);
  updateThorJoystick(event);
});

thorJoystick.addEventListener("pointermove", (event) => {
  if (event.pointerId === thorJoystickPointerId) updateThorJoystick(event);
});

const releaseThorJoystick = (event) => {
  if (event.pointerId === thorJoystickPointerId) resetThorJoystick();
};

thorJoystick.addEventListener("pointerup", releaseThorJoystick);
thorJoystick.addEventListener("pointercancel", releaseThorJoystick);
thorJoystick.addEventListener("lostpointercapture", releaseThorJoystick);

function setThorState(state) {
  thorState = state;
  thorPause.hidden = state !== "paused";
  document.querySelector("#thor-pause-button").textContent = state === "paused" ? "CONTINUAR" : "PAUSAR";
  document.querySelector("#thor-pause-button").disabled = state === "over" || state === "menu";
  if (state !== "playing") clearThorControls();
  updateThorPowerInterface();
  thorLastFrame = 0;
}

window.addEventListener("marvel-arcade:open-thor", openThor);
thorDifficultyButtons.forEach((button) => {
  button.addEventListener("click", () => setThorDifficulty(button.dataset.thorDifficulty));
});

document.querySelector("#thor-start").addEventListener("click", () => resetThor(true));
document.querySelector("#thor-again").addEventListener("click", () => resetThor(true));
document.querySelector("#thor-reset").addEventListener("click", () => resetThor(true));
document.querySelector("#thor-back").addEventListener("click", closeThor);
document.querySelector(".thor-brand").addEventListener("click", (event) => {
  event.preventDefault();
  closeThor();
});
document.querySelector("#thor-pause-button").addEventListener("click", () => {
  if (thorState === "playing") {
    setThorState("paused");
  } else if (thorState === "paused") {
    setThorState("playing");
  }
});
document.querySelector("#thor-resume").addEventListener("click", () => setThorState("playing"));

document.addEventListener("keydown", (event) => {
  if (thorScreen.hidden || thorState !== "playing") return;
  const key = event.key.toLowerCase();
  if (key === "e") {
    event.preventDefault();
    activateThorFury();
    return;
  }
  if (key === "q") {
    event.preventDefault();
    activateThorShield();
    return;
  }
  if (["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright", " "].includes(key)) {
    event.preventDefault();
    thorKeys.add(key);
  }
});

document.addEventListener("keyup", (event) => {
  thorKeys.delete(event.key.toLowerCase());
});

document.querySelector("#thor-fire").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  thorTouchControls.add("fire");
  event.currentTarget.setPointerCapture(event.pointerId);
});
const releaseThorFire = () => thorTouchControls.delete("fire");
document.querySelector("#thor-fire").addEventListener("pointerup", releaseThorFire);
document.querySelector("#thor-fire").addEventListener("pointercancel", releaseThorFire);
document.querySelector("#thor-fire").addEventListener("lostpointercapture", releaseThorFire);

document.querySelector("#thor-fury-button").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  activateThorFury();
});
document.querySelector("#thor-shield-button").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  activateThorShield();
});

window.addEventListener("blur", clearThorControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && thorState === "playing" && !thorScreen.hidden) {
    setThorState("paused");
  }
});
