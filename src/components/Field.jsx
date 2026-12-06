// The 144 x 144 inch field, drawn from above (audience at the bottom).
// Used by the Auton screen and the Data screen (replay of logged runs).
import React from 'react';

export const RED = '#D7263D';
export const BLUE = '#1F5FD1';
export const Y = (y) => 144 - y;   // field y grows away from the audience, screen y grows down

export function Field({ children, svgRef, onClick, highlight, label }) {
  return (
    <svg ref={svgRef} onClick={onClick} viewBox="-6 -6 156 162" className={`w-full h-auto select-none ${highlight ? 'cursor-crosshair' : ''}`} role="img" aria-label={label}>
      <rect x="0" y="0" width="144" height="144" fill="#F7F8F8" stroke="#5B6670" strokeWidth="1.2" />
      {[24, 48, 72, 96, 120].map((v) => (
        <g key={v}>
          <line x1={v} y1="0" x2={v} y2="144" stroke="#C9CFD3" strokeWidth="0.4" />
          <line x1="0" y1={v} x2="144" y2={v} stroke="#C9CFD3" strokeWidth="0.4" />
        </g>
      ))}
      <rect x="-4" y="0" width="3" height="144" fill={RED} />
      <rect x="145" y="0" width="3" height="144" fill={BLUE} />
      <text x="72" y="153" textAnchor="middle" fontSize="5" fill="#5B6670">Audience</text>
      {highlight && <rect x="0" y="0" width="144" height="144" fill={highlight} opacity="0.12" pointerEvents="none" />}
      {children}
    </svg>
  );
}

export function Robot({ x, y, h, color }) {
  return (
    <g pointerEvents="none">
      <g transform={`translate(${x} ${Y(y)}) rotate(${-h})`}>
        <rect x={-8.9} y={-8.75} width={17.8} height={17.5} rx="2" fill={color} fillOpacity="0.9" stroke="white" strokeWidth="1" />
        <polygon points="7.9,0 2.9,-4 2.9,4" fill="white" />
      </g>
    </g>
  );
}

// The hive in the middle of the field. Both hives are drawn; ours shows which cell is UP.
//   up:   'A' or 'F' (Red-frame key of OUR cell that is up) or null
//   flip: true when our alliance is Blue (Blue is the Red picture turned 180 degrees)
export function Hives({ ours, up, hiveX, cellY, tipFlash }) {
  // absolute positions: red hive on the left, blue hive on the right
  const redX = hiveX.ours, blueX = hiveX.theirs;
  const ourX = ours === 'Red' ? redX : 144 - redX;
  const theirX = ours === 'Red' ? blueX : 144 - blueX;
  const ourColor = ours === 'Red' ? RED : BLUE;
  const theirColor = ours === 'Red' ? BLUE : RED;
  const abs = (key) => (ours === 'Red' ? cellY[key] : 144 - cellY[key]);   // Red-frame key -> field y
  const Cell = ({ x, y, isUp, color, mine }) => (
    <g>
      <rect x={x - 10} y={Y(y) - 6} width="20" height="12" rx="2"
        fill={isUp ? color : 'white'} fillOpacity={isUp ? 0.9 : 1} stroke={color} strokeWidth={mine ? 1.2 : 0.6} strokeDasharray={isUp ? '' : '2 1.5'} />
      <text x={x} y={Y(y) + 1.8} textAnchor="middle" fontSize="5" fontWeight="700" fill={isUp ? 'white' : color}>{mine ? (isUp ? 'UP' : 'down') : ''}</text>
    </g>
  );
  return (
    <g pointerEvents="none">
      <rect x="47.3" y={Y(91.5)} width="49.4" height="39" rx="3" fill="#E3E7E9" opacity="0.6" />
      {[[theirX, theirColor, false], [ourX, ourColor, true]].map(([x, color, mine]) => (
        <g key={x}>
          <line x1={x} y1={Y(cellY.A)} x2={x} y2={Y(cellY.F)} stroke={color} strokeWidth="1.4" opacity={mine ? 1 : 0.5} />
          <circle cx={x} cy={Y(72)} r="1.8" fill={color} opacity={mine ? 1 : 0.5} />
          {['A', 'F'].map((k) => (
            <Cell key={k} x={x} y={mine ? abs(k) : cellY[k]} color={color} mine={mine} isUp={mine ? up === k : false} />
          ))}
        </g>
      ))}
      <text x={ourX} y={Y(72) - 3} textAnchor="middle" fontSize="3.6" fill="#1E2328">our hive</text>
      {tipFlash && <text x={ourX} y={Y(tipFlash.y) - 8} textAnchor="middle" fontSize="6" fontWeight="800" fill="#C99700">Tip +20</text>}
    </g>
  );
}

// Pollen flying from the robot into a hive cell (f = 0..1 progress of the burst)
export function ShotTrail({ from, to, f }) {
  const mx = (from.x + to.x) / 2, my = (Y(from.y) + Y(to.y)) / 2 - 18;
  const pt = (u) => {
    const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
    return [a * from.x + b * mx + c * to.x, a * Y(from.y) + b * my + c * Y(to.y)];
  };
  const balls = [0, 0.18, 0.36].map((d) => ((f * 1.6 - d) % 1 + 1) % 1);
  return (
    <g pointerEvents="none">
      <path d={`M ${from.x} ${Y(from.y)} Q ${mx} ${my} ${to.x} ${Y(to.y)}`} fill="none" stroke="#C99700" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
      {balls.map((u, i) => { const [x, y] = pt(u); return <circle key={i} cx={x} cy={y} r="1.6" fill="#F2B705" stroke="#8A6A00" strokeWidth="0.3" />; })}
    </g>
  );
}
