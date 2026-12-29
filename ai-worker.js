const VAL = { k: 10000, r: 900, c: 450, n: 400, b: 200, a: 200, p: 100 };
const parsePST = (rows) => rows.map((line) => line.trim().split(/\s+/).map(Number));

const PST = {
  p: parsePST([
    "9 9 9 11 13 11 9 9 9",
    "19 24 34 42 44 42 34 24 19",
    "19 24 32 37 37 37 32 24 19",
    "19 23 27 29 30 29 27 23 19",
    "14 18 20 27 29 27 20 18 14",
    "7 0 13 0 16 0 13 0 7",
    "7 0 7 0 15 0 7 0 7",
    "0 0 0 0 0 0 0 0 0",
    "0 0 0 0 0 0 0 0 0",
    "0 0 0 0 0 0 0 0 0"
  ]),
  n: parsePST([
    "4 8 16 12 4 12 16 8 4",
    "4 10 28 16 8 16 28 10 4",
    "12 14 16 20 18 20 16 14 12",
    "8 24 18 24 20 24 18 24 8",
    "6 16 14 18 16 18 14 16 6",
    "4 12 16 14 12 14 16 12 4",
    "2 6 8 6 10 6 8 6 2",
    "4 2 8 8 4 8 8 2 4",
    "0 2 4 4 -2 4 4 2 0",
    "0 -4 0 0 0 0 0 -4 0"
  ]),
  c: parsePST([
    "6 4 0 -10 -12 -10 0 4 6",
    "2 2 0 -4 -14 -4 0 2 2",
    "2 2 0 -10 -8 -10 0 2 2",
    "0 0 -2 4 10 4 -2 0 0",
    "0 0 0 2 8 2 0 0 0",
    "-2 0 4 2 6 2 4 0 -2",
    "0 0 0 2 4 2 0 0 0",
    "4 0 8 6 10 6 8 0 4",
    "0 2 4 6 6 6 4 2 0",
    "0 0 2 6 6 6 2 0 0"
  ]),
  r: parsePST([
    "14 14 12 18 16 18 12 14 14",
    "16 20 18 24 26 24 18 20 16",
    "12 12 12 18 18 18 12 12 12",
    "12 18 16 22 22 22 16 18 12",
    "12 14 12 18 18 18 12 14 12",
    "12 16 14 20 20 20 14 16 12",
    "6 10 8 14 14 14 8 10 6",
    "4 8 6 14 12 14 6 8 4",
    "8 4 8 16 8 16 8 4 8",
    "-2 10 6 14 12 14 6 10 -2"
  ])
};

const tt = new Map();
let stopAt = 0;
let aborted = false;

function cloneBoard(b) {
  return b.map((row) => row.slice());
}

function inside(r, c) {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}

function isRed(p) {
  return p && p === p.toUpperCase();
}

function sideOf(p) {
  if (!p) return null;
  return isRed(p) ? "r" : "b";
}

function boardKey(b, side) {
  let s = side;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) s += b[r][c] || ".";
  }
  return s;
}

function findKing(b, side) {
  const target = side === "r" ? "K" : "k";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (b[r][c] === target) return [r, c];
    }
  }
  return null;
}

function kingsFacing(b) {
  const rk = findKing(b, "r");
  const bk = findKing(b, "b");
  if (!rk || !bk || rk[1] !== bk[1]) return false;
  const col = rk[1];
  for (let r = bk[0] + 1; r < rk[0]; r++) {
    if (b[r][col]) return false;
  }
  return true;
}

