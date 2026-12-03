// Mantém os avisos e as ações do HUB para os jogos ainda não disponíveis.
const messageBox = document.querySelector("#site-message");
const playButtons = document.querySelectorAll(".play-button");
const scoresButton = document.querySelector(".scores-button");
let messageTimeout;

function showMessage(message) {
  messageBox.textContent = message;
  messageBox.classList.add("is-visible");

  window.clearTimeout(messageTimeout);
  messageTimeout = window.setTimeout(() => {
    messageBox.classList.remove("is-visible");
  }, 3200);
}

const pongScreen = document.querySelector("#pong-screen");
const canvas = document.querySelector("#pong-canvas");
const context = canvas.getContext("2d");
const menuOverlay = document.querySelector("#pong-menu");
const pauseOverlay = document.querySelector("#pong-pause");
const winnerOverlay = document.querySelector("#pong-winner");
const difficultyButtons = document.querySelectorAll(".difficulty-button");
const gameModeButtons = document.querySelectorAll(".game-mode-button");
const capControls = document.querySelector("#cap-controls");
const scoreElements = {
  iron: document.querySelector("#iron-score"),
  cap: document.querySelector("#cap-score")
};
const recordElements = {
  iron: document.querySelector("#iron-record"),
  cap: document.querySelector("#cap-record")
};
const difficultyNames = { easy: "FÁCIL", medium: "MÉDIO", hard: "DIFÍCIL" };
const difficultySettings = {
  easy: { ballSpeed: 300, paddleSpeed: 390, paddleRatio: 0.25 },
  medium: { ballSpeed: 410, paddleSpeed: 510, paddleRatio: 0.19 },
  hard: { ballSpeed: 540, paddleSpeed: 640, paddleRatio: 0.145 }
};
const HIGH_SCORE_GAMES = {
  pong: "MARVEL PONG",
  runner: "SPIDER-MAN RUNNER",
  thor: "THOR SPACE BATTLE",
  memory: "MARVEL MEMORY"
};
const HIGH_SCORE_DIFFICULTIES = {
  easy: "FÁCIL",
  medium: "MÉDIO",
  hard: "DIFÍCIL"
};
const AI_DIFFICULTIES = {
  recruta: { maxSpeed: 220, deadZone: 16, returnSpeedMultiplier: 0.65 },
  vingador: { maxSpeed: 360, deadZone: 10, returnSpeedMultiplier: 0.75 },
  thanos: { maxSpeed: 510, deadZone: 6, returnSpeedMultiplier: 0.85 }
};
const aiDifficultyByGameDifficulty = {
  easy: "recruta",
  medium: "vingador",
  hard: "thanos"
};
const recordsKey = "marvelArcadePongRecords";
const highScoresKey = "marvel_arcade_highscores";
const highScoreGameButtons = document.querySelectorAll("[data-highscore-game]");
const highScoreList = document.querySelector("#highscore-list");
const highScoreBoard = document.querySelector("#highscore-board");
const scoresButtonLabel = scoresButton.querySelector(".scores-button-label");
const highScoreEntry = document.querySelector("#highscore-entry");
const highScoreEntryForm = document.querySelector("#highscore-entry-form");
const highScoreNameInput = document.querySelector("#highscore-player-name");
const highScoreEntryError = document.querySelector("#highscore-entry-error");
const highScoreEntrySummary = document.querySelector("#highscore-entry-summary");
const highScoreFirstBadge = document.querySelector("#highscore-first-badge");
const keysDown = new Set();
const touchControls = new Map();
const particles = [];
const pongPointTransitionDuration = 1.1;

let selectedDifficulty = "medium";
let currentDifficulty = "vingador";
let gameMode = "cpu";
let selectedHighScoreGame = "pong";
let pendingHighScore = null;
let gameState = "menu";
let frameId = 0;
let lastFrameTime = 0;
let canvasWidth = 0;
let canvasHeight = 0;
let pixelRatio = 1;
let paddleHeight = 80;
let paddleWidth = 12;
let ironY = 0;
let capY = 0;
let ballX = 0;
let ballY = 0;
let ballVX = 0;
let ballVY = 0;
let ballSpeed = 0;
let serveTimer = 0;
let ironScore = 0;
let capScore = 0;
let rallyGlow = 0;
let pointTransitionActive = false;
let pointTransitionElapsed = 0;
let pointScorer = "";
let scoreFlashTimer = 0;
let scoreFlashColor = "#fff";
let recordsWarningShown = false;
let highScoreWarningShown = false;

