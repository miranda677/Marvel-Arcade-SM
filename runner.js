const runnerScreen = document.querySelector("#runner-screen");
const runnerCanvas = document.querySelector("#runner-canvas");
const runnerContext = runnerCanvas.getContext("2d");
const runnerMenu = document.querySelector("#runner-menu");
const runnerPause = document.querySelector("#runner-pause");
const runnerGameOver = document.querySelector("#runner-game-over");
const runnerDifficultyButtons = document.querySelectorAll("[data-runner-difficulty]");
const runnerScoreElement = document.querySelector("#runner-score");
const runnerWebCountElement = document.querySelector("#runner-web-count");
const runnerSpeedElement = document.querySelector("#runner-speed");
const runnerShooterStatus = document.querySelector("#runner-shooter-status");
const runnerCooldownBar = document.querySelector("#runner-cooldown-bar");
const runnerDoubleJumpStatus = document.querySelector("#runner-double-jump-status");
const runnerDoubleJumpBar = document.querySelector("#runner-double-jump-bar");
const runnerBestElement = document.querySelector("#runner-best");
const runnerDifficultyLabel = document.querySelector("#runner-record-difficulty");
const runnerDifficultyNames = { easy: "FÁCIL", medium: "MÉDIO", hard: "DIFÍCIL" };
const runnerDifficultySettings = {
  easy: { speed: 285, maxSpeed: 620, obstacleMin: 1.65, obstacleMax: 2.2, jumpForce: 660, gravity: 1420, collectibleMin: 2.2, collectibleMax: 3.2 },
  medium: { speed: 365, maxSpeed: 740, obstacleMin: 1.25, obstacleMax: 1.75, jumpForce: 610, gravity: 1540, collectibleMin: 2.0, collectibleMax: 2.8 },
  hard: { speed: 475, maxSpeed: 880, obstacleMin: 0.98, obstacleMax: 1.4, jumpForce: 565, gravity: 1690, collectibleMin: 1.8, collectibleMax: 2.5 }
};
const runnerRecordsKey = "marvelArcadeRunnerRecords";
const runnerObstacles = [];
const runnerWebs = [];
const runnerSparks = [];
const runnerProjectiles = [];
const runnerKeysDown = new Set();
const RUNNER_DEBUG_HITBOXES = false;
const RUNNER_SHOOT_COOLDOWN = 3;
const RUNNER_DOUBLE_JUMP_COOLDOWN = 2.4;

let runnerDifficulty = "easy";
let runnerState = "menu";
let runnerFrameId = 0;
let runnerLastFrame = 0;
let runnerWidth = 0;
let runnerHeight = 0;
let runnerPixelRatio = 1;
let runnerGround = 0;
let runnerSpeed = 0;
let runnerDistance = 0;
let runnerPoints = 0;
let runnerWebCount = 0;
let runnerObstacleTimer = 0;
let runnerWebTimer = 0;
let runnerShootCooldown = 0;
let runnerDoubleJumpCooldown = 0;
let runnerRunTime = 0;
let runnerSlideTimer = 0;
let runnerSlideHeld = false;
let runnerSlideBlend = 0;
let runnerSwingHeld = false;
let runnerDustTimer = 0;
let runnerImpactShake = 0;
let runnerBonusPoints = 0;
let runnerScoreShown = -1;
let runnerWarningShown = false;
let runnerBackgroundOffset = 0;
let runnerPlayer = {
  x: 0, y: 0, width: 40, height: 58, velocityX: 0, velocityY: 0,
  grounded: true, jumpsUsed: 0, runPhase: 0, swinging: false
};

function emptyRunnerRecords() {
  return { easy: 0, medium: 0, hard: 0 };
}

function readRunnerRecords() {
  let saved;
  try {
    saved = window.localStorage.getItem(runnerRecordsKey);
  } catch (error) {
    showMessage("Não foi possível acessar o armazenamento dos recordes neste navegador.");
    return emptyRunnerRecords();
  }

  if (!saved) return emptyRunnerRecords();

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    if (!runnerWarningShown) {
      showMessage("O recorde salvo está inválido; novos recordes serão iniciados.");
      runnerWarningShown = true;
    }
    return emptyRunnerRecords();
  }

  const records = emptyRunnerRecords();
  let invalidRecord = !parsed || typeof parsed !== "object" || Array.isArray(parsed);
  Object.keys(runnerDifficultyNames).forEach((difficulty) => {
    const value = parsed && parsed[difficulty];
    if (Number.isSafeInteger(value) && value >= 0) {
      records[difficulty] = value;
    } else if (value !== undefined) {
      invalidRecord = true;
    }
  });

  if (invalidRecord && !runnerWarningShown) {
    showMessage("O recorde salvo está inválido; alguns valores foram reiniciados.");
    runnerWarningShown = true;
  }
  return records;
}

function updateRunnerRecord() {
  runnerDifficultyLabel.textContent = runnerDifficultyNames[runnerDifficulty];
  runnerBestElement.textContent = readRunnerRecords()[runnerDifficulty];
}

function saveRunnerRecord() {
  const records = readRunnerRecords();
  if (runnerPoints <= records[runnerDifficulty]) {
    updateRunnerRecord();
    return;
  }

  records[runnerDifficulty] = runnerPoints;
  try {
    window.localStorage.setItem(runnerRecordsKey, JSON.stringify(records));
  } catch (error) {
    showMessage("A corrida terminou, mas o navegador não permitiu salvar o novo recorde.");
  }
  updateRunnerRecord();
}