function pseudoMovesFrom(b, r, c) {
  const p = b[r][c];
  if (!p) return [];
  const side = sideOf(p);
  const type = p.toLowerCase();
  const out = [];
  const push = (nr, nc) => {
    if (!inside(nr, nc)) return;
    if (sideOf(b[nr][nc]) === side) return;
    out.push([r, c, nr, nc]);
  };

  if (type === "k") {
    const rMin = side === "r" ? 7 : 0;
    const rMax = side === "r" ? 9 : 2;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= rMin && nr <= rMax && nc >= 3 && nc <= 5) push(nr, nc);
    }
  } else if (type === "a") {
    const rMin = side === "r" ? 7 : 0;
    const rMax = side === "r" ? 9 : 2;
    for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= rMin && nr <= rMax && nc >= 3 && nc <= 5) push(nr, nc);
    }
  } else if (type === "b") {
    const rMin = side === "r" ? 5 : 0;
    const rMax = side === "r" ? 9 : 4;
    for (const [dr, dc] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= rMin && nr <= rMax && inside(nr, nc) && !b[r + dr / 2][c + dc / 2]) {
        push(nr, nc);
      }
    }
  } else if (type === "n") {
    const jumps = [
      [-2, -1, -1, 0], [-2, 1, -1, 0],
      [2, -1, 1, 0], [2, 1, 1, 0],
      [-1, -2, 0, -1], [1, -2, 0, -1],
      [-1, 2, 0, 1], [1, 2, 0, 1]
    ];
    for (const [dr, dc, lr, lc] of jumps) {
      if (inside(r + lr, c + lc) && !b[r + lr][c + lc]) push(r + dr, c + dc);
    }
  } else if (type === "r") {
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nr = r + dr, nc = c + dc;
      while (inside(nr, nc)) {
        if (!b[nr][nc]) out.push([r, c, nr, nc]);
        else {
          if (sideOf(b[nr][nc]) !== side) out.push([r, c, nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === "c") {
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nr = r + dr, nc = c + dc, jumped = false;
      while (inside(nr, nc)) {
        if (!jumped) {
          if (!b[nr][nc]) out.push([r, c, nr, nc]);
          else jumped = true;
        } else if (b[nr][nc]) {
          if (sideOf(b[nr][nc]) !== side) out.push([r, c, nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === "p") {
    const dir = side === "r" ? -1 : 1;
    const crossed = side === "r" ? r <= 4 : r >= 5;
    push(r + dir, c);
    if (crossed) {
      push(r, c - 1);
      push(r, c + 1);
    }
  }
  return out;
}

function applyMove(b, m) {
  const nb = cloneBoard(b);
  nb[m[2]][m[3]] = nb[m[0]][m[1]];
  nb[m[0]][m[1]] = "";
  return nb;
}

function isInCheck(b, side) {
  if (kingsFacing(b)) return true;
  const k = findKing(b, side);
  if (!k) return true;
  const opp = side === "r" ? "b" : "r";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (sideOf(b[r][c]) === opp) {
        const ms = pseudoMovesFrom(b, r, c);
        if (ms.some((m) => m[2] === k[0] && m[3] === k[1])) return true;
      }
    }
  }
  return false;
}

function legalMoves(b, side, capturesOnly = false) {
  const all = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (sideOf(b[r][c]) === side) {
        for (const m of pseudoMovesFrom(b, r, c)) {
          if (capturesOnly && !b[m[2]][m[3]]) continue;
          const nb = applyMove(b, m);
          if (!isInCheck(nb, side)) all.push(m);
        }
      }
    }
  }
  return all;
}

function evaluate(b) {
  let score = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = b[r][c];
      if (!p) continue;
      const t = p.toLowerCase();
      const s = sideOf(p);
      let v = VAL[t];
      if (PST[t]) {
        const rr = s === "r" ? r : 9 - r;
        v += PST[t][rr][c] * 2;
      } else if (t === "a" || t === "b") {
        if (c === 4 || (t === "b" && (c === 2 || c === 6))) v += 8;
      }
      score += s === "b" ? v : -v;
    }
  }
  return score;
}

function scoreMove(b, m) {
  const victim = b[m[2]][m[3]];
  const attacker = b[m[0]][m[1]];
  if (!victim) return 0;
  return VAL[victim.toLowerCase()] * 10 - VAL[attacker.toLowerCase()];
}

function orderMoves(b, moves, hashMove = null) {
  return moves.sort((a, z) => {
    const ha = hashMove && a[0] === hashMove[0] && a[1] === hashMove[1] && a[2] === hashMove[2] && a[3] === hashMove[3] ? 1000000 : 0;
    const hz = hashMove && z[0] === hashMove[0] && z[1] === hashMove[1] && z[2] === hashMove[2] && z[3] === hashMove[3] ? 1000000 : 0;
    return (hz + scoreMove(b, z)) - (ha + scoreMove(b, a));
  });
}

function quiescence(b, alpha, beta, side, qDepth) {
  if (performance.now() > stopAt) {
    aborted = true;
    return 0;
  }
  const stand = side === "b" ? evaluate(b) : -evaluate(b);
  if (qDepth === 0) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;

  const caps = orderMoves(b, legalMoves(b, side, true));
  const opp = side === "b" ? "r" : "b";
  for (const m of caps) {
    const val = -quiescence(applyMove(b, m), -beta, -alpha, opp, qDepth - 1);
    if (aborted) return 0;
    if (val >= beta) return beta;
    if (val > alpha) alpha = val;
  }
  return alpha;
}

function negamax(b, depth, alpha, beta, side) {
  if (performance.now() > stopAt) {
    aborted = true;
    return 0;
  }
  const key = boardKey(b, side);
  const cached = tt.get(key);
  if (cached && cached.depth >= depth) {
    if (cached.flag === 0) return cached.val;
    if (cached.flag === 1 && cached.val > alpha) alpha = cached.val;
    else if (cached.flag === 2 && cached.val < beta) beta = cached.val;
    if (alpha >= beta) return cached.val;
  }

  const moves = legalMoves(b, side);
  if (moves.length === 0) return -90000 - depth;
  if (depth === 0) return quiescence(b, alpha, beta, side, 3);

  orderMoves(b, moves, cached ? cached.move : null);
  const origAlpha = alpha;
  const opp = side === "b" ? "r" : "b";
  let bestVal = -Infinity;
  let bestMove = moves[0];

  for (const m of moves) {
    const val = -negamax(applyMove(b, m), depth - 1, -beta, -alpha, opp);
    if (aborted) return 0;
    if (val > bestVal) {
      bestVal = val;
      bestMove = m;
    }
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }

  let flag = 0;
  if (bestVal <= origAlpha) flag = 2;
  else if (bestVal >= beta) flag = 1;
  if (tt.size > 40000) tt.clear();
  tt.set(key, { depth, val: bestVal, flag, move: bestMove });
  return bestVal;
}

self.onmessage = (e) => {
  const { type, board, side, depth } = e.data;
  if (type === "legal") {
    self.postMessage({
      type: "legal",
      moves: legalMoves(board, side),
      inCheck: isInCheck(board, side)
    });
    return;
  }
  if (type === "best") {
    const budgetMs = depth <= 2 ? 400 : depth === 3 ? 1500 : 4500;
    const maxDepth = depth <= 2 ? 3 : depth === 3 ? 5 : 7;
    stopAt = performance.now() + budgetMs;
    aborted = false;

    const rootMoves = orderMoves(board, legalMoves(board, "b"));
    let chosen = rootMoves[0] || null;

    for (let d = 2; d <= maxDepth; d++) {
      let bestMove = chosen;
      let bestVal = -Infinity;
      orderMoves(board, rootMoves, chosen);
      for (const m of rootMoves) {
        const val = -negamax(applyMove(board, m), d - 1, -Infinity, Infinity, "r");
        if (aborted) break;
        if (val > bestVal) {
          bestVal = val;
          bestMove = m;
        }
      }
      if (aborted) break;
      chosen = bestMove;
    }
self.postMessage({ type: "best", move: chosen });
}
};