function emptyHighScores() {
  return Object.keys(HIGH_SCORE_GAMES).reduce((records, game) => {
    records[game] = [];
    return records;
  }, {});
}

function compareHighScores(first, second) {
  return second.score - first.score || Date.parse(second.date) - Date.parse(first.date);
}

function readHighScores() {
  let saved;
  try {
    saved = window.localStorage.getItem(highScoresKey);
  } catch (error) {
    if (!highScoreWarningShown) {
      showMessage("Não foi possível acessar o quadro de recordes neste navegador.");
      highScoreWarningShown = true;
    }
    return emptyHighScores();
  }

  if (!saved) return emptyHighScores();

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    if (!highScoreWarningShown) {
      showMessage("Os recordes salvos estão inválidos; um quadro novo será iniciado.");
      highScoreWarningShown = true;
    }
    return emptyHighScores();
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    if (!highScoreWarningShown) {
      showMessage("Os recordes salvos estão inválidos; um quadro novo será iniciado.");
      highScoreWarningShown = true;
    }
    return emptyHighScores();
  }

  const records = emptyHighScores();
  let invalidEntry = false;
  Object.keys(HIGH_SCORE_GAMES).forEach((game) => {
    if (parsed[game] !== undefined && !Array.isArray(parsed[game])) {
      invalidEntry = true;
    }
    const entries = Array.isArray(parsed[game]) ? parsed[game] : [];
    records[game] = entries.filter((entry) => {
      const valid = entry &&
        typeof entry.name === "string" &&
        entry.name.trim().length > 0 &&
        Number.isSafeInteger(entry.score) &&
        entry.score >= 0 &&
        typeof entry.difficulty === "string" &&
        typeof entry.date === "string" &&
        !Number.isNaN(Date.parse(entry.date)) &&
        (entry.mode === undefined || typeof entry.mode === "string");
      if (!valid) invalidEntry = true;
      return valid;
    }).map((entry) => ({
      name: entry.name.trim().slice(0, 12),
      score: entry.score,
      difficulty: entry.difficulty,
      mode: entry.mode || "",
      date: entry.date
    })).sort(compareHighScores).slice(0, 5);
  });

  if (invalidEntry && !highScoreWarningShown) {
    showMessage("Alguns recordes inválidos foram ignorados.");
    highScoreWarningShown = true;
  }
  return records;
}

function renderHighScoreRows(records) {
  highScoreList.textContent = "";
  if (!records.length) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "highscore-empty";
    emptyItem.textContent = "Ainda não há recordes salvos neste jogo.";
    highScoreList.append(emptyItem);
    return;
  }

  records.forEach((record, index) => {
    const row = document.createElement("li");
    row.className = `highscore-row${index === 0 ? " is-first" : ""}`;

    const rank = document.createElement("span");
    rank.className = "highscore-rank";
    rank.textContent = `#${index + 1}`;

    const player = document.createElement("span");
    player.className = "highscore-player";
    const name = document.createElement("strong");
    name.textContent = record.name;
    const details = document.createElement("small");
    const difficulty = HIGH_SCORE_DIFFICULTIES[record.difficulty] || record.difficulty.toUpperCase();
    const mode = record.mode === "cpu" ? "CPU" : record.mode === "two-player" ? "2 JOGADORES" : "";
    const date = new Date(record.date).toLocaleDateString("pt-BR");
    details.textContent = [difficulty, mode, date].filter(Boolean).join(" · ");
    player.append(name, details);

    const score = document.createElement("strong");
    score.className = "highscore-score";
    score.textContent = record.score.toLocaleString("pt-BR");

    row.append(rank, player, score);
    highScoreList.append(row);
  });
}

function renderHighScores() {
  const game = selectedHighScoreGame;
  document.querySelector("#highscore-game-title").textContent =
    `${HIGH_SCORE_GAMES[game]} · TOP 5`;
  highScoreGameButtons.forEach((button) => {
    const selected = button.dataset.highscoreGame === game;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-selected", String(selected));
  });

  renderHighScoreRows(readHighScores()[game]);
}

