/* Neon-game — interface and Neon Dash browser prototype */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const year = $("#current-year");
if (year) year.textContent = String(new Date().getFullYear());

/* Catalogue: live search and category filters */
const searchInput = $("#game-search");
const gameCards = $$(".game-card");
const categoryButtons = $$(".category-chip");
const emptySearch = $("#empty-search");
let activeCategory = "all";

function filterGames() {
  const query = (searchInput?.value || "").trim().toLocaleLowerCase("fr");
  let visible = 0;

  gameCards.forEach((card) => {
    const categoryList = (card.dataset.category || "").split(/\s+/);
    const searchableText = card.textContent.toLocaleLowerCase("fr");
    const matchesQuery = !query || searchableText.includes(query);
    const matchesCategory = activeCategory === "all" || categoryList.includes(activeCategory);
    const show = matchesQuery && matchesCategory;
    card.hidden = !show;
    if (show) visible += 1;
  });

  if (emptySearch) emptySearch.hidden = visible !== 0;
}
searchInput?.addEventListener("input", filterGames);
categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category || "all";
    categoryButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    filterGames();
  });
});

/* Main navigation and game view */
const gameScreen = $("#geometry-screen");
const mainContent = $("#main-content");
const siteHeader = $(".site-header");
const siteFooter = $(".site-footer");
const openGameButton = $("#open-geometry-dash");
let gameIsOpen = false;

function showGame() {
  if (!gameScreen) return;
  gameIsOpen = true;
  gameScreen.hidden = false;
  if (mainContent) mainContent.hidden = true;
  if (siteHeader) siteHeader.hidden = true;
  if (siteFooter) siteFooter.hidden = true;
  window.scrollTo({ top: 0, behavior: "instant" });
  drawScene();
  $("#start-game")?.focus({ preventScroll: true });
}

function showCatalogue() {
  gameIsOpen = false;
  if (gameScreen) gameScreen.hidden = true;
  if (mainContent) mainContent.hidden = false;
  if (siteHeader) siteHeader.hidden = false;
  if (siteFooter) siteFooter.hidden = false;
  stopGameLoop();
  hideOverlays();
  state = "ready";
  window.location.hash = "games";
  window.scrollTo({ top: $("#games")?.offsetTop || 0, behavior: "smooth" });
}

openGameButton?.addEventListener("click", showGame);
$("#back-home")?.addEventListener("click", showCatalogue);
$("#gameover-home")?.addEventListener("click", showCatalogue);
$("#victory-home")?.addEventListener("click", showCatalogue);
$$('.main-nav .nav-link').forEach((link) => {
  link.addEventListener("click", () => {
    $$('.main-nav .nav-link').forEach((item) => item.classList.toggle("is-active", item === link));
  });
});

/* Small optional sound effects, generated locally with Web Audio */
let soundEnabled = true;
let audioContext = null;
let musicSource = null;
let musicGain = null;
let musicBuffer = null;
const soundToggle = $("#sound-toggle");

function createMusicBuffer() {
  if (!audioContext || musicBuffer) return musicBuffer;
  const sampleRate = audioContext.sampleRate;
  const duration = 8;
  musicBuffer = audioContext.createBuffer(1, sampleRate * duration, sampleRate);
  const data = musicBuffer.getChannelData(0);
  const notes = [110, 110, 164.81, 146.83, 110, 110, 196, 164.81, 130.81, 130.81, 196, 174.61, 130.81, 146.83, 164.81, 196];
  const beat = 0.5;
  for (let i = 0; i < notes.length; i++) {
    const start = Math.floor(i * beat * sampleRate);
    const length = Math.floor(beat * sampleRate);
    for (let n = 0; n < length && start + n < data.length; n++) {
      const t = n / sampleRate;
      const envelope = Math.min(1, t * 35) * Math.max(0, 1 - t / beat);
      const fundamental = Math.sin(2 * Math.PI * notes[i] * t);
      const overtone = Math.sin(2 * Math.PI * notes[i] * 2 * t) * 0.28;
      data[start + n] += (fundamental + overtone) * envelope * 0.18;
    }
  }
  return musicBuffer;
}
function startMusic() {
  if (!soundEnabled || musicSource) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    const source = audioContext.createBufferSource();
    musicGain = audioContext.createGain();
    source.buffer = createMusicBuffer();
    source.loop = true;
    musicGain.gain.value = 0.22;
    source.connect(musicGain);
    musicGain.connect(audioContext.destination);
    source.start();
    musicSource = source;
  } catch { /* Audio remains optional. */ }
}
function stopMusic() {
  if (!musicSource) return;
  try { musicSource.stop(); } catch { /* Already stopped. */ }
  musicSource.disconnect();
  musicSource = null;
}

