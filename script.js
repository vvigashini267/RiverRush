"use strict";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("River Rush game canvas was not found.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("This browser does not support the canvas required by River Rush.");
}

const soundToggle = document.querySelector("#sound-toggle");
const startScreen = document.querySelector("#start-screen");
const startButton = document.querySelector("#start-button");
const pauseScreen = document.querySelector("#pause-screen");
const pauseToggle = document.querySelector("#pause-toggle");
const resumeButton = document.querySelector("#resume-button");
const gameOverScreen = document.querySelector("#game-over-screen");
const finalScore = document.querySelector("#final-score");
const finalLevel = document.querySelector("#final-level");
const finalTime = document.querySelector("#final-time");
const playAgainButton = document.querySelector("#play-again-button");
const victoryScreen = document.querySelector("#victory-screen");
const victoryScore = document.querySelector("#victory-score");
const victoryLevel = document.querySelector("#victory-level");
const victoryTime = document.querySelector("#victory-time");
const victoryPlayAgainButton = document.querySelector("#victory-play-again-button");
const touchControls = document.querySelector("#touch-controls");
const touchDirectionButtons = touchControls instanceof HTMLElement
  ? Array.from(touchControls.querySelectorAll("button[data-direction]"))
  : [];

if (!(soundToggle instanceof HTMLButtonElement)) {
  throw new Error("The River Rush sound control was not found.");
}
if (!(startScreen instanceof HTMLElement) || !(startButton instanceof HTMLButtonElement)) {
  throw new Error("The River Rush start screen controls were not found.");
}
if (
  !(pauseScreen instanceof HTMLElement)
  || !(pauseToggle instanceof HTMLButtonElement)
  || !(resumeButton instanceof HTMLButtonElement)
) {
  throw new Error("The River Rush pause screen controls were not found.");
}
if (
  !(gameOverScreen instanceof HTMLElement)
  || !(finalScore instanceof HTMLElement)
  || !(finalLevel instanceof HTMLElement)
  || !(finalTime instanceof HTMLElement)
  || !(playAgainButton instanceof HTMLButtonElement)
) {
  throw new Error("The River Rush game over controls were not found.");
}
if (
  !(victoryScreen instanceof HTMLElement)
  || !(victoryScore instanceof HTMLElement)
  || !(victoryLevel instanceof HTMLElement)
  || !(victoryTime instanceof HTMLElement)
  || !(victoryPlayAgainButton instanceof HTMLButtonElement)
) {
  throw new Error("The River Rush victory screen controls were not found.");
}
if (
  !(touchControls instanceof HTMLElement)
  || touchDirectionButtons.length !== 4
  || touchDirectionButtons.some(function (button) {
    return !(button instanceof HTMLButtonElement);
  })
) {
  throw new Error("The River Rush touch movement controls were not found.");
}

let canvasWidth = 0;
let canvasHeight = 0;

const player = {
  x: 0,
  y: 0,
  width: 44,
  height: 64,
  speed: 280,
  currentDrift: 0,
  isColliding: false,
  collisionSlowRemaining: 0,
  collisionFlashUntil: 0,
  isInSafeZone: false,
  safeZoneIndex: -1,
  damageRecoveryRemaining: 0
};

const pressedKeys = new Set();
const swipeKeys = new Set();
const swipeReleaseTimers = new Map();
const touchDirectionKeyMap = {
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright"
};
const swipeThreshold = 28;
const swipeStepDuration = 220;
let activeCanvasSwipe = null;
const movementKeys = new Set([
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "w",
  "a",
  "s",
  "d"
]);
let previousFrameTime = null;
let currentDirection = 1;
let currentChangedAt = null;
const currentChangeInterval = 5000;
const minimumCurrentChangeInterval = 2000;
const currentChangeIntervalDecreasePerLevel = 250;
const obstacleSpeedIncreasePerLevel = 0.04;
const maximumObstacleSpeedMultiplier = 1.5;
const currentStrengthIncreasePerLevel = 0.04;
const maximumCurrentStrengthMultiplier = 1.4;
const currentStrengthLevels = [
  { label: "WEAK", speedMultiplier: 0.35, playerDrift: 0.08 },
  { label: "MEDIUM", speedMultiplier: 1, playerDrift: 0.2 },
  { label: "STRONG", speedMultiplier: 1.8, playerDrift: 0.4 }
];
let currentStrengthIndex = 1;
let currentStrengthChangedAt = null;
let currentFlowSpeed = 0;
let currentFlowOffset = 0;
const currentStrengthChangeInterval = 4000;
let collisionWasActive = false;
let riverCrossed = false;
let currentLevel = 1;
const finalRiverLevel = 5;
let nextLevelStartsAt = null;
let levelStartMessageUntil = 0;
let lives = 3;
let score = 0;
const riverCrossingPoints = 100;
const levelTransitionDuration = 900;
const levelStartMessageDuration = 2200;
const levelThemes = [
  {
    water: ["#37b9c2", "#168eaa", "#31aeb8"],
    topGrass: ["#76c957", "#388b49"],
    bottomGrass: ["#62b84d", "#327f43"],
    sand: "#d9c27b"
  },
  {
    water: ["#55acd2", "#287da9", "#6bc1ce"],
    topGrass: ["#91c968", "#4d9252"],
    bottomGrass: ["#78bd5b", "#438449"],
    sand: "#e5cd8a"
  },
  {
    water: ["#43bd9e", "#167f84", "#38ae9a"],
    topGrass: ["#8cc968", "#438b5a"],
    bottomGrass: ["#72bd65", "#397e55"],
    sand: "#d9b979"
  }
];
let elapsedGameSeconds = 0;
let gameTimerStartedAt = null;
let gameTimerRunning = false;
let gameStarted = false;
let gamePaused = false;
let gameOver = false;
let gameWon = false;
let pauseStartedAt = null;
let totalPausedDuration = 0;
const damageRecoveryDuration = 1.5;
const obstacles = [];
const powerUpDefinitions = {
  shield: { label: "SHIELD", duration: 18, color: "#43d7f2" },
  speedBoost: { label: "SPEED BOOST", duration: 8, color: "#ffc64d" },
  currentProtection: { label: "CURRENT PROTECTION", duration: 10, color: "#c28bff" }
};
const activePowerUps = {
  shield: 0,
  speedBoost: 0,
  currentProtection: 0
};
const powerUps = [];
const maximumPowerUpsOnScreen = 2;
const powerUpLifetime = 18;
const powerUpSpawnDelayMinimum = 6500;
const powerUpSpawnDelayMaximum = 10500;
let nextPowerUpSpawnAt = null;
let powerUpMessage = "";
let powerUpMessageUntil = 0;
let soundEnabled = true;
let audioUnavailable = false;
let audioContext = null;
let masterGain = null;
let waterGain = null;
let ambienceGain = null;
let ambientAudioPlaying = false;
const safeZones = [
  { x: 0.34, y: 0.32, width: 170, height: 80 },
  { x: 0.66, y: 0.68, width: 170, height: 80 }
];

function getObstacleHalfExtents(obstacle, scale) {
  const cosine = Math.abs(Math.cos(obstacle.rotation));
  const sine = Math.abs(Math.sin(obstacle.rotation));
  return {
    width: (obstacle.width * cosine + obstacle.height * sine) * scale / 2,
    height: (obstacle.width * sine + obstacle.height * cosine) * scale / 2
  };
}

function randomBetween(minimum, maximum) {
  return minimum + Math.random() * (maximum - minimum);
}

function updateSoundControl() {
  soundToggle.textContent = audioUnavailable
    ? "Sound unavailable"
    : `Sound: ${soundEnabled ? "ON" : "OFF"}`;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled && !audioUnavailable));
  soundToggle.disabled = audioUnavailable;
}

function updateAmbientAudio() {
  if (!audioContext || !waterGain || !ambienceGain) {
    return;
  }

  const shouldPlay = gameTimerRunning && lives > 0 && !gamePaused;
  if (shouldPlay === ambientAudioPlaying) {
    return;
  }

  ambientAudioPlaying = shouldPlay;
  const now = audioContext.currentTime;
  waterGain.gain.setTargetAtTime(shouldPlay ? 0.18 : 0, now, 0.5);
  ambienceGain.gain.setTargetAtTime(shouldPlay ? 1 : 0, now, 0.8);
}

function initializeAudio() {
  if (audioContext) {
    return;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    audioUnavailable = true;
    updateSoundControl();
    return;
  }

  audioContext = new AudioContextConstructor();
  masterGain = audioContext.createGain();
  masterGain.gain.value = soundEnabled ? 0.65 : 0;
  masterGain.connect(audioContext.destination);

  const noiseBuffer = audioContext.createBuffer(
    1,
    audioContext.sampleRate * 2,
    audioContext.sampleRate
  );
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = Math.random() * 2 - 1;
  }

  const waterSource = audioContext.createBufferSource();
  waterSource.buffer = noiseBuffer;
  waterSource.loop = true;
  const waterHighPass = audioContext.createBiquadFilter();
  waterHighPass.type = "highpass";
  waterHighPass.frequency.value = 100;
  const waterLowPass = audioContext.createBiquadFilter();
  waterLowPass.type = "lowpass";
  waterLowPass.frequency.value = 900;
  waterGain = audioContext.createGain();
  waterGain.gain.value = 0;
  waterSource.connect(waterHighPass);
  waterHighPass.connect(waterLowPass);
  waterLowPass.connect(waterGain);
  waterGain.connect(masterGain);
  waterSource.start();

  ambienceGain = audioContext.createGain();
  ambienceGain.gain.value = 0;
  ambienceGain.connect(masterGain);
  [
    { frequency: 110, volume: 0.025 },
    { frequency: 164.81, volume: 0.016 }
  ].forEach(function (voice) {
    const oscillator = audioContext.createOscillator();
    const voiceGain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = voice.frequency;
    voiceGain.gain.value = voice.volume;
    oscillator.connect(voiceGain);
    voiceGain.connect(ambienceGain);
    oscillator.start();
  });

  updateAmbientAudio();
}

