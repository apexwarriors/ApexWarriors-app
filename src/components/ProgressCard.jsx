// OUR PROGRESS: RP from every match we played, running total, and our playoff outlook.
import React, { useMemo } from 'react';
import { TEAM } from '../config/team.js';
import { ourGames, simulate } from '../lib/progress.js';
import { Card, Title } from './ui.jsx';

const pctText = (p) => (p >= 0.995 ? 'over 99%' : p <= 0.005 ? 'under 1%' : `${Math.round(p * 100)}%`);

function Pill({ on, children }) {
  return <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${on ? 'bg-leaf text-white' : 'bg-field text-steel line-through'}`}>{children}</span>;
}

function Meter({ p }) {
  return (
    <div className="h-2.5 rounded-full bg-field overflow-hidden" aria-hidden="true">
      <div className="h-full bg-leaf rounded-full" style={{ width: `${Math.max(2, Math.round(p * 100))}%` }} />
    </div>
  );
}

// team: which team to show (default: our own). bare: no outer card (used inside the team pop-up)
export default function ProgressCard({ matches, stats, compact = false, team, bare = false }) {
  const us = team || TEAM.number;
  const mine = us === TEAM.number;
  const W = mine ? { we: 'we', We: 'We', our: 'our', us: 'us' } : { we: 'they', We: 'They', our: 'their', us: 'them' };
  const games = useMemo(() => ourGames(matches, us), [matches, us]);
  const sim = useMemo(() => simulate(matches, stats, us), [matches, stats, us]);
  const me = stats[us];
  if (!games.scheduled) return bare ? <p className="text-sm text-steel">No qualification matches for this team at this event.</p> : null;
  const last = games.rows[games.rows.length - 1];
  const bonus = (k) => games.rows.filter((r) => !r.surrogate && r.parts[k]).length;
  const counted = games.rows.filter((r) => !r.surrogate).length;

  return (
    <Wrap bare={bare}>
      {!bare && <Title sub="Ranking points (RP) from every match we played. Our rank comes from the AVERAGE RP per match.">Our progress at this event</Title>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-xl bg-field p-3"><div className="text-xs text-steel">Rank now</div>
          <div className="font-display font-bold text-3xl leading-tight">{me?.rank ? `#${me.rank}` : '–'}</div>
          <div className="text-xs text-steel">{sim ? `of ${sim.teams} teams` : ''}</div></div>
        <div className="rounded-xl bg-field p-3"><div className="text-xs text-steel">Ranking score</div>
          <div className="font-display font-bold text-3xl leading-tight">{last ? last.avg.toFixed(2) : '–'}</div>
          <div className="text-xs text-steel">average RP (max 6)</div></div>
        <div className="rounded-xl bg-field p-3"><div className="text-xs text-steel">Total RP</div>
          <div className="font-display font-bold text-3xl leading-tight">{last ? last.total : 0}</div>
          <div className="text-xs text-steel">from {counted} match{counted === 1 ? '' : 'es'}</div></div>
        <div className="rounded-xl bg-field p-3"><div className="text-xs text-steel">Matches played</div>
          <div className="font-display font-bold text-3xl leading-tight">{games.rows.length} <span className="text-base text-steel">of {games.scheduled}</span></div>
          <div className="text-xs text-steel">{games.left} still to play</div></div>
      </div>

      {games.rows.length > 0 && (
        <div className="mt-4 overflow-x-auto -mx-1">
          <table className="w-full text-left text-sm">
            <thead><tr className="text-xs text-steel border-b border-mist">
              <th className="py-1.5 px-1 font-semibold">Match</th>
              <th className="py-1.5 px-1 font-semibold">Score</th>
              <th className="py-1.5 px-1 font-semibold">RP earned</th>
              <th className="py-1.5 px-1 font-semibold text-right">Total</th>
              <th className="py-1.5 px-1 font-semibold text-right">Avg</th>
            </tr></thead>
            <tbody>
              {games.rows.map((r) => (
                <tr key={r.key} className="border-b border-mist/50 align-top">
                  <td className="py-2 px-1 font-semibold whitespace-nowrap">{r.label}{r.surrogate && <div className="text-[11px] text-steel font-normal">surrogate, not counted</div>}</td>
                  <td className="py-2 px-1 whitespace-nowrap">
                    <span className={`font-bold ${r.result === 'W' ? 'text-leaf' : r.result === 'L' ? 'text-red' : ''}`}>{r.result === 'W' ? 'Won' : r.result === 'L' ? 'Lost' : 'Tie'}</span>
                    <div className="text-xs text-steel">{r.me}–{r.them}{r.tips != null ? `, ${r.tips} tips` : ''}</div>
                  </td>
                  <td className="py-2 px-1">
                    <div className="font-display font-bold text-lg leading-tight">{r.rp} <span className="text-xs font-sans font-normal text-steel">of 6</span></div>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      <Pill on={r.parts.win > 0}>{r.result === 'T' ? 'Tie 1' : 'Win 3'}</Pill>
                      <Pill on={!!r.parts.swarm}>Swarm</Pill>
                      <Pill on={!!r.parts.poll1}>Pollinator 1</Pill>
                      <Pill on={!!r.parts.poll2}>Pollinator 2</Pill>
                    </div>
                  </td>
                  <td className="py-2 px-1 text-right font-semibold">{r.surrogate ? '–' : r.total}</td>
                  <td className="py-2 px-1 text-right">{r.surrogate ? '–' : r.avg.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {counted > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-lg bg-field p-2"><div className="font-semibold">Swarm</div><div className="text-xs text-steel">LEAVE + PARK ≥ 16 pts</div><div className="font-display font-bold text-lg">{bonus('swarm')} of {counted}</div></div>
          <div className="rounded-lg bg-field p-2"><div className="font-semibold">Pollinator 1</div><div className="text-xs text-steel">4 or more tips</div><div className="font-display font-bold text-lg">{bonus('poll1')} of {counted}</div></div>
          <div className="rounded-lg bg-field p-2"><div className="font-semibold">Pollinator 2</div><div className="text-xs text-steel">7 or more tips</div><div className="font-display font-bold text-lg">{bonus('poll2')} of {counted}</div></div>
        </div>
      )}

      {sim && games.left > 0 && (
        <div className="mt-4 rounded-xl border border-mist p-3 space-y-3">
          <div>
            <h3 className="font-display font-bold text-xl">Road to the playoffs</h3>
            <p className="text-sm text-steel">
              {sim.teams} teams play here, so the manual (Table 13-2) gives <b>{sim.alliances} alliances</b>. The top {sim.alliances} teams become captains,
              and each captain picks 1 partner: <b>{sim.playoffTeams} teams</b> play in the playoffs.
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-sm"><span>Finish top {sim.alliances} ({W.we} are a captain)</span><b>{pctText(sim.pCaptain)}</b></div>
            <Meter p={sim.pCaptain} />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-sm"><span>Finish top {sim.playoffTeams} (good chance to be picked)</span><b>{pctText(sim.pTop)}</b></div>
            <Meter p={sim.pTop} />
          </div>
          <p className="text-sm">Most likely final rank: <b>#{sim.likely}</b> <span className="text-steel">(usually between #{sim.low} and #{sim.high})</span></p>
          {sim.need != null && (
            <p className="text-sm">
              {sim.need <= 0
                ? <>{W.We} are on track for the top {sim.alliances}. More RP keeps {W.us} there.</>
                : sim.need > 6
                  ? <>The top {sim.alliances} is a long shot now, so the goal is the top {sim.playoffTeams}: strong matches make {W.us} a team captains want to pick.</>
                  : <>To reach the top {sim.alliances}, {W.we} need about <b>{sim.need.toFixed(1)} RP per match</b> in {W.our} {sim.ourLeft} remaining match{sim.ourLeft === 1 ? '' : 'es'} (a win with Swarm and Pollinator 1 = 5).</>}
            </p>
          )}
          {!compact && (
            <p className="text-xs text-steel">
              How we estimate: we play out the {sim.matchesLeft} remaining qualification matches 2,000 times. Each alliance's score is based on the
              teams' OPR, and the bonus RPs on how often each team earned them. It is a guess, not a promise, and it is rough early in the event.
            </p>
          )}
        </div>
      )}
    </Wrap>
  );
}

const Wrap = ({ bare, children }) => (bare ? <div>{children}</div> : <Card>{children}</Card>);
