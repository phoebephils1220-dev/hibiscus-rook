export type Color = "w" | "b";
type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export type Promotion = "q" | "r" | "b" | "n";
export type Move = { from: number; to: number; promotion?: Promotion; enPassant?: true; castle?: "king" | "queen" };
export type Position = { board: string[]; turn: Color; rights: string; ep: number; half: number; ply: number };
export const promotions: Promotion[] = ["q", "r", "b", "n"];
export const names: Record<string, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
export const square = (i: number) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
export const indexOfSquare = (s: string) => (8 - Number(s[1])) * 8 + "abcdefgh".indexOf(s[0]);
export const enemy = (color: Color): Color => color === "w" ? "b" : "w";
export const colorOf = (piece: string): Color => piece === piece.toUpperCase() ? "w" : "b";
const pieceFor = (kind: Kind, c: Color) => c === "w" ? kind.toUpperCase() : kind;
const inside = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8;
const idx = (x: number, y: number) => y * 8 + x;
const rookDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const bishopDirs = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const kingDirs = [...rookDirs, ...bishopDirs];
const knightDirs = [[2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]];
const values: Record<string, number> = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };

export function fromFen(fen: string): Position {
  const [pieces, active, castling, target, half, full] = fen.split(" ");
  const board = [...pieces].flatMap((c) => c === "/" ? [] : /^[1-8]$/.test(c) ? Array<string>(Number(c)).fill("") : [c]);
  return { board, turn: active === "b" ? "b" : "w", rights: castling === "-" ? "" : castling,
    ep: target === "-" ? -1 : indexOfSquare(target), half: Number(half), ply: (Number(full) - 1) * 2 + Number(active === "b") };
}
export const initial = () => fromFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");

function attacked(board: string[], at: number, by: Color): boolean {
  const x = at % 8, y = Math.floor(at / 8);
  const has = (dx: number, dy: number, kind: Kind) => inside(x + dx, y + dy) && board[idx(x + dx, y + dy)] === pieceFor(kind, by);
  const pawnRow = by === "w" ? 1 : -1;
  if (has(-1, pawnRow, "p") || has(1, pawnRow, "p")) return true;
  if (knightDirs.some(([dx, dy]) => has(dx, dy, "n"))) return true;
  if (kingDirs.some(([dx, dy]) => has(dx, dy, "k"))) return true;
  for (const [dx, dy] of kingDirs) for (let i = 1; inside(x + dx * i, y + dy * i); i++) {
    const p = board[idx(x + dx * i, y + dy * i)];
    if (!p) continue;
    const type = p.toLowerCase();
    if (colorOf(p) === by && (type === "q" || type === (dx && dy ? "b" : "r"))) return true;
    break;
  }
  return false;
}

export const inCheck = (g: Position, side = g.turn) => attacked(g.board, g.board.indexOf(pieceFor("k", side)), enemy(side));
const rightByRook: Record<number, string> = { 0: "q", 7: "k", 56: "Q", 63: "K" };

export function apply(g: Position, move: Move): Position {
  const { from, to, promotion, enPassant, castle } = move;
  const board = g.board.slice();
  const piece = board[from];
  const pawn = piece.toLowerCase() === "p";
  const capture = board[to] || enPassant;
  let rights = g.rights;
  if (piece === "K") rights = rights.replace(/[KQ]/g, "");
  if (piece === "k") rights = rights.replace(/[kq]/g, "");
  for (const at of [from, to]) {
    const right = rightByRook[at];
    if (right) rights = rights.replace(right, "");
  }
  board[to] = promotion ? pieceFor(promotion, g.turn) : piece;
  board[from] = "";
  if (enPassant) board[to + (g.turn === "w" ? 8 : -8)] = "";
  if (castle) {
    const source = castle === "king" ? from + 3 : from - 4;
    const dest = castle === "king" ? from + 1 : from - 1;
    board[dest] = board[source];
    board[source] = "";
  }
  return { board, turn: enemy(g.turn), rights, ep: pawn && Math.abs(from - to) === 16 ? (from + to) / 2 : -1,
    half: pawn || capture ? 0 : g.half + 1, ply: g.ply + 1 };
}

