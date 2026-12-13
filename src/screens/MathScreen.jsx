// MATH: every calculation the app uses, explained step by step with our own numbers.
// Written for middle schoolers: the rule in words, the formula, then a worked example.
import React, { useMemo, useState } from 'react';
import { TEAM } from '../config/team.js';
import { useEvent, statusOf, dateText } from '../lib/events.js';
import { useSchedule } from '../lib/schedule.js';
import { useTeamStats, allianceStrength } from '../lib/teamStats.js';
import { ourGames, simulate, alliancesFor } from '../lib/progress.js';
import { POINTS } from '../lib/scoring.js';
import { Card, Title, Button, Segmented, Note } from '../components/ui.jsx';

const SECTIONS = [
  ['rp', '1. Ranking points'],
  ['rs', '2. Ranking score and rank'],
  ['opr', '3. OPR'],
  ['strength', '4. Alliance strength'],
  ['playoffs', '5. Who makes the playoffs'],
  ['chance', '6. Playoff chances'],
  ['need', '7. RP we need'],
  ['season', '8. Season ranking'],
  ['event', '9. Picking the event'],
  ['scout', '10. Scouting points'],
  ['calib', '11. Calibration Lab'],
  ['data', '12. Robot data charts']
];

function Formula({ children }) {
  return <div className="my-2 rounded-lg bg-ink text-white font-mono text-sm px-3 py-2 whitespace-pre-wrap break-words">{children}</div>;
}
function Example({ title = 'Worked example', children }) {
  return (
    <div className="mt-3 rounded-xl bg-pollen/25 border border-pollen p-3">
      <div className="text-xs font-bold uppercase tracking-wide text-ink/70 mb-1">{title}</div>
      <div className="space-y-1 text-[15px]">{children}</div>
    </div>
  );
}
function Section({ id, title, why, children }) {
  return (
    <Card id={id} className="scroll-mt-24">
      <Title sub={why}>{title}</Title>
      <div className="space-y-2 text-[15px] leading-relaxed">{children}</div>
    </Card>
  );
}
const f1 = (x) => (x == null ? '–' : Number(x).toFixed(1));
const f2 = (x) => (x == null ? '–' : Number(x).toFixed(2));

// 1. Try-it RP calculator
function RpCalculator() {
  const [res, setRes] = useState('W');
  const [b, setB] = useState({ swarm: true, poll1: true, poll2: false });
  const win = res === 'W' ? 3 : res === 'T' ? 1 : 0;
  const total = win + (b.swarm ? 1 : 0) + (b.poll1 ? 1 : 0) + (b.poll2 ? 1 : 0);
  const box = (k, label) => (
    <label className="flex items-center gap-2 min-h-11">
      <input type="checkbox" className="w-5 h-5" checked={b[k]} onChange={(e) => setB({ ...b, [k]: e.target.checked })} /> {label}
    </label>
  );
  return (
    <Example title="Try it">
      <Segmented value={res} onChange={setRes} options={[{ value: 'W', label: 'Win' }, { value: 'T', label: 'Tie' }, { value: 'L', label: 'Loss' }]} />
      <div className="grid sm:grid-cols-3 gap-x-4">
        {box('swarm', 'Swarm (LEAVE + PARK ≥ 16)')}
        {box('poll1', 'Pollinator 1 (4+ tips)')}
        {box('poll2', 'Pollinator 2 (7+ tips)')}
      </div>
      <p className="font-display text-2xl font-bold">
        {win} + {b.swarm ? 1 : 0} + {b.poll1 ? 1 : 0} + {b.poll2 ? 1 : 0} = {total} RP
      </p>
    </Example>
  );
}

// 3. A tiny OPR puzzle the kids can check by hand
function OprPuzzle() {
  return (
    <Example title="Puzzle: find each team's points">
      <p>Three teams, A, B and C, played three matches as pairs:</p>
      <Formula>{'A + B = 150\nA + C = 120\nB + C = 110'}</Formula>
      <p>Add all three lines: 2A + 2B + 2C = 380, so <b>A + B + C = 190</b>.</p>
      <p>Take away each line: <b>C = 190 − 150 = 40</b>, <b>B = 190 − 120 = 70</b>, <b>A = 190 − 110 = 80</b>.</p>
      <p>Check: A + B = 80 + 70 = 150 ✓. Those three numbers are the teams' OPRs.</p>
      <p className="text-sm text-ink/80">At a real event there are more matches than teams, so the lines do not agree perfectly. The computer finds the OPRs that make all the lines <i>as close as possible</i> (this is called “least squares”).</p>
    </Example>
  );
}

