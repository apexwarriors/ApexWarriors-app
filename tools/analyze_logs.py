#!/usr/bin/env python3
"""
Turns ALL our robot logs into one data file for the app's Data tab.

  python3 tools/analyze_logs.py <logs folder> public/data/robot-data.json

Reads (every FIRST_* download folder, duplicates removed, damaged files tolerated):
  biobuzz_log_*.csv        TeleOp / practice: every shot (dip, recovery, distance, battery)
  auto_log_*.csv           Autonomous runs: timing, bursts, hive up/down, path (x, y, heading)
  shot_calibration_v*.csv  Calibration shots: distance, RPM, HIT / MISS
Only numbers the robot logged are used. Nothing is made up.
"""
import csv, glob, io, json, os, re, statistics, sys
from collections import defaultdict
from datetime import datetime
from zoneinfo import ZoneInfo

YEAR = 2026

def num(v):
    try:
        x = float(v)
        return x if x == x else None
    except (TypeError, ValueError):
        return None

def med(xs):
    xs = [x for x in xs if x is not None]
    return round(statistics.median(xs), 3) if xs else None

def r1(x, n=1):
    return None if x is None else round(x, n)

def read_rows(path):
    raw = open(path, 'rb').read().replace(b'\0', b'')
    return list(csv.DictReader(io.StringIO(raw.decode('utf-8', 'ignore'))))

def unique(pattern, root):
    """Same file name in several download folders -> keep the biggest (most complete) copy."""
    by = defaultdict(list)
    for p in glob.glob(os.path.join(root, '**', pattern), recursive=True):
        by[os.path.basename(p)].append(p)
    return {n: max(ps, key=os.path.getsize) for n, ps in by.items()}

STAMP = re.compile(r'_(\d{4})_(\d{6})')

def stamp(name):
    m = STAMP.search(name)
    if not m: return None
    d, t = m.group(1), m.group(2)
    return f"{YEAR}-{d[:2]}-{d[2:]}T{t[:2]}:{t[2:4]}:{t[4:]}"

# ---------------------------------------------------------------- TeleOp / practice shots
def teleop(root):
    sessions, shots = [], []
    start_re, end_re = re.compile(r'^SHOT_START_(\d+)$'), re.compile(r'^SHOT_END_(\d+)\(([^)]*)\)$')
    for name, path in sorted(unique('biobuzz_log_*.csv', root).items()):
        rows = read_rows(path)
        if not rows or 'event' not in rows[0]: continue
        st = stamp(name)
        if not st: continue
        cur = {}; done = []; volts = []; last_t = 0
        for x in rows:
            t = num(x.get('time_s')); last_t = t if t is not None else last_t
            v = num(x.get('battery_v'))
            if v and v > 6: volts.append(v)
            for tok in (x.get('event') or '').split(';'):
                m = start_re.match(tok)
                if m:
                    d = num(x.get('distance_in'))
                    cur[m.group(1)] = dict(ball=(x.get('ball') or '?')[:1], target=num(x.get('target_rpm')),
                                          dist=r1(d) if d is not None and d >= 0 else None, batt=r1(v, 2))
                m = end_re.match(tok)
                if m and m.group(1) in cur:
                    s = cur.pop(m.group(1))
                    s.update(dip=num(x.get('dip_rpm')), rec=num(x.get('back_in_band_s')), gap=num(x.get('since_prev_ball_s')), end=m.group(2))
                    done.append(s)
        if not rows: continue
        sessions.append(dict(id=name[:-4], start=st, dur=r1(last_t), shots=len(done),
                             vmin=r1(min(volts), 2) if volts else None, vmax=r1(max(volts), 2) if volts else None,
                             dip=med([s['dip'] for s in done]), rec=med([s['rec'] for s in done])))
        for s in done:
            shots.append([st[:10], s['ball'], s['target'], s['dist'], s['dip'], s['rec'], s['gap'], s['batt']])
    return sessions, shots

# ---------------------------------------------------------------- calibration shots
def calibration(root):
    out, seen = [], set()
    for p in glob.glob(os.path.join(root, '**', 'shot_calibration_v*.csv'), recursive=True):
        for x in read_rows(p):
            key = (x.get('time'), x.get('distance_in'), x.get('result'))
            if key in seen or x.get('result') not in ('HIT', 'MISS'): continue
            seen.add(key)
            out.append([x.get('time', '')[:10], (x.get('ball') or '?')[:1], num(x.get('distance_in')),
                        num(x.get('target_rpm')), num(x.get('actual_rpm')), 1 if x['result'] == 'HIT' else 0])
    return sorted(out)

