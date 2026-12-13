// TEAM CARD: tap a team number to see its rank, record and OPR, with links for more.
import React, { useState } from 'react';
import ProgressCard from './ProgressCard.jsx';
import { X, ExternalLink } from 'lucide-react';
import { TEAM } from '../config/team.js';
import { links } from '../lib/teamStats.js';

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-field p-3">
      <div className="text-xs text-steel">{label}</div>
      <div className="font-display font-bold text-2xl leading-tight">{value ?? '–'}</div>
      {sub && <div className="text-xs text-steel">{sub}</div>}
    </div>
  );
}

function Link({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center justify-between min-h-11 px-3 rounded-lg border border-mist font-semibold text-blue">
      {children} <ExternalLink className="w-4 h-4" />
    </a>
  );
}

export default function TeamCard({ n, name, s, eventCode, side, onClose, matches, stats }) {
  const ours = n === TEAM.number;
  const [showProgress, setShowProgress] = useState(false);
  const played = s?.played || 0;
  return (
    <div className="fixed inset-0 z-50 bg-ink/60 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={`Team ${n}`} onClick={onClose}>
      <div className="bg-paper w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className={`font-display font-bold text-3xl ${side === 'Red' ? 'text-red' : side === 'Blue' ? 'text-blue' : ''}`}>Team {n}</h2>
            {name && <p className="font-display font-semibold text-xl leading-tight">{name}</p>}
            <p className="text-sm text-steel">{ours ? 'That’s us!' : side ? `${side} alliance in this match` : ''}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-11 h-11 flex items-center justify-center rounded-lg bg-field"><X className="w-5 h-5" /></button>
        </div>

        {played > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Rank here" value={s.rank ? `#${s.rank}` : null} sub={`${s.rp ?? 0} RP`} />
              <Stat label="Record" value={`${s.wins}-${s.losses}-${s.ties}`} sub="W-L-T" />
              <Stat label="OPR" value={s.opr} sub="points it adds" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Auto OPR" value={s.oprAuto} />
              <Stat label="Driver OPR" value={s.oprDc} />
              <Stat label="Avg tips" value={s.tips} />
            </div>
            <p className="text-xs text-steel">
              After {played} match{played === 1 ? '' : 'es'} at this event. OPR is an estimate of the points this team adds to its alliance; it gets more accurate after 4 or more matches.
            </p>
          </>
        ) : (
          <p className="text-sm text-steel">No matches played at this event yet. The links below show this team's whole season.</p>
        )}

        {matches && stats && (
          showProgress
            ? <div className="rounded-xl border border-mist p-3"><h3 className="font-display font-bold text-xl mb-2">Progress and playoff chances</h3><ProgressCard matches={matches} stats={stats} team={n} bare /></div>
            : <button type="button" onClick={() => setShowProgress(true)} className="w-full min-h-11 rounded-lg bg-ink text-white font-semibold">Progress and playoff chances</button>
        )}

        <div className="space-y-2">
          <Link href={links.scoutTeam(n)}>Season stats and matches (FTCScout)</Link>
          <Link href={links.firstTeam(n)}>Official team page (FIRST)</Link>
          <Link href={links.firstRankings(eventCode)}>Event rankings (FIRST)</Link>
        </div>
      </div>
    </div>
  );
}
