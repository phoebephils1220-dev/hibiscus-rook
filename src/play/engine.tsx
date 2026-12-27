import { useEffect, useMemo } from "react";
import { buzz, sound, type Song } from "./fx";
import { SUBJECT } from "./identity";
import { Piece } from "./pieces";
import { LEVELS, apply, boardKey, colorOf, computerMoves, inCheck, initial, legalMoves, names, outcome, positionKey, promotions, square, type Move, type Promotion } from "./rules";

export const song: Song = {
  bpm: 72, root: 45, scale: [0, 2, 3, 5, 7, 8, 10],
  bass: [0, null, null, null, null, null, null, null, 5, null, null, null, 3, null, null, null],
  lead: [null, null, 7, null, null, null, 9, null, null, null, 8, null, 7, null, null, null, null, null, 4, null, null, null, 5, null, 4, null, null, null, 2, null, null, null],
  drums: "----------------", bassWave: "sine", leadWave: "triangle", volume: 0.7,
};

const material: Record<string, number> = { p: 10, n: 30, b: 30, r: 50, q: 90 };
const START: Record<string, number> = { P: 8, N: 2, B: 2, R: 2, Q: 1, p: 8, n: 2, b: 2, r: 2, q: 1 };
const WORTH: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

export function fresh() {
  const pos = initial(), legal = legalMoves(pos);
  return { pos, legal, history: { [positionKey(pos, legal)]: 1 } as Record<string, number>, boards: { [boardKey(pos)]: 1 } as Record<string, number>,
    score: 0, detail: "Your move · White", over: "", selected: -1, promoting: [] as Move[], last: null as Move | null };
}
export type State = ReturnType<typeof fresh>;
type Update = (next: State, input?: boolean) => void;

function execute(g: State, move: Move): State {
  const player = g.pos.turn === "w";
  const victim = move.enPassant ? "p" : g.pos.board[move.to].toLowerCase();
  const pos = apply(g.pos, move), legal = legalMoves(pos);
  const key = positionKey(pos, legal);
  const times = (g.history[key] ?? 0) + 1;
  const over = outcome(pos, legal, times);
  const check = inCheck(pos);
  const score = g.score + (player ? 1 + (material[victim] ?? 0) + (check ? 4 : 0) : 0) +
    (over.startsWith("White wins") ? 100 : over.startsWith("Draw") ? 20 : 0);
  const notation = square(move.from) + "–" + square(move.to) + (move.promotion ? "=" + move.promotion.toUpperCase() : "");
  const bk = boardKey(pos);
  return { ...g, pos, legal, score, over, history: { ...g.history, [key]: times }, boards: { ...g.boards, [bk]: (g.boards[bk] ?? 0) + 1 },
    selected: -1, promoting: [], last: move,
    detail: over || notation + (check ? " · Check" : "") + (player ? " · " + SUBJECT + " to move" : " · Your move") };
}

function pick(g: State, target: number): State {
  if (g.pos.turn !== "w" || g.over || g.promoting.length) return g;
  const piece = g.pos.board[target];
  if (piece && colorOf(piece) === "w" && !g.legal.some((m) => m.from === g.selected && m.to === target)) {
    if (!g.legal.some((move) => move.from === target)) return g;
    return { ...g, selected: target === g.selected ? -1 : target };
  }
  const legal = g.legal.filter((move) => move.from === g.selected && move.to === target);
  if (!legal.length) return g;
  if (legal.length > 1) return { ...g, promoting: legal, detail: "Choose a piece for your pawn." };
  return execute(g, legal[0]);
}

function taken(board: string[], side: "w" | "b") {
  const left: Record<string, number> = {};
  for (const p of board) if (p) left[p] = (left[p] ?? 0) + 1;
  // Pieces of the other side that this side has taken, biggest first.
  return Object.keys(START).filter((p) => (side === "w" ? p === p.toLowerCase() : p !== p.toLowerCase()))
    .sort((a, b) => WORTH[b.toLowerCase()] - WORTH[a.toLowerCase()])
    .flatMap((p) => Array<string>(Math.max(0, START[p] - (left[p] ?? 0))).fill(p));
}