function submitHighScore(game, score, difficulty, mode = "") {
  if (!Object.prototype.hasOwnProperty.call(HIGH_SCORE_GAMES, game) ||
      !Number.isSafeInteger(score) || score < 0) {
    console.warn("Resultado inválido para o quadro de recordes.", { game, score });
    return false;
  }

  const records = readHighScores()[game];
  if (records.length >= 5 && score < records[records.length - 1].score) return false;

  pendingHighScore = {
    game,
    score,
    difficulty: String(difficulty || "—"),
    mode,
    date: new Date().toISOString()
  };
  highScoreFirstBadge.hidden = records.length > 0 && score < records[0].score;
  highScoreEntrySummary.textContent =
    `${HIGH_SCORE_GAMES[game]} · ${score.toLocaleString("pt-BR")} pontos`;
  highScoreEntryError.textContent = "";
  highScoreNameInput.value = "";
  highScoreEntry.hidden = false;
  highScoreNameInput.focus();
  return true;
}

function savePendingHighScore(name) {
  if (!pendingHighScore) return;

  const cleanedName = name.trim().replace(/\s+/g, " ").slice(0, 12);
  if (!cleanedName) {
    highScoreEntryError.textContent = "Digite seu nome ou suas iniciais.";
    highScoreNameInput.focus();
    return;
  }

  const records = readHighScores();
  const currentRecords = records[pendingHighScore.game];
  if (currentRecords.length >= 5 &&
      pendingHighScore.score < currentRecords[currentRecords.length - 1].score) {
    highScoreEntryError.textContent = "Essa pontuação não está mais entre as cinco melhores.";
    return;
  }

  records[pendingHighScore.game] = [...currentRecords, {
    ...pendingHighScore,
    name: cleanedName
  }].sort(compareHighScores).slice(0, 5);

  try {
    window.localStorage.setItem(highScoresKey, JSON.stringify(records));
  } catch (error) {
    showMessage("Não foi possível salvar o recorde neste navegador.");
    return;
  }

  selectedHighScoreGame = pendingHighScore.game;
  pendingHighScore = null;
  highScoreEntry.hidden = true;
  highScoreEntryError.textContent = "";
  renderHighScores();
}

function cancelHighScoreEntry() {
  pendingHighScore = null;
  highScoreEntry.hidden = true;
  highScoreEntryError.textContent = "";
}

function readRecords() {
  let saved;
  try {
    saved = window.localStorage.getItem(recordsKey);
  } catch (error) {
    showMessage("Não foi possível acessar o armazenamento dos recordes neste navegador.");
    return { easy: { iron: 0, cap: 0 }, medium: { iron: 0, cap: 0 }, hard: { iron: 0, cap: 0 } };
  }

  if (!saved) {
    return { easy: { iron: 0, cap: 0 }, medium: { iron: 0, cap: 0 }, hard: { iron: 0, cap: 0 } };
  }

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    if (!recordsWarningShown) {
      showMessage("Os recordes salvos estão inválidos; novos recordes serão iniciados.");
      recordsWarningShown = true;
    }
    return { easy: { iron: 0, cap: 0 }, medium: { iron: 0, cap: 0 }, hard: { iron: 0, cap: 0 } };
  }

  const records = {};
  Object.keys(difficultyNames).forEach((difficulty) => {
    const level = parsed && parsed[difficulty] ? parsed[difficulty] : {};
    records[difficulty] = {
      iron: Number.isSafeInteger(level.iron) && level.iron >= 0 ? level.iron : 0,
      cap: Number.isSafeInteger(level.cap) && level.cap >= 0 ? level.cap : 0
    };
  });
  return records;
}

function updateRecordsDisplay() {
  const records = readRecords()[selectedDifficulty];
  document.querySelector("#record-difficulty").textContent = difficultyNames[selectedDifficulty];
  recordElements.iron.textContent = records.iron;
  recordElements.cap.textContent = records.cap;
}

function saveWinner(winner) {
  const records = readRecords();
  records[selectedDifficulty][winner] += 1;
  try {
    window.localStorage.setItem(recordsKey, JSON.stringify(records));
  } catch (error) {
    showMessage("A vitória foi registrada na partida, mas o navegador não permitiu salvar o recorde.");
  }
  updateRecordsDisplay();
}

