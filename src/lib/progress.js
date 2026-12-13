// ============================================================================
// OUR PROGRESS AT THIS EVENT
// Rules from the BIOBUZZ Competition Manual:
//  - Ranking points (RP) per match: WIN 3, TIE 1, plus SWARM (alliance LEAVE + PARK >= 16),
//    POLLINATOR 1 (4 tips) and POLLINATOR 2 (7 tips). Most possible: 6 RP in one match.
//  - RANKING SCORE = the AVERAGE RP over qualification matches (surrogate matches do not count).
//    Ties are broken by average match points (no fouls), then average tips, then average auto.
//  - Table 13-2: 4-10 teams -> 2 alliances, 11-20 -> 4, 21-40 -> 6, 41-64 -> 8.
//    The top-ranked teams are ALLIANCE leads; each picks one partner.
// ============================================================================

export function alliancesFor(teams) {
  if (teams <= 10) return 2;
  if (teams <= 20) return 4;
  if (teams <= 40) return 6;
  return 8;
}

const isQual = (m) => /^Match /.test(m.label);

// RP one alliance earned in one played match
export function rpFor(m, side) {
  const me = side === 'Red' ? m.redScore : m.blueScore;
  const them = side === 'Red' ? m.blueScore : m.redScore;
  const d = side === 'Red' ? m.red_ : m.blue_;
  const result = me > them ? 'W' : me < them ? 'L' : 'T';
  const win = result === 'W' ? 3 : result === 'T' ? 1 : 0;
  const parts = { win, swarm: d?.swarm ? 1 : 0, poll1: d?.poll1 ? 1 : 0, poll2: d?.poll2 ? 1 : 0 };
  return { result, me, them, tips: d?.tips, auto: d?.auto, parts, rp: win + parts.swarm + parts.poll1 + parts.poll2 };
}

// Our qualification matches, one row each, with running totals
export function ourGames(matches, team) {
  let total = 0, n = 0;
  const quals = matches.filter((m) => isQual(m) && (m.red.includes(team) || m.blue.includes(team)));
  const rows = quals.filter((m) => m.played && m.redScore != null).map((m) => {
    const side = m.red.includes(team) ? 'Red' : 'Blue';
    const r = rpFor(m, side);
    const surrogate = (m.surrogates || []).includes(team);
    if (!surrogate) { total += r.rp; n += 1; }
    return { key: m.key, label: m.label, side, surrogate, ...r, total, avg: n ? total / n : 0 };
  });
  return { rows, scheduled: quals.filter((m) => !(m.surrogates || []).includes(team)).length, left: quals.filter((m) => !m.played).length };
}

// Small seeded random-number maker, so the numbers do not jump every time the screen refreshes
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (r) => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

// Play out the rest of the qualification matches many times, using each team's OPR.
// extra: change it to get a different set of dice (the Math tab's "play out one" button)
export function simulate(matches, stats, us, runs = 2000, extra = 0) {
  const quals = matches.filter(isQual);
  // every team at the event: from the schedule and from FTCScout's team list (manual: all teams in quals count)
  const teams = [...new Set([...quals.flatMap((m) => [...m.red, ...m.blue]), ...Object.keys(stats).map(Number)])];
  if (!teams.length || !teams.includes(us)) return null;
  const left = quals.filter((m) => !m.played);
  const known = teams.map((n) => stats[n]).filter((s) => s?.played > 0);
  if (!known.length) return null;
  const avgOf = (k) => { const v = known.map((s) => s[k]).filter((x) => typeof x === 'number'); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const fallback = { opr: median(known.map((s) => s.opr).filter((x) => x != null)) || 0, swarmRate: avgOf('swarmRate'), poll1Rate: avgOf('poll1Rate'), poll2Rate: avgOf('poll2Rate') };
  const get = (n, k) => { const s = stats[n]; return s?.played > 0 && s[k] != null ? s[k] : fallback[k]; };

  // where every team stands now
  const base = {};
  for (const n of teams) {
    const s = stats[n];
    const p = s?.played || 0;
    base[n] = { rp: (s?.rp || 0) * p, pts: (s?.tb1 || 0) * p, n: p };
  }
  const nAlliances = alliancesFor(teams.length);
  const r = rng(us + left.length * 7919 + extra * 104729);
  const ranks = [];
  const cutoffs = [];
  for (let k = 0; k < runs; k++) {
    const t = {};
    for (const n of teams) t[n] = { ...base[n] };
    for (const m of left) {
      const sides = ['red', 'blue'].map((c) => {
        const ns = m[c];
        const exp = ns.reduce((a, n) => a + get(n, 'opr'), 0);
        const score = Math.max(0, exp + normal(r) * Math.max(15, 0.22 * exp));
        const pr = (key) => ns.reduce((a, n) => a + get(n, key), 0) / ns.length;
        const bonus = (r() < pr('swarmRate') ? 1 : 0) + (r() < pr('poll1Rate') ? 1 : 0) + (r() < pr('poll2Rate') ? 1 : 0);
        return { ns, score, bonus };
      });
      const [a, b] = sides;
      const diff = a.score - b.score;
      const res = Math.abs(diff) < 1 ? [1, 1] : diff > 0 ? [3, 0] : [0, 3];
      [a, b].forEach((side, i) => side.ns.forEach((n) => {
        if ((m.surrogates || []).includes(n)) return;
        t[n].rp += res[i] + side.bonus; t[n].pts += side.score; t[n].n += 1;
      }));
    }
    const order = teams.map((n) => ({ n, rs: t[n].n ? t[n].rp / t[n].n : 0, tb: t[n].n ? t[n].pts / t[n].n : 0 }))
      .sort((x, y) => y.rs - x.rs || y.tb - x.tb);
    ranks.push(order.findIndex((o) => o.n === us) + 1);
    cutoffs.push(order[nAlliances - 1]?.rs ?? 0);
  }
  const sorted = [...ranks].sort((x, y) => x - y);
  const pct = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const share = (lim) => ranks.filter((x) => x <= lim).length / runs;
  // RP per match we would need from here to reach the usual top-captain cutoff
  const cut = median(cutoffs);
  const ourLeft = left.filter((m) => (m.red.includes(us) || m.blue.includes(us)) && !(m.surrogates || []).includes(us)).length;
  const need = ourLeft ? (cut * (base[us].n + ourLeft) - base[us].rp) / ourLeft : null;
  return {
    teams: teams.length, alliances: nAlliances, playoffTeams: nAlliances * 2,
    pCaptain: share(nAlliances), pTop: share(nAlliances * 2),
    likely: median(ranks), low: pct(0.1), high: pct(0.9),
    cutoff: cut, need, ourLeft, matchesLeft: left.length
  };
}