function playTone(frequency = 520, duration = 0.07, type = "sine") {
  if (!soundEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(0.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch {
    // Audio is optional; gameplay must remain available if it is blocked.
  }
}

function updateSoundButton() {
  if (!soundToggle) return;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.setAttribute("aria-label", soundEnabled ? "Couper le son" : "Activer le son");
  soundToggle.title = soundEnabled ? "Son activé" : "Son coupé";
  const symbol = soundToggle.querySelector("span");
  if (symbol) symbol.textContent = soundEnabled ? "♫" : "♪";
}
soundToggle?.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  if (soundEnabled) { playTone(660, 0.09); if (state === "playing") startMusic(); }
  else stopMusic();
});
updateSoundButton();

/* Neon Dash canvas prototype */
const canvas = $("#game-canvas");
const ctx = canvas?.getContext("2d");
const WIDTH = 960;
const HEIGHT = 540;
const GROUND_Y = 430;
const PLAYER_SIZE = 38;
const LEVEL_LENGTH = 6200;
const CHECKPOINTS = [1400, 2400, 3600, 4800];
const GRAVITY = 2200;
const JUMP_FORCE = -760;
const NORMAL_SPEED = 360;
const PRACTICE_SPEED = 300;

// Load the compiled Rust/WebAssembly engine produced by the Pages workflow.
let wasmEngine = null;
let wasmLoadPromise = (async () => {
  try {
    const wasmModule = await import("../../pkg/neon_game.js");
    await wasmModule.default();
    wasmEngine = new wasmModule.NeonEngine();
    wasmEngine.set_practice_mode(practiceMode);
    drawScene();
  } catch (error) {
    // Keep the JavaScript simulation available when Wasm has not been built yet.
    console.warn("Neon Dash: moteur WebAssembly indisponible, simulation JS utilisée.", error);
  }
})();

// Obstacles are simple placeholders for the dedicated level-design phase.
const obstacles = [
  { x: 650, w: 42, h: 48 }, { x: 980, w: 42, h: 48 },
  { x: 1190, w: 42, h: 48 }, { x: 1235, w: 42, h: 48 },
  { x: 1580, w: 42, h: 48 }, { x: 1900, w: 42, h: 48 },
  { x: 1945, w: 42, h: 48 }, { x: 1990, w: 42, h: 48 },
  { x: 2380, w: 42, h: 48 }, { x: 2730, w: 42, h: 48 },
  { x: 2775, w: 42, h: 48 }, { x: 3150, w: 42, h: 48 },
  { x: 3510, w: 42, h: 48 }, { x: 3555, w: 42, h: 48 },
  { x: 3900, w: 42, h: 48 }, { x: 4250, w: 42, h: 48 },
  { x: 4295, w: 42, h: 48 }, { x: 4650, w: 42, h: 48 },
  { x: 5010, w: 42, h: 48 }, { x: 5055, w: 42, h: 48 },
  { x: 5440, w: 42, h: 48 }, { x: 5800, w: 42, h: 48 }
];
const blocks = [{x:850,w:44,h:58},{x:3300,w:48,h:66},{x:4880,w:48,h:58}];
const orbs = [{x:1450,y:300},{x:3000,y:285},{x:4600,y:300}];
const pads = [2200,4000,5300];
let usedOrbs = new Set();
let usedPads = new Set();
let shipMode = false;
let shipThrust = false;