function startAudioAfterInteraction() {
  if (!soundEnabled || audioUnavailable || gamePaused) {
    return;
  }

  initializeAudio();
  if (audioContext && masterGain) {
    masterGain.gain.setTargetAtTime(0.65, audioContext.currentTime, 0.04);
  }
  if (audioContext && audioContext.state !== "running") {
    audioContext.resume().catch(function (error) {
      console.warn("River Rush audio could not start:", error);
    });
  }
  updateAmbientAudio();
}

function setSoundEnabled(enabled) {
  soundEnabled = enabled;
  if (soundEnabled) {
    startAudioAfterInteraction();
  } else if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.04);
  }
  updateSoundControl();
}

function playTone(frequency, startTime, duration, waveform, volume, endFrequency) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playSoundEffect(effect) {
  if (gamePaused || !soundEnabled || !audioContext || !masterGain) {
    return;
  }

  const startTime = audioContext.currentTime + 0.005;
  if (effect === "powerUp") {
    playTone(660, startTime, 0.16, "sine", 0.12, 880);
    playTone(880, startTime + 0.08, 0.2, "triangle", 0.1, 1047);
  } else if (effect === "collision") {
    playTone(150, startTime, 0.2, "triangle", 0.15, 75);
  } else if (effect === "lifeLost") {
    playTone(520, startTime, 0.34, "sawtooth", 0.12, 180);
  } else if (effect === "crossing") {
    playTone(523, startTime, 0.2, "sine", 0.1, 659);
    playTone(659, startTime + 0.09, 0.2, "sine", 0.1, 784);
    playTone(784, startTime + 0.18, 0.28, "triangle", 0.11, 1047);
  } else if (effect === "levelUp") {
    playTone(659, startTime, 0.2, "sine", 0.1, 784);
    playTone(784, startTime + 0.1, 0.2, "sine", 0.1, 988);
    playTone(988, startTime + 0.2, 0.3, "triangle", 0.12, 1175);
  }
}

function getRandomObstacle() {
  const type = Math.random() < 0.5 ? "log" : "rock";
  const isLog = type === "log";
  return {
    type,
    x: 0,
    y: 0,
    width: isLog ? randomBetween(76, 124) : randomBetween(30, 52),
    height: isLog ? randomBetween(18, 30) : randomBetween(24, 42),
    rotation: randomBetween(-0.12, 0.12),
    speed: randomBetween(26, 50) * (Math.random() < 0.5 ? -1 : 1)
  };
}

function getObstacleCountForDifficulty() {
  if (getDifficultyLabel() === "HARD") {
    return 10;
  }
  return getDifficultyLabel() === "MEDIUM" ? 8 : 6;
}

function generateObstacles() {
  obstacles.length = 0;
  if (canvasWidth <= 0 || canvasHeight <= 0) {
    return;
  }

  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const playerCenterX = player.x + player.width * scale / 2;
  const playerCenterY = player.y + (player.height + 6) * scale / 2;
  const bankMargin = Math.max(14, 24 * scale);
  const edgeMargin = Math.max(8, 10 * scale);
  const targetCount = getObstacleCountForDifficulty();
  let attempts = 0;
  const maximumAttempts = targetCount * 80;

  while (obstacles.length < targetCount && attempts < maximumAttempts) {
    attempts += 1;
    const obstacle = getRandomObstacle();
    const halfExtents = getObstacleHalfExtents(obstacle, scale);
    const minimumX = halfExtents.width + edgeMargin;
    const maximumX = canvasWidth - halfExtents.width - edgeMargin;
    const minimumY = canvasHeight * 0.25 + halfExtents.height + bankMargin;
    const maximumY = canvasHeight * 0.75 - halfExtents.height - bankMargin;
    if (maximumX <= minimumX || maximumY <= minimumY) {
      break;
    }

    const centerX = randomBetween(minimumX, maximumX);
    const centerY = randomBetween(minimumY, maximumY);
    const overlapsPlayer = Math.abs(centerX - playerCenterX)
        < halfExtents.width + player.width * scale / 2 + 14 * scale
      && Math.abs(centerY - playerCenterY)
        < halfExtents.height + (player.height + 6) * scale / 2 + 14 * scale;
    if (overlapsPlayer) {
      continue;
    }

    const overlapsSafeZone = safeZones.some(function (zone) {
      const zoneCenterX = zone.x * canvasWidth;
      const zoneCenterY = zone.y * canvasHeight;
      return Math.abs(centerX - zoneCenterX)
          < halfExtents.width + zone.width * scale / 2 + 18 * scale
        && Math.abs(centerY - zoneCenterY)
          < halfExtents.height + zone.height * scale / 2 + 14 * scale;
    });
    if (overlapsSafeZone) {
      continue;
    }

    const overlapsObstacle = obstacles.some(function (existing) {
      const existingCenterX = existing.x * canvasWidth;
      const existingCenterY = existing.y * canvasHeight;
      const existingHalfExtents = getObstacleHalfExtents(existing, scale);
      return Math.abs(centerX - existingCenterX)
          < halfExtents.width + existingHalfExtents.width + 20 * scale
        && Math.abs(centerY - existingCenterY)
          < halfExtents.height + existingHalfExtents.height + 16 * scale;
    });
    if (overlapsObstacle) {
      continue;
    }

    obstacle.x = centerX / canvasWidth;
    obstacle.y = centerY / canvasHeight;
    obstacles.push(obstacle);
  }
}

function trySpawnPowerUp() {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const radius = randomBetween(16, 19);
  const radiusPixels = radius * scale;
  const bankMargin = Math.max(14, 24 * scale);
  const edgeMargin = Math.max(8, 10 * scale);
  const minimumX = radiusPixels + edgeMargin;
  const maximumX = canvasWidth - radiusPixels - edgeMargin;
  const minimumY = canvasHeight * 0.25 + radiusPixels + bankMargin;
  const maximumY = canvasHeight * 0.75 - radiusPixels - bankMargin;
  if (maximumX <= minimumX || maximumY <= minimumY) {
    return false;
  }

  const playerCenterX = player.x + player.width * scale / 2;
  const playerCenterY = player.y + (player.height + 6) * scale / 2;
  const typeNames = Object.keys(powerUpDefinitions);

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const centerX = randomBetween(minimumX, maximumX);
    const centerY = randomBetween(minimumY, maximumY);
    const overlapsPlayer = Math.abs(centerX - playerCenterX)
        < radiusPixels + player.width * scale / 2 + 18 * scale
      && Math.abs(centerY - playerCenterY)
        < radiusPixels + (player.height + 6) * scale / 2 + 18 * scale;
    if (overlapsPlayer) {
      continue;
    }

    const overlapsSafeZone = safeZones.some(function (zone) {
      return Math.abs(centerX - zone.x * canvasWidth)
          < radiusPixels + zone.width * scale / 2 + 18 * scale
        && Math.abs(centerY - zone.y * canvasHeight)
          < radiusPixels + zone.height * scale / 2 + 14 * scale;
    });
    if (overlapsSafeZone) {
      continue;
    }

    const overlapsObstacle = obstacles.some(function (obstacle) {
      const halfExtents = getObstacleHalfExtents(obstacle, scale);
      return Math.abs(centerX - obstacle.x * canvasWidth)
          < radiusPixels + halfExtents.width + 16 * scale
        && Math.abs(centerY - obstacle.y * canvasHeight)
          < radiusPixels + halfExtents.height + 14 * scale;
    });
    if (overlapsObstacle) {
      continue;
    }

    const overlapsPowerUp = powerUps.some(function (powerUp) {
      return Math.hypot(
        centerX - powerUp.x * canvasWidth,
        centerY - powerUp.y * canvasHeight
      ) < radiusPixels + powerUp.radius * scale + 24 * scale;
    });
    if (overlapsPowerUp) {
      continue;
    }

    powerUps.push({
      type: typeNames[Math.floor(Math.random() * typeNames.length)],
      x: centerX / canvasWidth,
      y: centerY / canvasHeight,
      radius,
      remainingLife: powerUpLifetime
    });
    return true;
  }

  return false;
}

function activatePowerUp(type, time) {
  activePowerUps[type] = powerUpDefinitions[type].duration;
  playSoundEffect("powerUp");
  powerUpMessage = type === "shield"
    ? "SHIELD COLLECTED!"
    : type === "speedBoost"
      ? "SPEED BOOST ON!"
      : "CURRENT PROTECTED!";
  powerUpMessageUntil = time + 2200;
}

function collectPowerUps(time) {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const playerLeft = player.x;
  const playerTop = player.y;
  const playerRight = playerLeft + player.width * scale;
  const playerBottom = playerTop + player.height * scale;

  for (let index = powerUps.length - 1; index >= 0; index -= 1) {
    const powerUp = powerUps[index];
    const centerX = powerUp.x * canvasWidth;
    const centerY = powerUp.y * canvasHeight;
    const closestX = Math.max(playerLeft, Math.min(centerX, playerRight));
    const closestY = Math.max(playerTop, Math.min(centerY, playerBottom));
    const radius = powerUp.radius * scale;
    if ((centerX - closestX) ** 2 + (centerY - closestY) ** 2 <= radius ** 2) {
      activatePowerUp(powerUp.type, time);
      powerUps.splice(index, 1);
    }
  }
}

