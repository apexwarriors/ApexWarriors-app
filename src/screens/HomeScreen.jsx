// HOME: our next match (big), our rankings, the event, and shortcuts.
import React from 'react';
import { TEAM } from '../config/team.js';
import { useEvent } from '../lib/events.js';
import { useSchedule, ourAlliance } from '../lib/schedule.js';
import { useRankings } from '../lib/rankings.js';
import { ageText } from '../lib/ftcscout.js';
import { Card, Title, Button, Note } from '../components/ui.jsx';
import ProgressCard from '../components/ProgressCard.jsx';
import { useTeamStats } from '../lib/teamStats.js';

const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'Time not set');

export default function HomeScreen({ go }) {
  const { code: eventCode, event } = useEvent();
  const sched = useSchedule(eventCode);
  const ranks = useRankings();
  const stats = useTeamStats(eventCode);
  const next = sched.next;
  const al = next && ourAlliance(next);
  const partner = next && (al === 'Red' ? next.red : next.blue).filter((n) => n !== TEAM.number);
  const opponents = next && (al === 'Red' ? next.blue : next.red);
  const played = sched.ours.filter((m) => m.played && m.redScore != null);
  const wins = played.filter((m) => (ourAlliance(m) === 'Red' ? m.redScore > m.blueScore : m.blueScore > m.redScore)).length;

  return (
    <div className="space-y-4">
      {/* Scoreboard: the one big thing on this screen */}
      <section className="rounded-2xl bg-ink text-white overflow-hidden">
        {next ? (
          <div className="grid sm:grid-cols-[1fr_auto]">
            <div className="p-5">
              <p className="text-white/70 text-sm">Our next match at {event.name}</p>
              <div className="flex items-baseline gap-4 mt-1">
                <span className="font-display font-bold text-6xl leading-none">{next.label}</span>
                <span className="font-display font-semibold text-2xl text-pollen">{time(next.time)}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 max-w-md">
                <div className={`rounded-lg p-3 ${al === 'Red' ? 'bg-red' : 'bg-blue'}`}>
                  <p className="text-xs text-white/80">With us ({al})</p>
                  <p className="font-display font-bold text-2xl">{TEAM.number} + {partner.join(', ') || '?'}</p>
                </div>
                <div className={`rounded-lg p-3 ${al === 'Red' ? 'bg-blue' : 'bg-red'}`}>
                  <p className="text-xs text-white/80">Against</p>
                  <p className="font-display font-bold text-2xl">{opponents.join(' + ')}</p>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0 sm:pt-5 flex sm:flex-col gap-2 sm:justify-center">
              <Button variant="go" onClick={() => go('auton', al)}>Show auton plays</Button>
              <Button variant="quiet" className="!bg-white/10 !text-white !border-white/20" onClick={() => go('matches')}>Full schedule</Button>
            </div>
          </div>
        ) : (
          <div className="p-5">
            <p className="text-white/70 text-sm">{event.name}</p>
            <p className="font-display font-bold text-3xl mt-1">{sched.matches.length ? 'No more matches for us here' : 'Schedule not posted yet'}</p>
            <p className="text-white/70 text-sm mt-2">{sched.message || 'The schedule appears here as soon as FIRST publishes it.'}</p>
          </div>
        )}
        <div className="px-5 py-2 bg-white/5 text-xs text-white/60 flex justify-between">
          <span>{sched.at ? `Schedule updated ${ageText(sched.at)}` : 'Schedule not loaded yet'}{sched.changed ? ' (changed)' : ''}</span>
          {played.length > 0 && <span>Record here: {wins}-{played.length - wins}</span>}
        </div>
      </section>

      <ProgressCard matches={sched.matches} stats={stats.map} compact />

      <Card>
        <Title sub="From FTCScout: best OPR this season (estimated points we add per match).">Our ranking</Title>
        <div className="grid grid-cols-2 gap-3">
          <RankBox label="Michigan" r={ranks.mi} />
          <RankBox label="World" r={ranks.world} />
        </div>
        {ranks.mi && (
          <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
            {[['Auto', 'auto'], ['TeleOp', 'dc'], ['Endgame', 'eg']].filter(([, k]) => ranks.mi.data?.[k]).map(([lab, k]) => (
              <div key={k} className="rounded-lg bg-field p-2">
                <div className="text-steel text-xs">{lab}</div>
                <div className="font-display font-bold text-lg">{ranks.mi.data[k].value.toFixed(1)}</div>
                <div className="text-xs text-steel">#{ranks.mi.data[k].rank} MI{ranks.world?.data?.[k] ? `, #${ranks.world.data[k].rank} world` : ''}</div>
              </div>
            ))}
          </div>
        )}
        {!ranks.mi && !ranks.world && <Note>Rankings load the first time this device has signal.</Note>}
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Shortcut title="Scout a match" text="Big buttons, one robot per report" onClick={() => go('scout')} />
        <Shortcut title="Pre-match checklist" text="Battery, gate, camera, preloads" onClick={() => go('robot')} />
        <Shortcut title="Our robot data" text="Shots, auton runs, judge demo" onClick={() => go('data')} />
        <Shortcut title="Programming notes" text="11 handouts: Java, sensors, auton, testing" onClick={() => go('learn')} />
        <Shortcut title="How the app does its math" text="RP, OPR, playoff chances, calibration" onClick={() => go('math')} />
      </div>
    </div>
  );
}

function RankBox({ label, r }) {
  if (!r) return <div className="rounded-lg bg-field p-3"><div className="text-sm text-steel">{label}</div><div className="font-display font-bold text-2xl">–</div></div>;
  const d = r.data;
  if (!d?.tot || !d.count) return <div className="rounded-lg bg-field p-3"><div className="text-sm text-steel">{label}</div><div className="font-display font-bold text-2xl">–</div></div>;
  const pct = Math.max(1, Math.round((d.tot.rank / d.count) * 100));
  return (
    <div className="rounded-lg bg-field p-3">
      <div className="text-sm text-steel">{label}</div>
      <div className="font-display font-bold text-3xl leading-tight">#{d.tot.rank}<span className="text-base text-steel font-semibold"> of {d.count.toLocaleString()}</span></div>
      <div className="text-xs text-steel">Top {pct}%, OPR {d.tot.value.toFixed(1)}{r.live ? '' : `, saved ${ageText(r.at)}`}</div>
    </div>
  );
}

function Shortcut({ title, text, onClick }) {
  return (
    <button onClick={onClick} className="text-left bg-paper rounded-xl border border-mist/70 p-4 min-h-20 hover:border-ink">
      <div className="font-display font-bold text-lg">{title}</div>
      <div className="text-sm text-steel">{text}</div>
    </button>
  );
}