function setRunnerDifficulty(difficulty) {
  runnerDifficulty = difficulty;
  runnerDifficultyButtons.forEach((button) => {
    const selected = button.dataset.runnerDifficulty === difficulty;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  updateRunnerRecord();
}

function resizeRunnerCanvas() {
  const bounds = runnerCanvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  const nextRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  if (bounds.width === runnerWidth && bounds.height === runnerHeight && nextRatio === runnerPixelRatio) return;

  const previousWidth = runnerWidth;
  const previousGround = runnerGround;
  runnerWidth = bounds.width;
  runnerHeight = bounds.height;
  runnerPixelRatio = nextRatio;
  runnerCanvas.width = Math.round(runnerWidth * runnerPixelRatio);
  runnerCanvas.height = Math.round(runnerHeight * runnerPixelRatio);
  runnerContext.setTransform(runnerPixelRatio, 0, 0, runnerPixelRatio, 0, 0);
  runnerGround = runnerHeight - 42;

  if (!previousWidth) {
    runnerPlayer.x = runnerWidth * 0.15;
    runnerPlayer.y = runnerGround - runnerPlayer.height;
  } else {
    if (runnerPlayer.swinging) detachRunnerSwing();
    runnerPlayer.x = runnerWidth * 0.15;
    runnerPlayer.y = runnerPlayer.grounded
      ? runnerGround - runnerPlayer.height
      : Math.min(runnerPlayer.y + (runnerGround - previousGround), runnerGround - runnerPlayer.height);
    runnerObstacles.forEach((obstacle) => {
      obstacle.x *= runnerWidth / previousWidth;
      if (obstacle.type === "gate") {
        obstacle.height = runnerGround - 34 + 64;
        obstacle.y = -64;
        obstacle.hitbox.height = obstacle.height - 1;
      } else if (obstacle.motion === "swoop") {
        obstacle.baseY = runnerGround - 120;
        obstacle.y = obstacle.baseY + Math.sin(obstacle.phase * 1.35) * obstacle.amplitude;
      } else if (obstacle.motion === "leap") {
        obstacle.baseY = runnerGround - obstacle.height;
        obstacle.y = obstacle.baseY - Math.max(0, Math.sin(obstacle.phase * 2)) * obstacle.amplitude;
      } else {
        obstacle.y = obstacle.aerial ? runnerGround - obstacle.height - 44 : runnerGround - obstacle.height;
      }
    });
    runnerWebs.forEach((web) => {
      web.x *= runnerWidth / previousWidth;
      web.y = runnerGround - web.height;
    });
  }
}

function openRunner() {
  runnerScreen.hidden = false;
  runnerScreen.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  resizeRunnerCanvas();
  resetRunner(false);
  updateRunnerRecord();
  runnerFrameId = window.requestAnimationFrame(runnerFrame);
  document.querySelector("#runner-start").focus();
}

function closeRunner() {
  runnerScreen.hidden = true;
  runnerScreen.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  window.cancelAnimationFrame(runnerFrameId);
  runnerFrameId = 0;
  stopRunnerSlide();
  stopRunnerSwing();
  runnerKeysDown.clear();
}

function resetRunner(startImmediately) {
  runnerObstacles.length = 0;
  runnerWebs.length = 0;
  runnerSparks.length = 0;
  runnerProjectiles.length = 0;
  runnerSpeed = runnerDifficultySettings[runnerDifficulty].speed;
  runnerDistance = 0;
  runnerPoints = 0;
  runnerWebCount = 0;
  runnerRunTime = 0;
  runnerBackgroundOffset = 0;
  runnerObstacleTimer = 0.9;
  runnerWebTimer = 1.6;
  runnerShootCooldown = 0;
  runnerDoubleJumpCooldown = 0;
  runnerPlayer = {
    x: runnerWidth * 0.15,
    y: runnerGround - 58,
    width: 40,
    height: 58,
    velocityX: 0,
    velocityY: 0,
    grounded: true,
    jumpsUsed: 0,
    runPhase: 0,
    swinging: false,
    swingAnchorX: null,
    swingAnchorY: null,
    swingLength: 0,
    swingAngle: 0,
    swingAngularVelocity: 0
  };
  runnerSlideTimer = 0;
  runnerSlideHeld = false;
  runnerSlideBlend = 0;
  runnerDustTimer = 0;
  runnerImpactShake = 0;
  runnerBonusPoints = 0;
  runnerScoreShown = -1;
  updateRunnerScoreboard();
  runnerGameOver.hidden = true;
  runnerPause.hidden = true;
  runnerMenu.hidden = startImmediately;
  runnerState = startImmediately ? "playing" : "menu";
  runnerSlideHeld = false;
  runnerSlideTimer = 0;
  runnerSwingHeld = false;
  runnerKeysDown.clear();
  runnerShooterStatus.textContent = "PRONTO";
  runnerCooldownBar.style.width = "100%";
  document.querySelector("#runner-shoot").disabled = !startImmediately;
  document.querySelector("#runner-shoot").textContent = "✦ TEIA";
  const pauseButton = document.querySelector("#runner-pause-button");
  pauseButton.disabled = !startImmediately;
  pauseButton.textContent = "PAUSAR";
  runnerLastFrame = 0;
}

function updateRunnerScoreboard() {
  if (runnerScoreShown !== runnerPoints) {
    runnerScoreElement.textContent = runnerPoints.toLocaleString("pt-BR");
    runnerScoreShown = runnerPoints;
  }
  runnerWebCountElement.textContent = runnerWebCount;
  runnerSpeedElement.textContent = `${(runnerSpeed / runnerDifficultySettings[runnerDifficulty].speed).toFixed(1)}×`;
  const cooldownRatio = Math.max(0, 1 - runnerShootCooldown / RUNNER_SHOOT_COOLDOWN);
  runnerCooldownBar.style.width = `${cooldownRatio * 100}%`;
  runnerShooterStatus.textContent = runnerShootCooldown > 0
    ? `${runnerShootCooldown.toFixed(1)}s`
    : "PRONTO";
  document.querySelector("#runner-shoot").disabled = runnerShootCooldown > 0 || runnerState !== "playing";
  runnerDoubleJumpStatus.textContent = runnerDoubleJumpCooldown > 0
    ? `${runnerDoubleJumpCooldown.toFixed(1)}s`
    : "PRONTO";
  runnerDoubleJumpBar.style.width =
    `${Math.max(0, 1 - runnerDoubleJumpCooldown / RUNNER_DOUBLE_JUMP_COOLDOWN) * 100}%`;
}

function jumpRunner() {
  if (runnerState !== "playing" || runnerPlayer.jumpsUsed >= 2 ||
      (runnerPlayer.jumpsUsed === 1 && runnerDoubleJumpCooldown > 0)) return;
  if (runnerPlayer.swinging) detachRunnerSwing();
  runnerSwingHeld = false;
  const isDoubleJump = runnerPlayer.jumpsUsed === 1;
  runnerPlayer.velocityY = -runnerDifficultySettings[runnerDifficulty].jumpForce * (isDoubleJump ? 0.88 : 1);
  runnerPlayer.grounded = false;
  runnerPlayer.jumpsUsed += 1;
  runnerSlideHeld = false;
  runnerSlideTimer = 0;
  if (isDoubleJump) {
    runnerDoubleJumpCooldown = RUNNER_DOUBLE_JUMP_COOLDOWN;
    createRunnerImpact(
      runnerPlayer.x + runnerPlayer.width / 2,
      runnerPlayer.y + runnerPlayer.height,
      "#8bd4ff"
    );
  }
}

function startRunnerSlide() {
  if (runnerState !== "playing") return;
  if (runnerPlayer.swinging) {
    detachRunnerSwing();
    runnerPlayer.velocityY = Math.max(runnerPlayer.velocityY, 180);
  }
  runnerSlideHeld = true;
  runnerSlideTimer = 0.72;
  if (!runnerPlayer.grounded && runnerPlayer.velocityY < 0) {
    runnerPlayer.velocityY = Math.max(runnerPlayer.velocityY, 180);
  }
}

function stopRunnerSlide() {
  runnerSlideHeld = false;
}

function startRunnerSwing() {
  if (runnerState === "playing") runnerSwingHeld = true;
}

function stopRunnerSwing() {
  runnerSwingHeld = false;
  detachRunnerSwing();
}

function detachRunnerSwing() {
  if (!runnerPlayer.swinging) return;
  const { swingLength, swingAngle, swingAngularVelocity } = runnerPlayer;
  runnerPlayer.velocityX = swingLength * Math.cos(swingAngle) * swingAngularVelocity;
  runnerPlayer.velocityY = -swingLength * Math.sin(swingAngle) * swingAngularVelocity;
  runnerPlayer.swinging = false;
  runnerPlayer.swingAnchorX = null;
  runnerPlayer.swingAnchorY = null;
  runnerPlayer.swingLength = 0;
}

function attachRunnerSwing() {
  const player = runnerPlayer;
  if (!runnerSwingHeld || player.grounded || player.swinging ||
      runnerSlideHeld || runnerSlideTimer > 0 ||
      player.y + player.height > runnerGround - 45) return;

  const centerX = player.x + player.width / 2;
  const centerY = player.y + player.height / 2;
  player.swingAnchorX = Math.min(runnerWidth - 12, centerX + 122);
  player.swingAnchorY = Math.max(12, centerY - 112);
  player.swingLength = Math.hypot(player.swingAnchorX - centerX, player.swingAnchorY - centerY);
  player.swingAngle = Math.atan2(centerX - player.swingAnchorX, centerY - player.swingAnchorY);
  player.swingAngularVelocity = 0.18;
  player.swinging = true;
  player.velocityX = 0;
  player.velocityY = 0;
}

function updateRunnerSwing(delta, setting) {
  const player = runnerPlayer;
  let pump = 0;
  if (runnerKeysDown.has("d") || runnerKeysDown.has("arrowright")) pump += 1;
  if (runnerKeysDown.has("a") || runnerKeysDown.has("arrowleft")) pump -= 1;

  const angularAcceleration =
    -(setting.gravity / player.swingLength) * Math.sin(player.swingAngle) + pump * 2.4;
  player.swingAngularVelocity += angularAcceleration * delta;
  player.swingAngularVelocity *= Math.exp(-0.2 * delta);
  player.swingAngle += player.swingAngularVelocity * delta;
  const maxAngle = 1.34;
  if (Math.abs(player.swingAngle) > maxAngle) {
    player.swingAngle = Math.sign(player.swingAngle) * maxAngle;
    player.swingAngularVelocity *= -0.55;
  }

  const centerX = player.swingAnchorX + player.swingLength * Math.sin(player.swingAngle);
  const centerY = player.swingAnchorY + player.swingLength * Math.cos(player.swingAngle);
  player.x = centerX - player.width / 2;
  player.y = centerY - player.height / 2;
  player.velocityX = player.swingLength * Math.cos(player.swingAngle) * player.swingAngularVelocity;
  player.velocityY = -player.swingLength * Math.sin(player.swingAngle) * player.swingAngularVelocity;

  const minX = 8;
  const maxX = Math.max(minX, runnerWidth * 0.58 - player.width);
  if (player.x < minX || player.x > maxX) {
    player.x = Math.max(minX, Math.min(maxX, player.x));
    detachRunnerSwing();
    player.velocityX = 0;
    runnerSwingHeld = false;
  }
  if (player.y + player.height >= runnerGround) {
    const horizontalVelocity = player.velocityX;
    detachRunnerSwing();
    player.x = Math.max(minX, Math.min(maxX, player.x));
    player.y = runnerGround - player.height;
    player.velocityY = 0;
    player.velocityX = horizontalVelocity * 0.65;
    player.grounded = true;
    player.jumpsUsed = 0;
  }
}

function shootRunnerWeb() {
  if (runnerState !== "playing" || runnerShootCooldown > 0) return;
  runnerProjectiles.push({
    x: runnerPlayer.x + runnerPlayer.width + 2,
    y: runnerPlayer.grounded ? runnerGround - 58 : runnerPlayer.y + 6,
    width: 30,
    height: 16,
    speed: 760
  });
  runnerShootCooldown = RUNNER_SHOOT_COOLDOWN;
  updateRunnerScoreboard();
}

function runnerObstacleGap(previousObstacle) {
  const recoverySeconds = previousObstacle && previousObstacle.type === "spire" ? 3 : 2;
  return Math.max(500, runnerSpeed * recoverySeconds);
}

function scheduleObstacle() {
  const setting = runnerDifficultySettings[runnerDifficulty];
  const typeRoll = Math.random();
  let type = "crate";
  if (typeRoll >= 0.18 && typeRoll < 0.35) type = "hydrant";
  else if (typeRoll >= 0.35 && typeRoll < 0.52) type = "taxi";
  else if (typeRoll >= 0.52 && typeRoll < 0.68) type = "barrier";
  else if (typeRoll >= 0.68 && typeRoll < 0.75) type = "drone";
  else if (typeRoll >= 0.75 && typeRoll < 0.81) type = "thug";
  else if (typeRoll >= 0.81 && typeRoll < 0.88) type = "vulture";
  else if (typeRoll >= 0.88 && typeRoll < 0.93) type = "beam";
  else if (typeRoll >= 0.93 && typeRoll < 0.95) type = "billboard";
  else if (typeRoll >= 0.95 && typeRoll < 0.98) type = "spire";
  else if (typeRoll >= 0.98) type = "gate";

  const dimensions = {
    crate: { width: 42 + Math.random() * 12, height: 38 + Math.random() * 12 },
    hydrant: { width: 34, height: 43 },
    taxi: { width: 78, height: 42 },
    barrier: { width: 62 + Math.random() * 12, height: 36 },
    drone: { width: 48, height: 28 },
    thug: { width: 44, height: 58 },
    vulture: { width: 76, height: 52 },
    beam: { width: 90, height: 30 },
    billboard: { width: 72, height: 34 },
    spire: {
      width: 48,
      height: Math.ceil(setting.jumpForce ** 2 / (2 * setting.gravity) + 22)
    },
    gate: { width: 90, height: runnerGround - 34 + 64 }
  }[type];
  const aerial = ["drone", "vulture", "beam", "billboard"].includes(type);
  const x = runnerWidth + 32;
  const phase = Math.random() * Math.PI * 2;
  const baseY = type === "vulture"
    ? runnerGround - 120
    : type === "thug" ? runnerGround - dimensions.height : null;
  const y = type === "gate"
    ? -64
    : type === "vulture"
      ? baseY + Math.sin(phase * 1.35) * 42
      : aerial ? runnerGround - dimensions.height - 44 : runnerGround - dimensions.height;
  const hitbox = type === "gate"
    ? { x: 1, y: 1, width: dimensions.width - 2, height: dimensions.height - 1 }
    : type === "vulture"
      ? { x: 3, y: 1, width: dimensions.width - 6, height: dimensions.height - 2 }
      : type === "thug"
        ? { x: 4, y: 4, width: dimensions.width - 8, height: dimensions.height - 4 }
        : { x: 2, y: aerial ? 1 : 3, width: dimensions.width - 4, height: dimensions.height - (aerial ? 2 : 3) };
  runnerObstacles.push({
    type,
    x,
    y,
    width: dimensions.width,
    height: dimensions.height,
    aerial,
    fragile: ["crate", "drone", "thug", "vulture"].includes(type),
    hitbox,
    phase,
    motion: type === "vulture" ? "swoop" : type === "thug" ? "leap" : null,
    baseY,
    amplitude: type === "vulture" ? 42 : type === "thug" ? 15 : 0,
    speedFactor: type === "vulture" ? 0.24 : type === "thug" ? 0.12 : 0
  });
  runnerObstacleTimer = setting.obstacleMin + Math.random() * (setting.obstacleMax - setting.obstacleMin);
}

function scheduleWeb() {
  const setting = runnerDifficultySettings[runnerDifficulty];
  const height = 72 + Math.random() * 55;
  runnerWebs.push({ x: runnerWidth + 24, y: runnerGround - height, height, phase: Math.random() * Math.PI * 2 });
  runnerWebTimer = setting.collectibleMin + Math.random() * (setting.collectibleMax - setting.collectibleMin);
}

function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function createRunnerImpact(x, y, color) {
  for (let index = 0; index < 12; index += 1) {
    const angle = (Math.PI * 2 * index) / 12;
    const speed = 75 + Math.random() * 145;
    runnerSparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4,
      maxLife: 0.4,
      size: 2 + Math.random() * 2,
      color
    });
  }
}

