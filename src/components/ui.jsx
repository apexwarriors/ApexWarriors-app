// Small building blocks used by every screen. Change the look here once, it changes everywhere.
import React from 'react';

export function Card({ children, className = '', ...rest }) {
  return <section className={`bg-paper rounded-xl border border-mist/70 p-4 ${className}`} {...rest}>{children}</section>;
}

export function Title({ children, right, sub }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <div>
        <h2 className="font-display font-bold text-xl leading-tight">{children}</h2>
        {sub && <p className="text-sm text-steel">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

const variants = {
  primary: 'bg-ink text-white',
  go: 'bg-pollen text-ink',
  quiet: 'bg-field text-ink border border-mist',
  red: 'bg-red text-white',
  blue: 'bg-blue text-white',
  danger: 'bg-paper text-brand border border-brand/40'
};
export function Button({ variant = 'primary', className = '', children, ...rest }) {
  return (
    <button className={`inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg font-semibold text-sm disabled:opacity-50 ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

// Big +/- counter for scouting (easy to tap in the stands)
export function Stepper({ label, value, onChange, max = 99, points }) {
  return (
    <div className="flex items-center justify-between gap-2 py-2">
      <div>
        <div className="font-semibold">{label}</div>
        {points != null && <div className="text-xs text-steel">{points} pts each</div>}
      </div>
      <div className="flex items-center gap-2">
        <button aria-label={`${label} minus one`} onClick={() => onChange(Math.max(0, value - 1))}
          className="w-12 h-12 rounded-lg bg-field border border-mist text-2xl font-bold">−</button>
        <span className="w-10 text-center font-display font-bold text-2xl">{value}</span>
        <button aria-label={`${label} plus one`} onClick={() => onChange(Math.min(max, value + 1))}
          className="w-12 h-12 rounded-lg bg-ink text-white text-2xl font-bold">+</button>
      </div>
    </div>
  );
}

export function Toggle({ label, on, onChange, points }) {
  return (
    <button onClick={() => onChange(!on)} aria-pressed={on}
      className={`w-full flex items-center justify-between min-h-12 px-3 rounded-lg border font-semibold ${on ? 'bg-ink text-white border-ink' : 'bg-field border-mist'}`}>
      <span>{label}{points != null && <span className={`ml-2 text-xs font-normal ${on ? 'text-white/70' : 'text-steel'}`}>+{points}</span>}</span>
      <span className={`w-6 h-6 rounded-md border-2 flex items-center justify-center ${on ? 'border-pollen bg-pollen text-ink' : 'border-steel'}`}>{on ? '✓' : ''}</span>
    </button>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="inline-flex flex-wrap max-w-full p-1 rounded-lg bg-field border border-mist">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)}
          className={`min-h-9 px-2.5 sm:px-3 rounded-md text-sm font-semibold ${value === o.value ? 'bg-paper shadow-sm text-ink' : 'text-steel'}`}>{o.label}</button>
      ))}
    </div>
  );
}

export function AllianceChip({ alliance, children }) {
  const c = alliance === 'Blue' ? 'bg-blue' : 'bg-red';
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-white text-xs font-bold ${c}`}>{children || alliance}</span>;
}

export function Note({ tone = 'info', children }) {
  const t = { info: 'bg-field text-steel', warn: 'bg-pollen/20 text-ink', bad: 'bg-brand/10 text-brand', good: 'bg-leaf/10 text-leaf' }[tone];
  return <div className={`rounded-lg px-3 py-2 text-sm ${t}`}>{children}</div>;
}
