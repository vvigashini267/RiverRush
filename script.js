"use strict";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("River Rush game canvas was not found.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("This browser does not support the canvas required by River Rush.");
}

let canvasWidth = 0;
let canvasHeight = 0;

function getShoreX(side, y, time) {
  const isLeftBank = side === "left";
  const baseX = canvasWidth * (isLeftBank ? 0.29 : 0.71);
  const waveSize = Math.min(9, canvasWidth * 0.012);

  return baseX
    + Math.sin(y * 0.018 + time * 0.0004 + (isLeftBank ? 0 : 2)) * waveSize
    + Math.sin(y * 0.041 + time * 0.00025) * waveSize * 0.35;
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;

  canvasWidth = bounds.width;
  canvasHeight = bounds.height;
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function drawWater(time) {
  const water = context.createLinearGradient(0, 0, canvasWidth, 0);
  water.addColorStop(0, "#38b7c4");
  water.addColorStop(0.5, "#178fae");
  water.addColorStop(1, "#35b5c0");
  context.fillStyle = water;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  context.lineWidth = Math.max(1, canvasWidth * 0.002);
  context.strokeStyle = "rgba(214, 249, 244, 0.25)";

  for (let i = 0; i < 13; i += 1) {
    const baseX = canvasWidth * (0.34 + i * 0.027);
    const offset = (time * 0.025 + i * canvasHeight * 0.19) % (canvasHeight + 60) - 30;

    context.beginPath();
    for (let step = 0; step <= 6; step += 1) {
      const y = offset + step * (canvasHeight / 6);
      const x = baseX + Math.sin(y * 0.025 + i) * Math.min(5, canvasWidth * 0.008);
      if (step === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.stroke();
  }
}

function drawBank(side, time) {
  const isLeftBank = side === "left";
  const points = [];

  for (let y = 0; y < canvasHeight; y += 8) {
    points.push(y);
  }
  points.push(canvasHeight);

  const grassEdge = function (y) {
    return getShoreX(side, y, time) + (isLeftBank ? -11 : 11);
  };
  const waterEdge = function (y) {
    return getShoreX(side, y, time) + (isLeftBank ? 6 : -6);
  };

  const grass = context.createLinearGradient(0, 0, canvasWidth, canvasHeight);
  grass.addColorStop(0, "#63b94e");
  grass.addColorStop(1, "#328542");
  context.fillStyle = grass;
  context.beginPath();
  if (isLeftBank) {
    context.moveTo(0, 0);
    context.lineTo(grassEdge(0), 0);
    points.forEach(function (y) {
      context.lineTo(grassEdge(y), y);
    });
    context.lineTo(0, canvasHeight);
  } else {
    context.moveTo(canvasWidth, 0);
    context.lineTo(grassEdge(0), 0);
    points.forEach(function (y) {
      context.lineTo(grassEdge(y), y);
    });
    context.lineTo(canvasWidth, canvasHeight);
  }
  context.closePath();
  context.fill();

  context.fillStyle = "#d9c27b";
  context.beginPath();
  context.moveTo(grassEdge(0), 0);
  points.forEach(function (y) {
    context.lineTo(grassEdge(y), y);
  });
  points.slice().reverse().forEach(function (y) {
    context.lineTo(waterEdge(y), y);
  });
  context.closePath();
  context.fill();

  const tuftCount = 46;
  const scale = Math.max(0.65, Math.min(1.2, canvasWidth / 600));
  context.lineWidth = 1.4 * scale;
  for (let i = 0; i < tuftCount; i += 1) {
    const y = (i * 67 + 19) % Math.max(1, canvasHeight);
    const bankWidth = Math.max(1, canvasWidth * 0.22);
    const x = isLeftBank
      ? (i * 43 + 17) % bankWidth
      : canvasWidth - ((i * 47 + 23) % bankWidth);
    const innerEdge = grassEdge(y);
    if ((isLeftBank && x > innerEdge - 16) || (!isLeftBank && x < innerEdge + 16)) {
      continue;
    }

    context.strokeStyle = i % 2 === 0 ? "#2f783d" : "#86c95b";
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x - 3 * scale, y - 6 * scale);
    context.moveTo(x, y);
    context.lineTo(x + 2 * scale, y - 8 * scale);
    context.stroke();
  }

  const labelWidth = Math.min(canvasWidth * 0.28, 160);
  const labelHeight = Math.max(22, canvasHeight * 0.055);
  const labelX = isLeftBank ? canvasWidth * 0.14 - labelWidth / 2 : canvasWidth * 0.86 - labelWidth / 2;
  const labelY = canvasHeight * 0.5 - labelHeight / 2;
  context.fillStyle = "rgba(24, 82, 48, 0.82)";
  context.fillRect(labelX, labelY, labelWidth, labelHeight);
  context.fillStyle = "#f4f4cf";
  context.font = `bold ${canvasWidth < 420 ? 9 : 13}px system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(isLeftBank ? "START" : "DESTINATION", labelX + labelWidth / 2, labelY + labelHeight / 2);
}

function render(time) {
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  drawWater(time);
  drawBank("left", time);
  drawBank("right", time);
  window.requestAnimationFrame(render);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
window.requestAnimationFrame(render);