function updatePowerUps(time, deltaSeconds) {
  Object.keys(activePowerUps).forEach(function (type) {
    activePowerUps[type] = Math.max(0, activePowerUps[type] - deltaSeconds);
  });

  for (let index = powerUps.length - 1; index >= 0; index -= 1) {
    powerUps[index].remainingLife -= deltaSeconds;
    if (powerUps[index].remainingLife <= 0) {
      powerUps.splice(index, 1);
    }
  }

  if (lives === 0 || riverCrossed || !gameTimerRunning) {
    return;
  }

  if (nextPowerUpSpawnAt === null) {
    nextPowerUpSpawnAt = time + randomBetween(3500, 6000);
  }
  if (time >= nextPowerUpSpawnAt) {
    if (powerUps.length >= maximumPowerUpsOnScreen || !trySpawnPowerUp()) {
      nextPowerUpSpawnAt = time + 2500;
    } else {
      nextPowerUpSpawnAt = time + randomBetween(
        powerUpSpawnDelayMinimum,
        powerUpSpawnDelayMaximum
      );
    }
  }

  collectPowerUps(time);
}

function startGameTimer() {
  if (
    gameTimerStartedAt === null
    && lives > 0
    && !riverCrossed
    && !gameOver
    && !gameWon
  ) {
    gameTimerStartedAt = performance.now();
    gameTimerRunning = true;
    nextPowerUpSpawnAt = gameTimerStartedAt + randomBetween(3500, 6000);
  }
}

function updateGameTimer(time) {
  if (!gameTimerRunning) {
    return;
  }

  elapsedGameSeconds = Math.max(0, (time - gameTimerStartedAt) / 1000);
  if (lives === 0) {
    gameTimerRunning = false;
  }
}

function formatElapsedTime(seconds) {
  const totalSeconds = Math.floor(seconds);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const remainingSeconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function endGame() {
  if (gameOver || gameWon || lives > 0) {
    return;
  }

  gameOver = true;
  gamePaused = false;
  gameTimerRunning = false;
  pauseStartedAt = null;
  clearMovementInputs();
  pauseScreen.hidden = true;
  pauseToggle.hidden = true;
  finalScore.textContent = String(score);
  finalLevel.textContent = `Level ${currentLevel}`;
  finalTime.textContent = formatElapsedTime(elapsedGameSeconds);
  gameOverScreen.hidden = false;
  updateAmbientAudio();
  if (audioContext && audioContext.state === "running") {
    const gameOverAudioContext = audioContext;
    window.setTimeout(function () {
      if (gameOver && gameOverAudioContext.state === "running") {
        gameOverAudioContext.suspend().catch(function (error) {
          console.warn("River Rush audio could not stop:", error);
        });
      }
    }, 400);
  }
  playAgainButton.focus();
}

function winGame() {
  if (gameWon || gameOver || lives === 0) {
    return;
  }

  gameWon = true;
  gamePaused = false;
  gameTimerRunning = false;
  pauseStartedAt = null;
  clearMovementInputs();
  pauseScreen.hidden = true;
  gameOverScreen.hidden = true;
  pauseToggle.hidden = true;
  victoryScore.textContent = String(score);
  victoryLevel.textContent = `Level ${currentLevel}`;
  victoryTime.textContent = formatElapsedTime(elapsedGameSeconds);
  victoryScreen.hidden = false;
  updateAmbientAudio();
  if (audioContext && audioContext.state === "running") {
    const victoryAudioContext = audioContext;
    window.setTimeout(function () {
      if (gameWon && victoryAudioContext.state === "running") {
        victoryAudioContext.suspend().catch(function (error) {
          console.warn("River Rush audio could not stop:", error);
        });
      }
    }, 500);
  }
  victoryPlayAgainButton.focus();
}

function getLevelTheme() {
  return levelThemes[(currentLevel - 1) % levelThemes.length];
}

function getDifficultyLabel() {
  if (currentLevel >= finalRiverLevel) {
    return "HARD";
  }
  if (currentLevel >= 3) {
    return "MEDIUM";
  }
  return "EASY";
}

function getObstacleSpeedMultiplier() {
  return Math.min(
    maximumObstacleSpeedMultiplier,
    1 + (currentLevel - 1) * obstacleSpeedIncreasePerLevel
  );
}

function getCurrentStrengthMultiplier() {
  return Math.min(
    maximumCurrentStrengthMultiplier,
    1 + (currentLevel - 1) * currentStrengthIncreasePerLevel
  );
}

function getCurrentChangeInterval() {
  return Math.max(
    minimumCurrentChangeInterval,
    currentChangeInterval - (currentLevel - 1) * currentChangeIntervalDecreasePerLevel
  );
}

function clearSwipeMovement() {
  swipeReleaseTimers.forEach(function (timer) {
    window.clearTimeout(timer);
  });
  swipeReleaseTimers.clear();
  swipeKeys.clear();
  activeCanvasSwipe = null;
}

function clearMovementInputs() {
  pressedKeys.clear();
  clearSwipeMovement();
  touchDirectionButtons.forEach(function (button) {
    button.setAttribute("aria-pressed", "false");
  });
}

function startMovementInput(key) {
  if (!gameStarted || gamePaused || gameOver || gameWon || riverCrossed) {
    return false;
  }

  if (!pressedKeys.has(key)) {
    pressedKeys.add(key);
    startGameTimer();
    startAudioAfterInteraction();
  }
  return true;
}

function queueSwipeMovement(key) {
  if (!gameStarted || gamePaused || gameOver || gameWon || riverCrossed) {
    return;
  }

  clearSwipeMovement();
  swipeKeys.add(key);
  startGameTimer();
  startAudioAfterInteraction();
  swipeReleaseTimers.set(key, window.setTimeout(function () {
    swipeKeys.delete(key);
    swipeReleaseTimers.delete(key);
  }, swipeStepDuration));
}

function bindTouchDirectionButton(button) {
  const key = touchDirectionKeyMap[button.dataset.direction];
  if (!key) {
    throw new Error("A River Rush touch control has an invalid direction.");
  }

  let activePointerId = null;
  let activeTouchIdentifier = null;
  const press = function () {
    if (!startMovementInput(key)) {
      return false;
    }
    button.setAttribute("aria-pressed", "true");
    return true;
  };
  const release = function () {
    pressedKeys.delete(key);
    button.setAttribute("aria-pressed", "false");
  };

  if (window.PointerEvent) {
    button.addEventListener("pointerdown", function (event) {
      if (!event.isPrimary || activePointerId !== null) {
        return;
      }
      if (event.pointerType === "touch" && event.cancelable) {
        event.preventDefault();
      }
      if (!press()) {
        return;
      }

      activePointerId = event.pointerId;
      if (event.isTrusted && typeof button.setPointerCapture === "function") {
        button.setPointerCapture(event.pointerId);
      }
    });

    const releasePointer = function (event) {
      if (activePointerId !== event.pointerId) {
        return;
      }
      activePointerId = null;
      if (event.pointerType === "touch" && event.cancelable) {
        event.preventDefault();
      }
      release();
    };
    button.addEventListener("pointerup", releasePointer);
    button.addEventListener("pointercancel", releasePointer);
    button.addEventListener("lostpointercapture", releasePointer);
    return;
  }

  button.addEventListener("touchstart", function (event) {
    if (event.cancelable) {
      event.preventDefault();
    }
    if (activeTouchIdentifier !== null || event.changedTouches.length === 0 || !press()) {
      return;
    }
    activeTouchIdentifier = event.changedTouches[0].identifier;
  }, { passive: false });

  const releaseTouch = function (event) {
    if (event.cancelable) {
      event.preventDefault();
    }
    for (let index = 0; index < event.changedTouches.length; index += 1) {
      if (event.changedTouches[index].identifier === activeTouchIdentifier) {
        activeTouchIdentifier = null;
        release();
        return;
      }
    }
  };
  button.addEventListener("touchend", releaseTouch, { passive: false });
  button.addEventListener("touchcancel", releaseTouch, { passive: false });
}

function beginCanvasSwipe(identifier, clientX, clientY) {
  if (!gameStarted || gamePaused || gameOver || gameWon || riverCrossed || activeCanvasSwipe) {
    return false;
  }
  activeCanvasSwipe = { identifier, clientX, clientY };
  return true;
}

function finishCanvasSwipe(identifier, clientX, clientY) {
  if (!activeCanvasSwipe || activeCanvasSwipe.identifier !== identifier) {
    return;
  }

  const startX = activeCanvasSwipe.clientX;
  const startY = activeCanvasSwipe.clientY;
  activeCanvasSwipe = null;
  const deltaX = clientX - startX;
  const deltaY = clientY - startY;
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < swipeThreshold) {
    return;
  }

  const key = Math.abs(deltaX) > Math.abs(deltaY)
    ? deltaX > 0 ? "arrowright" : "arrowleft"
    : deltaY > 0 ? "arrowdown" : "arrowup";
  queueSwipeMovement(key);
}

function cancelCanvasSwipe(identifier) {
  if (activeCanvasSwipe && activeCanvasSwipe.identifier === identifier) {
    activeCanvasSwipe = null;
  }
}