// 6. One pretend finish, to show what a single "play-out" looks like
function OnePlayOut({ sched, stats, us }) {
  const [seed, setSeed] = useState(0);
  const run = useMemo(() => {
    if (!seed) return null;
    const one = simulate(sched.matches, stats, us, 1, seed);
    return one;
  }, [seed, sched.matches, stats, us]);
  const all = useMemo(() => simulate(sched.matches, stats, us, 2000), [sched.matches, stats, us]);
  if (!all) return <p className="text-sm text-steel">This needs live match data from the event.</p>;
  return (
    <Example title="With our numbers right now">
      <p>Remaining qualification matches to play out: <b>{all.matchesLeft}</b>. Teams: <b>{all.teams}</b>.</p>
      <p>In the 2,000 pretend finishes, we ended in the top {all.alliances} in <b>{Math.round(all.pCaptain * 2000)}</b> of them, so the chance is
        {' '}<b>{Math.round(all.pCaptain * 2000)} ÷ 2000 = {(all.pCaptain * 100).toFixed(1)}%</b>.</p>
      <p>We ended in the top {all.playoffTeams} in <b>{Math.round(all.pTop * 2000)}</b> of them: <b>{(all.pTop * 100).toFixed(1)}%</b>.</p>
      <p>Half the pretend finishes put us at #{all.likely} or better (that is the “most likely” rank). The middle 80% landed between #{all.low} and #{all.high}.</p>
      <div className="pt-1">
        <Button variant="quiet" onClick={() => setSeed((s) => s + 1)}>Play out ONE pretend finish</Button>
        {run && <p className="mt-1">In this one pretend finish we ended at about <b>#{run.likely}</b>. Tap again: the dice give a different answer each time, which is why we use 2,000 of them.</p>}
      </div>
    </Example>
  );
}

export default function MathScreen() {
  const ev = useEvent();
  const sched = useSchedule(ev.code);
  const stats = useTeamStats(ev.code);
  const us = TEAM.number;
  const games = useMemo(() => ourGames(sched.matches, us), [sched.matches, us]);
  const sim = useMemo(() => simulate(sched.matches, stats.map, us), [sched.matches, stats.map, us]);
  const me = stats.map[us];
  const last = games.rows[games.rows.length - 1];
  const lastGame = games.rows.filter((r) => !r.surrogate).slice(-1)[0];
  const nTeams = Math.max(Object.keys(stats.map).length, sim?.teams || 0);
  const nextWithStrength = sched.matches.find((m) => !m.played && (m.red.includes(us) || m.blue.includes(us))
    && allianceStrength(m.red, stats.map) != null && allianceStrength(m.blue, stats.map) != null)
    || sched.matches.find((m) => !m.played && allianceStrength(m.red, stats.map) != null && allianceStrength(m.blue, stats.map) != null);
  const quick = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="space-y-4">
      <Card>
        <Title sub="Every number in this app comes from a rule you can check by hand. Each section says what the number means, the formula, and an example with our own numbers.">How the app does its math</Title>
        <div className="flex flex-wrap gap-2">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => quick(id)} className="min-h-10 px-3 rounded-lg bg-field font-semibold text-sm">{label}</button>
          ))}
        </div>
        <p className="mt-3 text-sm text-steel">
          Event used for the examples: <b>{ev.event?.name || ev.code || 'none yet'}</b>. Rules come from the BIOBUZZ Competition Manual (Team Update 12).
          Match data comes from FTCScout, which copies the official FIRST results.
        </p>
      </Card>

      <Section id="rp" title="1. Ranking points (RP)" why="Where it shows: Matches → Rankings, and the progress card on Home.">
        <p>After every qualification match, each team on an alliance gets the same ranking points:</p>
        <ul className="list-disc pl-6">
          <li><b>Win = 3</b>, <b>Tie = 1</b>, Loss = 0</li>
          <li><b>Swarm = 1</b> if the alliance's LEAVE + PARK points add up to 16 or more</li>
          <li><b>Pollinator 1 = 1</b> for 4 or more hive tips, <b>Pollinator 2 = 1</b> more for 7 or more tips</li>
        </ul>
        <Formula>RP = (3 if win, 1 if tie, 0 if loss) + Swarm + Pollinator 1 + Pollinator 2</Formula>
        <p>The most anyone can earn in one match is 3 + 1 + 1 + 1 = <b>6 RP</b>.</p>
        {lastGame && (
          <Example title={`Our ${lastGame.label}`}>
            <p>We {lastGame.result === 'W' ? 'won' : lastGame.result === 'L' ? 'lost' : 'tied'} {lastGame.me}–{lastGame.them} with {lastGame.tips ?? '?'} tips.</p>
            <p>{lastGame.parts.win} (result) + {lastGame.parts.swarm} (Swarm) + {lastGame.parts.poll1} (Pollinator 1) + {lastGame.parts.poll2} (Pollinator 2) = <b>{lastGame.rp} RP</b></p>
            {lastGame.tips != null && lastGame.tips < 7 && <p>We needed {7 - lastGame.tips} more tip{7 - lastGame.tips === 1 ? '' : 's'} for Pollinator 2.</p>}
          </Example>
        )}
        <RpCalculator />
      </Section>

      <Section id="rs" title="2. Ranking score and rank" why="Where it shows: “Ranking score” on the progress card, and the Rankings list.">
        <p>Teams are ranked by their <b>average</b> RP, not their total. That way a team that has played 5 matches can be fairly compared with one that has played 4.</p>
        <Formula>{'Ranking score = total RP ÷ number of matches played'}</Formula>
        <p>If two teams have the same ranking score, the manual breaks the tie in this order:</p>
        <ol className="list-decimal pl-6">
          <li>Higher average match points (fouls the other alliance gave you do not count)</li>
          <li>Higher average number of tips</li>
          <li>Higher average auto points</li>
          <li>Random draw by the scoring computer</li>
        </ol>
        {last && (
          <Example title="Our numbers">
            <p>RP per match: {games.rows.filter((r) => !r.surrogate).map((r) => r.rp).join(' + ')} = <b>{last.total} RP</b></p>
            <p>{last.total} ÷ {games.rows.filter((r) => !r.surrogate).length} match{games.rows.filter((r) => !r.surrogate).length === 1 ? '' : 'es'} = <b>{f2(last.avg)}</b> ranking score{me?.rank ? <>, which puts us at <b>#{me.rank}</b>.</> : '.'}</p>
          </Example>
        )}
        <p className="text-sm text-steel">A “surrogate” match is an extra match a team plays only to fill a spot. Its RP do not count for that team.</p>
      </Section>

      <Section id="opr" title="3. OPR (offensive power rating)" why="Where it shows: “OPR” under every team number and on the team card.">
        <p>An alliance's score is made by two robots together, so how do we tell how many points one robot adds? OPR answers that.</p>
        <p>Every match gives one equation: <b>robot 1 + robot 2 = alliance score</b>. After many matches, there are many equations, and a computer solves them all at once.</p>
        <OprPuzzle />
        <p>FTCScout calculates OPR from the official scores without foul points (“npOPR”), and also splits it into auto and driver-controlled parts. That is what the team card shows.</p>
        {me?.opr != null && (
          <Example title="Our numbers">
            <p>Our OPR is <b>{f1(me.opr)}</b> (auto {f1(me.oprAuto)} + driver {f1(me.oprDc)}). Our average alliance score is {f1(me.avg)}, so our partners added about {f1(me.avg - me.opr)} on average.</p>
          </Example>
        )}
        <Note>OPR is shaky after only 1 or 2 matches, because there are very few equations. It gets trustworthy after about 4 matches per team.</Note>
      </Section>

      <Section id="strength" title="4. Alliance strength" why="Where it shows: “Strength (sum of OPR)” under upcoming matches.">
        <p>If OPR is how many points a team adds, then adding the two OPRs on an alliance guesses how many points that alliance will score.</p>
        <Formula>{'Red strength  = OPR(red 1)  + OPR(red 2)\nBlue strength = OPR(blue 1) + OPR(blue 2)'}</Formula>
        <p>If the two strengths are within <b>15 points</b>, the app says “close match”. Otherwise the bigger one is “favored”. We only show it once all four teams have played at this event.</p>
        {nextWithStrength && (() => {
          const m = nextWithStrength;
          const o = (n) => f1(stats.map[n]?.opr);
          const rs = allianceStrength(m.red, stats.map), bs = allianceStrength(m.blue, stats.map);
          return (
            <Example title={m.label}>
              <p>Red: {m.red.map(o).join(' + ')} = <b>{rs}</b></p>
              <p>Blue: {m.blue.map(o).join(' + ')} = <b>{bs}</b></p>
              <p>Difference {Math.abs(rs - bs)} → {Math.abs(rs - bs) < 15 ? 'close match' : rs > bs ? 'Red favored' : 'Blue favored'}</p>
            </Example>
          );
        })()}
      </Section>

      <Section id="playoffs" title="5. Who makes the playoffs" why="Manual section 13.7 and Table 13-2.">
        <p>The number of playoff alliances depends on how many teams play qualification matches:</p>
        <div className="overflow-x-auto"><table className="text-left">
          <thead><tr className="text-xs text-steel"><th className="pr-6 py-1">Teams</th><th className="pr-6">Alliances</th><th>Teams in playoffs</th></tr></thead>
          <tbody>
            {[['4–10', 2], ['11–20', 4], ['21–40', 6], ['41–64', 8]].map(([t, a]) => (
              <tr key={t} className={`border-t border-mist ${alliancesFor(nTeams) === a && nTeams ? 'bg-pollen/40 font-semibold' : ''}`}><td className="pr-6 py-1">{t}</td><td className="pr-6">{a}</td><td>{a * 2}</td></tr>
            ))}
          </tbody>
        </table></div>
        <p>The top-ranked teams become <b>captains</b> (#1 is captain of alliance 1, and so on). Each captain invites one partner. At a two-division championship, each division picks its own alliances, and the two division winners play each other at the end.</p>
        {nTeams > 0 && <Example title="Our event"><p>{nTeams} teams → <b>{alliancesFor(nTeams)} alliances</b> → {alliancesFor(nTeams) * 2} teams play in the playoffs: the top {alliancesFor(nTeams)} as captains, plus {alliancesFor(nTeams)} picked teams.</p></Example>}
      </Section>

      <Section id="chance" title="6. Playoff chances" why="Where it shows: “Road to the playoffs” on the progress card.">
        <p>Nobody knows how the rest of the matches will go. So the app <b>pretends to play them</b>, many times, and counts what happens. This is called a <b>simulation</b> (scientists call it a “Monte Carlo” method, after a famous casino, because it uses random numbers like dice).</p>
        <p>For each match that has not been played yet, the app:</p>
        <ol className="list-decimal pl-6">
          <li>Guesses each alliance's score: the sum of the two OPRs, plus a random “luck” amount. The luck is usually within about 22% of the score (at least 15 points), because real matches go up and down.</li>
          <li>Gives the win (3 RP) to the higher score.</li>
          <li>Rolls for each bonus RP. If a team earned Swarm in 4 of its 5 matches, the chance is 4 ÷ 5 = 80%.</li>
        </ol>
        <p>Then it adds up everyone's RP, ranks all the teams with the manual's rules, and writes down where we finished. It does this <b>2,000 times</b>.</p>
        <Formula>{'Chance = (number of pretend finishes where it happened) ÷ 2000'}</Formula>
        <OnePlayOut sched={sched} stats={stats.map} us={us} />
        <Note>This is a careful guess, not a promise. It cannot know about broken robots, new strategies or a great alliance pick.</Note>
      </Section>

      <Section id="need" title="7. RP we need per match" why="Where it shows: the last line of “Road to the playoffs”.">
        <p>First the app finds the usual ranking score of the last captain spot in the pretend finishes (the “cutoff”). Then it asks: how many RP per match would get our average up to that cutoff?</p>
        <Formula>{'RP needed per match = (cutoff × all our matches − RP we have) ÷ matches we have left'}</Formula>
        {sim && last && sim.ourLeft > 0 && (
          <Example title="Our numbers">
            <p>Cutoff ≈ <b>{f2(sim.cutoff)}</b>. We will play {games.scheduled} matches in total, have <b>{last.total} RP</b>, and have <b>{sim.ourLeft}</b> left.</p>
            <p>({f2(sim.cutoff)} × {games.scheduled} − {last.total}) ÷ {sim.ourLeft} = <b>{f1(sim.need)} RP per match</b></p>
            <p>{sim.need > 6 ? `That is more than the 6 RP one match can give, so the next goal is the top ${sim.playoffTeams}: strong matches make us a team the captains want to pick.` : sim.need <= 0 ? 'We are already above the cutoff.' : `A win with Swarm and Pollinator 1 is 5 RP; adding Pollinator 2 makes 6.`}</p>
          </Example>
        )}
      </Section>

      <Section id="season" title="8. Season ranking (Home)" why="Where it shows: “Our ranking” card on Home.">
        <p>FTCScout looks at every team's <b>best OPR</b> at any event this season and ranks them: once for all of Michigan, once for the world. “Top 10%” means only 1 in 10 teams has a higher best OPR.</p>
        <Formula>{'Top % = rank ÷ number of teams × 100'}</Formula>
        <Example><p>If we are #75 of 566 Michigan teams: 75 ÷ 566 × 100 ≈ 13, so we are in the <b>top 13%</b> of Michigan.</p></Example>
      </Section>

      <Section id="event" title="9. Picking the event automatically" why="Where it shows: the Event box on the Matches tab (“Automatic”).">
        <ol className="list-decimal pl-6">
          <li>If one of our events is happening <b>today</b>, use it. If there are several (a championship and its divisions), use the <b>division</b>, because that is where our matches are.</li>
          <li>Otherwise, use the <b>next</b> event coming up (again preferring a division on the same day).</li>
          <li>Otherwise, use the most recent event that is done.</li>
        </ol>
        {ev.list?.length > 0 && (
          <Example title="Our events">
            {ev.list.map((e) => <p key={e.code}>{dateText(e)}: {e.name} <span className="text-ink/70">({statusOf(e) === 'now' ? 'today' : statusOf(e) === 'upcoming' ? 'coming up' : 'done'})</span>{e.code === ev.autoCode ? <b> ← Automatic picks this</b> : ''}</p>)}
          </Example>
        )}
      </Section>

      <Section id="scout" title="10. Scouting points" why="Where it shows: the Scout tab and the pick list.">
        <p>When a scout fills in the form, the app adds up the points with the values from the manual:</p>
        <div className="overflow-x-auto"><table className="text-left">
          <tbody>
            {[['LEAVE (auto)', POINTS.leave], ['PARK in auto', POINTS.autoPark], ['Hive TIP (auto or driver)', POINTS.tip], ['Element in an owned flower', POINTS.flower], ['Bottom-most nectar in a flower', POINTS.nectar], ['Element on the garden', POINTS.garden], ['PARK at the end', POINTS.endPark]].map(([k, v]) => (
              <tr key={k} className="border-t border-mist"><td className="pr-6 py-1">{k}</td><td className="font-semibold">{v}</td></tr>
            ))}
          </tbody>
        </table></div>
        <Formula>{'Total = auto points + driver points\nPick-list average = (total of all reports for a team) ÷ (number of reports)'}</Formula>
        <Example><p>A robot leaves (3), tips once in auto (20), tips 3 times later (3 × 20 = 60) and parks (5): 3 + 20 + 60 + 5 = <b>88 points</b>.</p></Example>
      </Section>

      <Section id="calib" title="11. Calibration Lab" why="Where it shows: the Calibration tab.">
        <p>We test a few distances and write down the speed that scored. The lab draws the best line (or gentle curve) through those points, so it can suggest a speed for a distance we did not test. This is called <b>regression</b>.</p>
        <Formula>{'Line:   speed = a + b × distance\nCurve:  speed = a + b × distance + c × distance²'}</Formula>
        <ul className="list-disc pl-6">
          <li><b>Best fit:</b> it picks a, b (and c) so the total of the squared misses is as small as possible (least squares, like OPR).</li>
          <li><b>Line or curve?</b> With 6 or more tests at 4 or more distances, it tries both. It hides one test at a time, predicts it from the others, and keeps whichever was closer (“leave-one-out” checking).</li>
          <li><b>Safety:</b> it warns when you ask about a distance outside the ones you tested, and suggests new distances to test.</li>
        </ul>
        <Example><p>Tested: 49 in → 2750 RPM and 54.5 in → 2900 RPM. Slope = (2900 − 2750) ÷ (54.5 − 49) = 150 ÷ 5.5 ≈ <b>27 RPM per inch</b>. At 52 in: 2750 + 27 × 3 ≈ <b>2832 RPM</b>.</p></Example>
        <p className="text-sm text-steel">This is ordinary math the team can check, not an AI. It only works inside the distances we actually tested.</p>
      </Section>

      <Section id="data" title="12. Robot data charts" why="Where it shows: the Data tab (from the robot's log files).">
        <ul className="list-disc pl-6">
          <li><b>Median:</b> sort the numbers and take the middle one. We use it for recovery time instead of the average, because one strange shot cannot pull the median far.</li>
          <li><b>Hit rate:</b> group shots into 4-inch distance bands, then hits ÷ shots × 100. Bands with fewer than 3 shots are hidden because they are not enough to trust.</li>
          <li><b>Auto funnel:</b> out of all full 30-second runs, count how many reached each step (shot the preloads, tipped the hive, shot again, parked).</li>
        </ul>
        <Example><p>Recovery times 0.25, 0.27, 0.26, 1.90, 0.28 s. Sorted: 0.25, 0.26, <b>0.27</b>, 0.28, 1.90. The median is <b>0.27 s</b>. The average would be 0.59 s, pulled up by one bad shot.</p></Example>
      </Section>
    </div>
  );
}
