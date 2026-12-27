// Chess pieces drawn for this game (D200): ivory and ebony silhouettes in a 45 × 45 box.
const BASE = "M10.5 34.5h24a2 2 0 0 1 2 2v3.5h-28v-3.5a2 2 0 0 1 2-2z";
const SHAPES: Record<string, string[]> = {
  p: ["M22.5 7.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11z", "M17 20.5h11l-1.5 2.5c1 4 4 7 4.5 11.5h-17c.5-4.5 3.5-7.5 4.5-11.5z"],
  r: ["M12.5 8h4v3.5h3.5V8h5v3.5h3.5V8h4v7.5h-20z", "M15 15.5h15l-1 15h-13z", "M13 30.5h19v4h-19z"],
  n: ["M14.5 34.5c.5-6 3-9.5 6-12.5-3.5.5-7 1-9.5-1.5-1.5-1.5-.5-4 2-6.5l5-4.5 1-4.5 2.5 3c6.5.5 11.5 5.5 11.5 14.5 0 5-1 8.5-.5 12z"],
  b: ["M22.5 5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5z", "M22.5 9.5c5 3.5 7.5 8.5 5.5 14h-11c-2-5.5.5-10.5 5.5-14z", "M16.5 23.5h12l-1.5 3c1 3 2.5 5 3 8h-15c.5-3 2-5 3-8z"],
  q: ["M10 12.5l4 15h17l4-15-6 8-3.5-11-3 10.5-3-10.5-3.5 11z", "M14 27.5h17l-1 7h-15z"],
  k: ["M21 3.5h3v3h3v3h-3v4h-3v-4h-3v-3h3z", "M13.5 28.5c-2.5-7 1-13 9-13s11.5 6 9 13z", "M14 28.5h17l-1 6h-15z"],
};
const BALLS: Record<string, [number, number][]> = { q: [[10, 11.5], [16.5, 8.5], [22.5, 7.5], [28.5, 8.5], [35, 11.5]] };
const DETAIL: Record<string, string> = {
  b: "M20 15.5l5 5", n: "M24 14.5a1.2 1.2 0 1 1 0 .1M13 21.5l2-1", k: "M17 23h11", q: "M15 24h15", r: "M15.5 19h14", p: "",
};

export function Piece({ code }: { code: string }) {
  const kind = code.toLowerCase();
  const white = code !== kind;
  const fill = white ? "#fbf3e2" : "#2b211c";
  const edge = white ? "#3d2b1c" : "#0d0907";
  const shine = white ? "rgba(255,255,255,.9)" : "rgba(255,230,190,.28)";
  return <svg viewBox="0 0 45 45" width="45" height="45" aria-hidden className="piece" data-side={white ? "w" : "b"}>
    <path d={BASE} fill={fill} stroke={edge} strokeWidth="1.6" strokeLinejoin="round" />
    {SHAPES[kind].map((d, i) => <path key={i} d={d} fill={fill} stroke={edge} strokeWidth="1.6" strokeLinejoin="round" />)}
    {(BALLS[kind] ?? []).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" fill={fill} stroke={edge} strokeWidth="1.4" />)}
    {DETAIL[kind] && <path d={DETAIL[kind]} fill="none" stroke={white ? edge : "#d9c4a0"} strokeWidth="1.4" strokeLinecap="round" />}
    <path d="M12 36.5h8" stroke={shine} strokeWidth="1.4" strokeLinecap="round" />
  </svg>;
}