function bindCanvasSwipeControls() {
  if (window.PointerEvent) {
    canvas.addEventListener("pointerdown", function (event) {
      if (!event.isPrimary || (event.pointerType !== "touch" && event.pointerType !== "pen")) {
        return;
      }
      if (event.pointerType === "touch" && event.cancelable) {
        event.preventDefault();
      }
      if (beginCanvasSwipe(event.pointerId, event.clientX, event.clientY)
        && event.isTrusted
        && typeof canvas.setPointerCapture === "function") {
        canvas.setPointerCapture(event.pointerId);
      }
    });
    canvas.addEventListener("pointerup", function (event) {
      if (event.pointerType === "touch" && event.cancelable) {
        event.preventDefault();
      }
      finishCanvasSwipe(event.pointerId, event.clientX, event.clientY);
    });
    canvas.addEventListener("pointercancel", function (event) {
      cancelCanvasSwipe(event.pointerId);
    });
    canvas.addEventListener("lostpointercapture", function (event) {
      cancelCanvasSwipe(event.pointerId);
    });
    return;
  }

  canvas.addEventListener("touchstart", function (event) {
    if (event.cancelable) {
      event.preventDefault();
    }
    if (event.changedTouches.length > 0) {
      const touch = event.changedTouches[0];
      beginCanvasSwipe(touch.identifier, touch.clientX, touch.clientY);
    }
  }, { passive: false });
  canvas.addEventListener("touchend", function (event) {
    if (event.cancelable) {
      event.preventDefault();
    }
    for (let index = 0; index < event.changedTouches.length; index += 1) {
      const touch = event.changedTouches[index];
      finishCanvasSwipe(touch.identifier, touch.clientX, touch.clientY);
    }
  }, { passive: false });
  canvas.addEventListener("touchcancel", function (event) {
    for (let index = 0; index < event.changedTouches.length; index += 1) {
      cancelCanvasSwipe(event.changedTouches[index].identifier);
    }
  }, { passive: false });
}

window.addEventListener("keydown", function (event) {
  const key = event.key.toLowerCase();
  if (gameStarted && (gameOver || gameWon)) {
    if (movementKeys.has(key) || key === "p" || key === "escape") {
      event.preventDefault();
    }
    return;
  }

  if (gameStarted && (key === "p" || key === "escape")) {
    event.preventDefault();
    if (!event.repeat) {
      togglePause();
    }
    return;
  }

  if (gameStarted && gamePaused && movementKeys.has(key)) {
    event.preventDefault();
    return;
  }

  if (gameStarted && movementKeys.has(key)) {
    event.preventDefault();
    startMovementInput(key);
  }
});

function getGameTime(time) {
  return time - totalPausedDuration;
}

function pauseGame() {
  if (!gameStarted || gamePaused || gameOver || gameWon) {
    return;
  }

  const now = performance.now();
  updateGameTimer(getGameTime(now));
  gamePaused = true;
  pauseStartedAt = now;
  clearMovementInputs();
  pauseScreen.hidden = false;
  pauseToggle.hidden = true;
  updateAmbientAudio();
  if (audioContext && audioContext.state === "running") {
    audioContext.suspend().catch(function (error) {
      console.warn("River Rush audio could not pause:", error);
    });
  }
  resumeButton.focus();
}

function resumeGame() {
  if (!gamePaused || gameOver || gameWon) {
    return;
  }

  if (pauseStartedAt !== null) {
    totalPausedDuration += performance.now() - pauseStartedAt;
  }
  pauseStartedAt = null;
  gamePaused = false;
  previousFrameTime = null;
  pauseScreen.hidden = true;
  pauseToggle.hidden = false;
  startAudioAfterInteraction();
  updateAmbientAudio();
  pauseToggle.focus();
}

function togglePause() {
  if (gamePaused) {
    resumeGame();
  } else {
    pauseGame();
  }
}

function startGame() {
  if (gameStarted) {
    return;
  }

  gameStarted = true;
  startScreen.hidden = true;
  pauseToggle.hidden = false;
  generateObstacles();
  startGameTimer();
  startAudioAfterInteraction();
  updateAmbientAudio();
  window.requestAnimationFrame(render);
}

function restartGame() {
  if (!gameOver && !gameWon) {
    return;
  }

  gameOver = false;
  gameWon = false;
  gamePaused = false;
  gameStarted = true;
  gameOverScreen.hidden = true;
  victoryScreen.hidden = true;
  pauseScreen.hidden = true;
  startScreen.hidden = true;
  pauseToggle.hidden = false;
  clearMovementInputs();

  lives = 3;
  score = 0;
  currentLevel = 1;
  elapsedGameSeconds = 0;
  gameTimerStartedAt = null;
  gameTimerRunning = false;
  pauseStartedAt = null;
  totalPausedDuration = 0;
  riverCrossed = false;
  nextLevelStartsAt = null;
  levelStartMessageUntil = 0;
  currentDirection = 1;
  currentChangedAt = null;
  currentStrengthIndex = 1;
  currentStrengthChangedAt = null;
  currentFlowSpeed = 0;
  currentFlowOffset = 0;
  player.currentDrift = 0;
  player.isColliding = false;
  player.collisionSlowRemaining = 0;
  player.collisionFlashUntil = 0;
  player.isInSafeZone = false;
  player.safeZoneIndex = -1;
  player.damageRecoveryRemaining = 0;
  collisionWasActive = false;
  activePowerUps.shield = 0;
  activePowerUps.speedBoost = 0;
  activePowerUps.currentProtection = 0;
  powerUps.length = 0;
  nextPowerUpSpawnAt = null;
  powerUpMessage = "";
  powerUpMessageUntil = 0;
  obstacles.length = 0;
  positionPlayerAtStart();
  generateObstacles();
  previousFrameTime = null;
  startGameTimer();
  startAudioAfterInteraction();
  updateAmbientAudio();
  pauseToggle.focus();
  window.requestAnimationFrame(render);
}

startButton.addEventListener("click", startGame);
pauseToggle.addEventListener("click", pauseGame);
resumeButton.addEventListener("click", resumeGame);
playAgainButton.addEventListener("click", restartGame);
victoryPlayAgainButton.addEventListener("click", restartGame);
touchDirectionButtons.forEach(bindTouchDirectionButton);
bindCanvasSwipeControls();

soundToggle.addEventListener("click", function () {
  if (!audioUnavailable) {
    setSoundEnabled(!soundEnabled);
  }
});
updateSoundControl();

window.addEventListener("keyup", function (event) {
  pressedKeys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", function () {
  clearMovementInputs();
});

function updateCurrentDirection(time) {
  if (currentChangedAt === null) {
    currentChangedAt = time;
    return;
  }

  const interval = getCurrentChangeInterval();
  const changes = Math.floor((time - currentChangedAt) / interval);
  if (changes > 0) {
    if (changes % 2 === 1) {
      currentDirection *= -1;
    }
    currentChangedAt += changes * interval;
  }
}

function updateCurrentStrength(time, deltaSeconds) {
  if (currentStrengthChangedAt === null) {
    currentStrengthChangedAt = time;
  } else {
    const changes = Math.floor((time - currentStrengthChangedAt) / currentStrengthChangeInterval);
    if (changes > 0) {
      currentStrengthIndex = (currentStrengthIndex + changes) % currentStrengthLevels.length;
      currentStrengthChangedAt += changes * currentStrengthChangeInterval;
    }
  }

  const targetSpeed = canvasWidth * 0.18
    * currentStrengthLevels[currentStrengthIndex].speedMultiplier
    * getCurrentStrengthMultiplier();
  if (currentFlowSpeed === 0) {
    currentFlowSpeed = targetSpeed;
  } else {
    const transition = 1 - Math.exp(-3 * deltaSeconds);
    currentFlowSpeed += (targetSpeed - currentFlowSpeed) * transition;
  }

  currentFlowOffset += currentFlowSpeed * deltaSeconds * currentDirection;
}

function getShoreY(side, x, time) {
  const isTopBank = side === "top";
  const baseY = canvasHeight * (isTopBank ? 0.25 : 0.75);
  const waveSize = Math.min(10, canvasHeight * 0.018);

  return baseY
    + Math.sin(x * 0.018 + time * 0.00035 + (isTopBank ? 0 : 2)) * waveSize
    + Math.sin(x * 0.039 + time * 0.0002) * waveSize * 0.35;
}

function positionPlayerAtStart() {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  player.x = canvasWidth * 0.24 - player.width * scale / 2;
  player.y = canvasHeight * 0.87 - player.height * scale / 2;
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const previousWidth = canvasWidth;
  const previousHeight = canvasHeight;

  canvasWidth = bounds.width;
  canvasHeight = bounds.height;
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  if (previousWidth <= 0 || previousHeight <= 0) {
    positionPlayerAtStart();
    return;
  }

  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  player.x = Math.max(
    0,
    Math.min(canvasWidth - player.width * scale, player.x * canvasWidth / previousWidth)
  );
  player.y = Math.max(
    0,
    Math.min(
      canvasHeight - (player.height + 6) * scale,
      player.y * canvasHeight / previousHeight
    )
  );
  if (gameStarted && gamePaused && pauseStartedAt !== null) {
    drawGameScene(getGameTime(pauseStartedAt));
  }
}

