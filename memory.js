const memoryScreen = document.querySelector("#memory-screen");
const memoryGrid = document.querySelector("#memory-grid");
const memoryMenu = document.querySelector("#memory-menu");
const memoryGame = document.querySelector("#memory-game");
const memoryPause = document.querySelector("#memory-pause");
const memoryVictory = document.querySelector("#memory-victory");
const memoryTimeElement = document.querySelector("#memory-time");
const memoryMovesElement = document.querySelector("#memory-moves");
const memoryPairsElement = document.querySelector("#memory-pairs");
const memoryProgress = document.querySelector(".memory-progress");
const memoryProgressFill = document.querySelector("#memory-progress-fill");
const memoryRecordsKey = "marvelArcadeMemoryRecords";
const memoryDifficulties = {
  easy: { pairs: 6, columns: 3 },
  medium: { pairs: 10, columns: 4 },
  hard: { pairs: 15, columns: 5 }
};
const memoryCharacters = [
  {
    id: "solaris", name: "SOLARIS", accent: "#ffd66b", secondary: "#fff2bc", suit: "#f5f4ed",
    crest: `<path d="M69 50 61 28l20 14 9-27 9 27 21-14-9 27" fill="#ffd66b" stroke="#fff2bc" stroke-width="4" stroke-linejoin="round"/>`,
    mask: `<path d="m66 65 24-9 24 9-8 13H74z" fill="#d9a93e"/>`,
    emblem: `<circle cx="90" cy="139" r="13" fill="#fff3ba" stroke="#e1ae3b" stroke-width="5"/><path d="m90 120 4 14 13 5-13 5-4 14-4-14-13-5 13-5z" fill="#ffe27a"/>`
  },
  {
    id: "tempest", name: "TEMPEST", accent: "#76dfff", secondary: "#d8f6ff", suit: "#263c62",
    crest: `<path d="M61 59q-8-28 17-34l-7-15q27 7 28 24 16-11 20-5l-11 24" fill="#bcefff" stroke="#76dfff" stroke-width="4" stroke-linejoin="round"/>`,
    mask: `<path d="m66 65 24-8 24 8-7 12H73z" fill="#76dfff"/>`,
    emblem: `<path d="m92 117-15 24h13l-4 19 22-29H94l7-14z" fill="#bff5ff" stroke="#76dfff" stroke-width="3" stroke-linejoin="round"/>`
  },
  {
    id: "titanio", name: "TITÂNIO", accent: "#9bb6cb", secondary: "#d7e4ee", suit: "#455769",
    crest: `<path d="M59 60V40l15-18h32l15 18v20l-14 9H73z" fill="#6d8496" stroke="#c6d6e0" stroke-width="4"/>`,
    mask: `<path d="M68 57h44v14l-10 8H78l-10-8z" fill="#172533"/><path d="M74 63h10v4H74zm22 0h10v4H96z" fill="#7de4ff"/>`,
    emblem: `<path d="m90 121 18 10v19l-18 10-18-10v-19z" fill="#26394b" stroke="#9bb6cb" stroke-width="5"/><path d="m90 127 11 7v12l-11 7-11-7v-12z" fill="#6ed8ff"/>`
  },
  {
    id: "nebula-zero", name: "NÉBULA ZERO", accent: "#c992ff", secondary: "#f0d9ff", suit: "#272039",
    crest: `<path d="M61 58q-5-34 29-39 34 5 29 39l-13 9H74z" fill="#33254b" stroke="#b37bf0" stroke-width="4"/><circle cx="90" cy="34" r="5" fill="#f3d9ff"/>`,
    mask: `<path d="M65 64 90 55l25 9-8 15H73z" fill="#1b1729"/><path d="m73 67 11-3-3 6H72zm23-3 11 3-1 3H99z" fill="#df9dff"/>`,
    emblem: `<circle cx="90" cy="141" r="17" fill="#171522" stroke="#bd7eff" stroke-width="4"/><path d="m90 125 4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#e2bbff"/>`
  },
  {
    id: "vortice", name: "VÓRTICE", accent: "#7be1a5", secondary: "#ceffe0", suit: "#193c36",
    crest: `<path d="M64 60 69 29l21-13 21 13 5 31-13 11H77z" fill="#203d38" stroke="#7be1a5" stroke-width="4"/><path d="M70 42q20-22 40 0" fill="none" stroke="#d3ffe1" stroke-width="3"/>`,
    mask: `<path d="m67 65 23-8 23 8-8 14H75z" fill="#102b28"/>`,
    emblem: `<path d="M90 119a20 20 0 1 0 0 40 20 20 0 1 0 0-40zm0 8a12 12 0 1 1 0 24 12 12 0 1 1 0-24z" fill="#9dffc1" fill-rule="evenodd"/><path d="m104 121 10 1-2 10" fill="none" stroke="#7be1a5" stroke-width="4"/>`
  },
  {
    id: "fenix-rubra", name: "FÊNIX RUBRA", accent: "#ff785e", secondary: "#ffd18a", suit: "#702f37",
    crest: `<path d="M66 61q-15-27 9-42l-2 19q8-30 28-33l-7 23q18-17 28-12l-15 31" fill="#ff8758" stroke="#ffd18a" stroke-width="4" stroke-linejoin="round"/>`,
    mask: `<path d="m66 65 24-8 24 8-8 14H74z" fill="#b54a43"/>`,
    emblem: `<path d="M91 117q-16 17 0 31 16-14 0-31zm0 28q-12 12 0 20 12-9 0-20z" fill="#ffd18a" stroke="#ff785e" stroke-width="3"/>`
  },
  {
    id: "sentinela-omega", name: "SENTINELA ÔMEGA", accent: "#64d9ff", secondary: "#b7f1ff", suit: "#334854",
    crest: `<path d="M63 61V35l12-13h30l12 13v26l-13 9H76z" fill="#405866" stroke="#92b4c3" stroke-width="4"/><path d="M90 17v-8m-8 9 8-8 8 8" fill="none" stroke="#64d9ff" stroke-width="3"/>`,
    mask: `<path d="M67 58h46v16l-12 8H79l-12-8z" fill="#17262f"/><path d="M72 64h12v5H72zm24 0h12v5H96z" fill="#64d9ff"/>`,
    emblem: `<path d="M90 120 108 130v20l-18 10-18-10v-20z" fill="#1e303a" stroke="#64d9ff" stroke-width="4"/><path d="M90 130v20m-10-10h20" stroke="#b7f1ff" stroke-width="4"/>`
  },
  {
    id: "sombra", name: "SOMBRA", accent: "#b48aff", secondary: "#ddc7ff", suit: "#1d1b2b",
    crest: `<path d="M59 69V43q4-30 31-31 27 1 31 31v26l-13-9H72z" fill="#242132" stroke="#7a64a7" stroke-width="4"/>`,
    mask: `<path d="M67 61 90 53l23 8-7 18H74z" fill="#12111a"/><path d="m70 66 15-4-3 7H70zm25-4 15 4h-12z" fill="#d3a5ff"/>`,
    emblem: `<path d="M90 119q22 9 20 23l-20 21-20-21q-2-14 20-23z" fill="#262031" stroke="#b48aff" stroke-width="4"/><circle cx="90" cy="140" r="7" fill="#d9adff"/>`
  },
  {
    id: "prisma", name: "PRISMA", accent: "#70e7d2", secondary: "#d3fff6", suit: "#1c4748",
    crest: `<path d="m90 14 27 27-9 27H72l-9-27z" fill="#236565" stroke="#70e7d2" stroke-width="4"/><path d="m90 18 1 47m-26-23 51 3" stroke="#d3fff6" stroke-width="2"/>`,
    mask: `<path d="m67 66 23-8 23 8-8 13H75z" fill="#18504d"/>`,
    emblem: `<path d="m90 119 19 20-19 20-19-20z" fill="#b2fff0" stroke="#70e7d2" stroke-width="4"/><path d="m90 123v32m-15-16h30" stroke="#328c7e" stroke-width="3"/>`
  },
  {
    id: "mare", name: "MARÉ", accent: "#67c9de", secondary: "#b4f4ee", suit: "#204d62",
    crest: `<path d="M63 60q-6-34 27-42 33 8 27 42l-13 12H76z" fill="#246378" stroke="#67c9de" stroke-width="4"/><path d="M67 39q12-15 23 0 12 15 23 0" fill="none" stroke="#b4f4ee" stroke-width="4"/>`,
    mask: `<path d="m67 65 23-8 23 8-8 14H75z" fill="#173c53"/>`,
    emblem: `<path d="M70 143q10-15 20 0 10 15 20 0" fill="none" stroke="#b4f4ee" stroke-width="7" stroke-linecap="round"/><path d="M73 154q8-11 17 0 9 11 17 0" fill="none" stroke="#67c9de" stroke-width="5" stroke-linecap="round"/>`
  },
  {
    id: "orbe", name: "ORBE", accent: "#ffb46d", secondary: "#ffe4b2", suit: "#5b3e31",
    crest: `<path d="M65 61V39q0-26 25-26t25 26v22l-13 10H78z" fill="#76513b" stroke="#ffb46d" stroke-width="4"/><circle cx="90" cy="30" r="8" fill="#ffe4b2"/>`,
    mask: `<path d="m67 66 23-8 23 8-8 13H75z" fill="#49352d"/>`,
    emblem: `<circle cx="90" cy="140" r="18" fill="none" stroke="#ffb46d" stroke-width="4"/><circle cx="90" cy="140" r="10" fill="none" stroke="#ffe4b2" stroke-width="3"/><circle cx="90" cy="140" r="3" fill="#ffb46d"/>`
  },
  {
    id: "circuito", name: "CIRCUITO", accent: "#8cff9c", secondary: "#d7ffda", suit: "#234535",
    crest: `<path d="M65 60V37l12-13h26l12 13v23l-13 10H78z" fill="#315744" stroke="#8cff9c" stroke-width="4"/><path d="M78 14v10m24-10v10M59 42h7m48 0h7" stroke="#d7ffda" stroke-width="4"/>`,
    mask: `<path d="M67 60h46v14l-10 9H77l-10-9z" fill="#172b21"/><path d="M72 65h12v5H72zm24 0h12v5H96z" fill="#8cff9c"/>`,
    emblem: `<path d="M76 128h10v-8h8v12h12v10H94v12h-9v-9H72v-9h9v-8" fill="none" stroke="#d7ffda" stroke-width="4"/>`
  },
  {
    id: "aurora", name: "AURORA", accent: "#f19be2", secondary: "#c8ffe8", suit: "#345252",
    crest: `<path d="M61 59q-1-30 15-39l-1 22q10-33 23-33l-1 31q10-22 22-18l-11 39" fill="#91ebd0" stroke="#f19be2" stroke-width="4" stroke-linejoin="round"/>`,
    mask: `<path d="m67 66 23-8 23 8-8 13H75z" fill="#31534b"/>`,
    emblem: `<path d="M90 119v42m-18-34 36 26m0-26-36 26" stroke="#c8ffe8" stroke-width="5" stroke-linecap="round"/><circle cx="90" cy="140" r="7" fill="#f19be2"/>`
  },
  {
    id: "ressonancia", name: "RESSONÂNCIA", accent: "#f58ad2", secondary: "#ffd7ef", suit: "#433050",
    crest: `<path d="M62 61V40q0-27 28-31 28 4 28 31v21l-14 10H76z" fill="#55345b" stroke="#f58ad2" stroke-width="4"/><path d="M72 39q18-16 36 0" fill="none" stroke="#ffd7ef" stroke-width="3"/>`,
    mask: `<path d="m67 66 23-8 23 8-8 13H75z" fill="#342541"/>`,
    emblem: `<path d="M68 141q8-17 16 0t16 0 16 0" fill="none" stroke="#ffd7ef" stroke-width="5" stroke-linecap="round"/><path d="M76 153q7-11 14 0t14 0" fill="none" stroke="#f58ad2" stroke-width="4" stroke-linecap="round"/>`
  },
  {
    id: "atlas", name: "ATLAS", accent: "#f3a874", secondary: "#dce7ee", suit: "#4b4a54",
    crest: `<path d="M60 60V40l14-17h32l14 17v20l-14 10H74z" fill="#66616a" stroke="#f3a874" stroke-width="4"/><path d="m73 35 17-8 17 8-4 8H77z" fill="#dce7ee"/>`,
    mask: `<path d="M68 61h44v13l-11 8H79l-11-8z" fill="#303038"/><path d="M73 65h12v5H73zm22 0h12v5H95z" fill="#f3a874"/>`,
    emblem: `<path d="M90 119 111 131v20l-21 10-21-10v-20z" fill="#3a3b46" stroke="#f3a874" stroke-width="4"/><path d="M90 128v25m-12-13h24" stroke="#dce7ee" stroke-width="4"/>`
  }
];

