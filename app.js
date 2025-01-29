const canvas = document.getElementById("terrain");
const ctx = canvas.getContext("2d");

const thresholdInput = document.getElementById("threshold");
const scaleInput = document.getElementById("scale");
const flowInput = document.getElementById("flow");
const cellInput = document.getElementById("cell");

const thresholdVal = document.getElementById("thresholdVal");
const scaleVal = document.getElementById("scaleVal");
const flowVal = document.getElementById("flowVal");
const cellVal = document.getElementById("cellVal");

let seed = Math.random() * 1000;

function syncLabels() {
  thresholdVal.textContent = Number(thresholdInput.value).toFixed(2);
  scaleVal.textContent = Number(scaleInput.value).toFixed(2);
  flowVal.textContent = Number(flowInput.value).toFixed(1);
  cellVal.textContent = cellInput.value;
}

function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function noise(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + 1;
  const y1 = y0 + 1;

  const sx = smoothstep(x - x0);
  const sy = smoothstep(y - y0);

  const n00 = hash(x0, y0);
  const n10 = hash(x1, y0);
  const n01 = hash(x0, y1);
  const n11 = hash(x1, y1);

  const ix0 = n00 + (n10 - n00) * sx;
  const ix1 = n01 + (n11 - n01) * sx;
  return ix0 + (ix1 - ix0) * sy;
}

function fbm(x, y) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;

  for (let i = 0; i < 5; i += 1) {
    value += amp * noise(x * freq, y * freq);
    amp *= 0.5;
    freq *= 2;
  }

  return value;
}

function lerpPoint(p1, p2, v1, v2, threshold) {
  const t = (threshold - v1) / ((v2 - v1) || 1e-6);
  return {
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t
  };
}

function drawSegments(config, edges) {
  for (const [a, b] of config) {
    const p1 = edges[a];
    const p2 = edges[b];
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
}

function render(ts) {
  const threshold = Number(thresholdInput.value);
  const baseScale = Number(scaleInput.value);
  const flow = Number(flowInput.value);
  const cell = Number(cellInput.value);
  const t = ts * 0.00035 * flow;

  const cols = Math.floor(canvas.width / cell);
  const rows = Math.floor(canvas.height / cell);

  const field = Array.from({ length: rows + 1 }, () => new Float32Array(cols + 1));

  for (let y = 0; y <= rows; y += 1) {
    for (let x = 0; x <= cols; x += 1) {
      const nx = x * baseScale;
      const ny = y * baseScale;
      const value = fbm(nx + t * 0.8, ny - t * 0.55);
      field[y][x] = value;
    }
  }

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#08141d");
  bg.addColorStop(0.65, "#0f2836");
  bg.addColorStop(1, "#091922");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.lineWidth = 2;

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const v0 = field[y][x];
      const v1 = field[y][x + 1];
      const v2 = field[y + 1][x + 1];
      const v3 = field[y + 1][x];

      const p0 = { x: x * cell, y: y * cell };
      const p1 = { x: (x + 1) * cell, y: y * cell };
      const p2 = { x: (x + 1) * cell, y: (y + 1) * cell };
      const p3 = { x: x * cell, y: (y + 1) * cell };

      const b0 = v0 > threshold ? 1 : 0;
      const b1 = v1 > threshold ? 1 : 0;
      const b2 = v2 > threshold ? 1 : 0;
      const b3 = v3 > threshold ? 1 : 0;
      const state = b0 * 8 + b1 * 4 + b2 * 2 + b3;

      if (state === 0 || state === 15) {
        continue;
      }

      const edges = {
        top: lerpPoint(p0, p1, v0, v1, threshold),
        right: lerpPoint(p1, p2, v1, v2, threshold),
        bottom: lerpPoint(p3, p2, v3, v2, threshold),
        left: lerpPoint(p0, p3, v0, v3, threshold)
      };

      const hue = 170 + ((v0 + v1 + v2 + v3) * 100) % 120;
      ctx.strokeStyle = `hsla(${hue}, 92%, 70%, 0.9)`;

      const table = {
        1: [["left", "bottom"]],
        2: [["bottom", "right"]],
        3: [["left", "right"]],
        4: [["top", "right"]],
        5: [["top", "left"], ["bottom", "right"]],
        6: [["top", "bottom"]],
        7: [["top", "left"]],
        8: [["top", "left"]],
        9: [["top", "bottom"]],
        10: [["top", "right"], ["left", "bottom"]],
        11: [["top", "right"]],
        12: [["left", "right"]],
        13: [["bottom", "right"]],
        14: [["left", "bottom"]]
      };

      drawSegments(table[state], edges);
    }
  }

  requestAnimationFrame(render);
}

[thresholdInput, scaleInput, flowInput, cellInput].forEach((el) => {
  el.addEventListener("input", syncLabels);
  el.addEventListener("change", syncLabels);
});

document.getElementById("regenerate").addEventListener("click", () => {
  seed = Math.random() * 1000;
});

syncLabels();
requestAnimationFrame(render);