function drawWater(time) {
  const theme = getLevelTheme();
  const water = context.createLinearGradient(0, 0, canvasWidth, canvasHeight);
  water.addColorStop(0, theme.water[0]);
  water.addColorStop(0.5, theme.water[1]);
  water.addColorStop(1, theme.water[2]);
  context.fillStyle = water;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  context.lineWidth = Math.max(1, canvasWidth * 0.0025);
  for (let i = 0; i < 15; i += 1) {
    const baseX = canvasWidth * (0.04 + i * 0.066);
    const offset = (time * 0.035 + i * canvasHeight * 0.17) % (canvasHeight + 50) - 25;
    context.strokeStyle = i % 3 === 0
      ? "rgba(221, 255, 247, 0.32)"
      : "rgba(164, 235, 230, 0.2)";

    context.beginPath();
    for (let step = 0; step <= 8; step += 1) {
      const y = offset + step * (canvasHeight / 8);
      const x = baseX + Math.sin(y * 0.025 + i) * Math.min(7, canvasWidth * 0.01);
      if (step === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.stroke();
  }

  const rippleRows = 14;
  const rippleSpacing = canvasHeight / rippleRows;
  const rippleLength = canvasWidth * 0.07;
  const rippleAmplitude = Math.min(2.5, canvasHeight * 0.004);

  for (let row = 0; row < rippleRows; row += 1) {
    const y = (row * rippleSpacing + time * 0.012) % (canvasHeight + rippleSpacing) - rippleSpacing;
    const phase = time * 0.0015 + row * 0.7;

    for (let ripple = 0; ripple < 6; ripple += 1) {
      const x = ripple * canvasWidth / 6
        + (row % 2) * canvasWidth / 12
        + Math.sin(phase + ripple) * 3;
      context.strokeStyle = (row + ripple) % 3 === 0
        ? "rgba(224, 255, 250, 0.26)"
        : "rgba(13, 105, 137, 0.16)";
      context.lineWidth = Math.max(1, canvasWidth * 0.0018);
      context.beginPath();

      for (let point = 0; point <= 4; point += 1) {
        const progress = point / 4;
        const rippleY = y + Math.sin(progress * Math.PI * 2 + phase) * rippleAmplitude;
        if (point === 0) {
          context.moveTo(x + rippleLength * progress, rippleY);
        } else {
          context.lineTo(x + rippleLength * progress, rippleY);
        }
      }

      context.stroke();
    }
  }
}

function drawCurrentArrows() {
  const arrowLength = Math.min(38, canvasWidth * 0.08);
  const trackLength = canvasWidth + arrowLength;
  const spacing = trackLength / 3;
  const travel = ((currentFlowOffset % trackLength) + trackLength) % trackLength;
  const direction = currentDirection;

  context.strokeStyle = "rgba(226, 255, 250, 0.58)";
  context.lineWidth = Math.max(1.5, canvasWidth * 0.003);
  context.lineCap = "round";
  context.lineJoin = "round";

  for (let lane = 0; lane < 3; lane += 1) {
    const x = (lane * spacing + direction * travel + trackLength) % trackLength - arrowLength;
    const y = canvasHeight * (0.39 + lane * 0.11);
    const tipX = x + direction * arrowLength;
    const headSize = Math.min(7, arrowLength * 0.22);

    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(tipX, y);
    context.moveTo(tipX - direction * headSize, y - headSize);
    context.lineTo(tipX, y);
    context.lineTo(tipX - direction * headSize, y + headSize);
    context.stroke();
  }
}

function drawCurrentIndicator(time) {
  const destinationLabelWidth = Math.min(canvasWidth * 0.3, 170);
  const destinationLabelX = (canvasWidth - destinationLabelWidth) / 2;
  const leftX = 8;
  const rightX = destinationLabelX + destinationLabelWidth + 8;
  const leftWidth = destinationLabelX - leftX - 8;
  const rightWidth = canvasWidth - rightX - 8;
  const levelMessageActive = time < levelStartMessageUntil;
  const statusText = lives === 0
    ? "NO LIVES REMAINING"
    : levelMessageActive
      ? `LEVEL ${currentLevel} STARTED!`
      : riverCrossed
        ? "RIVER CROSSED!"
        : player.isInSafeZone
          ? "SAFE ZONE"
          : "";
  const hasStatus = statusText !== "";
  const lines = [
    currentDirection > 0 ? "CURRENT: RIGHT" : "CURRENT: LEFT",
    `STRENGTH: ${currentStrengthLevels[currentStrengthIndex].label}`,
    `DIFFICULTY: ${getDifficultyLabel()}`
  ];
  if (statusText) {
    lines.push(statusText);
  }

  const playerCenterX = player.x + player.width * Math.min(canvasWidth / 800, canvasHeight / 600) / 2;
  const placeRight = player.isInSafeZone
    ? player.safeZoneIndex === 0
    : !hasStatus || playerCenterX < canvasWidth / 2;
  const indicatorX = placeRight ? rightX : leftX;
  const indicatorWidth = Math.min(220, placeRight ? rightWidth : leftWidth);
  const badgeHeight = Math.max(26, Math.min(38, canvasHeight * 0.08));
  const lineHeight = Math.max(10, Math.min(18, canvasWidth * 0.024));
  const padding = Math.max(4, Math.min(5, canvasWidth * 0.015));
  const indicatorHeight = lines.length * lineHeight + padding * 2;
  const indicatorY = 4 + badgeHeight + 4;
  const textWidth = indicatorWidth - padding * 2;

  context.fillStyle = "rgba(8, 58, 79, 0.82)";
  context.beginPath();
  context.roundRect(indicatorX, indicatorY, indicatorWidth, indicatorHeight, 8);
  context.fill();
  context.strokeStyle = "rgba(219, 251, 245, 0.8)";
  context.lineWidth = 1;
  context.stroke();

  context.textAlign = "left";
  context.textBaseline = "middle";
  lines.forEach(function (line, index) {
    let fontSize = Math.min(14, Math.max(9, canvasWidth * 0.02));
    context.font = `${index === 0 ? "bold" : "600"} ${fontSize}px system-ui, sans-serif`;
    while (context.measureText(line).width > textWidth && fontSize > 7) {
      fontSize -= 0.5;
      context.font = `${index === 0 ? "bold" : "600"} ${fontSize}px system-ui, sans-serif`;
    }

    context.fillStyle = index < 2
      ? "#f1fffc"
      : lives === 0
        ? "#ff9c8c"
        : riverCrossed || levelMessageActive
          ? "#ffe28a"
          : "#b9f17e";
    context.fillText(
      line,
      indicatorX + padding,
      indicatorY + padding + lineHeight * (index + 0.5),
      textWidth
    );
  });
}

function drawPowerUpHUD(time) {
  const activeEffects = Object.keys(activePowerUps)
    .filter(function (type) {
      return activePowerUps[type] > 0;
    })
    .map(function (type) {
      return {
        text: `${powerUpDefinitions[type].label}: ${Math.ceil(activePowerUps[type])}s`,
        color: powerUpDefinitions[type].color
      };
    });
  const messageActive = time < powerUpMessageUntil && powerUpMessage !== "";
  if (activeEffects.length === 0 && !messageActive) {
    return;
  }

  const lines = [];
  if (activeEffects.length > 0) {
    lines.push({ text: "ACTIVE POWER-UPS", color: "#f1fffc", bold: true });
    activeEffects.forEach(function (effect) {
      lines.push({ text: effect.text, color: effect.color, bold: false });
    });
  }
  if (messageActive) {
    lines.push({ text: powerUpMessage, color: "#ffe28a", bold: true });
  }

  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const destinationLabelWidth = Math.min(canvasWidth * 0.3, 170);
  const destinationLabelX = (canvasWidth - destinationLabelWidth) / 2;
  const playerCenterX = player.x + player.width * scale / 2;
  const placeRight = playerCenterX < canvasWidth / 2;
  const panelX = placeRight
    ? destinationLabelX + destinationLabelWidth + 8
    : 8;
  const panelMaximumWidth = placeRight
    ? canvasWidth - panelX - 8
    : destinationLabelX - panelX - 8;
  const panelWidth = Math.max(0, Math.min(230, panelMaximumWidth));
  if (panelWidth < 70) {
    return;
  }

  const padding = Math.max(4, Math.min(7, canvasWidth * 0.016));
  const lineHeight = Math.max(10, Math.min(17, canvasWidth * 0.023));
  const panelHeight = lines.length * lineHeight + padding * 2;
  const panelY = canvasHeight - panelHeight - 8;
  context.fillStyle = "rgba(8, 58, 79, 0.86)";
  context.beginPath();
  context.roundRect(panelX, panelY, panelWidth, panelHeight, 8);
  context.fill();
  context.strokeStyle = "rgba(219, 251, 245, 0.8)";
  context.lineWidth = 1;
  context.stroke();
  context.textAlign = "left";
  context.textBaseline = "middle";

  const textWidth = panelWidth - padding * 2;
  lines.forEach(function (line, index) {
    let fontSize = Math.min(13, Math.max(7, canvasWidth * 0.019));
    context.font = `${line.bold ? "bold" : "600"} ${fontSize}px system-ui, sans-serif`;
    while (context.measureText(line.text).width > textWidth && fontSize > 6) {
      fontSize -= 0.5;
      context.font = `${line.bold ? "bold" : "600"} ${fontSize}px system-ui, sans-serif`;
    }
    context.fillStyle = line.color;
    context.fillText(
      line.text,
      panelX + padding,
      panelY + padding + lineHeight * (index + 0.5),
      textWidth
    );
  });
}

function drawLives() {
  const badgeWidth = Math.min(150, Math.max(100, canvasWidth * 0.2));
  const badgeHeight = Math.max(26, Math.min(38, canvasHeight * 0.08));
  const badgeScale = badgeWidth / 150;
  const badgeX = 8;
  const badgeY = 4;
  const centerY = badgeY + badgeHeight / 2;
  const heartSize = 12 * badgeScale;

  context.fillStyle = "rgba(8, 58, 79, 0.82)";
  context.beginPath();
  context.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, badgeHeight / 2);
  context.fill();
  context.strokeStyle = "rgba(219, 251, 245, 0.8)";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "#f1fffc";
  context.font = `bold ${Math.max(8, 12 * badgeScale)}px system-ui, sans-serif`;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText("LIVES", badgeX + 10 * badgeScale, centerY);

  for (let i = 0; i < 3; i += 1) {
    const centerX = badgeX + 64 * badgeScale + i * 18 * badgeScale;
    context.fillStyle = i < lives ? "#ff6b65" : "rgba(241, 255, 252, 0.2)";
    context.strokeStyle = i < lives ? "#8f353a" : "rgba(241, 255, 252, 0.75)";
    context.lineWidth = Math.max(0.7, badgeScale);
    context.beginPath();
    context.moveTo(centerX, centerY + heartSize * 0.38);
    context.bezierCurveTo(
      centerX - heartSize * 0.9,
      centerY - heartSize * 0.1,
      centerX - heartSize * 0.52,
      centerY - heartSize * 0.82,
      centerX,
      centerY - heartSize * 0.34
    );
    context.bezierCurveTo(
      centerX + heartSize * 0.52,
      centerY - heartSize * 0.82,
      centerX + heartSize * 0.9,
      centerY - heartSize * 0.1,
      centerX,
      centerY + heartSize * 0.38
    );
    context.fill();
    context.stroke();
  }
}

function drawScore() {
  const badgeWidth = Math.min(150, Math.max(100, canvasWidth * 0.2));
  const badgeHeight = Math.max(26, Math.min(38, canvasHeight * 0.08));
  const badgeScale = badgeWidth / 150;
  const badgeX = canvasWidth - badgeWidth - 8;
  const badgeY = 4;
  const centerY = badgeY + badgeHeight / 2;

  context.fillStyle = "rgba(8, 58, 79, 0.82)";
  context.beginPath();
  context.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, badgeHeight / 2);
  context.fill();
  context.strokeStyle = "rgba(219, 251, 245, 0.8)";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "#f1fffc";
  context.font = `bold ${Math.max(8, 12 * badgeScale)}px system-ui, sans-serif`;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText("SCORE", badgeX + 10 * badgeScale, centerY);

  context.font = `bold ${Math.max(8, 14 * badgeScale)}px system-ui, sans-serif`;
  context.textAlign = "right";
  context.fillText(String(score), badgeX + badgeWidth - 10 * badgeScale, centerY);
}