function collectWeb(web) {
  runnerWebCount += 1;
  runnerPoints += 100;
  for (let index = 0; index < 14; index += 1) {
    const angle = (Math.PI * 2 * index) / 14;
    runnerSparks.push({
      x: web.x,
      y: web.y,
      vx: Math.cos(angle) * (65 + Math.random() * 90),
      vy: Math.sin(angle) * (65 + Math.random() * 90),
      life: 0.42,
      maxLife: 0.42,
      size: 3,
      color: index % 2 ? "#68c5ff" : "#ffd52a"
    });
  }
}

function updateSparks(delta) {
  runnerSparks.forEach((spark) => {
    spark.x += spark.vx * delta;
    spark.y += spark.vy * delta;
    spark.vy += (spark.gravity || 0) * delta;
    spark.life -= delta;
  });
  for (let index = runnerSparks.length - 1; index >= 0; index -= 1) {
    if (runnerSparks[index].life <= 0) runnerSparks.splice(index, 1);
  }
}

function endRunner() {
  if (runnerState !== "playing") return;
  runnerSwingHeld = false;
  runnerPlayer.swinging = false;
  runnerPlayer.swingAnchorX = null;
  runnerPlayer.swingAnchorY = null;
  for (let index = 0; index < 24; index += 1) {
    const angle = (Math.PI * 2 * index) / 24;
    const speed = 80 + Math.random() * 180;
    runnerSparks.push({
      x: runnerPlayer.x + runnerPlayer.width / 2,
      y: runnerPlayer.y + runnerPlayer.height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.55,
      maxLife: 0.55,
      size: 3,
      color: index % 2 ? "#f14858" : "#ffd52a"
    });
  }
  runnerImpactShake = 9;
  runnerState = "over";
  runnerGameOver.hidden = false;
  document.querySelector("#runner-final-score").textContent = runnerPoints.toLocaleString("pt-BR");
  const oldBest = readRunnerRecords()[runnerDifficulty];
  const isNewRecord = runnerPoints > oldBest;
  saveRunnerRecord();
  window.MarvelArcadeHighScores.submit("runner", runnerPoints, runnerDifficulty);
  document.querySelector("#runner-record-message").textContent =
    isNewRecord ? "NOVO RECORDE! Excelente corrida, herói!" : `Seu melhor nesta dificuldade: ${Math.max(oldBest, runnerPoints).toLocaleString("pt-BR")} pontos.`;
  document.querySelector("#runner-pause-button").disabled = true;
  document.querySelector("#runner-shoot").disabled = true;
}

function updateRunner(delta) {
  if (runnerState !== "playing") {
    if (runnerState === "over") {
      updateSparks(delta);
      runnerImpactShake = Math.max(0, runnerImpactShake - delta * 28);
    }
    return;
  }

  const setting = runnerDifficultySettings[runnerDifficulty];
  runnerRunTime += delta;
  runnerSpeed = Math.min(setting.maxSpeed, setting.speed + runnerRunTime * 5 + runnerPoints * 0.025);
  const movement = runnerSpeed * delta;
  runnerDistance += movement;
  runnerBackgroundOffset += movement;
  runnerPoints = Math.floor(runnerDistance * 0.04) + runnerWebCount * 100 + runnerBonusPoints;
  runnerShootCooldown = Math.max(0, runnerShootCooldown - delta);
  runnerDoubleJumpCooldown = Math.max(0, runnerDoubleJumpCooldown - delta);
  runnerImpactShake = Math.max(0, runnerImpactShake - delta * 28);
  if (!runnerSlideHeld) runnerSlideTimer = Math.max(0, runnerSlideTimer - delta);
  const slideTarget = runnerSlideHeld || runnerSlideTimer > 0 ? 1 : 0;
  runnerSlideBlend += (slideTarget - runnerSlideBlend) * Math.min(1, delta * 12);

  runnerPlayer.runPhase += delta * (runnerSpeed / 30);
  const slideActive = runnerSlideHeld || runnerSlideTimer > 0;
  if (runnerPlayer.swinging && (!runnerSwingHeld || slideActive)) {
    detachRunnerSwing();
    if (slideActive) runnerPlayer.velocityY = Math.max(runnerPlayer.velocityY, 180);
  }
  if (runnerSwingHeld && !runnerPlayer.swinging) attachRunnerSwing();

  if (runnerPlayer.swinging) {
    updateRunnerSwing(delta, setting);
  } else {
    runnerPlayer.velocityY += setting.gravity * delta;
    runnerPlayer.y += runnerPlayer.velocityY * delta;
    runnerPlayer.x += runnerPlayer.velocityX * delta;
    runnerPlayer.velocityX *= Math.exp(-(runnerPlayer.grounded ? 5 : 1.8) * delta);
    const minPlayerX = 8;
    const maxPlayerX = Math.max(minPlayerX, runnerWidth * 0.58 - runnerPlayer.width);
    if (runnerPlayer.x < minPlayerX || runnerPlayer.x > maxPlayerX) {
      runnerPlayer.x = Math.max(minPlayerX, Math.min(maxPlayerX, runnerPlayer.x));
      runnerPlayer.velocityX = 0;
    }
    if (runnerPlayer.y + runnerPlayer.height >= runnerGround) {
      runnerPlayer.y = runnerGround - runnerPlayer.height;
      runnerPlayer.velocityY = 0;
      runnerPlayer.grounded = true;
      runnerPlayer.jumpsUsed = 0;
    } else {
      runnerPlayer.grounded = false;
    }
  }

  runnerObstacleTimer -= delta;
  const hasSpawnGap = runnerObstacles.every((obstacle) =>
    runnerWidth + 32 - (obstacle.x + obstacle.width) >= runnerObstacleGap(obstacle)
  );
  if (runnerObstacleTimer <= 0 && hasSpawnGap) scheduleObstacle();
  runnerWebTimer -= delta;
  if (runnerWebTimer <= 0) scheduleWeb();

  const hitboxHeight = runnerPlayer.height * (1 - runnerSlideBlend * 0.5);
  const playerHitbox = {
    x: runnerPlayer.x - 2,
    y: runnerPlayer.y + runnerPlayer.height - hitboxHeight,
    width: runnerPlayer.width + 4,
    height: hitboxHeight
  };

  for (let index = runnerObstacles.length - 1; index >= 0; index -= 1) {
    const obstacle = runnerObstacles[index];
    obstacle.phase += delta * (obstacle.motion === "swoop" ? 2.8 : obstacle.motion === "leap" ? 5 : 6);
    if (obstacle.motion === "swoop") {
      obstacle.y = obstacle.baseY + Math.sin(obstacle.phase * 1.35) * obstacle.amplitude;
    } else if (obstacle.motion === "leap") {
      obstacle.y = obstacle.baseY - Math.max(0, Math.sin(obstacle.phase * 2)) * obstacle.amplitude;
    }
  }

  for (let index = runnerObstacles.length - 1; index >= 0; index -= 1) {
    const obstacle = runnerObstacles[index];
    obstacle.x -= movement * (1 + obstacle.speedFactor);
    const obstacleHitbox = {
      x: obstacle.x + obstacle.hitbox.x,
      y: obstacle.y + obstacle.hitbox.y,
      width: obstacle.hitbox.width,
      height: obstacle.hitbox.height
    };
    if (intersects(playerHitbox, obstacleHitbox)) {
      endRunner();
      break;
    }
    if (obstacle.x + obstacle.width < -10) runnerObstacles.splice(index, 1);
  }

  if (runnerState === "playing") {
    runnerProjectiles.forEach((projectile) => {
      projectile.x += projectile.speed * delta;
    });
    for (let projectileIndex = runnerProjectiles.length - 1; projectileIndex >= 0; projectileIndex -= 1) {
      const projectile = runnerProjectiles[projectileIndex];
      let destroyed = false;
      for (let obstacleIndex = runnerObstacles.length - 1; obstacleIndex >= 0; obstacleIndex -= 1) {
        const obstacle = runnerObstacles[obstacleIndex];
        if (!obstacle.fragile) continue;
        const obstacleBox = {
          x: obstacle.x + obstacle.hitbox.x,
          y: obstacle.y + obstacle.hitbox.y,
          width: obstacle.hitbox.width,
          height: obstacle.hitbox.height
        };
        if (intersects(projectile, obstacleBox)) {
          createRunnerImpact(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, "#7bd2ff");
          runnerObstacles.splice(obstacleIndex, 1);
          runnerBonusPoints += 50;
          runnerImpactShake = 4;
          destroyed = true;
          break;
        }
      }
      if (destroyed || projectile.x > runnerWidth + projectile.width) {
        runnerProjectiles.splice(projectileIndex, 1);
      }
    }

    for (let index = runnerWebs.length - 1; index >= 0; index -= 1) {
      const web = runnerWebs[index];
      web.x -= movement;
      web.phase += delta * 4;
      const webBox = { x: web.x - 12, y: web.y - 12, width: 24, height: 24 };
      if (intersects(playerHitbox, webBox)) {
        collectWeb(web);
        runnerWebs.splice(index, 1);
      } else if (web.x < -24) {
        runnerWebs.splice(index, 1);
      }
    }
  }

  if (runnerSlideBlend > 0.35 && runnerPlayer.grounded) {
    runnerDustTimer -= delta;
    if (runnerDustTimer <= 0) {
      runnerDustTimer = 0.075;
      for (let index = 0; index < 2; index += 1) {
        runnerSparks.push({
          x: runnerPlayer.x + Math.random() * runnerPlayer.width,
          y: runnerGround - 2,
          vx: -35 - Math.random() * 55,
          vy: -25 - Math.random() * 45,
          life: 0.28,
          maxLife: 0.28,
          size: 2 + Math.random() * 2,
          gravity: 80,
          color: index ? "#a7a5a1" : "#ffd08a"
        });
      }
    }
  }

  updateSparks(delta);
  updateRunnerScoreboard();
}