let memoryDifficulty = "easy";
let memoryState = "menu";
let memoryCards = [];
let memoryOpenCards = [];
let memoryMoves = 0;
let memoryPairsFound = 0;
let memoryElapsedMs = 0;
let memoryMismatchRemaining = 0;
let memoryLastFrame = 0;
let memoryFrameId = 0;
let memoryLastHudSecond = -1;
let memoryRecords = { easy: 0, medium: 0, hard: 0 };
let memoryStorageWarningShown = false;

function readMemoryRecords() {
  let saved;
  try {
    saved = window.localStorage.getItem(memoryRecordsKey);
  } catch (error) {
    if (!memoryStorageWarningShown) {
      showMessage("Não foi possível acessar os recordes do MARVEL MEMORY neste navegador.");
      memoryStorageWarningShown = true;
    }
    return { easy: 0, medium: 0, hard: 0 };
  }
  if (!saved) return { easy: 0, medium: 0, hard: 0 };

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    if (!memoryStorageWarningShown) {
      showMessage("Os recordes do MARVEL MEMORY estão inválidos e serão reiniciados.");
      memoryStorageWarningShown = true;
    }
    return { easy: 0, medium: 0, hard: 0 };
  }

  const records = { easy: 0, medium: 0, hard: 0 };
  let invalidRecords = !parsed || typeof parsed !== "object" || Array.isArray(parsed);
  Object.keys(records).forEach((difficulty) => {
    const value = parsed && parsed[difficulty];
    if (Number.isSafeInteger(value) && value >= 0) {
      records[difficulty] = value;
    } else if (value !== undefined) {
      invalidRecords = true;
    }
  });
  if (invalidRecords && !memoryStorageWarningShown) {
    showMessage("Alguns recordes do MARVEL MEMORY estão inválidos e serão reiniciados.");
    memoryStorageWarningShown = true;
  }
  return records;
}