function drawGameTimer() {
  const badgeWidth = Math.min(120, Math.max(84, canvasWidth * 0.15));
  const badgeHeight = Math.max(26, Math.min(38, canvasHeight * 0.08));
  const badgeScale = badgeWidth / 120;
  const badgeX = (canvasWidth - badgeWidth) / 2;
  const badgeY = 4;
  const centerY = badgeY + badgeHeight / 2;

  context.fillStyle = "rgba(8, 58, 79, 0.82)";
  context.beginPath();
  context.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, badgeHeight / 2);
  context.fill();
  context.strokeStyle = "rgba(219, 251, 245, 0.8)";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "#f1fffc";
  context.font = `bold ${Math.max(8, 10 * badgeScale)}px system-ui, sans-serif`;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText("TIME", badgeX + 8 * badgeScale, centerY);

  context.font = `bold ${Math.max(8, 12 * badgeScale)}px system-ui, sans-serif`;
  context.textAlign = "right";
  context.fillText(formatElapsedTime(elapsedGameSeconds), badgeX + badgeWidth - 8 * badgeScale, centerY);
}

function updateObstacles(deltaSeconds) {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const speedMultiplier = getObstacleSpeedMultiplier();

  obstacles.forEach(function (obstacle) {
    const halfExtents = getObstacleHalfExtents(obstacle, scale);
    const horizontalExtent = halfExtents.width / canvasWidth;
    const nextX = obstacle.x + obstacle.speed * speedMultiplier * scale * deltaSeconds / canvasWidth;
    const minX = horizontalExtent;
    const maxX = 1 - horizontalExtent;

    if (nextX > maxX) {
      obstacle.x = minX;
    } else if (nextX < minX) {
      obstacle.x = maxX;
    } else {
      obstacle.x = nextX;
    }
  });
}

function detectPlayerObstacleCollision() {
  if (player.isInSafeZone) {
    return false;
  }

  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const playerLeft = player.x;
  const playerRight = player.x + player.width * scale;
  const playerTop = player.y;
  const playerBottom = player.y + player.height * scale;
  let hasCollision = false;

  obstacles.forEach(function (obstacle) {
    const halfExtents = getObstacleHalfExtents(obstacle, scale);
    const centerX = obstacle.x * canvasWidth;
    const centerY = obstacle.y * canvasHeight;
    const obstacleLeft = centerX - halfExtents.width;
    const obstacleRight = centerX + halfExtents.width;
    const obstacleTop = centerY - halfExtents.height;
    const obstacleBottom = centerY + halfExtents.height;

    if (
      playerLeft <= obstacleRight
      && playerRight >= obstacleLeft
      && playerTop <= obstacleBottom
      && playerBottom >= obstacleTop
    ) {
      hasCollision = true;
    }
  });

  return hasCollision;
}

function updateCollisionResponse(time) {
  player.isColliding = detectPlayerObstacleCollision();
  if (player.isColliding && !collisionWasActive) {
    playSoundEffect("collision");
    player.collisionSlowRemaining = 0.7;
    player.collisionFlashUntil = time + 700;
    if (lives > 0 && activePowerUps.shield > 0) {
      activePowerUps.shield = 0;
      player.damageRecoveryRemaining = Math.max(
        player.damageRecoveryRemaining,
        damageRecoveryDuration
      );
      powerUpMessage = "SHIELD BLOCKED HIT!";
      powerUpMessageUntil = time + 2200;
    } else if (lives > 0 && player.damageRecoveryRemaining <= 0) {
      lives -= 1;
      player.damageRecoveryRemaining = damageRecoveryDuration;
      playSoundEffect("lifeLost");
    }
  }
  collisionWasActive = player.isColliding;
}

function drawObstacle(obstacle, scale) {
  const width = obstacle.width * scale;
  const height = obstacle.height * scale;
  const centerX = obstacle.x * canvasWidth;
  const centerY = obstacle.y * canvasHeight;

  context.save();
  context.translate(centerX, centerY);
  context.rotate(obstacle.rotation);

  if (obstacle.type === "log") {
    const wood = context.createLinearGradient(0, -height / 2, 0, height / 2);
    wood.addColorStop(0, "#c58a50");
    wood.addColorStop(0.45, "#9b6036");
    wood.addColorStop(1, "#68412c");
    context.fillStyle = wood;
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, height / 2);
    context.fill();
    context.strokeStyle = "#513321";
    context.lineWidth = Math.max(1, 2 * scale);
    context.stroke();

    context.strokeStyle = "rgba(235, 183, 120, 0.75)";
    context.lineWidth = Math.max(0.8, 1.5 * scale);
    for (let line = -1; line <= 1; line += 1) {
      const y = line * height * 0.2;
      context.beginPath();
      context.moveTo(-width * 0.34, y);
      context.quadraticCurveTo(0, y - height * 0.12, width * 0.32, y);
      context.stroke();
    }

    const endX = width * 0.39;
    context.fillStyle = "#d4a36a";
    context.beginPath();
    context.ellipse(endX, 0, height * 0.19, height * 0.32, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#69432c";
    context.lineWidth = Math.max(0.8, scale);
    context.stroke();
    context.beginPath();
    context.ellipse(endX, 0, height * 0.09, height * 0.17, 0, 0, Math.PI * 2);
    context.stroke();
  } else {
    const stone = context.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2);
    stone.addColorStop(0, "#c3d0c8");
    stone.addColorStop(0.45, "#84968f");
    stone.addColorStop(1, "#536660");
    const vertices = [
      [-0.5, 0.18],
      [-0.4, -0.2],
      [-0.17, -0.45],
      [0.16, -0.5],
      [0.43, -0.23],
      [0.5, 0.16],
      [0.24, 0.45],
      [-0.2, 0.4]
    ];

    context.fillStyle = stone;
    context.beginPath();
    context.moveTo(vertices[0][0] * width, vertices[0][1] * height);
    for (let i = 1; i < vertices.length; i += 1) {
      context.lineTo(vertices[i][0] * width, vertices[i][1] * height);
    }
    context.closePath();
    context.fill();
    context.strokeStyle = "#40514d";
    context.lineWidth = Math.max(1, 2 * scale);
    context.stroke();

    context.fillStyle = "rgba(236, 244, 232, 0.4)";
    context.beginPath();
    context.ellipse(-width * 0.12, -height * 0.17, width * 0.19, height * 0.12, -0.25, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(54, 72, 67, 0.55)";
    context.lineWidth = Math.max(0.8, scale);
    context.beginPath();
    context.moveTo(-width * 0.24, height * 0.19);
    context.quadraticCurveTo(0, height * 0.34, width * 0.27, height * 0.16);
    context.stroke();
  }

  context.restore();
}

function drawObstacles() {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  obstacles.forEach(function (obstacle) {
    drawObstacle(obstacle, scale);
  });
}