function updateScoreboard() {
  scoreElements.iron.textContent = ironScore;
  scoreElements.cap.textContent = capScore;
}

function setDifficulty(difficulty) {
  if (!Object.prototype.hasOwnProperty.call(difficultySettings, difficulty)) {
    console.warn(`Dificuldade de Pong inválida: ${difficulty}`);
    return;
  }

  selectedDifficulty = difficulty;
  setAIDifficulty(aiDifficultyByGameDifficulty[difficulty]);
  difficultyButtons.forEach((button) => {
    const isSelected = button.dataset.difficulty === difficulty;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  updateRecordsDisplay();
}

function setAIDifficulty(level) {
  if (!Object.prototype.hasOwnProperty.call(AI_DIFFICULTIES, level)) {
    console.warn(`Dificuldade da CPU inválida: ${level}`);
    return false;
  }

  currentDifficulty = level;
  return true;
}

function setGameMode(mode) {
  if (!["cpu", "two-player"].includes(mode)) {
    console.warn(`Modo de jogo do Pong inválido: ${mode}`);
    return false;
  }

  gameMode = mode;
  const isCPU = mode === "cpu";
  gameModeButtons.forEach((button) => {
    const isSelected = button.dataset.gameMode === mode;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  document.querySelector("#pong-mode-label").textContent = isCPU
    ? "JOGADOR VS CPU"
    : "2 JOGADORES";
  canvas.setAttribute("aria-label", isCPU
    ? "Jogo de Pong. Homem de Ferro usa W e S; a CPU controla a raquete do Capitão América."
    : "Jogo de Pong para dois jogadores. Homem de Ferro usa W e S; Capitão América usa as setas para cima e para baixo.");
  document.querySelector("#pong-help-text").textContent = isCPU
    ? "Homem de Ferro: W / S • CPU: Capitão América"
    : "Homem de Ferro: W / S • Capitão América: ↑ / ↓";
  document.querySelector("#pong-desktop-help").textContent = isCPU
    ? "JOGADOR — W / S • CPU — CAPITÃO AMÉRICA • PRIMEIRO A 10 PONTOS VENCE"
    : "JOGADOR 1 — W / S • JOGADOR 2 — ↑ / ↓ • PRIMEIRO A 10 PONTOS VENCE";
  capControls.hidden = isCPU;
  return true;
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const nextWidth = bounds.width;
  const nextHeight = bounds.height;
  if (!nextWidth || !nextHeight) return;

  const nextRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  if (nextWidth === canvasWidth && nextHeight === canvasHeight && nextRatio === pixelRatio) return;

  const previousWidth = canvasWidth;
  const previousHeight = canvasHeight;
  canvasWidth = nextWidth;
  canvasHeight = nextHeight;
  pixelRatio = nextRatio;
  canvas.width = Math.round(canvasWidth * pixelRatio);
  canvas.height = Math.round(canvasHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  paddleHeight = canvasHeight * difficultySettings[selectedDifficulty].paddleRatio;
  if (previousWidth && previousHeight) {
    ballX *= canvasWidth / previousWidth;
    ballY *= canvasHeight / previousHeight;
    ironY *= canvasHeight / previousHeight;
    capY *= canvasHeight / previousHeight;
  } else {
    ironY = (canvasHeight - paddleHeight) / 2;
    capY = ironY;
    ballX = canvasWidth / 2;
    ballY = canvasHeight / 2;
  }
  ironY = clamp(ironY, 0, canvasHeight - paddleHeight);
  capY = clamp(capY, 0, canvasHeight - paddleHeight);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function resetBall(direction, serveDuration = 0.65) {
  ballX = canvasWidth / 2;
  ballY = canvasHeight / 2;
  ballSpeed = difficultySettings[selectedDifficulty].ballSpeed;
  const angle = (Math.random() * 0.7 - 0.35);
  ballVX = Math.cos(angle) * ballSpeed * direction;
  ballVY = Math.sin(angle) * ballSpeed;
  serveTimer = serveDuration;
}

function clearPongScoreEffects() {
  pointTransitionActive = false;
  pointTransitionElapsed = 0;
  pointScorer = "";
  scoreFlashTimer = 0;
  particles.length = 0;
  rallyGlow = 0;
  document.querySelectorAll(".pong-player.is-scoring").forEach((player) => {
    player.classList.remove("is-scoring");
  });
  pongScreen.classList.remove("is-effects-paused");
}

function highlightScoringPlayer(winner) {
  const player = document.querySelector(winner === "iron" ? ".pong-player-iron" : ".pong-player-cap");
  player.classList.remove("is-scoring");
  void player.offsetWidth;
  player.classList.add("is-scoring");
}

function createScoreBurst(x, y, color) {
  for (let index = 0; index < 18; index += 1) {
    const angle = (Math.PI * 2 * index) / 18 + (Math.random() - 0.5) * 0.2;
    const speed = 110 + Math.random() * 210;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      size: 1.5 + Math.random() * 2,
      color
    });
  }
}

function resetMatch(startImmediately) {
  ironScore = 0;
  capScore = 0;
  particles.length = 0;
  rallyGlow = 0;
  clearPongScoreEffects();
  updateScoreboard();
  paddleHeight = canvasHeight * difficultySettings[selectedDifficulty].paddleRatio;
  ironY = (canvasHeight - paddleHeight) / 2;
  capY = ironY;
  resetBall(Math.random() < 0.5 ? -1 : 1);
  winnerOverlay.hidden = true;
  pauseOverlay.hidden = true;
  menuOverlay.hidden = startImmediately;
  gameState = startImmediately ? "playing" : "menu";
  const pauseButton = document.querySelector("#pong-pause-button");
  pauseButton.disabled = !startImmediately;
  pauseButton.textContent = "PAUSAR";
  lastFrameTime = 0;
}

function openPong() {
  pongScreen.hidden = false;
  pongScreen.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  resizeCanvas();
  resetMatch(false);
  updateRecordsDisplay();
  frameId = window.requestAnimationFrame(gameFrame);
  document.querySelector("#pong-start").focus();
}

function closePong() {
  pongScreen.hidden = true;
  pongScreen.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  window.cancelAnimationFrame(frameId);
  frameId = 0;
  clearPongScoreEffects();
  serveTimer = 0;
  keysDown.clear();
  touchControls.clear();
}

function createImpact(x, y, color) {
  for (let index = 0; index < 12; index += 1) {
    const angle = (Math.PI * 2 * index) / 12;
    const speed = 70 + Math.random() * 170;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.3 + Math.random() * 0.25,
      maxLife: 0.55,
      color
    });
  }
}

function awardPoint(winner) {
  if (gameState !== "playing" || serveTimer > 0) return;
  const scoreX = ballX;
  const scoreY = ballY;
  const direction = winner === "iron" ? 1 : -1;
  if (winner === "iron") {
    ironScore += 1;
  } else {
    capScore += 1;
  }
  updateScoreboard();

  if (ironScore >= 10 || capScore >= 10) {
    const victor = ironScore >= 10 ? "iron" : "cap";
    clearPongScoreEffects();
    highlightScoringPlayer(victor);
    resetBall(direction, 0);
    saveWinner(victor);
    document.querySelector("#pong-winner-title").textContent =
      victor === "iron" ? "HOMEM DE FERRO VENCE!" : "CAPITÃO AMÉRICA VENCE!";
    document.querySelector("#pong-winner-message").textContent =
      `Placar final: ${ironScore} a ${capScore}. Recordes de ${difficultyNames[selectedDifficulty]} atualizados.`;
    winnerOverlay.hidden = false;
    gameState = "won";
    document.querySelector("#pong-pause-button").disabled = true;
    if (victor === "iron" || gameMode === "two-player") {
      window.MarvelArcadeHighScores.submit(
        "pong",
        Math.max(ironScore, capScore),
        selectedDifficulty,
        gameMode
      );
    }
    return;
  }

  highlightScoringPlayer(winner);
  resetBall(direction, pongPointTransitionDuration);
  pointTransitionActive = true;
  pointTransitionElapsed = 0;
  pointScorer = winner;
  scoreFlashTimer = 0.32;
  scoreFlashColor = winner === "iron" ? "#ed1d24" : "#4da7f5";
  createScoreBurst(scoreX, scoreY, scoreFlashColor);
}

function updateAIPaddle(delta) {
  const settings = AI_DIFFICULTIES[currentDifficulty];
  const ballMovingTowardCPU = ballVX > 0;
  const targetY = ballMovingTowardCPU
    ? ballY - paddleHeight / 2
    : canvasHeight / 2 - paddleHeight / 2;
  const cpuCenter = capY + paddleHeight / 2;
  const difference = targetY - cpuCenter;

  if (Math.abs(difference) > settings.deadZone) {
    const speed = settings.maxSpeed * (ballMovingTowardCPU ? 1 : settings.returnSpeedMultiplier);
    capY += Math.sign(difference) * Math.min(Math.abs(difference), speed * delta);
  }

  capY = clamp(capY, 0, canvasHeight - paddleHeight);
}

function updateGame(delta) {
  if (gameState !== "playing") return;

  const settings = difficultySettings[selectedDifficulty];
  const paddleMove = settings.paddleSpeed * delta;
  if (keysDown.has("w") || touchControls.has("iron-up")) ironY -= paddleMove;
  if (keysDown.has("s") || touchControls.has("iron-down")) ironY += paddleMove;
  if (gameMode === "cpu") {
    updateAIPaddle(delta);
  } else {
    if (keysDown.has("arrowup") || touchControls.has("cap-up")) capY -= paddleMove;
    if (keysDown.has("arrowdown") || touchControls.has("cap-down")) capY += paddleMove;
    capY = clamp(capY, 0, canvasHeight - paddleHeight);
  }
  ironY = clamp(ironY, 0, canvasHeight - paddleHeight);

  rallyGlow = Math.max(0, rallyGlow - delta * 2.8);
  scoreFlashTimer = Math.max(0, scoreFlashTimer - delta);
  particles.forEach((particle) => {
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.life -= delta;
  });
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    if (particles[index].life <= 0) particles.splice(index, 1);
  }

  if (serveTimer > 0) {
    serveTimer = Math.max(0, serveTimer - delta);
    if (pointTransitionActive) {
      pointTransitionElapsed = Math.min(pongPointTransitionDuration, pointTransitionElapsed + delta);
      if (serveTimer <= 0) {
        pointTransitionActive = false;
        pointScorer = "";
      }
    }
    return;
  }

  const previousX = ballX;
  ballX += ballVX * delta;
  ballY += ballVY * delta;
  const radius = 8;

  if (ballY - radius <= 0 && ballVY < 0) {
    ballY = radius;
    ballVY = Math.abs(ballVY);
    createImpact(ballX, ballY, "#ffd52a");
  } else if (ballY + radius >= canvasHeight && ballVY > 0) {
    ballY = canvasHeight - radius;
    ballVY = -Math.abs(ballVY);
    createImpact(ballX, ballY, "#ffd52a");
  }

  const leftX = 26;
  const rightX = canvasWidth - 26 - paddleWidth;
  if (ballVX < 0 && previousX - radius >= leftX + paddleWidth && ballX - radius <= leftX + paddleWidth &&
      ballY + radius >= ironY && ballY - radius <= ironY + paddleHeight) {
    ballX = leftX + paddleWidth + radius;
    bounceFromPaddle(ironY, "#ed1d24", 1);
  } else if (ballVX > 0 && previousX + radius <= rightX && ballX + radius >= rightX &&
      ballY + radius >= capY && ballY - radius <= capY + paddleHeight) {
    ballX = rightX - radius;
    bounceFromPaddle(capY, "#4da7f5", -1);
  }

  if (ballX + radius < 0) awardPoint("cap");
  if (ballX - radius > canvasWidth) awardPoint("iron");
}

function bounceFromPaddle(paddleY, color, direction) {
  const paddleCenter = paddleY + paddleHeight / 2;
  const impact = clamp((ballY - paddleCenter) / (paddleHeight / 2), -1, 1);
  ballSpeed = Math.min(ballSpeed * 1.055, difficultySettings[selectedDifficulty].ballSpeed * 1.65);
  const angle = impact * (Math.PI / 3);
  ballVX = Math.cos(angle) * ballSpeed * direction;
  ballVY = Math.sin(angle) * ballSpeed;
  rallyGlow = 1;
  createImpact(ballX, ballY, color);
}

function drawPaddle(x, y, color) {
  context.save();
  context.shadowColor = color;
  context.shadowBlur = 14;
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x, y, paddleWidth, paddleHeight, 5);
  context.fill();
  context.strokeStyle = "rgba(255, 255, 255, 0.28)";
  context.lineWidth = 1;
  context.stroke();
  context.restore();
}

