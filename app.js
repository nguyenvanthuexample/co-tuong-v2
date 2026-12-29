const INITIAL = [
  ["r", "n", "b", "a", "k", "a", "b", "n", "r"],
  ["", "", "", "", "", "", "", "", ""],
  ["", "c", "", "", "", "", "", "c", ""],
  ["p", "", "p", "", "p", "", "p", "", "p"],
  ["", "", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", "", ""],
  ["P", "", "P", "", "P", "", "P", "", "P"],
  ["", "C", "", "", "", "", "", "C", ""],
  ["", "", "", "", "", "", "", "", ""],
  ["R", "N", "B", "A", "K", "A", "B", "N", "R"]
];

const LABELS = {
  han: {
    K: "帥", A: "仕", B: "相", N: "傌", R: "俥", C: "炮", P: "兵",
    k: "將", a: "士", b: "象", n: "馬", r: "車", c: "砲", p: "卒"
  },
  vi: {
    K: "Tg", A: "Sĩ", B: "Tự", N: "Mã", R: "Xe", C: "Ph", P: "Bt",
    k: "Tg", a: "Sĩ", b: "Tự", n: "Mã", r: "Xe", c: "Ph", p: "Ch"
  }
};

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const depthEl = document.getElementById("depth");
const labelEl = document.getElementById("labelMode");
const undoBtn = document.getElementById("undoBtn");
const newBtn = document.getElementById("newBtn");

const worker = new Worker("./ai-worker.js");
worker.onerror = (err) => {
  statusEl.textContent = "Lỗi AI dòng " + err.lineno + ": " + err.message;
};

let board = INITIAL.map((r) => r.slice());
let history = [];
let turn = "r";
let selected = null;
let validMoves = [];
let lastMove = null;
let gameOver = false;

const W = 540, H = 600, PAD = 34;
const CELL = (W - PAD * 2) / 8;
canvas.width = W;
canvas.height = H;

function pos(r, c) {
  return [PAD + c * CELL, PAD + r * CELL];
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#e8bc79";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#4d2b10";
  ctx.lineWidth = 2;

  for (let r = 0; r < 10; r++) {
    const [x1, y] = pos(r, 0);
    const [x2] = pos(r, 8);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  for (let c = 0; c < 9; c++) {
    const [x, y0] = pos(0, c);
    const [, y4] = pos(4, c);
    const [, y5] = pos(5, c);
    const [, y9] = pos(9, c);
    ctx.beginPath();
    if (c === 0 || c === 8) {
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y9);
    } else {
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y4);
      ctx.moveTo(x, y5);
      ctx.lineTo(x, y9);
    }
    ctx.stroke();
  }

  const palaces = [
    [[0, 3], [2, 5]], [[0, 5], [2, 3]],
    [[7, 3], [9, 5]], [[7, 5], [9, 3]]
  ];
  for (const [a, b] of palaces) {
    const [x1, y1] = pos(a[0], a[1]);
    const [x2, y2] = pos(b[0], b[1]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.fillStyle = "#4d2b10";
  ctx.font = "bold 24px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("楚 河", PAD + CELL * 2, PAD + CELL * 4.5);
  ctx.fillText("漢 界", PAD + CELL * 6, PAD + CELL * 4.5);

  if (lastMove) {
    ctx.strokeStyle = "rgba(33, 128, 70, 0.75)";
    ctx.lineWidth = 3;
    for (const [rr, cc] of [[lastMove[0], lastMove[1]], [lastMove[2], lastMove[3]]]) {
      const [x, y] = pos(rr, cc);
      ctx.beginPath();
      ctx.arc(x, y, CELL * 0.44, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (selected) {
    const targets = validMoves.filter((m) => m[0] === selected[0] && m[1] === selected[1]);
    for (const m of targets) {
      const [x, y] = pos(m[2], m[3]);
      ctx.fillStyle = board[m[2]][m[3]] ? "rgba(180, 30, 30, 0.35)" : "rgba(33, 128, 70, 0.55)";
      ctx.beginPath();
      ctx.arc(x, y, board[m[2]][m[3]] ? CELL * 0.45 : 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const mode = labelEl.value;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) continue;
      const [x, y] = pos(r, c);
      const red = p === p.toUpperCase();
      const isSel = selected && selected[0] === r && selected[1] === c;

      ctx.fillStyle = isSel ? "#fff2c2" : "#f7ebd2";
      ctx.strokeStyle = red ? "#9e1c1c" : "#1f1f1f";
      ctx.lineWidth = isSel ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(x, y, CELL * 0.41, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = red ? "#9e1c1c" : "#1f1f1f";
      ctx.font = mode === "han" ? "bold 27px serif" : "bold 17px sans-serif";
      ctx.fillText(LABELS[mode][p], x, y + 1);
    }
  }
}

function requestTurnState() {
  worker.postMessage({ type: "legal", board, side: turn });
}

function commitMove(m) {
  history.push({ board: board.map((r) => r.slice()), lastMove });
  board[m[2]][m[3]] = board[m[0]][m[1]];
  board[m[0]][m[1]] = "";
  lastMove = m;
  selected = null;
  turn = turn === "r" ? "b" : "r";
  draw();
  requestTurnState();
}

worker.onmessage = (e) => {
  if (e.data.type === "legal") {
    validMoves = e.data.moves;
    if (validMoves.length === 0) {
      gameOver = true;
      statusEl.textContent = turn === "r" ? "Bạn đã thua (chiếu bí)" : "Bạn thắng! AI hết nước";
      draw();
      return;
    }
    if (turn === "r") {
      statusEl.textContent = e.data.inCheck ? "Đang bị chiếu! Lượt bạn" : "Lượt của bạn (Đỏ)";
      draw();
    } else {
      statusEl.textContent = "AI đang tính nước...";
      worker.postMessage({ type: "best", board, depth: Number(depthEl.value) });
    }
  } else if (e.data.type === "best" && turn === "b" && !gameOver) {
    if (e.data.move) commitMove(e.data.move);
  }
};

canvas.addEventListener("pointerdown", (e) => {
  if (turn !== "r" || gameOver) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  const c = Math.round((x - PAD) / CELL);
  const r = Math.round((y - PAD) / CELL);
  if (r < 0 || r > 9 || c < 0 || c > 8) return;

  if (selected) {
    const move = validMoves.find(
      (m) => m[0] === selected[0] && m[1] === selected[1] && m[2] === r && m[3] === c
    );
    if (move) {
      commitMove(move);
      return;
    }
  }

  const p = board[r][c];
  if (p && p === p.toUpperCase()) {
    selected = [r, c];
  } else {
    selected = null;
  }
  draw();
});

undoBtn.addEventListener("click", () => {
  if (turn !== "r" || history.length < 2) return;
  history.pop();
  const prev = history.pop();
  board = prev.board;
  lastMove = prev.lastMove;
  selected = null;
  gameOver = false;
  requestTurnState();
});

newBtn.addEventListener("click", () => {
  board = INITIAL.map((r) => r.slice());
  history = [];
  turn = "r";
  selected = null;
  lastMove = null;
  gameOver = false;
  requestTurnState();
});

labelEl.addEventListener("change", draw);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js");
}

draw();
requestTurnState();
