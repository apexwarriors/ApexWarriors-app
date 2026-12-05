// Autonomous routines from FTC_2026/.../apex_pedro_pending (code as of 2026-12-04).
// Poses are in the robot's own start frame, exactly as written in the Java files:
//   x = inches forward from the start, y = inches to the robot's left, heading in degrees (CCW +).
// Red and Blue files use identical numbers, so Blue is drawn as the Red path rotated 180 deg
// about the field centre.

const deg = (d) => d;

export const P = {
  start: { x: 0, y: 0, h: 0 },
  sp1: { x: 6.5, y: 0, h: 0 },
  // Close To Flower
  cF1: { x: 10.7, y: -13.2, h: 0 },
  cF1Deep: { x: 4.5, y: -13.2, h: 0 },
  cF1Osc: { x: 7.0, y: -13.2, h: 0 },
  cPark: { x: 15.0, y: -45.0, h: 0 },
  // Away From Flower (+ Simple)
  aF1: { x: 42.9, y: 43.074, h: deg(-90) },
  aF1Deep: { x: 42.9, y: 49.0, h: deg(-90) },
  aF1Osc: { x: 42.9, y: 46.0, h: deg(-90) },
  aPark: { x: 83.0, y: 45.0, h: 0 },
  aCorridor: { x: 17.0, y: 31.6, h: 0 },
  turnSpot: { x: 15.0, y: -3.5, h: 0 },
  farWP2: { x: 82.95, y: -3.5, h: deg(-180) },
  farShoot: { x: 128.0, y: -1.0, h: deg(-180) },
  farPark: { x: 94.54, y: 44.91, h: deg(-180) },
  farAltShoot: { x: 127.7, y: 31.65, h: deg(-148) },
  farAltParkMid: { x: 93.02, y: 31.96, h: deg(-180) }
};

// Step helpers. move: drive to a pose; act: stay and do something; turn: rotate in place.
const move = (to, text, opts = {}) => ({ kind: 'move', to, text, ...opts });
const act = (text, secs, icon) => ({ kind: 'act', text, secs, icon });
const turn = (h, text) => ({ kind: 'turn', h, text });

const firstShot = [
  move('sp1', 'Drive forward to shooting spot SP1'),
  act('Spin up flywheel and scan our hive AprilTags', 1.2, 'scan'),
  act('Hive UP: open the gate and shoot the preloaded pollen', 2.0, 'shoot')
];

const sweep = (f1, deep, osc) => [
  move(f1, 'Drive to Flower 1', { label: 'F1' }),
  act('Lower the tray (375 ticks), intake ON', 0.8, 'tray'),
  move(deep, 'Sweep in to the deep point'),
  move(osc, 'Wiggle to shake pollen loose'),
  move(deep, 'Wiggle again'),
  move(f1, 'Sweep back out'),
  act('Raise the tray, intake keeps running', 0.8, 'tray')
];

const returnShoot = [
  move('sp1', 'Return to SP1 with the collected pollen'),
  act('Scan the hive tags again', 1.0, 'scan')
];