function drawCityLayer(tileWidth, baseY, offset, layer) {
  const start = Math.floor(offset / tileWidth);
  const shift = offset % tileWidth;
  const count = Math.ceil(runnerWidth / tileWidth) + 2;
  runnerContext.save();
  runnerContext.globalAlpha = layer === "far" ? 0.52 : 0.88;

  for (let index = -1; index < count; index += 1) {
    const worldIndex = start + index;
    const x = index * tileWidth - shift;
    const wave = Math.abs(Math.sin(worldIndex * 12.9898 + (layer === "far" ? 2 : 5)));
    const buildingHeight = (layer === "far" ? 72 : 98) + wave * (layer === "far" ? 122 : 150);
    const width = tileWidth - (layer === "far" ? 7 : 10);
    const gradient = runnerContext.createLinearGradient(x, baseY - buildingHeight, x, baseY);
    gradient.addColorStop(0, layer === "far" ? "#202b40" : "#25222f");
    gradient.addColorStop(1, layer === "far" ? "#111723" : "#15171f");
    runnerContext.fillStyle = gradient;
    runnerContext.fillRect(x, baseY - buildingHeight, width, buildingHeight);

    if (layer === "near") {
      const style = Math.floor(wave * 5);
      runnerContext.fillStyle = style % 2 ? "#303341" : "#34303b";
      if (style === 0) {
        runnerContext.fillRect(x + width * 0.18, baseY - buildingHeight - 15, width * 0.64, 18);
        runnerContext.fillRect(x + width * 0.31, baseY - buildingHeight - 24, width * 0.38, 12);
      } else if (style === 1) {
        runnerContext.beginPath();
        runnerContext.moveTo(x + width * 0.12, baseY - buildingHeight + 10);
        runnerContext.lineTo(x + width * 0.5, baseY - buildingHeight - 18);
        runnerContext.lineTo(x + width * 0.88, baseY - buildingHeight + 10);
        runnerContext.closePath();
        runnerContext.fill();
        runnerContext.fillRect(x + width * 0.12, baseY - buildingHeight + 7, width * 0.76, 8);
      } else if (style === 2) {
        runnerContext.fillRect(x + width * 0.2, baseY - buildingHeight + 12, width * 0.6, buildingHeight - 12);
        runnerContext.beginPath();
        runnerContext.ellipse(x + width / 2, baseY - buildingHeight + 13, width * 0.3, 18, 0, Math.PI, Math.PI * 2);
        runnerContext.fill();
        runnerContext.fillRect(x + width / 2 - 2, baseY - buildingHeight - 9, 4, 12);
      } else if (style === 3) {
        runnerContext.fillRect(x + width * 0.12, baseY - buildingHeight + 12, width * 0.76, 8);
        runnerContext.strokeStyle = "#4a4148";
        runnerContext.lineWidth = 3;
        runnerContext.beginPath();
        runnerContext.moveTo(x + width * 0.35, baseY - buildingHeight + 12);
        runnerContext.lineTo(x + width * 0.35, baseY - buildingHeight - 6);
        runnerContext.lineTo(x + width * 0.65, baseY - buildingHeight - 6);
        runnerContext.lineTo(x + width * 0.65, baseY - buildingHeight + 12);
        runnerContext.stroke();
        runnerContext.fillStyle = "#42404a";
        runnerContext.fillRect(x + width * 0.35, baseY - buildingHeight - 23, width * 0.3, 17);
      } else {
        runnerContext.fillRect(x + width * 0.2, baseY - buildingHeight + 12, width * 0.6, 8);
        runnerContext.strokeStyle = "#697486";
        runnerContext.lineWidth = 2;
        runnerContext.beginPath();
        runnerContext.moveTo(x + width / 2, baseY - buildingHeight - 24);
        runnerContext.lineTo(x + width / 2, baseY - buildingHeight + 12);
        runnerContext.moveTo(x + width * 0.42, baseY - buildingHeight - 12);
        runnerContext.lineTo(x + width * 0.58, baseY - buildingHeight - 12);
        runnerContext.stroke();
      }
    }

    runnerContext.fillStyle = layer === "far" ? "rgba(110, 169, 214, 0.38)" : "rgba(255, 190, 96, 0.42)";
    const rows = Math.floor(buildingHeight / 20);
    for (let row = 1; row < rows; row += 1) {
      for (let column = 0; column < Math.floor(width / 15); column += 1) {
        if (Math.sin(worldIndex * 4 + row * 8 + column * 13) > (layer === "far" ? 0.18 : -0.12)) {
          runnerContext.fillRect(x + 7 + column * 15, baseY - buildingHeight + row * 20, 5, 8);
        }
      }
    }
    if (layer === "near") {
      runnerContext.fillStyle = "rgba(237, 29, 36, 0.42)";
      runnerContext.fillRect(x, baseY - buildingHeight, width, 3);
    }
  }
  runnerContext.restore();
}

function drawStarfield() {
  const layers = [
    { spacing: 73, speed: 0.025, size: 0.8, count: 18 },
    { spacing: 47, speed: 0.045, size: 1.25, count: 25 }
  ];
  layers.forEach((layer, layerIndex) => {
    for (let index = 0; index < layer.count; index += 1) {
      const seed = index + layerIndex * 37;
      const rawX = index * layer.spacing + Math.sin(seed * 19.17) * layer.spacing * 0.45 -
        runnerBackgroundOffset * layer.speed;
      const x = ((rawX % runnerWidth) + runnerWidth) % runnerWidth;
      const y = 8 + Math.abs(Math.sin(seed * 7.31)) * runnerHeight * 0.48;
      const twinkle = 0.48 + (Math.sin(runnerRunTime * 2.4 + seed) + 1) * 0.22;
      const radius = layer.size * (0.72 + (Math.sin(seed * 2.7) + 1) * 0.28);
      runnerContext.globalAlpha = twinkle;
      runnerContext.fillStyle = layerIndex ? "#dce9ff" : "#92b8ed";
      runnerContext.beginPath();
      runnerContext.arc(x, y, radius, 0, Math.PI * 2);
      runnerContext.fill();
      if (layerIndex && index % 6 === 0) {
        runnerContext.globalAlpha = twinkle * 0.55;
        runnerContext.fillRect(x - 3, y - 0.5, 6, 1);
        runnerContext.fillRect(x - 0.5, y - 3, 1, 6);
      }
    }
  });
  runnerContext.globalAlpha = 1;
}