function candidates(g: Position): Move[] {
  const { board, turn } = g;
  const result: Move[] = [];
  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || colorOf(piece) !== turn) continue;
    const kind = piece.toLowerCase();
    const x = from % 8, y = Math.floor(from / 8);
    const add = (to: number, extra?: Pick<Move, "enPassant" | "castle">) => {
      if (kind === "p" && (to < 8 || to >= 56)) {
        for (const promotion of promotions) result.push({ from, to, promotion });
      } else result.push({ from, to, ...extra });
    };
    if (kind === "p") {
      const dir = turn === "w" ? -1 : 1;
      const nextRow = y + dir;
      if (!inside(x, nextRow)) continue;
      const next = idx(x, nextRow);
      if (!board[next]) {
        add(next);
        if (y === (turn === "w" ? 6 : 1) && !board[next + dir * 8]) add(next + dir * 8);
      }
      for (const nx of [x - 1, x + 1]) {
        if (!inside(nx, nextRow)) continue;
        const to = idx(nx, nextRow);
        const target = board[to];
        if (target && colorOf(target) !== turn && target.toLowerCase() !== "k") add(to);
        else if (!target && to === g.ep && board[idx(nx, y)] === pieceFor("p", enemy(turn))) add(to, { enPassant: true });
      }
      continue;
    }
    const rays = kind === "k" || kind === "q" ? kingDirs : kind === "r" ? rookDirs : kind === "b" ? bishopDirs : knightDirs;
    const limit = kind === "k" || kind === "n" ? 1 : 7;
    for (const [dx, dy] of rays) for (let i = 1; i <= limit && inside(x + dx * i, y + dy * i); i++) {
      const to = idx(x + dx * i, y + dy * i);
      const p = board[to];
      if (!p || (colorOf(p) !== turn && p.toLowerCase() !== "k")) add(to);
      if (p) break;
    }
    if (kind !== "k" || from !== (turn === "w" ? 60 : 4) || inCheck(g)) continue;
    const transit = (to: number) => {
      const crossing = board.slice();
      crossing[to] = crossing[from];
      crossing[from] = "";
      return !attacked(crossing, to, enemy(turn));
    };
    const left = turn === "w" ? "Q" : "q";
    const right = turn === "w" ? "K" : "k";
    if (g.rights.includes(right) && !board[from + 1] && !board[from + 2] &&
        board[from + 3] === pieceFor("r", turn) && transit(from + 1)) add(from + 2, { castle: "king" });
    if (g.rights.includes(left) && !board[from - 1] && !board[from - 2] && !board[from - 3] &&
        board[from - 4] === pieceFor("r", turn) && transit(from - 1)) add(from - 2, { castle: "queen" });
  }
  return result;
}

export function legalMoves(g: Position): Move[] {
  return candidates(g).filter((move) => !inCheck(apply(g, move), g.turn));
}

export function positionKey(g: Position, options = legalMoves(g)) {
  const ep = options.some((move) => move.enPassant) ? g.ep : -1;
  return g.board.map((p) => p || ".").join("") + g.turn + g.rights + ":" + ep;
}

export function deadMaterial(g: Position) {
  const pieces = g.board.flatMap((p, at) => p && p.toLowerCase() !== "k" ? [{ kind: p.toLowerCase(), at }] : []);
  if (!pieces.length) return true;
  if (pieces.length === 1) return ["b", "n"].includes(pieces[0].kind);
  const parity = (at: number) => (at % 8 + Math.floor(at / 8)) % 2;
  return pieces.every(({ kind, at }) => kind === "b" && parity(at) === parity(pieces[0].at));
}

export function outcome(g: Position, legal: Move[], times: number) {
  if (!legal.length) return inCheck(g) ? (g.turn === "w" ? "Black wins by checkmate." : "White wins by checkmate.") : "Draw by stalemate.";
  if (deadMaterial(g)) return "Draw by insufficient material.";
  // Against a computer nobody needs to claim: threefold repetition and the 50-move rule end the game at once (D200).
  if (times >= 3) return "Draw by threefold repetition.";
  if (g.half >= 100) return "Draw by the 50-move rule.";
  return "";
}

// ---------- Evaluation: material plus piece-square tables (Michniewski's simplified evaluation) ----------
const PST: Record<string, number[]> = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  e: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
};

/** Score for the side to move, in centipawns. */
export function evaluate(g: Position) {
  let white = 0, phase = 0;
  const kings: number[] = [];
  for (let at = 0; at < 64; at++) {
    const p = g.board[at];
    if (!p) continue;
    const kind = p.toLowerCase();
    const w = p !== kind;
    const sq = w ? at : at ^ 56;
    if (kind === "k") { kings[w ? 0 : 1] = sq; continue; }
    if (kind !== "p") phase += values[kind];
    white += (w ? 1 : -1) * (values[kind] + PST[kind][sq]);
  }
  // Kings walk to the centre once the heavy pieces are gone.
  const t = Math.max(0, Math.min(1, (phase - 1300) / 3800));
  kings.forEach((sq, side) => {
    if (sq !== undefined) white += (side === 0 ? 1 : -1) * Math.round(PST.k[sq] * t + PST.e[sq] * (1 - t));
  });
  return g.turn === "w" ? white : -white;
}

const MATE = 100000;
const isCapture = (g: Position, m: Move) => Boolean(g.board[m.to]) || Boolean(m.enPassant);

function priority(g: Position, m: Move, killers?: Move[]) {
  const victim = m.enPassant ? 100 : g.board[m.to] ? values[g.board[m.to].toLowerCase()] : 0;
  if (victim) return 100000 + victim * 10 - values[g.board[m.from].toLowerCase()] / 10;
  if (m.promotion) return 90000 + values[m.promotion];
  if (killers?.some((k) => k && k.from === m.from && k.to === m.to)) return 80000;
  return m.castle ? 50 : 0;
}

function ordered(g: Position, moves: Move[], killers?: Move[]) {
  return moves.map((m) => [priority(g, m, killers), m] as const).sort((a, b) => b[0] - a[0]).map(([, m]) => m);
}