export function Board({ state, update, level }: { state: State; update: Update; level: number }) {
  const waiting = state.pos.turn === "b" && !state.over;
  const checked = inCheck(state.pos);
  const king = state.pos.board.indexOf(state.pos.turn === "w" ? "K" : "k");

  useEffect(() => {
    if (!state.last) return;
    if (state.over) return;
    if (checked) { sound.error(); buzz([20, 30, 20]); }
    else if (state.history && state.last && state.pos.board[state.last.to]) { sound.thud(); buzz(8); }
  }, [state.last]);

  useEffect(() => {
    if (!waiting) return;
    const setting = LEVELS[level] ?? LEVELS[1];
    const work = computerMoves(state.pos, setting.depth, { budgetMs: setting.budgetMs, noise: setting.noise, seen: state.boards });
    let raf = 0;
    const advance = () => {
      // Think in slices so the board keeps painting while the computer searches.
      const until = performance.now() + 12;
      do {
        const part = work.next();
        if (part.done) {
          if (part.value) update(execute(state, part.value), false);
          return;
        }
      } while (performance.now() < until);
      raf = requestAnimationFrame(advance);
    };
    const timer = setTimeout(() => { raf = requestAnimationFrame(advance); }, 260);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [state, waiting, update, level]);

  const lost = useMemo(() => ({ w: taken(state.pos.board, "w"), b: taken(state.pos.board, "b") }), [state.pos.board]);
  const lead = lost.w.reduce((n, p) => n + WORTH[p.toLowerCase()], 0) - lost.b.reduce((n, p) => n + WORTH[p.toLowerCase()], 0);
  const last = state.last;

  return <div className="board-shell quad" data-game-area>
    <div className="player rival" data-turn={waiting} aria-hidden>
      <span className="avatar">{SUBJECT.slice(0, 1)}</span>
      <span className="who">{SUBJECT}<small>{["Easy", "Medium", "Hard"][level]} · Black</small></span>
      <span className="loot">{lost.b.map((p, i) => <Piece key={i} code={p} />)}{lead < 0 && <b>+{-lead}</b>}</span>
      {waiting && <span className="dots"><i /><i /><i /></span>}
    </div>
    <div className="table">
      <div className="chess-grid" aria-label="Chessboard">
        {state.pos.board.map((p, at) => {
          const own = p && colorOf(p) === "w";
          const selected = state.selected === at;
          const legal = state.legal.some((move) => move.from === state.selected && move.to === at);
          const movable = own && state.legal.some((move) => move.from === at);
          const label = square(at) + (p ? ", " + (own ? "White " : "Black ") + names[p.toLowerCase()] : ", empty") + (legal ? ", legal target" : "");
          const arrived = last?.to === at;
          const dx = last ? (last.from % 8) - (last.to % 8) : 0;
          const dy = last ? Math.floor(last.from / 8) - Math.floor(last.to / 8) : 0;
          return <button type="button" key={at} aria-label={label} disabled={waiting || Boolean(state.promoting.length) || (!movable && !legal)}
            aria-pressed={own ? selected : undefined} data-selected={selected} data-dark={(at % 8 + Math.floor(at / 8)) % 2 === 1}
            data-last={last?.from === at || last?.to === at} data-legal={legal} data-capture={legal && Boolean(p)}
            data-check={checked && at === king}
            onClick={() => { const next = pick(state, at); update(next, Boolean(next.last !== state.last)); }}>
            {at % 8 === 0 && <small className="rank" aria-hidden>{square(at)[1]}</small>}
            {at >= 56 && <small className="file" aria-hidden>{square(at)[0]}</small>}
            {p && <span className={arrived ? "slide" : undefined} style={arrived ? { ["--dx" as string]: dx, ["--dy" as string]: dy } : undefined}><Piece code={p} /></span>}
          </button>;
        })}
      </div>
      {state.promoting.length > 0 && <div className="promotion" role="group" aria-label="Choose a promotion">
        <p>Promote to</p>
        {promotions.map((p: Promotion) => <button key={p} type="button" aria-label={names[p]}
          onClick={() => update(execute(state, state.promoting.find((move) => move.promotion === p)!))}><Piece code={p.toUpperCase()} /></button>)}
      </div>}
    </div>
    <div className="player you" data-turn={!waiting && !state.over} aria-hidden>
      <span className="avatar">You</span>
      <span className="who">You<small>White</small></span>
      <span className="loot">{lost.w.map((p, i) => <Piece key={i} code={p} />)}{lead > 0 && <b>+{lead}</b>}</span>
    </div>
    <p className="board-info" aria-live="polite" data-check={checked}>{state.detail}</p>
  </div>;
}