# ---------------------------------------------------------------- autonomous runs
def autos(root):
    runs = []
    for name, path in sorted(unique('auto_log_*.csv', root).items()):
        rows = read_rows(path)
        if len(rows) < 50 or 'state' not in rows[0]: continue
        st = stamp(name)
        if not st: continue
        kind = re.sub(r'^auto_log_|_\d{4}_\d{6}\.csv$', '', name)
        T = lambda x: num(x.get('time_s'))
        first = lambda pred: next((T(x) for x in rows if pred(x)), None)
        bursts, ball_err1, burst = [], [], 0
        for x in rows:
            ev = x.get('event') or ''
            if 'GATE_OPEN' in ev: burst += 1
            for m in re.finditer(r'BURST_END_\d+\(balls_(\d+)\)', ev): bursts.append(int(m.group(1)))
            if burst == 1:
                for _ in re.findall(r'BALL_\d+', ev):
                    e = (num(x.get('rpm')) or 0) - (num(x.get('target_rpm')) or 0)
                    ball_err1.append(round(e))
        ret_up, ret_down = first(lambda x: 'RETURN_HIVE_UP' in (x.get('event') or '')), first(lambda x: 'RETURN_HIVE_DOWN' in (x.get('event') or ''))
        events, prev_state = [], None
        for x in rows:
            t = T(x); ev = x.get('event') or ''
            for key, label in (('FIRST_GATE_READY', 'Gate opened early (wheel ready)'), ('GATE_OPEN', 'Gate open'),
                               ('RETURN_HIVE_UP', 'Back at SP1: hive UP'), ('RETURN_HIVE_DOWN', 'Back at SP1: hive DOWN (tipped)'),
                               ('FAR_ALT_ALWAYS', 'Going to far shot')):
                if key in ev and not (key == 'GATE_OPEN' and 'FIRST_GATE_READY' in ev): events.append([r1(t, 2), label])
            for m in re.finditer(r'BALL_(\d+)', ev): events.append([r1(t, 2), f'Ball {m.group(1)} shot'])
            stt = x.get('state')
            if stt != prev_state and stt in ('MOVE_TO_F1', 'LOWER_TRAY_F1', 'MOVE_TO_PARK', 'PARK', 'TIME_UP'):
                events.append([r1(t, 2), {'MOVE_TO_F1': 'Drive to Flower 1', 'LOWER_TRAY_F1': 'At Flower 1: tray down, collect',
                               'MOVE_TO_PARK': 'Drive to park', 'PARK': 'Parked', 'TIME_UP': '30 s up'}[stt]])
            prev_state = stt
        path_pts, last = [], -1
        for x in rows:
            t = T(x)
            if t is None or t - last < 0.5: continue
            xx, yy, hh = num(x.get('x')), num(x.get('y')), num(x.get('heading_deg'))
            if xx is None or yy is None: continue
            path_pts.append([r1(t), r1(xx), r1(yy), r1(hh or 0, 0)]); last = t
        day, hhmm = st[:10], st[11:16]
        runs.append(dict(
            id=name[:-4], kind=kind, start=st,
            event=(day == '2026-12-05' and '09:00' <= hhmm < '17:00'),
            early=any('FIRST_GATE_' in (x.get('event') or '') for x in rows),
            firstGate=first(lambda x: 'GATE_OPEN' in (x.get('event') or '')),
            firstBall=first(lambda x: 'BALL_' in (x.get('event') or '')),
            bursts=bursts, err1=ball_err1[:4],
            back=ret_up or ret_down,
            hive='UP' if ret_up else 'DOWN' if ret_down else None,
            farGate=first(lambda x: x.get('state') == 'SHOOT_FAR_SIDE'),
            park=first(lambda x: x.get('state') == 'PARK'),
            timeUp=first(lambda x: x.get('state') == 'TIME_UP'),
            end=T(rows[-1]),
            events=events,
            path=path_pts))
    return runs

def main():
    root, out = sys.argv[1], sys.argv[2]
    sessions, shots = teleop(root)
    cal = calibration(root)
    runs = autos(root)
    data = dict(format='apex30451-robot-data', version=2, generated=datetime.now(ZoneInfo('America/Detroit')).strftime('%Y-%m-%dT%H:%M'),
                teleop=dict(sessions=sessions, shots=shots,
                            shotCols=['day', 'ball', 'target', 'dist', 'dip', 'rec', 'gap', 'batt']),
                calibration=dict(rows=cal, cols=['day', 'ball', 'dist', 'target', 'actual', 'hit']),
                autos=runs)
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    with open(out, 'w') as f: json.dump(data, f, separators=(',', ':'))
    print(f"{len(sessions)} practice sessions, {len(shots)} shots, {len(cal)} calibration shots, {len(runs)} auto runs "
          f"({sum(r['event'] for r in runs)} at events) -> {out} ({os.path.getsize(out)//1024} KB)")

if __name__ == '__main__':
    main()
