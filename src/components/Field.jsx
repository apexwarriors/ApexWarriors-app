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