function updateMemoryRecords() {
  memoryRecords = readMemoryRecords();
  renderMemoryRecords();
}

function renderMemoryRecords() {
  Object.keys(memoryRecords).forEach((difficulty) => {
    document.querySelector(`#memory-record-${difficulty}`).textContent =
      memoryRecords[difficulty].toLocaleString("pt-BR");
  });
}

function formatMemoryTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateMemoryHud() {
  memoryTimeElement.textContent = formatMemoryTime(memoryElapsedMs);
  memoryMovesElement.textContent = String(memoryMoves);
  memoryPairsElement.textContent = `${memoryPairsFound} / ${memoryDifficulties[memoryDifficulty].pairs}`;
  memoryProgress.setAttribute("aria-valuemax", String(memoryDifficulties[memoryDifficulty].pairs));
  memoryProgress.setAttribute("aria-valuenow", String(memoryPairsFound));
  memoryProgressFill.style.width =
    `${(memoryPairsFound / memoryDifficulties[memoryDifficulty].pairs) * 100}%`;
}

function setMemoryDifficulty(difficulty) {
  if (!Object.prototype.hasOwnProperty.call(memoryDifficulties, difficulty)) return;
  memoryDifficulty = difficulty;
  document.querySelectorAll("[data-memory-difficulty]").forEach((button) => {
    const selected = button.dataset.memoryDifficulty === difficulty;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function shuffleMemoryCards(cards) {
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [cards[index], cards[randomIndex]] = [cards[randomIndex], cards[index]];
  }
  return cards;
}

function renderMemoryCard(card) {
  const character = memoryCharacters.find((entry) => entry.id === card.characterId);
  const gradientId = `memory-glow-${card.id}`;
  const button = document.createElement("button");
  button.className = "memory-card";
  button.type = "button";
  button.dataset.memoryCardId = card.id;
  button.dataset.characterId = character.id;
  button.style.setProperty("--memory-accent", character.accent);
  button.setAttribute("aria-label", "Carta virada para baixo");
  button.innerHTML = `
    <span class="memory-card-inner">
      <span class="memory-card-face memory-card-back" aria-hidden="true">
        <svg viewBox="0 0 100 120" focusable="false">
          <path d="m50 18 30 18v38L50 92 20 74V36z" fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="m50 31 18 11v22L50 75 32 64V42z" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <path d="m50 39 11 11-11 20-11-20z" fill="currentColor"/>
          <circle cx="50" cy="54" r="4" fill="#111525"/>
        </svg>
      </span>
      <span class="memory-card-face memory-card-front" aria-hidden="true">
        <svg class="memory-portrait" viewBox="0 0 180 190" focusable="false">
          <defs>
            <radialGradient id="${gradientId}" cx="50%" cy="28%" r="75%">
              <stop offset="0" stop-color="${character.accent}" stop-opacity=".48"/>
              <stop offset="1" stop-color="${character.accent}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="90" cy="76" r="76" fill="url(#${gradientId})"/>
          <path d="M24 190q5-47 34-57l17-8h30l17 8q29 10 34 57z" fill="${character.suit}" stroke="${character.accent}" stroke-width="4" stroke-linejoin="round"/>
          <path d="m58 139 32 16 32-16-9 51H67z" fill="${character.secondary}" opacity=".72"/>
          <path d="M79 91h22v28q-11 12-22 0z" fill="${character.suit}" stroke="${character.accent}" stroke-width="3"/>
          <ellipse cx="90" cy="65" rx="28" ry="34" fill="${character.secondary}" stroke="${character.accent}" stroke-width="4"/>
          ${character.crest}
          ${character.mask}
          <path d="m73 84 9 3m25-3-9 3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
          ${character.emblem}
          <path d="M27 169h126" stroke="${character.accent}" stroke-width="2" opacity=".6"/>
        </svg>
        <span class="memory-card-name">${character.name}</span>
      </span>
    </span>`;
  button.addEventListener("click", () => selectMemoryCard(button));
  return button;
}

function startMemoryGame() {
  const { pairs, columns } = memoryDifficulties[memoryDifficulty];
  const selectedCharacters = memoryCharacters.slice(0, pairs);
  const deck = selectedCharacters.flatMap((character) => [
    { id: `${character.id}-a`, characterId: character.id },
    { id: `${character.id}-b`, characterId: character.id }
  ]);
  memoryCards = shuffleMemoryCards(deck);
  memoryOpenCards = [];
  memoryMoves = 0;
  memoryPairsFound = 0;
  memoryElapsedMs = 0;
  memoryMismatchRemaining = 0;
  memoryLastHudSecond = -1;
  memoryState = "playing";
  memoryMenu.hidden = true;
  memoryGame.hidden = false;
  memoryPause.hidden = true;
  memoryVictory.hidden = true;
  memoryGrid.replaceChildren(...memoryCards.map(renderMemoryCard));
  memoryGrid.style.setProperty("--memory-columns", String(columns));
  memoryGrid.setAttribute("aria-busy", "false");
  updateMemoryHud();
  document.querySelector("#memory-pause-button").textContent = "PAUSAR";
  memoryLastFrame = 0;
}

function selectMemoryCard(button) {
  if (memoryState !== "playing" || memoryMismatchRemaining > 0 ||
      button.classList.contains("is-revealed") || button.classList.contains("is-matched")) return;
  const character = memoryCharacters.find((entry) => entry.id === button.dataset.characterId);
  button.classList.add("is-revealed");
  button.setAttribute("aria-label", `${character.name}, carta revelada`);
  memoryOpenCards.push(button);
  if (memoryOpenCards.length < 2) return;

  memoryMoves += 1;
  const [first, second] = memoryOpenCards;
  if (first.dataset.characterId === second.dataset.characterId) {
    first.classList.add("is-matched");
    second.classList.add("is-matched");
    first.disabled = true;
    second.disabled = true;
    first.setAttribute("aria-label", `${character.name}, par encontrado`);
    second.setAttribute("aria-label", `${character.name}, par encontrado`);
    memoryPairsFound += 1;
    memoryOpenCards = [];
    if (memoryPairsFound === memoryDifficulties[memoryDifficulty].pairs) {
      updateMemoryHud();
      completeMemoryGame();
      return;
    }
  } else {
    memoryMismatchRemaining = 1600;
    memoryGrid.setAttribute("aria-busy", "true");
    first.classList.add("is-mismatch");
    second.classList.add("is-mismatch");
  }
  updateMemoryHud();
}

function hideMemoryMismatch() {
  memoryOpenCards.forEach((card) => {
    card.classList.remove("is-revealed", "is-mismatch");
    card.setAttribute("aria-label", "Carta virada para baixo");
  });
  memoryOpenCards = [];
  memoryMismatchRemaining = 0;
  memoryGrid.setAttribute("aria-busy", "false");
}

function calculateMemoryScore() {
  const pairs = memoryDifficulties[memoryDifficulty].pairs;
  const moveEfficiencyBonus = Math.round((pairs * 1500) / Math.max(pairs, memoryMoves));
  const extraMovePenalty = Math.max(0, memoryMoves - pairs) * 90;
  const timeBonus = Math.max(0, 1200 - Math.floor(memoryElapsedMs / 1000) * 4);
  return Math.max(0, pairs * 1000 + moveEfficiencyBonus + timeBonus - extraMovePenalty);
}

function getMemoryRating() {
  const pairs = memoryDifficulties[memoryDifficulty].pairs;
  const elapsedSeconds = Math.floor(memoryElapsedMs / 1000);
  if (memoryMoves <= pairs + 2 && elapsedSeconds <= pairs * 12) return "RANK S · MEMÓRIA EXTRAORDINÁRIA";
  if (memoryMoves <= pairs * 2) return "RANK A · EXCELENTE!";
  return "RANK B · MISSÃO CUMPRIDA!";
}

function completeMemoryGame() {
  memoryState = "won";
  const score = calculateMemoryScore();
  memoryRecords = readMemoryRecords();
  const isNewRecord = score > memoryRecords[memoryDifficulty];
  if (isNewRecord) {
    memoryRecords[memoryDifficulty] = score;
    try {
      window.localStorage.setItem(memoryRecordsKey, JSON.stringify(memoryRecords));
    } catch (error) {
      showMessage("Não foi possível salvar o novo recorde do MARVEL MEMORY neste navegador.");
    }
  }
  renderMemoryRecords();
  document.querySelector("#memory-rating").textContent = getMemoryRating();
  document.querySelector("#memory-result-time").textContent = formatMemoryTime(memoryElapsedMs);
  document.querySelector("#memory-result-moves").textContent = String(memoryMoves);
  document.querySelector("#memory-result-score").textContent = score.toLocaleString("pt-BR");
  document.querySelector("#memory-result-record").textContent =
    memoryRecords[memoryDifficulty].toLocaleString("pt-BR");
  memoryVictory.hidden = false;
  document.querySelector("#memory-again").focus();
  window.MarvelArcadeHighScores.submit("memory", score, memoryDifficulty);
}

function toggleMemoryPause() {
  if (memoryState === "playing") {
    memoryState = "paused";
    memoryPause.hidden = false;
    document.querySelector("#memory-pause-button").textContent = "CONTINUAR";
    document.querySelector("#memory-resume").focus();
  } else if (memoryState === "paused") {
    resumeMemoryGame();
  }
}

function resumeMemoryGame() {
  if (memoryState !== "paused") return;
  memoryState = "playing";
  memoryPause.hidden = true;
  document.querySelector("#memory-pause-button").textContent = "PAUSAR";
  memoryLastFrame = 0;
  document.querySelector("#memory-pause-button").focus();
}

function memoryFrame(timestamp) {
  if (memoryScreen.hidden) return;
  const delta = memoryLastFrame ? Math.min((timestamp - memoryLastFrame) / 1000, 0.1) : 0;
  memoryLastFrame = timestamp;
  if (memoryState === "playing") {
    memoryElapsedMs += delta * 1000;
    if (memoryMismatchRemaining > 0) {
      memoryMismatchRemaining -= delta * 1000;
      if (memoryMismatchRemaining <= 0) hideMemoryMismatch();
    }
    const elapsedSecond = Math.floor(memoryElapsedMs / 1000);
    if (elapsedSecond !== memoryLastHudSecond) {
      memoryLastHudSecond = elapsedSecond;
      updateMemoryHud();
    }
  }
  memoryFrameId = window.requestAnimationFrame(memoryFrame);
}

function openMemory() {
  memoryScreen.hidden = false;
  memoryScreen.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  memoryState = "menu";
  memoryMenu.hidden = false;
  memoryGame.hidden = true;
  memoryPause.hidden = true;
  memoryVictory.hidden = true;
  setMemoryDifficulty(memoryDifficulty);
  updateMemoryRecords();
  memoryLastFrame = 0;
  memoryFrameId = window.requestAnimationFrame(memoryFrame);
  document.querySelector("#memory-start").focus();
}

function closeMemory() {
  memoryScreen.hidden = true;
  memoryScreen.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  window.cancelAnimationFrame(memoryFrameId);
  memoryFrameId = 0;
  memoryState = "menu";
}

document.querySelectorAll("[data-memory-difficulty]").forEach((button) => {
  button.addEventListener("click", () => setMemoryDifficulty(button.dataset.memoryDifficulty));
});
document.querySelector("#memory-start").addEventListener("click", startMemoryGame);
document.querySelector("#memory-reset").addEventListener("click", startMemoryGame);
document.querySelector("#memory-pause-button").addEventListener("click", toggleMemoryPause);
document.querySelector("#memory-resume").addEventListener("click", resumeMemoryGame);
document.querySelector("#memory-again").addEventListener("click", startMemoryGame);
document.querySelector("#memory-back").addEventListener("click", closeMemory);
document.querySelector("#memory-victory-back").addEventListener("click", closeMemory);
document.querySelector(".memory-brand").addEventListener("click", (event) => {
  event.preventDefault();
  closeMemory();
});
window.addEventListener("marvel-arcade:open-memory", openMemory);
document.addEventListener("keydown", (event) => {
  if (memoryScreen.hidden || event.key !== "Escape") return;
  if (memoryState === "playing" || memoryState === "paused") {
    event.preventDefault();
    toggleMemoryPause();
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden || memoryScreen.hidden || memoryState !== "playing") return;
  memoryState = "paused";
  memoryPause.hidden = false;
  document.querySelector("#memory-pause-button").textContent = "CONTINUAR";
});