function drawGame() {
  context.clearRect(0, 0, canvasWidth, canvasHeight);

  const centerGlow = context.createRadialGradient(
    canvasWidth / 2, canvasHeight / 2, 4,
    canvasWidth / 2, canvasHeight / 2, canvasHeight * 0.72
  );
  centerGlow.addColorStop(0, `rgba(255, 213, 42, ${0.035 + rallyGlow * 0.08})`);
  centerGlow.addColorStop(1, "rgba(255, 213, 42, 0)");
  context.fillStyle = centerGlow;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  if (scoreFlashTimer > 0) {
    context.save();
    context.globalAlpha = (scoreFlashTimer / 0.32) * 0.075;
    context.fillStyle = scoreFlashColor;
    context.fillRect(0, 0, canvasWidth, canvasHeight);
    context.restore();
  }

  context.save();
  context.setLineDash([7, 11]);
  context.strokeStyle = "rgba(255, 213, 42, 0.2)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(canvasWidth / 2, 0);
  context.lineTo(canvasWidth / 2, canvasHeight);
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = "rgba(255, 213, 42, 0.1)";
  context.lineWidth = 1;
  context.beginPath();
  context.arc(canvasWidth / 2, canvasHeight / 2, Math.min(34, canvasHeight * 0.1), 0, Math.PI * 2);
  context.stroke();
  context.restore();

  drawPaddle(26, ironY, "#ed1d24");
  drawPaddle(canvasWidth - 26 - paddleWidth, capY, "#4da7f5");

  particles.forEach((particle) => {
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size || 2.5, 0, Math.PI * 2);
    context.fill();
  });
  context.globalAlpha = 1;

  if (pointTransitionActive) {
    const materializeProgress = clamp((pointTransitionElapsed - 0.56) / 0.54, 0, 1);
    if (pointTransitionElapsed >= 0.56) {
      context.save();
      context.globalAlpha = (1 - materializeProgress) * 0.8;
      context.strokeStyle = pointScorer === "iron" ? "#ff555b" : "#6bb9ff";
      context.shadowColor = context.strokeStyle;
      context.shadowBlur = 16;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(ballX, ballY, 10 + materializeProgress * 32, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    if (pointTransitionElapsed < 0.9) {
      const fadeIn = clamp(pointTransitionElapsed / 0.12, 0, 1);
      const fadeOut = clamp((0.9 - pointTransitionElapsed) / 0.16, 0, 1);
      const messageAlpha = Math.min(fadeIn, fadeOut);
      const messageScale = 0.88 + 0.12 * clamp(pointTransitionElapsed / 0.18, 0, 1);
      const message = pointScorer === "iron"
        ? (gameMode === "cpu" ? "PONTO DO HOMEM DE FERRO!" : "PONTO DO JOGADOR 1!")
        : (gameMode === "cpu" ? "PONTO DA CPU!" : "PONTO DO JOGADOR 2!");
      context.save();
      context.globalAlpha = messageAlpha;
      context.translate(canvasWidth / 2, canvasHeight / 2 - 34);
      context.scale(messageScale, messageScale);
      context.font = `bold ${Math.max(14, Math.min(20, canvasWidth * 0.042))}px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.shadowColor = pointScorer === "iron" ? "#ed1d24" : "#4da7f5";
      context.shadowBlur = 12;
      context.fillStyle = pointScorer === "iron" ? "#ff7378" : "#8bcaff";
      context.fillText(message, 0, 0);
      context.restore();
    }
  }

  const pulse = 1 + Math.sin(performance.now() / 90) * 0.08;
  context.save();
  if (pointTransitionActive) {
    context.globalAlpha = 0.45 + 0.55 * clamp(pointTransitionElapsed / 0.5, 0, 1);
  }
  context.shadowColor = "#ffd52a";
  context.shadowBlur = 14 + rallyGlow * 13;
  const orb = context.createRadialGradient(ballX - 3, ballY - 3, 1, ballX, ballY, 10 * pulse);
  orb.addColorStop(0, "#fffde6");
  orb.addColorStop(0.35, "#ffd52a");
  orb.addColorStop(1, "#ed6a24");
  context.fillStyle = orb;
  context.beginPath();
  context.arc(ballX, ballY, 8 * pulse, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function gameFrame(timestamp) {
  resizeCanvas();
  const delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.025) : 0;
  lastFrameTime = timestamp;
  updateGame(delta);
  drawGame();
  if (!pongScreen.hidden) frameId = window.requestAnimationFrame(gameFrame);
}

playButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.game === "MARVEL PONG") {
      openPong();
    } else if (button.dataset.game === "SPIDER-MAN RUNNER") {
      window.dispatchEvent(new Event("marvel-arcade:open-runner"));
    } else if (button.dataset.game === "THOR SPACE BATTLE") {
      window.dispatchEvent(new Event("marvel-arcade:open-thor"));
    } else if (button.dataset.game === "MARVEL MEMORY") {
      window.dispatchEvent(new Event("marvel-arcade:open-memory"));
    } else {
      showMessage(`${button.dataset.game} estará disponível em breve!`);
    }
  });
});

scoresButton.addEventListener("click", () => {
  const shouldExpand = highScoreBoard.hidden;
  highScoreBoard.hidden = !shouldExpand;
  scoresButton.setAttribute("aria-expanded", String(shouldExpand));
  scoresButtonLabel.textContent = shouldExpand ? "OCULTAR RECORDES" : "VER RECORDES";

  if (shouldExpand) {
    renderHighScores();
    highScoreBoard.scrollIntoView({ behavior: "smooth", block: "center" });
  }
});

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => setDifficulty(button.dataset.difficulty));
});

highScoreGameButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedHighScoreGame = button.dataset.highscoreGame;
    renderHighScores();
  });
});

highScoreEntryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  savePendingHighScore(highScoreNameInput.value);
});
highScoreEntryForm.addEventListener("keydown", (event) => event.stopPropagation());
document.querySelector("#highscore-entry-cancel").addEventListener("click", cancelHighScoreEntry);

gameModeButtons.forEach((button) => {
  button.addEventListener("click", () => setGameMode(button.dataset.gameMode));
});

document.querySelector("#pong-start").addEventListener("click", () => resetMatch(true));
document.querySelector("#pong-again").addEventListener("click", () => resetMatch(true));
document.querySelector("#pong-reset").addEventListener("click", () => resetMatch(true));
document.querySelector("#pong-back").addEventListener("click", closePong);
document.querySelector(".pong-brand").addEventListener("click", (event) => {
  event.preventDefault();
  closePong();
});

document.querySelector("#pong-pause-button").addEventListener("click", () => {
  if (gameState === "playing") {
    gameState = "paused";
    pongScreen.classList.add("is-effects-paused");
    pauseOverlay.hidden = false;
    document.querySelector("#pong-pause-button").textContent = "CONTINUAR";
  } else if (gameState === "paused") {
    gameState = "playing";
    pongScreen.classList.remove("is-effects-paused");
    pauseOverlay.hidden = true;
    document.querySelector("#pong-pause-button").textContent = "PAUSAR";
    lastFrameTime = 0;
  }
});

document.querySelector("#pong-resume").addEventListener("click", () => {
  gameState = "playing";
  pongScreen.classList.remove("is-effects-paused");
  pauseOverlay.hidden = true;
  document.querySelector("#pong-pause-button").textContent = "PAUSAR";
  lastFrameTime = 0;
});

document.addEventListener("keydown", (event) => {
  if (pongScreen.hidden) return;
  const key = event.key.toLowerCase();
  if (["w", "s"].includes(key) ||
      (gameMode === "two-player" && ["arrowup", "arrowdown"].includes(key))) {
    event.preventDefault();
    keysDown.add(key);
  }
});

document.addEventListener("keyup", (event) => {
  keysDown.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => {
  keysDown.clear();
  touchControls.clear();
});

document.querySelectorAll("[data-control]").forEach((button) => {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    touchControls.set(control, true);
    button.setPointerCapture(event.pointerId);
  });
  const release = () => touchControls.delete(control);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && gameState === "playing" && !pongScreen.hidden) {
    gameState = "paused";
    pongScreen.classList.add("is-effects-paused");
    pauseOverlay.hidden = false;
    document.querySelector("#pong-pause-button").textContent = "CONTINUAR";
  }
});

window.MarvelArcadeHighScores = { submit: submitHighScore };
renderHighScores();