function drawMoon() {
  const radius = Math.min(34, runnerHeight * 0.09, runnerWidth * 0.08);
  const x = runnerWidth * 0.76;
  const y = Math.max(radius + 8, runnerHeight * 0.17);
  const glow = runnerContext.createRadialGradient(x, y, radius * 0.55, x, y, radius * 2.7);
  glow.addColorStop(0, "rgba(200, 220, 255, 0.22)");
  glow.addColorStop(1, "rgba(150, 186, 255, 0)");
  runnerContext.fillStyle = glow;
  runnerContext.beginPath();
  runnerContext.arc(x, y, radius * 2.7, 0, Math.PI * 2);
  runnerContext.fill();

  const moon = runnerContext.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  moon.addColorStop(0, "#f5f0d7");
  moon.addColorStop(1, "#a9bbd4");
  runnerContext.fillStyle = moon;
  runnerContext.beginPath();
  runnerContext.arc(x, y, radius, 0, Math.PI * 2);
  runnerContext.fill();
  runnerContext.fillStyle = "rgba(92, 111, 143, 0.22)";
  [[-0.34, -0.2, 0.16], [0.26, -0.38, 0.1], [0.3, 0.27, 0.2], [-0.28, 0.36, 0.09]].forEach(([dx, dy, size]) => {
    runnerContext.beginPath();
    runnerContext.arc(x + dx * radius, y + dy * radius, size * radius, 0, Math.PI * 2);
    runnerContext.fill();
  });
}

function drawBackground() {
  if (!runnerWidth || !runnerHeight) return;
  const sky = runnerContext.createLinearGradient(0, 0, 0, runnerHeight);
  sky.addColorStop(0, "#080d19");
  sky.addColorStop(0.52, "#1c2943");
  sky.addColorStop(1, "#29202f");
  runnerContext.fillStyle = sky;
  runnerContext.fillRect(0, 0, runnerWidth, runnerHeight);

  const cityGlow = runnerContext.createRadialGradient(runnerWidth * 0.68, runnerHeight * 0.6, 8, runnerWidth * 0.68, runnerHeight * 0.6, runnerWidth * 0.54);
  cityGlow.addColorStop(0, "rgba(75, 120, 194, 0.2)");
  cityGlow.addColorStop(1, "rgba(75, 120, 194, 0)");
  runnerContext.fillStyle = cityGlow;
  runnerContext.fillRect(0, 0, runnerWidth, runnerHeight);

  drawStarfield();
  drawMoon();
  drawWebMotif(runnerWidth * 0.2, runnerHeight * 0.28, Math.min(42, runnerHeight * 0.14));
  drawCityLayer(112, runnerGround, runnerBackgroundOffset * 0.22, "far");
  drawCityLayer(138, runnerGround, runnerBackgroundOffset * 0.5, "near");

  runnerContext.fillStyle = "#28272c";
  runnerContext.fillRect(0, runnerGround, runnerWidth, runnerHeight - runnerGround);
  runnerContext.fillStyle = "#e83c45";
  runnerContext.fillRect(0, runnerGround, runnerWidth, 4);
  runnerContext.fillStyle = "rgba(255, 255, 255, 0.14)";
  const dashOffset = runnerBackgroundOffset % 70;
  for (let x = -dashOffset; x < runnerWidth; x += 70) {
    runnerContext.fillRect(x, runnerGround + 15, 34, 3);
  }
}

function drawWebMotif(x, y, radius) {
  runnerContext.save();
  runnerContext.translate(x, y);
  runnerContext.strokeStyle = "rgba(171, 210, 242, 0.2)";
  runnerContext.lineWidth = 1;
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (Math.PI * 2 * ray) / 8;
    runnerContext.beginPath();
    runnerContext.moveTo(0, 0);
    runnerContext.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    runnerContext.stroke();
  }
  for (let ring = 1; ring <= 3; ring += 1) {
    runnerContext.beginPath();
    runnerContext.arc(0, 0, radius * ring / 3, 0, Math.PI * 2);
    runnerContext.stroke();
  }
  runnerContext.restore();
}

function drawWebToken(web) {
  const pulse = 1 + Math.sin(web.phase) * 0.12;
  runnerContext.save();
  runnerContext.translate(web.x, web.y);
  runnerContext.rotate(web.phase * 0.16);
  runnerContext.scale(pulse, pulse);
  runnerContext.shadowColor = "#65bdff";
  runnerContext.shadowBlur = 18;
  runnerContext.strokeStyle = "#8bd4ff";
  runnerContext.lineWidth = 2;
  runnerContext.beginPath();
  runnerContext.arc(0, 0, 10, 0, Math.PI * 2);
  runnerContext.stroke();
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (Math.PI * 2 * ray) / 8;
    runnerContext.beginPath();
    runnerContext.moveTo(0, 0);
    runnerContext.lineTo(Math.cos(angle) * 9, Math.sin(angle) * 9);
    runnerContext.stroke();
  }
  runnerContext.beginPath();
  runnerContext.arc(0, 0, 4, 0, Math.PI * 2);
  runnerContext.stroke();
  runnerContext.restore();
}