function drawPowerUps(time) {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  powerUps.forEach(function (powerUp) {
    const definition = powerUpDefinitions[powerUp.type];
    const radius = powerUp.radius * scale;
    const centerX = powerUp.x * canvasWidth;
    const centerY = powerUp.y * canvasHeight;
    const pulse = 1 + Math.sin(time / 180 + centerX) * 0.06;
    context.save();
    context.translate(centerX, centerY);
    context.scale(pulse, pulse);
    context.shadowColor = definition.color;
    context.shadowBlur = Math.max(4, radius * 0.8);
    context.fillStyle = definition.color;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = "rgba(8, 58, 79, 0.76)";
    context.beginPath();
    context.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#f4fffc";
    context.lineWidth = Math.max(1, scale * 2);
    context.lineCap = "round";
    context.lineJoin = "round";

    if (powerUp.type === "shield") {
      context.beginPath();
      context.moveTo(0, -radius * 0.48);
      context.lineTo(radius * 0.38, -radius * 0.3);
      context.lineTo(radius * 0.3, radius * 0.2);
      context.lineTo(0, radius * 0.48);
      context.lineTo(-radius * 0.3, radius * 0.2);
      context.lineTo(-radius * 0.38, -radius * 0.3);
      context.closePath();
      context.stroke();
    } else if (powerUp.type === "speedBoost") {
      context.fillStyle = "#fff3c9";
      context.beginPath();
      context.moveTo(radius * 0.12, -radius * 0.48);
      context.lineTo(-radius * 0.25, radius * 0.04);
      context.lineTo(-radius * 0.02, radius * 0.04);
      context.lineTo(-radius * 0.15, radius * 0.45);
      context.lineTo(radius * 0.28, -radius * 0.12);
      context.lineTo(radius * 0.04, -radius * 0.12);
      context.closePath();
      context.fill();
    } else {
      context.beginPath();
      context.moveTo(-radius * 0.46, -radius * 0.12);
      context.quadraticCurveTo(-radius * 0.25, -radius * 0.36, 0, -radius * 0.12);
      context.quadraticCurveTo(radius * 0.25, radius * 0.12, radius * 0.46, -radius * 0.12);
      context.moveTo(-radius * 0.46, radius * 0.2);
      context.quadraticCurveTo(-radius * 0.25, -radius * 0.04, 0, radius * 0.2);
      context.quadraticCurveTo(radius * 0.25, radius * 0.44, radius * 0.46, radius * 0.2);
      context.stroke();
    }

    context.restore();
  });
}

function updateSafeZoneState() {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const centerX = player.x + player.width * scale / 2;
  const centerY = player.y + player.height * scale / 2;
  let safeZoneIndex = -1;

  for (let i = 0; i < safeZones.length; i += 1) {
    const zone = safeZones[i];
    const halfWidth = zone.width * scale / 2;
    const halfHeight = zone.height * scale / 2;
    if (
      centerX >= zone.x * canvasWidth - halfWidth
      && centerX <= zone.x * canvasWidth + halfWidth
      && centerY >= zone.y * canvasHeight - halfHeight
      && centerY <= zone.y * canvasHeight + halfHeight
    ) {
      safeZoneIndex = i;
      break;
    }
  }

  const enteredSafeZone = safeZoneIndex >= 0 && !player.isInSafeZone;
  player.safeZoneIndex = safeZoneIndex;
  player.isInSafeZone = safeZoneIndex >= 0;

  if (enteredSafeZone) {
    player.currentDrift = 0;
    player.collisionSlowRemaining = 0;
    player.collisionFlashUntil = 0;
    player.isColliding = false;
    collisionWasActive = false;
  }
}

function beginNextLevel(time) {
  riverCrossed = false;
  nextLevelStartsAt = null;
  levelStartMessageUntil = time + levelStartMessageDuration;
  currentChangedAt = time;
  currentStrengthChangedAt = time;
  clearMovementInputs();
  positionPlayerAtStart();

  player.currentDrift = 0;
  player.isColliding = false;
  player.collisionSlowRemaining = 0;
  player.collisionFlashUntil = 0;
  player.isInSafeZone = false;
  player.safeZoneIndex = -1;
  player.damageRecoveryRemaining = 0;
  collisionWasActive = false;

  generateObstacles();
  powerUps.length = 0;
  nextPowerUpSpawnAt = gameTimerRunning
    ? time + randomBetween(3000, 5500)
    : null;
  powerUpMessage = "";
  powerUpMessageUntil = 0;
  playSoundEffect("levelUp");
}

function updateRiverCrossing(time) {
  if (riverCrossed) {
    if (nextLevelStartsAt !== null && time >= nextLevelStartsAt) {
      if (lives > 0) {
        beginNextLevel(time);
      } else {
        nextLevelStartsAt = null;
      }
    }
    return;
  }

  if (lives === 0) {
    return;
  }

  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const centerX = player.x + player.width * scale / 2;
  const playerBottom = player.y + (player.height + 6) * scale;
  const destinationLandEdge = getShoreY("top", centerX, time) - 9;
  if (playerBottom <= destinationLandEdge) {
    riverCrossed = true;
    playSoundEffect("crossing");
    score += riverCrossingPoints;
    if (currentLevel >= finalRiverLevel) {
      updateGameTimer(time);
      winGame();
      return;
    }

    currentLevel += 1;
    levelStartMessageUntil = 0;
    nextLevelStartsAt = time + levelTransitionDuration;
  }
}