let state = "ready"; // ready, playing, paused, gameover, victory
let animationFrame = 0;
let previousTime = 0;
let elapsed = 0;
let worldPosition = 0;
let playerY = GROUND_Y - PLAYER_SIZE;
let playerVelocity = 0;
let onGround = true;
let attempts = 1;
let practiceMode = false;
let bestScore = 0;
let checkpoint = 0;
let runStartedAt = 0;
let runDeaths = 0;
const ACHIEVEMENTS = [
  { id: "first-win", icon: "✦", title: "Premier succès", description: "Termine le niveau Neon Rush." },
  { id: "clean-run", icon: "◇", title: "Sans faute", description: "Gagne une partie sans mourir." },
  { id: "halfway", icon: "◈", title: "À mi-chemin", description: "Atteins 50 % du niveau." },
  { id: "century", icon: "★", title: "100 %", description: "Termine le niveau à 100 %." }
];
const STATS_KEY = "neonDashStatsV1";
const defaultStats = {
  bestProgress: 0, bestNormal: 0, bestPractice: 0,
  totalAttempts: 0, totalDeaths: 0, completions: 0,
  perfectRuns: 0, totalPlaySeconds: 0, achievements: []
};
let playerStats = { ...defaultStats };

function loadPlayerStats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
    playerStats = {
      ...defaultStats,
      ...saved,
      achievements: Array.isArray(saved.achievements) ? saved.achievements : []
    };
  } catch {
    playerStats = { ...defaultStats };
  }
  let legacyBest = 0;
  try { legacyBest = Number(localStorage.getItem("neonDashBest") || 0); } catch { /* Ignore unavailable storage. */ }
  playerStats.bestProgress = Math.max(Number(playerStats.bestProgress) || 0, Number.isFinite(legacyBest) ? legacyBest : 0);
  bestScore = Math.max(0, Math.min(100, playerStats.bestProgress));
}
function savePlayerStats() {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(playerStats));
    localStorage.setItem("neonDashBest", String(bestScore));
  } catch { /* Local storage may be disabled or full. */ }
}
function renderAchievements() {
  const list = $("#achievement-list");
  const progress = $("#achievement-progress");
  if (!list) return;
  const unlocked = new Set(playerStats.achievements);
  list.innerHTML = ACHIEVEMENTS.map((item) => {
    const earned = unlocked.has(item.id);
    return `<article class="achievement-item ${earned ? "is-unlocked" : "is-locked"}">
      <span class="achievement-icon" aria-hidden="true">${item.icon}</span>
      <span class="achievement-copy"><strong>${item.title}</strong><small>${item.description}</small></span>
      <span class="achievement-state">${earned ? "OBTENU" : "VERROUILLÉ"}</span>
    </article>`;
  }).join("");
  if (progress) progress.textContent = unlocked.size + " / " + ACHIEVEMENTS.length;
}
function showAchievementToast(item) {
  const toast = $("#achievement-toast");
  if (!toast) return;
  toast.textContent = "Badge débloqué : " + item.title;
  toast.hidden = false;
  toast.classList.remove("is-visible");
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  clearTimeout(showAchievementToast.timer);
  showAchievementToast.timer = setTimeout(() => {
    toast.classList.remove("is-visible");
    setTimeout(() => { toast.hidden = true; }, 220);
  }, 3200);
}
function unlockAchievement(id) {
  if (playerStats.achievements.includes(id)) return;
  const achievement = ACHIEVEMENTS.find((item) => item.id === id);
  if (!achievement) return;
  playerStats.achievements.push(id);
  savePlayerStats();
  renderAchievements();
  updateHud();
  showAchievementToast(achievement);
}
loadPlayerStats();