function drawObstacle(obstacle) {
  runnerContext.save();
  runnerContext.beginPath();
  runnerContext.rect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
  runnerContext.clip();
  if (obstacle.type === "crate") {
    const wood = runnerContext.createLinearGradient(obstacle.x, obstacle.y, obstacle.x + obstacle.width, obstacle.y + obstacle.height);
    wood.addColorStop(0, "#9a5935");
    wood.addColorStop(0.5, "#754331");
    wood.addColorStop(1, "#4e3028");
    runnerContext.fillStyle = wood;
    runnerContext.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    runnerContext.strokeStyle = "rgba(36, 20, 17, 0.62)";
    runnerContext.lineWidth = 2;
    for (let plank = 1; plank < 4; plank += 1) {
      const y = obstacle.y + (obstacle.height * plank) / 4;
      runnerContext.beginPath();
      runnerContext.moveTo(obstacle.x + 5, y);
      runnerContext.lineTo(obstacle.x + obstacle.width - 5, y);
      runnerContext.stroke();
    }
    runnerContext.strokeStyle = "#d39a61";
    runnerContext.lineWidth = 3;
    runnerContext.strokeRect(obstacle.x + 3, obstacle.y + 3, obstacle.width - 6, obstacle.height - 6);
    runnerContext.beginPath();
    runnerContext.moveTo(obstacle.x + 7, obstacle.y + 7);
    runnerContext.lineTo(obstacle.x + obstacle.width - 7, obstacle.y + obstacle.height - 7);
    runnerContext.moveTo(obstacle.x + obstacle.width - 7, obstacle.y + 7);
    runnerContext.lineTo(obstacle.x + 7, obstacle.y + obstacle.height - 7);
    runnerContext.stroke();
    runnerContext.fillStyle = "#f3ca84";
    [[7, 7], [obstacle.width - 10, 7], [7, obstacle.height - 10], [obstacle.width - 10, obstacle.height - 10]].forEach(([x, y]) => {
      runnerContext.beginPath();
      runnerContext.arc(obstacle.x + x, obstacle.y + y, 1.6, 0, Math.PI * 2);
      runnerContext.fill();
    });
  } else if (obstacle.type === "hydrant") {
    runnerContext.fillStyle = "#8b202a";
    runnerContext.fillRect(obstacle.x + 9, obstacle.y + 13, obstacle.width - 18, obstacle.height - 16);
    runnerContext.fillStyle = "#d63c43";
    runnerContext.fillRect(obstacle.x + 8, obstacle.y + 12, obstacle.width - 16, obstacle.height - 14);
    runnerContext.fillRect(obstacle.x + 5, obstacle.y + 17, 7, 9);
    runnerContext.fillRect(obstacle.x + obstacle.width - 12, obstacle.y + 17, 7, 9);
    runnerContext.fillStyle = "#f36a58";
    runnerContext.fillRect(obstacle.x + 6, obstacle.y + 8, obstacle.width - 12, 7);
    runnerContext.fillRect(obstacle.x + 11, obstacle.y + 4, obstacle.width - 22, 6);
    runnerContext.fillStyle = "#7e242b";
    runnerContext.fillRect(obstacle.x + 10, obstacle.y + obstacle.height - 4, obstacle.width - 20, 4);
    runnerContext.fillStyle = "#ffd077";
    runnerContext.fillRect(obstacle.x + 14, obstacle.y + 18, 3, 10);
    runnerContext.fillStyle = "#c8d0d5";
    runnerContext.fillRect(obstacle.x + 3, obstacle.y + 18, 5, 6);
    runnerContext.fillRect(obstacle.x + obstacle.width - 8, obstacle.y + 18, 5, 6);
  } else if (obstacle.type === "taxi") {
    runnerContext.fillStyle = "#efb82f";
    runnerContext.fillRect(obstacle.x + 3, obstacle.y + 14, obstacle.width - 6, obstacle.height - 18);
    runnerContext.fillStyle = "#fff0bc";
    runnerContext.beginPath();
    runnerContext.moveTo(obstacle.x + 18, obstacle.y + 14);
    runnerContext.lineTo(obstacle.x + 27, obstacle.y + 5);
    runnerContext.lineTo(obstacle.x + obstacle.width - 21, obstacle.y + 5);
    runnerContext.lineTo(obstacle.x + obstacle.width - 12, obstacle.y + 14);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.fillStyle = "#24354c";
    runnerContext.fillRect(obstacle.x + 29, obstacle.y + 8, 15, 7);
    runnerContext.fillRect(obstacle.x + 48, obstacle.y + 8, 15, 7);
    runnerContext.fillStyle = "#ed1d24";
    runnerContext.fillRect(obstacle.x + 34, obstacle.y + 17, 11, 10);
    runnerContext.fillStyle = "#23252c";
    for (let checker = 0; checker < 5; checker += 1) {
      if (checker % 2 === 0) {
        runnerContext.fillRect(obstacle.x + 6 + checker * 12, obstacle.y + 30, 7, 4);
      }
    }
    runnerContext.fillStyle = "#fff4d6";
    runnerContext.fillRect(obstacle.x + obstacle.width / 2 - 7, obstacle.y + 1, 14, 5);
    runnerContext.fillStyle = obstacle.phase % 1 < 0.5 ? "#ff4646" : "#6fc9ff";
    runnerContext.fillRect(obstacle.x + obstacle.width / 2 - 6, obstacle.y + 2, 5, 3);
    runnerContext.fillStyle = "#272831";
    runnerContext.beginPath();
    runnerContext.arc(obstacle.x + 18, obstacle.y + obstacle.height - 6, 6, 0, Math.PI * 2);
    runnerContext.arc(obstacle.x + obstacle.width - 18, obstacle.y + obstacle.height - 6, 6, 0, Math.PI * 2);
    runnerContext.fill();
  } else if (obstacle.type === "barrier") {
    runnerContext.fillStyle = "#d8d0c3";
    runnerContext.fillRect(obstacle.x, obstacle.y + 7, obstacle.width, obstacle.height - 13);
    runnerContext.fillStyle = "#e33e48";
    for (let stripe = 0; stripe < obstacle.width; stripe += 24) {
      runnerContext.beginPath();
      runnerContext.moveTo(obstacle.x + stripe, obstacle.y + 7);
      runnerContext.lineTo(obstacle.x + stripe + 12, obstacle.y + 7);
      runnerContext.lineTo(obstacle.x + stripe + 3, obstacle.y + obstacle.height - 6);
      runnerContext.lineTo(obstacle.x + stripe - 9, obstacle.y + obstacle.height - 6);
      runnerContext.fill();
    }
    runnerContext.fillStyle = "#35333a";
    runnerContext.fillRect(obstacle.x + 7, obstacle.y + obstacle.height - 6, 8, 8);
    runnerContext.fillRect(obstacle.x + obstacle.width - 15, obstacle.y + obstacle.height - 6, 8, 8);
    runnerContext.fillStyle = "#ffe78a";
    runnerContext.fillRect(obstacle.x + 5, obstacle.y + 10, 8, 5);
    runnerContext.fillRect(obstacle.x + obstacle.width - 13, obstacle.y + 10, 8, 5);
  } else if (obstacle.type === "drone") {
    const rotor = Math.sin(obstacle.phase * 4) * 2;
    runnerContext.shadowColor = "#f14858";
    runnerContext.shadowBlur = 15;
    runnerContext.fillStyle = "#b92c47";
    runnerContext.strokeStyle = "#a9c5d9";
    runnerContext.lineWidth = 2;
    runnerContext.beginPath();
    runnerContext.moveTo(obstacle.x + 5, obstacle.y + 5 + rotor);
    runnerContext.lineTo(obstacle.x + obstacle.width - 5, obstacle.y + 5 - rotor);
    runnerContext.stroke();
    runnerContext.beginPath();
    runnerContext.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, obstacle.width / 2 - 3, obstacle.height / 2 - 3, 0, 0, Math.PI * 2);
    runnerContext.fill();
    runnerContext.shadowBlur = 0;
    runnerContext.fillStyle = "#f7e6cf";
    runnerContext.fillRect(obstacle.x + 12, obstacle.y + 13, 6, 4);
    runnerContext.fillRect(obstacle.x + obstacle.width - 18, obstacle.y + 13, 6, 4);
    runnerContext.fillStyle = "#68c5ff";
    runnerContext.font = "bold 7px sans-serif";
    runnerContext.textAlign = "center";
    runnerContext.fillText("O", obstacle.x + obstacle.width / 2, obstacle.y + 22);
    runnerContext.strokeStyle = "#9eacbd";
    runnerContext.lineWidth = 1.5;
    runnerContext.beginPath();
    runnerContext.moveTo(obstacle.x + obstacle.width / 2, obstacle.y + 4);
    runnerContext.lineTo(obstacle.x + obstacle.width / 2, obstacle.y - 3);
    runnerContext.stroke();
    runnerContext.fillStyle = "#f14858";
    runnerContext.beginPath();
    runnerContext.arc(obstacle.x + obstacle.width / 2, obstacle.y - 3, 2, 0, Math.PI * 2);
    runnerContext.fill();
  } else if (obstacle.type === "thug") {
    const stride = Math.sin(obstacle.phase * 2.4) * 5;
    const center = obstacle.x + obstacle.width / 2;
    runnerContext.fillStyle = "rgba(0, 0, 0, 0.32)";
    runnerContext.beginPath();
    runnerContext.ellipse(center, obstacle.y + obstacle.height - 2, 17, 3, 0, 0, Math.PI * 2);
    runnerContext.fill();
    runnerContext.strokeStyle = "#202a32";
    runnerContext.lineWidth = 6;
    runnerContext.lineCap = "round";
    runnerContext.beginPath();
    runnerContext.moveTo(center - 5, obstacle.y + 38);
    runnerContext.lineTo(center - 9 - stride, obstacle.y + 49);
    runnerContext.lineTo(center - 13 - stride, obstacle.y + 55);
    runnerContext.moveTo(center + 5, obstacle.y + 38);
    runnerContext.lineTo(center + 9 + stride, obstacle.y + 49);
    runnerContext.lineTo(center + 13 + stride, obstacle.y + 55);
    runnerContext.stroke();
    runnerContext.fillStyle = "#33584e";
    runnerContext.beginPath();
    runnerContext.moveTo(center - 12, obstacle.y + 23);
    runnerContext.lineTo(center - 10, obstacle.y + 39);
    runnerContext.lineTo(center + 10, obstacle.y + 39);
    runnerContext.lineTo(center + 12, obstacle.y + 23);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.fillStyle = "#b88a52";
    runnerContext.fillRect(center - 12, obstacle.y + 34, 24, 5);
    runnerContext.strokeStyle = "#33584e";
    runnerContext.lineWidth = 5;
    runnerContext.beginPath();
    runnerContext.moveTo(center - 10, obstacle.y + 25);
    runnerContext.lineTo(center - 18, obstacle.y + 35 + stride * 0.35);
    runnerContext.moveTo(center + 10, obstacle.y + 25);
    runnerContext.lineTo(center + 18, obstacle.y + 35 - stride * 0.35);
    runnerContext.stroke();
    runnerContext.fillStyle = "#d3a783";
    runnerContext.beginPath();
    runnerContext.arc(center, obstacle.y + 15, 11, 0, Math.PI * 2);
    runnerContext.fill();
    runnerContext.fillStyle = "#26342f";
    runnerContext.fillRect(center - 11, obstacle.y + 7, 22, 7);
    runnerContext.fillStyle = "#f4d36b";
    runnerContext.fillRect(center - 7, obstacle.y + 16, 4, 2);
    runnerContext.fillRect(center + 3, obstacle.y + 16, 4, 2);
    runnerContext.fillStyle = "#b52f3b";
    runnerContext.fillRect(center - 3, obstacle.y + 26, 6, 6);
  } else if (obstacle.type === "vulture") {
    const center = obstacle.x + obstacle.width / 2;
    const bodyY = obstacle.y + 29;
    const flap = Math.sin(obstacle.phase * 5) * 10;
    runnerContext.shadowColor = "#91d18c";
    runnerContext.shadowBlur = 12;
    runnerContext.fillStyle = "#293d35";
    runnerContext.beginPath();
    runnerContext.moveTo(center - 7, bodyY - 5);
    runnerContext.lineTo(obstacle.x + 4, obstacle.y + 12 + flap);
    runnerContext.lineTo(obstacle.x + 17, obstacle.y + 20 + flap * 0.55);
    runnerContext.lineTo(center - 1, bodyY + 1);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.beginPath();
    runnerContext.moveTo(center + 7, bodyY - 5);
    runnerContext.lineTo(obstacle.x + obstacle.width - 4, obstacle.y + 12 + flap);
    runnerContext.lineTo(obstacle.x + obstacle.width - 17, obstacle.y + 20 + flap * 0.55);
    runnerContext.lineTo(center + 1, bodyY + 1);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.shadowBlur = 0;
    runnerContext.strokeStyle = "#a9bd8f";
    runnerContext.lineWidth = 2;
    for (let feather = 0; feather < 3; feather += 1) {
      const featherY = obstacle.y + 15 + feather * 5 + flap * 0.3;
      runnerContext.beginPath();
      runnerContext.moveTo(center - 9, bodyY - 2);
      runnerContext.lineTo(obstacle.x + 9 + feather * 9, featherY);
      runnerContext.moveTo(center + 9, bodyY - 2);
      runnerContext.lineTo(obstacle.x + obstacle.width - 9 - feather * 9, featherY);
      runnerContext.stroke();
    }
    runnerContext.fillStyle = "#567454";
    runnerContext.beginPath();
    runnerContext.ellipse(center, bodyY + 1, 10, 17, 0, 0, Math.PI * 2);
    runnerContext.fill();
    runnerContext.fillStyle = "#6b8758";
    runnerContext.beginPath();
    runnerContext.ellipse(center, obstacle.y + 12, 12, 10, 0, 0, Math.PI * 2);
    runnerContext.fill();
    runnerContext.fillStyle = "#d6b66f";
    runnerContext.beginPath();
    runnerContext.moveTo(center + 10, obstacle.y + 12);
    runnerContext.lineTo(center + 18, obstacle.y + 16);
    runnerContext.lineTo(center + 10, obstacle.y + 19);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.fillStyle = "#ffe98a";
    runnerContext.fillRect(center + 2, obstacle.y + 10, 4, 2);
    runnerContext.strokeStyle = "#b8894b";
    runnerContext.lineWidth = 2;
    runnerContext.beginPath();
    runnerContext.moveTo(center - 5, bodyY + 13);
    runnerContext.lineTo(center - 9, obstacle.y + obstacle.height - 3);
    runnerContext.moveTo(center + 5, bodyY + 13);
    runnerContext.lineTo(center + 9, obstacle.y + obstacle.height - 3);
    runnerContext.stroke();
  } else if (obstacle.type === "beam") {
    runnerContext.fillStyle = "#9ca9b4";
    runnerContext.fillRect(obstacle.x, obstacle.y + 4, obstacle.width, obstacle.height - 8);
    runnerContext.fillStyle = "#465563";
    runnerContext.fillRect(obstacle.x, obstacle.y + 4, obstacle.width, 5);
    runnerContext.fillRect(obstacle.x, obstacle.y + obstacle.height - 9, obstacle.width, 5);
    runnerContext.fillStyle = "#efb82f";
    for (let stripe = 0; stripe < obstacle.width; stripe += 22) {
      runnerContext.beginPath();
      runnerContext.moveTo(obstacle.x + stripe, obstacle.y + 10);
      runnerContext.lineTo(obstacle.x + stripe + 11, obstacle.y + 10);
      runnerContext.lineTo(obstacle.x + stripe + 3, obstacle.y + obstacle.height - 10);
      runnerContext.lineTo(obstacle.x + stripe - 8, obstacle.y + obstacle.height - 10);
      runnerContext.fill();
    }
  } else if (obstacle.type === "billboard") {
    runnerContext.fillStyle = "#24394e";
    runnerContext.fillRect(obstacle.x + 2, obstacle.y + 2, obstacle.width - 4, obstacle.height - 4);
    runnerContext.strokeStyle = "#8bc9f2";
    runnerContext.lineWidth = 2;
    runnerContext.strokeRect(obstacle.x + 3, obstacle.y + 3, obstacle.width - 6, obstacle.height - 6);
    runnerContext.fillStyle = "#f2f1e9";
    runnerContext.font = "bold 8px sans-serif";
    runnerContext.textAlign = "center";
    runnerContext.fillText("NYC • ALERTA", obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2 + 3);
  } else if (obstacle.type === "spire") {
    const middle = obstacle.x + obstacle.width / 2;
    runnerContext.shadowColor = "#b66bff";
    runnerContext.shadowBlur = 14;
    runnerContext.fillStyle = "#432a75";
    runnerContext.beginPath();
    runnerContext.moveTo(middle, obstacle.y + 2);
    runnerContext.lineTo(obstacle.x + obstacle.width - 3, obstacle.y + obstacle.height * 0.42);
    runnerContext.lineTo(obstacle.x + obstacle.width - 7, obstacle.y + obstacle.height - 3);
    runnerContext.lineTo(obstacle.x + 7, obstacle.y + obstacle.height - 3);
    runnerContext.lineTo(obstacle.x + 3, obstacle.y + obstacle.height * 0.42);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.shadowBlur = 0;
    runnerContext.fillStyle = "#b98bff";
    runnerContext.beginPath();
    runnerContext.moveTo(middle, obstacle.y + 2);
    runnerContext.lineTo(middle + 3, obstacle.y + obstacle.height * 0.53);
    runnerContext.lineTo(middle, obstacle.y + obstacle.height - 4);
    runnerContext.lineTo(obstacle.x + 8, obstacle.y + obstacle.height - 4);
    runnerContext.lineTo(obstacle.x + 4, obstacle.y + obstacle.height * 0.42);
    runnerContext.closePath();
    runnerContext.fill();
    runnerContext.fillStyle = "#29203b";
    runnerContext.fillRect(obstacle.x + 3, obstacle.y + obstacle.height - 4, obstacle.width - 6, 4);
  } else if (obstacle.type === "gate") {
    const pulse = 0.18 + (Math.sin(obstacle.phase * 2) + 1) * 0.08;
    runnerContext.fillStyle = `rgba(124, 77, 201, ${pulse})`;
    runnerContext.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    runnerContext.strokeStyle = "rgba(165, 121, 255, 0.92)";
    runnerContext.lineWidth = 3;
    runnerContext.shadowColor = "#a76dff";
    runnerContext.shadowBlur = 12;
    runnerContext.strokeRect(obstacle.x + 2, obstacle.y + 2, obstacle.width - 4, obstacle.height - 3);
    runnerContext.shadowBlur = 0;
    runnerContext.fillStyle = "rgba(198, 161, 255, 0.35)";
    for (let stripe = 0; stripe < obstacle.width; stripe += 18) {
      runnerContext.fillRect(obstacle.x + stripe + 3, obstacle.y + 8, 3, obstacle.height - 50);
    }
    runnerContext.fillStyle = "#d2b6ff";
    runnerContext.fillRect(obstacle.x, runnerGround - 38, obstacle.width, 4);
  }
  if (RUNNER_DEBUG_HITBOXES) {
    runnerContext.strokeStyle = "#00ff88";
    runnerContext.lineWidth = 1;
    runnerContext.strokeRect(
      obstacle.x + obstacle.hitbox.x,
      obstacle.y + obstacle.hitbox.y,
      obstacle.hitbox.width,
      obstacle.hitbox.height
    );
  }
  runnerContext.restore();
}