function drawSafeZones() {
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);

  safeZones.forEach(function (zone, index) {
    const width = zone.width * scale;
    const height = zone.height * scale;
    const centerX = zone.x * canvasWidth;
    const centerY = zone.y * canvasHeight;
    const isActive = player.safeZoneIndex === index;

    context.save();
    context.translate(centerX, centerY);
    if (isActive) {
      context.shadowColor = "rgba(181, 255, 115, 0.9)";
      context.shadowBlur = 12 * scale;
    }
    context.fillStyle = "rgba(20, 45, 37, 0.35)";
    context.beginPath();
    context.roundRect(-width / 2, -height / 2 + 3 * scale, width, height, 8 * scale);
    context.fill();

    const boards = context.createLinearGradient(0, -height / 2, 0, height / 2);
    boards.addColorStop(0, "#e1bd7c");
    boards.addColorStop(0.5, "#bb8954");
    boards.addColorStop(1, "#8c5c39");
    context.fillStyle = boards;
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, 8 * scale);
    context.fill();
    context.strokeStyle = isActive ? "#d7ff8b" : "#593b28";
    context.lineWidth = Math.max(1.5, 2.5 * scale);
    context.stroke();
    context.shadowBlur = 0;

    context.strokeStyle = "rgba(79, 49, 30, 0.55)";
    context.lineWidth = Math.max(0.8, scale);
    for (let plank = -1; plank <= 1; plank += 1) {
      const y = plank * height * 0.22;
      context.beginPath();
      context.moveTo(-width * 0.42, y);
      context.lineTo(width * 0.42, y);
      context.stroke();
    }

    context.fillStyle = "#294e3d";
    context.font = `bold ${Math.max(8, 12 * scale)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("REST", 0, 0);
    context.restore();
  });
}

function drawBank(side, time) {
  const isTopBank = side === "top";
  const theme = getLevelTheme();
  const points = [];

  for (let x = 0; x < canvasWidth; x += 8) {
    points.push(x);
  }
  points.push(canvasWidth);

  const grassEdge = function (x) {
    return getShoreY(side, x, time) + (isTopBank ? -9 : 9);
  };
  const waterEdge = function (x) {
    return getShoreY(side, x, time) + (isTopBank ? 7 : -7);
  };

  const grass = context.createLinearGradient(0, 0, canvasWidth, canvasHeight);
  const grassColors = isTopBank ? theme.topGrass : theme.bottomGrass;
  grass.addColorStop(0, grassColors[0]);
  grass.addColorStop(1, grassColors[1]);
  context.fillStyle = grass;
  context.beginPath();
  if (isTopBank) {
    context.moveTo(0, 0);
    context.lineTo(canvasWidth, 0);
    context.lineTo(canvasWidth, grassEdge(canvasWidth));
    points.slice().reverse().forEach(function (x) {
      context.lineTo(x, grassEdge(x));
    });
    context.lineTo(0, grassEdge(0));
  } else {
    context.moveTo(0, canvasHeight);
    context.lineTo(canvasWidth, canvasHeight);
    context.lineTo(canvasWidth, grassEdge(canvasWidth));
    points.slice().reverse().forEach(function (x) {
      context.lineTo(x, grassEdge(x));
    });
    context.lineTo(0, grassEdge(0));
  }
  context.closePath();
  context.fill();

  context.fillStyle = theme.sand;
  context.beginPath();
  context.moveTo(0, grassEdge(0));
  points.forEach(function (y) {
    context.lineTo(y, grassEdge(y));
  });
  points.slice().reverse().forEach(function (y) {
    context.lineTo(y, waterEdge(y));
  });
  context.closePath();
  context.fill();

  const scale = Math.max(0.65, Math.min(1.2, canvasWidth / 600));
  for (let i = 0; i < 36; i += 1) {
    const x = (i * 131 + 47) % Math.max(1, canvasWidth);
    const landDepth = canvasHeight * 0.13;
    const y = isTopBank
      ? canvasHeight * 0.045 + ((i * 37) % Math.max(1, landDepth))
      : canvasHeight * 0.825 + ((i * 41) % Math.max(1, landDepth));

    if (i % 6 === 0) {
      context.fillStyle = "#806d54";
      context.beginPath();
      context.ellipse(x, y, 5 * scale, 3 * scale, -0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(224, 211, 165, 0.55)";
      context.beginPath();
      context.ellipse(x - scale, y - scale, 2 * scale, scale, -0.2, 0, Math.PI * 2);
      context.fill();
      continue;
    }

    context.lineWidth = 1.4 * scale;
    context.strokeStyle = i % 2 === 0 ? "#2f783d" : "#9bd66a";
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x - 3 * scale, y - 6 * scale);
    context.moveTo(x, y);
    context.lineTo(x + 2 * scale, y - 8 * scale);
    context.stroke();

    if (i % 7 === 0) {
      context.fillStyle = "#f3d66f";
      context.beginPath();
      context.arc(x + 2 * scale, y - 8 * scale, 2 * scale, 0, Math.PI * 2);
      context.fill();
    }
  }

  const labelWidth = Math.min(canvasWidth * 0.3, 170);
  const labelHeight = Math.max(22, canvasHeight * 0.055);
  const labelX = (canvasWidth - labelWidth) / 2;
  const labelY = isTopBank ? canvasHeight * 0.11 : canvasHeight * 0.89 - labelHeight;
  context.fillStyle = "rgba(24, 82, 48, 0.82)";
  context.fillRect(labelX, labelY, labelWidth, labelHeight);
  context.fillStyle = "#f4f4cf";
  let labelFontSize = canvasWidth < 420 ? 9 : 13;
  const labelText = isTopBank ? `LEVEL ${currentLevel}: DESTINATION` : "START";
  context.font = `bold ${labelFontSize}px system-ui, sans-serif`;
  while (context.measureText(labelText).width > labelWidth - 8 && labelFontSize > 7) {
    labelFontSize -= 0.5;
    context.font = `bold ${labelFontSize}px system-ui, sans-serif`;
  }
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(labelText, labelX + labelWidth / 2, labelY + labelHeight / 2, labelWidth - 8);
}

function drawPlayer(time) {
  if (time < player.collisionFlashUntil && Math.floor(time / 90) % 2 === 0) {
    return;
  }

  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const centerX = player.x + player.width * scale / 2;
  const top = player.y;
  const feetY = top + player.height * scale;
  const outline = "#263b42";

  context.fillStyle = "rgba(25, 55, 42, 0.28)";
  context.beginPath();
  context.ellipse(centerX, feetY + 2 * scale, 16 * scale, 4 * scale, 0, 0, Math.PI * 2);
  context.fill();

  context.lineCap = "round";
  context.lineWidth = 7 * scale;
  context.strokeStyle = "#294e72";
  context.beginPath();
  context.moveTo(centerX - 5 * scale, top + 39 * scale);
  context.lineTo(centerX - 6 * scale, feetY - 7 * scale);
  context.moveTo(centerX + 5 * scale, top + 39 * scale);
  context.lineTo(centerX + 7 * scale, feetY - 7 * scale);
  context.stroke();

  context.lineWidth = 5 * scale;
  context.strokeStyle = "#3e342c";
  context.beginPath();
  context.moveTo(centerX - 6 * scale, feetY - 7 * scale);
  context.lineTo(centerX - 10 * scale, feetY - 3 * scale);
  context.moveTo(centerX + 7 * scale, feetY - 7 * scale);
  context.lineTo(centerX + 11 * scale, feetY - 3 * scale);
  context.stroke();

  context.fillStyle = "#b66b3e";
  context.beginPath();
  context.roundRect(centerX + 7 * scale, top + 25 * scale, 11 * scale, 20 * scale, 4 * scale);
  context.fill();
  context.strokeStyle = outline;
  context.lineWidth = 1.5 * scale;
  context.stroke();

  context.fillStyle = "#f08a3c";
  context.beginPath();
  context.moveTo(centerX - 10 * scale, top + 24 * scale);
  context.lineTo(centerX - 7 * scale, top + 19 * scale);
  context.lineTo(centerX + 7 * scale, top + 19 * scale);
  context.lineTo(centerX + 11 * scale, top + 24 * scale);
  context.lineTo(centerX + 8 * scale, top + 41 * scale);
  context.lineTo(centerX - 8 * scale, top + 41 * scale);
  context.closePath();
  context.fill();
  context.strokeStyle = outline;
  context.lineWidth = 2 * scale;
  context.stroke();

  context.lineCap = "round";
  context.lineWidth = 6 * scale;
  context.strokeStyle = "#f2b27f";
  context.beginPath();
  context.moveTo(centerX - 10 * scale, top + 25 * scale);
  context.lineTo(centerX - 15 * scale, top + 37 * scale);
  context.moveTo(centerX + 10 * scale, top + 25 * scale);
  context.lineTo(centerX + 15 * scale, top + 36 * scale);
  context.stroke();

  context.fillStyle = "#f2b27f";
  context.beginPath();
  context.arc(centerX, top + 12 * scale, 9 * scale, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = outline;
  context.lineWidth = 1.5 * scale;
  context.stroke();

  context.fillStyle = "#46352d";
  context.beginPath();
  context.arc(centerX, top + 9 * scale, 9 * scale, Math.PI, Math.PI * 2);
  context.lineTo(centerX + 8 * scale, top + 12 * scale);
  context.quadraticCurveTo(centerX, top + 7 * scale, centerX - 8 * scale, top + 12 * scale);
  context.closePath();
  context.fill();

  context.fillStyle = outline;
  context.beginPath();
  context.arc(centerX - 3 * scale, top + 13 * scale, 1 * scale, 0, Math.PI * 2);
  context.arc(centerX + 3 * scale, top + 13 * scale, 1 * scale, 0, Math.PI * 2);
  context.fill();
}

function updatePlayer(deltaSeconds, time) {
  if (riverCrossed) {
    player.currentDrift = 0;
    return;
  }

  let horizontal = 0;
  let vertical = 0;

  if (pressedKeys.has("arrowleft") || pressedKeys.has("a") || swipeKeys.has("arrowleft")) {
    horizontal -= 1;
  }
  if (pressedKeys.has("arrowright") || pressedKeys.has("d") || swipeKeys.has("arrowright")) {
    horizontal += 1;
  }
  if (pressedKeys.has("arrowup") || pressedKeys.has("w") || swipeKeys.has("arrowup")) {
    vertical -= 1;
  }
  if (pressedKeys.has("arrowdown") || pressedKeys.has("s") || swipeKeys.has("arrowdown")) {
    vertical += 1;
  }

  const directionLength = Math.hypot(horizontal, vertical);
  const scale = Math.min(canvasWidth / 800, canvasHeight / 600);
  const centerX = player.x + player.width * scale / 2;
  const centerY = player.y + player.height * scale / 2;
  const inRiver = centerY > getShoreY("top", centerX, time) + 7
    && centerY < getShoreY("bottom", centerX, time) - 7;
  const currentProtectionActive = activePowerUps.currentProtection > 0;
  const targetDrift = inRiver && !player.isInSafeZone && !currentProtectionActive
    ? currentDirection * player.speed * scale
      * currentStrengthLevels[currentStrengthIndex].playerDrift
      * getCurrentStrengthMultiplier()
    : 0;
  const driftTransition = 1 - Math.exp(-6 * deltaSeconds);
  if (currentProtectionActive) {
    player.currentDrift = 0;
  } else {
    player.currentDrift += (targetDrift - player.currentDrift) * driftTransition;
  }

  const movementMultiplier = player.collisionSlowRemaining > 0 ? 0.3 : 1;
  player.collisionSlowRemaining = Math.max(0, player.collisionSlowRemaining - deltaSeconds);
  player.damageRecoveryRemaining = Math.max(0, player.damageRecoveryRemaining - deltaSeconds);
  const speedMultiplier = activePowerUps.speedBoost > 0 ? 1.5 : 1;
  const inputSpeed = directionLength > 0
    ? player.speed * speedMultiplier * scale / directionLength
    : 0;
  const horizontalDistance = (horizontal * inputSpeed + player.currentDrift) * deltaSeconds * movementMultiplier;
  const verticalDistance = vertical * inputSpeed * deltaSeconds * movementMultiplier;
  const maxX = Math.max(0, canvasWidth - player.width * scale);
  const maxY = Math.max(0, canvasHeight - (player.height + 6) * scale);
  player.x = Math.max(0, Math.min(maxX, player.x + horizontalDistance));
  player.y = Math.max(0, Math.min(maxY, player.y + verticalDistance));
}

function drawGameScene(time) {
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  drawWater(time);
  drawCurrentArrows();
  drawBank("top", time);
  drawBank("bottom", time);
  drawObstacles();
  drawPowerUps(time);
  drawSafeZones();
  drawLives();
  drawScore();
  drawGameTimer();
  drawCurrentIndicator(time);
  drawPlayer(time);
  drawPowerUpHUD(time);
}

function render(time) {
  if (!gameStarted) {
    previousFrameTime = time;
    return;
  }

  if (gameOver || gameWon) {
    previousFrameTime = time;
    return;
  }

  if (gamePaused) {
    previousFrameTime = time;
    window.requestAnimationFrame(render);
    return;
  }

  const gameTime = getGameTime(time);
  const deltaSeconds = previousFrameTime === null
    ? 0
    : Math.min((time - previousFrameTime) / 1000, 0.05);
  previousFrameTime = time;
  updateCurrentDirection(gameTime);
  updateCurrentStrength(gameTime, deltaSeconds);
  updateObstacles(deltaSeconds);
  updatePlayer(deltaSeconds, gameTime);
  updateSafeZoneState();
  updatePowerUps(gameTime, deltaSeconds);
  updateCollisionResponse(gameTime);
  updateRiverCrossing(gameTime);
  if (gameWon) {
    previousFrameTime = time;
    return;
  }

  updateGameTimer(gameTime);
  if (lives === 0) {
    endGame();
    return;
  }
  updateAmbientAudio();

  drawGameScene(gameTime);
  window.requestAnimationFrame(render);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

if ("serviceWorker" in navigator && window.isSecureContext) {
  const applicationBase = new URL("./", document.baseURI);
  navigator.serviceWorker.register(new URL("service-worker.js", applicationBase), {
    scope: applicationBase.pathname
  }).catch(function (error) {
    console.error("River Rush offline support could not be enabled:", error);
  });
}