const bestScoreLabel = $("#best-score");
const progressValue = $("#progress-value");
const progressFill = $("#progress-fill");
const progressBar = $("#progress-bar");
const attemptValue = $("#attempt-value");
const modeLabel = $("#mode-label");
const finalProgress = $("#final-progress");
const checkpointValue = $("#checkpoint-value");
const winsValue = $("#wins-value");
const deathsValue = $("#deaths-value");
const attemptsTotalValue = $("#attempts-total-value");
const achievementValue = $("#achievement-value");

function currentProgress() {
  return Math.min(100, Math.floor((worldPosition / LEVEL_LENGTH) * 100));
}
function updateHud() {
  const progress = currentProgress();
  if (progressValue) progressValue.textContent = progress + "%";
  if (progressFill) progressFill.style.width = progress + "%";
  if (progressBar) progressBar.setAttribute("aria-valuenow", String(progress));
  if (attemptValue) attemptValue.textContent = String(attempts);
  if (bestScoreLabel) bestScoreLabel.textContent = bestScore + "%";
  if (modeLabel) modeLabel.textContent = practiceMode ? "Pratique" : "Normal";
  if (finalProgress) finalProgress.textContent = progress + "%";
  if (checkpointValue) checkpointValue.textContent = checkpoint > 0 ? Math.round((checkpoint / LEVEL_LENGTH) * 100) + "%" : "Départ";
  if (winsValue) winsValue.textContent = String(playerStats.completions);
  if (deathsValue) deathsValue.textContent = String(playerStats.totalDeaths);
  if (attemptsTotalValue) attemptsTotalValue.textContent = String(playerStats.totalAttempts);
  if (achievementValue) achievementValue.textContent = playerStats.achievements.length + " / " + ACHIEVEMENTS.length;
  renderAchievements();
}
function hideOverlays() {
  ["start-overlay", "pause-overlay", "gameover-overlay", "victory-overlay"].forEach((id) => {
    const overlay = $("#" + id);
    if (overlay) overlay.hidden = true;
  });
}
function showOverlay(id) {
  hideOverlays();
  const overlay = $("#" + id);
  if (overlay) overlay.hidden = false;
}
function resetRun(fromCheckpoint = false) {
  if (wasmEngine) {
    if (fromCheckpoint && practiceMode) wasmEngine.restart_from_checkpoint();
    else wasmEngine.reset();
    wasmEngine.set_practice_mode(practiceMode);
    worldPosition = wasmEngine.world_position();
    checkpoint = wasmEngine.checkpoint_position();
  } else {
    worldPosition = fromCheckpoint && practiceMode ? checkpoint : 0;
  }
  usedOrbs.clear(); usedPads.clear();
  playerY = GROUND_Y - PLAYER_SIZE;
  playerVelocity = 0;
  onGround = true;
  elapsed = 0;
  previousTime = 0;
  updateHud();
  drawScene();
}
async async function startGame() {
  if (!gameIsOpen) showGame();
  if (wasmLoadPromise) await wasmLoadPromise;
  attempts = 1;
  runDeaths = 0;
  runStartedAt = Date.now();
  playerStats.totalAttempts += 1;
  checkpoint = 0;
  savePlayerStats();
  resetRun();
  state = "playing";
  hideOverlays();
  stopGameLoop();
  animationFrame = requestAnimationFrame(gameLoop);
  playTone(440, 0.12); startMusic();
}
function stopGameLoop() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  previousTime = 0;
}
function pauseGame() {
  if (state !== "playing") return;
  state = "paused";
  stopMusic();
  stopGameLoop();
  showOverlay("pause-overlay");
}
function resumeGame() {
  if (state !== "paused") return;
  state = "playing";
  hideOverlays();
  startMusic();
  previousTime = 0;
  animationFrame = requestAnimationFrame(gameLoop);
}
function finishGame(won) {
  stopGameLoop();
  state = won ? "victory" : "gameover";
  stopMusic();
  const progress = currentProgress();
  const elapsedSeconds = runStartedAt ? Math.max(0, Math.round((Date.now() - runStartedAt) / 1000)) : 0;
  playerStats.totalPlaySeconds += elapsedSeconds;
  playerStats.bestProgress = Math.max(playerStats.bestProgress, progress);
  if (practiceMode) playerStats.bestPractice = Math.max(playerStats.bestPractice, progress);
  else playerStats.bestNormal = Math.max(playerStats.bestNormal, progress);
  if (won) {
    playerStats.completions += 1;
    unlockAchievement("first-win");
    if (runDeaths === 0) {
      playerStats.perfectRuns += 1;
      unlockAchievement("clean-run");
    }
    if (progress >= 100) unlockAchievement("century");
  } else {
    playerStats.totalDeaths += 1;
    runDeaths += 1;
  }
  if (progress >= 50) unlockAchievement("halfway");
  bestScore = Math.max(bestScore, playerStats.bestProgress);
  savePlayerStats();
  updateHud();
  showOverlay(won ? "victory-overlay" : "gameover-overlay");
  playTone(won ? 880 : 150, won ? 0.24 : 0.18, won ? "sine" : "sawtooth");
}
function jump() {
  if (state !== "playing" || shipMode) return;
  if (wasmEngine) {
    if (!wasmEngine.jump()) return;
    playTone(wasmEngine.last_event() === 1 ? 820 : 560, 0.08, "square");
  } else {
    const cx=worldPosition+PLAYER_SIZE/2, cy=playerY+PLAYER_SIZE/2;
    const i=orbs.findIndex((o,n)=>!usedOrbs.has(n)&&Math.hypot(cx-o.x,cy-o.y)<=72);
    if(i>=0){usedOrbs.add(i);playerVelocity=-900;onGround=false;playTone(820,0.1);return;}
    if(!onGround)return;playerVelocity=JUMP_FORCE;onGround=false;
    playTone(560,0.055,"square");
  }
}
function togglePractice() {
  practiceMode = !practiceMode;
  const button = $("#practice-toggle");
  if (button) button.textContent = "Mode pratique : " + (practiceMode ? "activé" : "désactivé");
  updateHud();
  if (wasmEngine) {
    wasmEngine.set_practice_mode(practiceMode);
    checkpoint = wasmEngine.checkpoint_position();
  } else if (practiceMode) {
    checkpoint = Math.max(checkpoint, worldPosition);
  } else {
    checkpoint = 0;
  }
}

