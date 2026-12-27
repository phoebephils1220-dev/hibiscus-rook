import { Piece } from "./pieces";

export function TitleArt() {
  return <svg viewBox="0 0 320 260" role="img" aria-label="">
    <defs>
      <radialGradient id="quadlamp" r="60%"><stop offset="0" stopColor="#ffe2a3" stopOpacity=".5" /><stop offset="1" stopColor="#ffe2a3" stopOpacity="0" /></radialGradient>
      <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6e4527" /><stop offset="1" stopColor="#3a2414" /></linearGradient>
    </defs>
    <circle cx="160" cy="110" r="130" fill="url(#quadlamp)" />
    <g transform="translate(160 198) scale(1 .42) rotate(45)">
      <rect x="-118" y="-118" width="236" height="236" rx="10" fill="url(#wood)" />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-100 + (i % 4) * 50} y={-100 + Math.floor(i / 4) * 50} width="50" height="50"
        fill={(i + Math.floor(i / 4)) % 2 ? "#9c6b43" : "#ead2a6"} />)}
    </g>
    <g transform="translate(70 70) scale(3)"><Piece code="N" /></g>
    <g transform="translate(150 40) scale(3.6)"><Piece code="k" /></g>
    <circle cx="282" cy="40" r="9" fill="var(--signal)" />
    <path d="M282 49v40" stroke="var(--signal)" strokeWidth="3" opacity=".6" />
  </svg>;
}