function drawHero() {
  const player = runnerPlayer;
  const phase = player.grounded ? Math.sin(player.runPhase) : 0.3;
  const centerX = player.x + player.width / 2;
  const verticalScale = 1 - runnerSlideBlend * 0.45;
  const centerY = player.y + player.height / 2 + runnerSlideBlend * 13;
  const headY = 8;
  const swingLean = player.swinging
    ? Math.max(-0.45, Math.min(0.45, player.swingAngularVelocity * 0.24))
    : 0;

  runnerContext.save();
  runnerContext.translate(centerX, centerY);
  runnerContext.rotate(runnerSlideBlend * 0.26 + swingLean);
  runnerContext.scale(1, verticalScale);
  runnerContext.translate(0, -player.height / 2);
  runnerContext.strokeStyle = "#2465aa";
  runnerContext.lineWidth = 7;
  runnerContext.lineCap = "round";

  runnerContext.beginPath();
  runnerContext.moveTo(-5, 36);
  runnerContext.lineTo(-10 + phase * 7, 47);
  runnerContext.lineTo(-16 - phase * 8, 55);
  runnerContext.moveTo(5, 36);
  runnerContext.lineTo(11 - phase * 7, 47);
  runnerContext.lineTo(16 + phase * 8, 55);
  runnerContext.stroke();

  runnerContext.fillStyle = "#286bb5";
  runnerContext.beginPath();
  runnerContext.roundRect(-12, 23, 24, 21, 7);
  runnerContext.fill();
  runnerContext.fillStyle = "#e8454d";
  runnerContext.fillRect(-12, 31, 24, 5);

  runnerContext.strokeStyle = "#d93d4b";
  runnerContext.lineWidth = 6;
  runnerContext.beginPath();
  runnerContext.moveTo(-8, 27);
  runnerContext.lineTo(-16 - phase * 7, 34 + phase * 5);
  runnerContext.moveTo(8, 27);
  runnerContext.lineTo(16 + phase * 7, 34 - phase * 5);
  runnerContext.stroke();

  runnerContext.fillStyle = "#e74750";
  runnerContext.beginPath();
  runnerContext.ellipse(0, headY, 12, 13, 0, 0, Math.PI * 2);
  runnerContext.fill();
  runnerContext.fillStyle = "#132844";
  runnerContext.beginPath();
  runnerContext.moveTo(-9, headY - 2);
  runnerContext.lineTo(-2, headY - 1);
  runnerContext.lineTo(-5, headY + 3);
  runnerContext.lineTo(-10, headY + 2);
  runnerContext.closePath();
  runnerContext.fill();
  runnerContext.beginPath();
  runnerContext.moveTo(9, headY - 2);
  runnerContext.lineTo(2, headY - 1);
  runnerContext.lineTo(5, headY + 3);
  runnerContext.lineTo(10, headY + 2);
  runnerContext.closePath();
  runnerContext.fill();

  runnerContext.strokeStyle = "rgba(255, 219, 212, 0.48)";
  runnerContext.lineWidth = 0.8;
  runnerContext.beginPath();
  runnerContext.moveTo(0, headY - 11);
  runnerContext.lineTo(0, headY + 10);
  runnerContext.moveTo(-9, headY - 6);
  runnerContext.lineTo(9, headY + 5);
  runnerContext.moveTo(9, headY - 6);
  runnerContext.lineTo(-9, headY + 5);
  runnerContext.stroke();

  runnerContext.strokeStyle = "#f6d5bd";
  runnerContext.lineWidth = 2;
  runnerContext.beginPath();
  runnerContext.arc(0, 34, 4, 0, Math.PI * 2);
  runnerContext.stroke();
  runnerContext.restore();
}