type Control = { nodes: number; deadline: number; stopped: boolean; killers: Move[][]; seen: Record<string, number> };

/** The board and side to move, the part of a position that can repeat. */
export const boardKey = (g: Position) => g.board.join(",") + g.turn;

/** A repetition can only happen when no pawn moved and nothing was taken for four plies. */
function repeated(g: Position, ctl: Control, path: string[]) {
  if (g.half < 4) return false;
  const key = boardKey(g);
  return (ctl.seen[key] ?? 0) >= 1 || path.includes(key);
}

function* quiesce(g: Position, alpha: number, beta: number, ctl: Control, depth: number): Generator<void, number> {
  if (++ctl.nodes % 64 === 0) { yield; if (performance.now() > ctl.deadline) ctl.stopped = true; }
  const stand = evaluate(g);
  if (stand >= beta || depth === 0) return stand;
  if (stand > alpha) alpha = stand;
  const noisy = candidates(g).filter((m) => isCapture(g, m) || m.promotion === "q");
  for (const move of ordered(g, noisy)) {
    const next = apply(g, move);
    if (inCheck(next, g.turn)) continue;
    const score = -(yield* quiesce(next, -beta, -alpha, ctl, depth - 1));
    if (ctl.stopped) return 0;
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function* negamax(g: Position, depth: number, alpha: number, beta: number, ply: number, ctl: Control, path: string[]): Generator<void, number> {
  if (++ctl.nodes % 64 === 0) { yield; if (performance.now() > ctl.deadline) ctl.stopped = true; }
  if (ctl.stopped) return 0;
  if (ply > 0 && (g.half >= 100 || repeated(g, ctl, path))) return 0;
  const moves = legalMoves(g);
  const checked = inCheck(g);
  if (!moves.length) return checked ? -MATE + ply : 0;
  if (deadMaterial(g)) return 0;
  if (depth <= 0 && !checked) return yield* quiesce(g, alpha, beta, ctl, 6);
  const nextPath = g.half >= 3 ? [...path, boardKey(g)] : path;
  let best = -Infinity;
  const killers = ctl.killers[ply] ?? (ctl.killers[ply] = []);
  for (const move of ordered(g, moves, killers)) {
    const score = -(yield* negamax(apply(g, move), depth - 1, -beta, -alpha, ply + 1, ctl, nextPath));
    if (ctl.stopped) return 0;
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) {
      if (!isCapture(g, move)) { killers[1] = killers[0]; killers[0] = move; }
      break;
    }
  }
  return best;
}

export type SearchOptions = {
  /** Wall-clock budget in milliseconds. Depth 1 always finishes. */
  budgetMs?: number;
  /** boardKey counts for positions already played, so the search treats returning to one as a draw. */
  seen?: Record<string, number>;
  /** Random centipawns added to each root score: an easy opponent that slips. */
  noise?: number;
  random?: () => number;
  /** Filled in with what the search reached. */
  report?: { depth: number; nodes: number; ms: number };
};

/**
 * The computer's move: iterative deepening up to depth with alpha-beta, quiescence on captures, MVV-LVA and
 * killer ordering. A generator: it yields every few dozen nodes so the page stays responsive, and stops at
 * the time budget, keeping the last finished depth.
 */
export function* computerMoves(g: Position, depth: number, options: SearchOptions = {}): Generator<void, Move | undefined> {
  const started = performance.now();
  const ctl: Control = { nodes: 0, deadline: Infinity, stopped: false, killers: [], seen: options.seen ?? {} };
  let roots = ordered(g, legalMoves(g));
  if (!roots.length) return undefined;
  const random = options.random ?? Math.random;
  let choice = roots[0];
  let reached = 0;
  const path = [boardKey(g)];
  for (let d = 1; d <= Math.max(1, depth) && roots.length > 1; d++) {
    let alpha = -Infinity;
    const scores = new Map<Move, number>();
    for (const move of roots) {
      const raw = -(yield* negamax(apply(g, move), d - 1, -Infinity, -alpha, 1, ctl, path));
      if (ctl.stopped) break;
      scores.set(move, raw);
      if (raw > alpha) alpha = raw;
    }
    if (ctl.stopped) break;
    roots = [...roots].sort((a, b) => scores.get(b)! - scores.get(a)!);
    reached = d;
    const noise = options.noise ?? 0;
    choice = noise ? roots.map((m) => [scores.get(m)! + (random() * 2 - 1) * noise, m] as const).sort((a, b) => b[0] - a[0])[0][1] : roots[0];
    if (Math.abs(scores.get(roots[0])!) > MATE - 100) break;
    if (d === 1 && options.budgetMs !== undefined) ctl.deadline = started + options.budgetMs;
  }
  if (options.report) Object.assign(options.report, { depth: reached, nodes: ctl.nodes, ms: performance.now() - started });
  return choice;
}

/** Easy slips by about a pawn, Medium thinks up to half a second, Hard up to a second (deeper on a fast phone). */
export const LEVELS = [
  { depth: 2, budgetMs: 300, noise: 120 },
  { depth: 4, budgetMs: 550, noise: 0 },
  { depth: 7, budgetMs: 1000, noise: 0 },
];
