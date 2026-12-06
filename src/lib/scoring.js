// BIOBUZZ point values (Competition Manual). If a Team Update changes a value, change it here only.
export const POINTS = {
  leave: 3,       // auto: robot leaves its start area
  autoPark: 5,    // auto: parked in the loading zone
  tip: 20,        // HIVE TIP (auto or teleop)
  flower: 2,      // element in an owned flower
  nectar: 5,      // bottom-most nectar in a flower
  garden: 1,      // element on the garden tape
  endPark: 5      // teleop/endgame park
};

export const EMPTY_REPORT = {
  team: '', match: '', alliance: '',
  autoLeave: false, autoTips: 0, autoFlowers: 0, autoNectar: 0, autoGarden: 0, autoPark: false,
  tips: 0, flowers: 0, nectar: 0, garden: 0, endPark: false,
  swarmRP: false, pollinatorRP: false,
  shooting: '', defense: false, broke: false, notes: ''
};

export function autoPoints(r) {
  return (r.autoLeave ? POINTS.leave : 0) + r.autoTips * POINTS.tip + r.autoFlowers * POINTS.flower
    + r.autoNectar * POINTS.nectar + r.autoGarden * POINTS.garden + (r.autoPark ? POINTS.autoPark : 0);
}
export function teleopPoints(r) {
  return r.tips * POINTS.tip + r.flowers * POINTS.flower + r.nectar * POINTS.nectar + r.garden * POINTS.garden + (r.endPark ? POINTS.endPark : 0);
}
export const totalPoints = (r) => autoPoints(r) + teleopPoints(r);

// Averages per team for the pick list
export function teamSummaries(reports) {
  const by = new Map();
  for (const r of reports) {
    const k = String(r.team);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  }
  const avg = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
  return [...by.entries()].map(([team, rs]) => ({
    team,
    n: rs.length,
    total: avg(rs, totalPoints),
    auto: avg(rs, autoPoints),
    teleop: avg(rs, teleopPoints),
    tips: avg(rs, (r) => r.autoTips + r.tips),
    park: avg(rs, (r) => (r.endPark ? 1 : 0)),
    broke: rs.filter((r) => r.broke).length,
    notes: rs.map((r) => r.notes).filter(Boolean)
  }));
}