function drawScene() {
  if (!ctx || !canvas) return;
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#101a35");
  gradient.addColorStop(1, "#080d1b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Distant neon grid and stars.
  ctx.strokeStyle = "rgba(69,243,255,0.10)";
  ctx.lineWidth = 1;
  const gridOffset = (worldPosition * 0.22) % 60;
  for (let x = -gridOffset; x < WIDTH; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GROUND_Y); ctx.stroke();
  }
  for (let y = 40; y < GROUND_Y; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
  }
  for (let i = 0; i < 32; i++) {
    const sx = (i * 173 - worldPosition * 0.12) % WIDTH;
    const sy = 25 + ((i * 67) % 300);
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,85,200,.65)" : "rgba(69,243,255,.55)";
    ctx.fillRect((sx + WIDTH) % WIDTH, sy, 2, 2);
  }

  // Floor.
  ctx.fillStyle = "#101c32";
  ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
  ctx.strokeStyle = "#45f3ff";
  ctx.shadowColor = "#45f3ff";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(WIDTH, GROUND_Y); ctx.stroke();
  ctx.shadowBlur = 0;

  // Fixed checkpoint markers: dim until unlocked, bright after activation.
  CHECKPOINTS.forEach((point, index) => {
    const x = point - worldPosition + 150;
    if (x < -35 || x > WIDTH + 35) return;
    const unlocked = checkpoint >= point;
    ctx.save();
    ctx.globalAlpha = unlocked ? 1 : 0.48;
    ctx.strokeStyle = unlocked ? "#64f7a4" : "#8a9ab8";
    ctx.fillStyle = unlocked ? "#64f7a4" : "#8a9ab8";
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = unlocked ? 18 : 5;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 4); ctx.lineTo(x, GROUND_Y - 66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 65); ctx.lineTo(x + 24, GROUND_Y - 55); ctx.lineTo(x, GROUND_Y - 45); ctx.closePath(); ctx.fill();
    ctx.font = "10px monospace"; ctx.textAlign = "center";
    ctx.fillText("CP " + (index + 1), x, GROUND_Y - 76);
    ctx.restore();
  });

  // Obstacles.
  obstacles.forEach((obstacle) => {
    const screenX = obstacle.x - worldPosition + 150;
    if (screenX < -60 || screenX > WIDTH + 60) return;
    ctx.save();
    ctx.shadowColor = "#ff55c8";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#ff55c8";
    ctx.beginPath();
    ctx.moveTo(screenX, GROUND_Y);
    ctx.lineTo(screenX + obstacle.w / 2, GROUND_Y - obstacle.h);
    ctx.lineTo(screenX + obstacle.w, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffd1f2";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });

  // Blocks, interactive orbs and automatic jump pads.
  blocks.forEach(o=>{const x=o.x-worldPosition+150;if(x < -60||x>WIDTH+60)return;ctx.save();ctx.shadowColor="#a56bff";ctx.shadowBlur=15;ctx.fillStyle="#7957d5";ctx.fillRect(x,GROUND_Y-o.h,o.w,o.h);ctx.strokeStyle="#e3d6ff";ctx.strokeRect(x,GROUND_Y-o.h,o.w,o.h);ctx.restore();});
  orbs.forEach((o,i)=>{const x=o.x-worldPosition+150;if(x < -40||x>WIDTH+40)return;ctx.save();ctx.globalAlpha=usedOrbs.has(i)?0.25:1;ctx.shadowColor="#ffe66d";ctx.shadowBlur=18;ctx.fillStyle="rgba(255,230,109,.18)";ctx.strokeStyle="#ffe66d";ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,o.y,13,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();});
  pads.forEach((p,i)=>{const x=p-worldPosition+150;if(x < -50||x>WIDTH+50)return;ctx.save();ctx.globalAlpha=usedPads.has(i)?0.3:1;ctx.shadowColor="#64f7a4";ctx.shadowBlur=16;ctx.fillStyle="#64f7a4";ctx.beginPath();ctx.moveTo(x,GROUND_Y);ctx.lineTo(x+22,GROUND_Y-15);ctx.lineTo(x+44,GROUND_Y);ctx.closePath();ctx.fill();ctx.restore();});

  // Switch between the cube and the ship in flight sections.
  if (shipMode) {
    const sx = 150, sy = playerY + PLAYER_SIZE / 2;
    ctx.save(); ctx.translate(sx, sy);
    ctx.rotate(Math.max(-0.55, Math.min(0.55, playerVelocity / 900)));
    ctx.shadowColor = "#64f7ff"; ctx.shadowBlur = 22;
    ctx.fillStyle = "#64f7ff"; ctx.beginPath();
    ctx.moveTo(25, 0); ctx.lineTo(-18, -15); ctx.lineTo(-10, 0); ctx.lineTo(-18, 15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#eaffff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ff8be0"; ctx.fillRect(-8, -5, 10, 10);
    if (shipThrust) { ctx.fillStyle = "#ffb45c"; ctx.beginPath(); ctx.moveTo(-17,-6); ctx.lineTo(-32,0); ctx.lineTo(-17,6); ctx.fill(); }
    ctx.restore();
  } else {
  // Player cube.
  const px = 150;
  const py = playerY;
  ctx.save();
  ctx.translate(px + PLAYER_SIZE / 2, py + PLAYER_SIZE / 2);
  if (state === "playing") ctx.rotate(Math.min(Math.PI / 2, Math.max(-Math.PI / 2, -playerVelocity / 1500)));
  ctx.shadowColor = "#45f3ff";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#45f3ff";
  ctx.fillRect(-PLAYER_SIZE / 2, -PLAYER_SIZE / 2, PLAYER_SIZE, PLAYER_SIZE);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#e8ffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(-PLAYER_SIZE / 2 + 5, -PLAYER_SIZE / 2 + 5, PLAYER_SIZE - 10, PLAYER_SIZE - 10);
  ctx.fillStyle = "#10233a";
  ctx.fillRect(-9, -6, 5, 5);
  ctx.fillRect(5, -6, 5, 5);
  ctx.restore();
  }

  if (state === "ready") {
    ctx.fillStyle = "rgba(69,243,255,.7)";
    ctx.font = "14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("APPUIE SUR JOUER POUR COMMENCER", WIDTH / 2, 70);
  }
}

function gameLoop(timestamp) {
  if (state !== "playing") return;
  if (!previousTime) previousTime = timestamp;
  const delta = Math.min((timestamp - previousTime) / 1000, 0.033);
  previousTime = timestamp;
  elapsed += delta;
  let engineStatus = 0;
  if (wasmEngine) {
    // Rust owns player physics, ship flight, obstacle collision and level completion.
    engineStatus = wasmEngine.update(delta);
    worldPosition = wasmEngine.world_position();
    playerY = wasmEngine.player_y();
    playerVelocity = wasmEngine.player_velocity();
    onGround = wasmEngine.on_ground();
    shipMode = wasmEngine.is_ship_mode();
    checkpoint = wasmEngine.checkpoint_position();
  } else {
    // Temporary fallback for previews where the Wasm artifact is not present.
    const speed = practiceMode ? PRACTICE_SPEED : NORMAL_SPEED;
    worldPosition += speed * delta;
    shipMode = (worldPosition >= 2500 && worldPosition < 3150) || (worldPosition >= 4300 && worldPosition < 4650);
    if (shipMode) {
      onGround = false;
      playerVelocity += 1450 * delta;
      if (shipThrust) playerVelocity -= 3100 * delta;
      playerVelocity = Math.max(-620, Math.min(620, playerVelocity));
      playerY += playerVelocity * delta;
      if (playerY < 18) { playerY = 18; playerVelocity = 0; }
      if (playerY > GROUND_Y - PLAYER_SIZE) { playerY = GROUND_Y - PLAYER_SIZE; playerVelocity = 0; }
    } else if (!onGround) {
      playerVelocity += GRAVITY * delta;
      playerY += playerVelocity * delta;
      if (playerY >= GROUND_Y - PLAYER_SIZE) {
        playerY = GROUND_Y - PLAYER_SIZE;
        playerVelocity = 0;
        onGround = true;
      }
    }
    if (practiceMode) {
      for (const point of CHECKPOINTS) if (worldPosition >= point && checkpoint < point) checkpoint = point;
    }
    const playerWorldX = worldPosition;
    const playerLeft = playerWorldX + 5;
    const playerRight = playerWorldX + PLAYER_SIZE - 5;
    const playerBottom = playerY + PLAYER_SIZE - 3;
    const collision = obstacles.some((obstacle) => {
      const overlapsX = playerRight > obstacle.x + 5 && playerLeft < obstacle.x + obstacle.w - 5;
      const overlapsY = playerBottom > GROUND_Y - obstacle.h + 8;
      return overlapsX && overlapsY;
    });
    const blockCollision = blocks.some(o=>playerRight>o.x&&playerLeft<o.x+o.w&&playerBottom>GROUND_Y-o.h+4);
    if(!blockCollision) pads.forEach((x,i)=>{if(!usedPads.has(i)&&onGround&&playerRight>x&&playerLeft<x+44){usedPads.add(i);playerVelocity=-1050;onGround=false;}});
    if (collision || blockCollision) {
      if (practiceMode) {
        worldPosition = checkpoint;
        playerY = GROUND_Y - PLAYER_SIZE; playerVelocity = 0; onGround = true;
        usedOrbs.clear(); usedPads.clear();
        shipThrust = false; shipMode = false;
        attempts += 1;
        runDeaths += 1;
        playerStats.totalDeaths += 1;
        playerStats.totalAttempts += 1;
        savePlayerStats();
        updateHud();
      } else {
        engineStatus = 1;
      }
    } else if (worldPosition >= LEVEL_LENGTH) {
      worldPosition = LEVEL_LENGTH;
      engineStatus = 2;
    }

  }

  if (engineStatus === 1) { finishGame(false); return; }
  if (engineStatus === 2) { finishGame(true); return; }
  if (engineStatus === 3) {
    attempts += 1; runDeaths += 1;
    playerStats.totalDeaths += 1; playerStats.totalAttempts += 1;
    checkpoint = wasmEngine.checkpoint_position();
    savePlayerStats(); updateHud();
  }
  updateHud();
  drawScene();
  animationFrame = requestAnimationFrame(gameLoop);
}

$("#start-game")?.addEventListener("click", startGame);
function retryFromStart() {
  attempts += 1; runDeaths = 0; runStartedAt = Date.now();
  playerStats.totalAttempts += 1; savePlayerStats();
  resetRun(); state = "playing"; hideOverlays(); animationFrame = requestAnimationFrame(gameLoop);
}
$("#retry-game")?.addEventListener("click", retryFromStart);
$("#resume-game")?.addEventListener("click", resumeGame);
$("#pause-button")?.addEventListener("click", pauseGame);
$("#restart-paused")?.addEventListener("click", retryFromStart);
$("#play-again")?.addEventListener("click", retryFromStart);
$("#practice-toggle")?.addEventListener("click", togglePractice);
$("#mobile-jump")?.addEventListener("pointerdown", (event) => {
  if (state !== "playing") return;
  event.preventDefault();
  if (shipMode) { shipThrust = true; if (wasmEngine) wasmEngine.set_ship_thrust(true); }
  else jump();
});
$("#mobile-jump")?.addEventListener("pointerup", () => { shipThrust = false; if (wasmEngine) wasmEngine.set_ship_thrust(false); });
$("#mobile-jump")?.addEventListener("pointercancel", () => { shipThrust = false; if (wasmEngine) wasmEngine.set_ship_thrust(false); });
canvas?.addEventListener("pointerdown", (event) => {
  if (state !== "playing") return;
  event.preventDefault();
  if (shipMode) { shipThrust = true; if (wasmEngine) wasmEngine.set_ship_thrust(true); }
  else jump();
});
window.addEventListener("pointerup", () => { shipThrust = false; if (wasmEngine) wasmEngine.set_ship_thrust(false); });
window.addEventListener("pointercancel", () => { shipThrust = false; if (wasmEngine) wasmEngine.set_ship_thrust(false); });
window.addEventListener("keydown", (event) => {
  if (!gameIsOpen) return;
  if (["Space", "ArrowUp", "KeyW"].includes(event.code)) {
    if (state === "playing") { event.preventDefault(); if (shipMode) { shipThrust = true; if (wasmEngine) wasmEngine.set_ship_thrust(true); } else jump(); }
    else if (state === "ready") { event.preventDefault(); startGame(); }
  }
  if (event.code === "Escape" && state === "playing") pauseGame();
  else if (event.code === "Escape" && state === "paused") resumeGame();
});
window.addEventListener("keyup", (event) => {
  if (["Space", "ArrowUp", "KeyW"].includes(event.code)) {
    shipThrust = false;
    if (wasmEngine) wasmEngine.set_ship_thrust(false);
  }
});
$("#fullscreen-button")?.addEventListener("click", async () => {
  const stage = $("#game-stage");
  try {
    if (!document.fullscreenElement) await (stage || gameScreen)?.requestFullscreen?.();
    else await document.exitFullscreen();
  } catch {
    // Fullscreen is not supported in every embedded browser.
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "playing") pauseGame();
});

// Initialize the canvas and HUD without starting a game.
updateHud();
drawScene();