function drawWebLine() {
  if (runnerPlayer.swinging) {
    const headX = runnerPlayer.x + runnerPlayer.width / 2 + 5;
    const headY = runnerPlayer.y + 10;
    runnerContext.strokeStyle = "rgba(231, 248, 255, 0.95)";
    runnerContext.lineWidth = 2;
    runnerContext.shadowColor = "#8bd4ff";
    runnerContext.shadowBlur = 8;
    runnerContext.beginPath();
    runnerContext.moveTo(headX, headY);
    runnerContext.lineTo(runnerPlayer.swingAnchorX, runnerPlayer.swingAnchorY);
    runnerContext.stroke();
    runnerContext.shadowBlur = 0;
    runnerContext.fillStyle = "#e7f8ff";
    runnerContext.beginPath();
    runnerContext.arc(runnerPlayer.swingAnchorX, runnerPlayer.swingAnchorY, 3, 0, Math.PI * 2);
    runnerContext.fill();
    return;
  }
  if (runnerPlayer.grounded) return;
  const scaleY = 1 - runnerSlideBlend * 0.45;
  const centerY = runnerPlayer.y + runnerPlayer.height / 2 + runnerSlideBlend * 13;
  const headY = centerY + (8 - runnerPlayer.height / 2) * scaleY;
  const headX = runnerPlayer.x + runnerPlayer.width / 2 + 5;
  const anchorX = headX + Math.sin(runnerPlayer.runPhase * 0.18) * 54;
  runnerContext.strokeStyle = "rgba(220, 240, 255, 0.72)";
  runnerContext.lineWidth = 1.5;
  runnerContext.beginPath();
  runnerContext.moveTo(headX, headY);
  runnerContext.quadraticCurveTo(anchorX, headY * 0.45, anchorX, 0);
  runnerContext.stroke();
  runnerContext.fillStyle = "#d8f3ff";
  runnerContext.beginPath();
  runnerContext.arc(anchorX, 1, 3, 0, Math.PI * 2);
  runnerContext.fill();
}

function drawRunner() {
  runnerContext.clearRect(0, 0, runnerWidth, runnerHeight);
  runnerContext.save();
  if (runnerImpactShake > 0) {
    runnerContext.translate(
      (Math.random() - 0.5) * runnerImpactShake,
      (Math.random() - 0.5) * runnerImpactShake
    );
  }
  drawBackground();

  runnerWebs.forEach(drawWebToken);
  runnerObstacles.forEach(drawObstacle);
  runnerProjectiles.forEach((projectile) => {
    runnerContext.strokeStyle = "#d9f4ff";
    runnerContext.lineWidth = 2;
    runnerContext.shadowColor = "#65bdff";
    runnerContext.shadowBlur = 12;
    runnerContext.beginPath();
    runnerContext.moveTo(projectile.x, projectile.y + projectile.height / 2);
    runnerContext.lineTo(projectile.x + projectile.width, projectile.y + projectile.height / 2);
    runnerContext.moveTo(projectile.x + 5, projectile.y + 2);
    runnerContext.lineTo(projectile.x + 13, projectile.y + projectile.height - 2);
    runnerContext.lineTo(projectile.x + 21, projectile.y + 2);
    runnerContext.moveTo(projectile.x + 5, projectile.y + projectile.height - 2);
    runnerContext.lineTo(projectile.x + 13, projectile.y + 2);
    runnerContext.lineTo(projectile.x + 21, projectile.y + projectile.height - 2);
    runnerContext.stroke();
    runnerContext.shadowBlur = 0;
  });
  runnerSparks.forEach((spark) => {
    runnerContext.globalAlpha = Math.max(0, spark.life / (spark.maxLife || 0.55));
    runnerContext.fillStyle = spark.color;
    runnerContext.beginPath();
    runnerContext.arc(spark.x, spark.y, spark.size || 3, 0, Math.PI * 2);
    runnerContext.fill();
  });
  runnerContext.globalAlpha = 1;

  if (runnerState === "playing" && runnerPlayer.grounded && Math.sin(runnerPlayer.runPhase * 2) > 0.7) {
    runnerContext.strokeStyle = "rgba(255, 255, 255, 0.38)";
    runnerContext.lineWidth = 2;
    runnerContext.beginPath();
    runnerContext.moveTo(runnerPlayer.x - 18, runnerGround - 5);
    runnerContext.lineTo(runnerPlayer.x - 5, runnerGround - 5);
    runnerContext.moveTo(runnerPlayer.x - 25, runnerGround - 13);
    runnerContext.lineTo(runnerPlayer.x - 12, runnerGround - 13);
    runnerContext.stroke();
  }
  drawWebLine();
  drawHero();
  if (RUNNER_DEBUG_HITBOXES && runnerState === "playing") {
    const hitboxHeight = runnerPlayer.height * (1 - runnerSlideBlend * 0.5);
    runnerContext.strokeStyle = "#00ff88";
    runnerContext.lineWidth = 1;
    runnerContext.strokeRect(
      runnerPlayer.x - 2,
      runnerPlayer.y + runnerPlayer.height - hitboxHeight,
      runnerPlayer.width + 4,
      hitboxHeight
    );
  }
  runnerContext.restore();
}

function runnerFrame(timestamp) {
  resizeRunnerCanvas();
  const delta = runnerLastFrame ? Math.min((timestamp - runnerLastFrame) / 1000, 0.033) : 0;
  runnerLastFrame = timestamp;
  updateRunner(delta);
  drawRunner();
  if (!runnerScreen.hidden) runnerFrameId = window.requestAnimationFrame(runnerFrame);
}

window.addEventListener("marvel-arcade:open-runner", openRunner);
runnerDifficultyButtons.forEach((button) => {
  button.addEventListener("click", () => setRunnerDifficulty(button.dataset.runnerDifficulty));
});

document.querySelector("#runner-start").addEventListener("click", () => resetRunner(true));
document.querySelector("#runner-again").addEventListener("click", () => resetRunner(true));
document.querySelector("#runner-reset").addEventListener("click", () => resetRunner(true));
document.querySelector("#runner-back").addEventListener("click", closeRunner);
document.querySelector(".runner-brand").addEventListener("click", (event) => {
  event.preventDefault();
  closeRunner();
});
document.querySelector("#runner-jump").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  jumpRunner();
});
document.querySelector("#runner-slide").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  startRunnerSlide();
  event.currentTarget.setPointerCapture(event.pointerId);
});
const releaseRunnerSlide = () => stopRunnerSlide();
document.querySelector("#runner-slide").addEventListener("pointerup", releaseRunnerSlide);
document.querySelector("#runner-slide").addEventListener("pointercancel", releaseRunnerSlide);
document.querySelector("#runner-slide").addEventListener("lostpointercapture", releaseRunnerSlide);
document.querySelector("#runner-swing").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  startRunnerSwing();
  event.currentTarget.setPointerCapture(event.pointerId);
});
const releaseRunnerSwing = () => stopRunnerSwing();
document.querySelector("#runner-swing").addEventListener("pointerup", releaseRunnerSwing);
document.querySelector("#runner-swing").addEventListener("pointercancel", releaseRunnerSwing);
document.querySelector("#runner-swing").addEventListener("lostpointercapture", releaseRunnerSwing);
document.querySelector("#runner-shoot").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  shootRunnerWeb();
});
runnerCanvas.addEventListener("click", shootRunnerWeb);
document.querySelector("#runner-pause-button").addEventListener("click", () => {
  if (runnerState === "playing") {
    runnerState = "paused";
    stopRunnerSlide();
    stopRunnerSwing();
    runnerKeysDown.clear();
    document.querySelector("#runner-shoot").disabled = true;
    runnerPause.hidden = false;
    document.querySelector("#runner-pause-button").textContent = "CONTINUAR";
  } else if (runnerState === "paused") {
    runnerState = "playing";
    runnerPause.hidden = true;
    document.querySelector("#runner-shoot").disabled = runnerShootCooldown > 0;
    document.querySelector("#runner-pause-button").textContent = "PAUSAR";
    runnerLastFrame = 0;
  }
});
document.querySelector("#runner-resume").addEventListener("click", () => {
  runnerState = "playing";
  runnerPause.hidden = true;
  document.querySelector("#runner-shoot").disabled = runnerShootCooldown > 0;
  document.querySelector("#runner-pause-button").textContent = "PAUSAR";
  runnerLastFrame = 0;
});

document.addEventListener("keydown", (event) => {
  if (runnerScreen.hidden) return;
  const key = event.key.toLowerCase();
  if (["a", "d", "arrowleft", "arrowright"].includes(key)) {
    runnerKeysDown.add(key);
    if (runnerState === "playing" && runnerPlayer.swinging) event.preventDefault();
  }
  if (key === " " || key === "arrowup") {
    event.preventDefault();
    if (!event.repeat) jumpRunner();
  } else if (key === "arrowdown" || key === "s") {
    event.preventDefault();
    if (!event.repeat) startRunnerSlide();
  } else if (key === "e" || key === "shift") {
    event.preventDefault();
    if (!event.repeat) shootRunnerWeb();
  } else if (key === "q") {
    event.preventDefault();
    startRunnerSwing();
  }
});

document.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  runnerKeysDown.delete(key);
  if (key === "arrowdown" || key === "s") stopRunnerSlide();
  if (key === "q") stopRunnerSwing();
});

window.addEventListener("blur", () => {
  stopRunnerSlide();
  stopRunnerSwing();
  runnerKeysDown.clear();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && runnerState === "playing" && !runnerScreen.hidden) {
    runnerState = "paused";
    stopRunnerSlide();
    stopRunnerSwing();
    runnerKeysDown.clear();
    document.querySelector("#runner-shoot").disabled = true;
    runnerPause.hidden = false;
    document.querySelector("#runner-pause-button").textContent = "CONTINUAR";
  }
});