export const ROUTINES = [
  {
    id: 'close',
    name: 'Close To Flower',
    opMode: 'Auto Drive - {A} Team - Close To Flower',
    file: 'ApexTeamAutoMode{A}_CloseToFlower.java',
    defaultStart: { x: 9, y: 66, h: 0 },
    scenarios: [
      { id: 'up', label: 'Hive UP on return' },
      { id: 'down', label: 'Hive DOWN on return' }
    ],
    steps: (sc) => [
      ...firstShot,
      ...sweep('cF1', 'cF1Deep', 'cF1Osc'),
      ...returnShoot,
      ...(sc === 'up'
        ? [act('Hive UP: shoot the collected pollen', 2.0, 'shoot')]
        : [act('Hive DOWN: do not shoot (shooting a down cell is a foul)', 0.8, 'stop')]),
      move('cPark', 'Drive to the parking spot', { label: 'Park' }),
      act('Parked. Pose saved for TeleOp', 0.8, 'park')
    ]
  },
  {
    id: 'away',
    name: 'Away From Flower',
    opMode: 'Auto Drive - {A} Team - Away From Flower',
    file: 'ApexTeamAutoMode{A}_AwayFromFlower.java',
    defaultStart: { x: 9, y: 84, h: 0 },
    scenarios: [
      { id: 'up', label: 'Hive UP on return' },
      { id: 'down-clear', label: 'Hive DOWN, far lane clear' },
      { id: 'down-blocked', label: 'Hive DOWN, far lane blocked' }
    ],
    steps: (sc) => [
      ...firstShot,
      ...sweep('aF1', 'aF1Deep', 'aF1Osc'),
      ...returnShoot,
      ...(sc === 'up'
        ? [
            act('Hive UP: shoot the collected pollen', 2.0, 'shoot'),
            move('aCorridor', 'Drive through the parking corridor'),
            move('aPark', 'Drive to the parking spot', { label: 'Park' })
          ]
        : [
            act('Hive DOWN: go to the far side and shoot from there', 0.8, 'stop'),
            move('turnSpot', 'Back up to the turn spot'),
            turn(180, 'Turn around 180°'),
            move('farWP2', 'Drive down the lane to the far waypoint'),
            act('Stop and look ahead: is the lane clear?', 0.8, 'scan'),
            ...(sc === 'down-clear'
              ? [
                  move('farShoot', 'Lane clear: drive to the far shooting spot', { label: 'Far shot' }),
                  act('Settle, then shoot', 2.0, 'shoot'),
                  move('farPark', 'Drive to the far parking spot', { label: 'Park' })
                ]
              : [
                  move('farAltShoot', 'Lane blocked: go to the other shooting spot', { label: 'Alt shot' }),
                  act('Shoot at 2470 RPM', 2.0, 'shoot'),
                  move('farAltParkMid', 'Drive to the mid point'),
                  move('farPark', 'Drive to the far parking spot', { label: 'Park' })
                ])
          ]),
      act('Parked. Pose saved for TeleOp', 0.8, 'park')
    ]
  },
  {
    id: 'simple',
    name: 'Away From Flower – Simple',
    opMode: 'Auto Drive - {A} Team - Away From Flower - Simple Approach',
    file: 'ApexTeamAutoMode{A}_AwayFromFlower_Simple.java',
    defaultStart: { x: 9, y: 84, h: 0 },
    scenarios: [
      { id: 'up', label: 'Hive UP on return' },
      { id: 'down', label: 'Hive DOWN on return' }
    ],
    steps: (sc) => [
      ...firstShot,
      ...sweep('aF1', 'aF1Deep', 'aF1Osc'),
      ...returnShoot,
      ...(sc === 'up'
        ? [act('Hive UP: shoot the collected pollen', 2.0, 'shoot')]
        : [act('Hive DOWN: shooter OFF, go straight to park (safe path)', 0.8, 'stop')]),
      move('aCorridor', 'Drive through the parking corridor'),
      move('aPark', 'Drive to the parking spot', { label: 'Park' }),
      act('Parked. Gate closed, shooter stays off', 0.8, 'park')
    ]
  }
];

const DRIVE_IPS = 30; // animation speed, inches per second
const TURN_DPS = 180;

const rad = (d) => (d * Math.PI) / 180;

// Robot frame -> field frame (inches, origin = audience-left corner, x right, y away from audience).
export function toField(p, start, alliance) {
  const c = Math.cos(rad(start.h)), s = Math.sin(rad(start.h));
  let x = start.x + c * p.x - s * p.y;
  let y = start.y + s * p.x + c * p.y;
  let h = start.h + p.h;
  if (alliance === 'Blue') {
    x = 144 - x;
    y = 144 - y;
    h += 180;
  }
  return { x, y, h };
}

// Build a timeline of segments with start/end poses (robot frame) and durations.
export function buildTimeline(routine, scenario) {
  const segs = [];
  let cur = { ...P.start };
  for (const st of routine.steps(scenario)) {
    if (st.kind === 'move') {
      const raw = P[st.to];
      // pick the equivalent heading closest to the current one (no 360 spins)
      let h = raw.h;
      while (h - cur.h > 180) h -= 360;
      while (h - cur.h < -180) h += 360;
      const to = { ...raw, h };
      const d = Math.hypot(to.x - cur.x, to.y - cur.y);
      segs.push({ ...st, from: cur, toPose: to, dur: Math.max(0.5, d / DRIVE_IPS) });
      cur = { ...to };
    } else if (st.kind === 'turn') {
      const to = { ...cur, h: st.h };
      segs.push({ ...st, from: cur, toPose: to, dur: Math.abs(st.h - cur.h) / TURN_DPS });
      cur = to;
    } else {
      segs.push({ ...st, from: cur, toPose: cur, dur: st.secs });
    }
  }
  let t = 0;
  for (const s of segs) {
    s.t0 = t;
    t += s.dur;
  }
  return { segs, total: t };
}

const lerp = (a, b, f) => a + (b - a) * f;

export function poseAt(timeline, t) {
  const { segs } = timeline;
  let i = segs.findIndex((s) => t < s.t0 + s.dur);
  if (i < 0) i = segs.length - 1;
  const s = segs[i];
  const f = Math.min(1, Math.max(0, (t - s.t0) / s.dur));
  const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; // ease in-out
  return {
    index: i,
    pose: { x: lerp(s.from.x, s.toPose.x, e), y: lerp(s.from.y, s.toPose.y, e), h: lerp(s.from.h, s.toPose.h, e) }
  };
}
