#!/usr/bin/env python3
"""
Build a compact summary of BioBuzz robot logs for the Apex Warriors app.

Reads every biobuzz_log_*.csv under the logs folder (all FIRST_* download
folders), keeps one copy of each log (Control Hub downloads repeat older
files), tolerates truncated/NUL-corrupted files, and pulls shot metrics from
the SHOT_START_n / SHOT_END_n(...) events the robot code writes.

Only numbers the robot actually logged are reported. Nothing is filled in.

Usage:
    python3 build_log_summary.py <logs_folder> <output.json>
"""
import csv, glob, io, json, os, re, statistics, sys
from datetime import datetime

YEAR = 2026
NAME_RE = re.compile(r"biobuzz_log_(\d{4})_(\d{6})(?:_(.+))?\.csv$")
START_RE = re.compile(r"SHOT_START_(\d+)")
END_RE = re.compile(r"SHOT_END_(\d+)\(([^)]*)\)")


def fnum(v):
    try:
        x = float(v)
        return x if x == x else None
    except (TypeError, ValueError):
        return None


def med(xs):
    xs = [x for x in xs if x is not None]
    return round(statistics.median(xs), 3) if xs else None


def r(x, n=2):
    return None if x is None else round(x, n)


def pick_copy(paths):
    """Same log name in several download folders: keep the largest (most complete)."""
    return max(paths, key=os.path.getsize)


def parse_log(path):
    raw = open(path, "rb").read()
    corrupted = b"\0" in raw
    text = raw.replace(b"\0", b"").decode("utf-8", "ignore")
    rows = csv.reader(io.StringIO(text))
    header = next(rows, None)
    if not header or "event" not in header:
        return None
    col = {h.strip(): i for i, h in enumerate(header)}

    def g(row, name):
        i = col.get(name)
        return row[i] if i is not None and i < len(row) else None

    m = NAME_RE.search(os.path.basename(path))
    mmdd, hhmmss, tag = m.group(1), m.group(2), (m.group(3) or "")
    started = datetime(YEAR, int(mmdd[:2]), int(mmdd[2:]),
                       int(hhmmss[:2]), int(hhmmss[2:4]), int(hhmmss[4:]))

    info = {"alliance": None, "pipeline": None}
    shots = {}
    volts, currents = [], []
    last_t = 0.0
    nrows = 0
    pid = None

    for row in rows:
        if not row or len(row) < 5:
            continue
        nrows += 1
        t = fnum(g(row, "time_s"))
        if t is not None:
            last_t = t
        v = fnum(g(row, "battery_v"))
        if v and v > 6:
            volts.append(v)
        a = fnum(g(row, "current_a"))
        if a is not None:
            currents.append(a)
        if pid is None and fnum(g(row, "vel_p")) is not None:
            pid = {"p": fnum(g(row, "vel_p")), "i": fnum(g(row, "vel_i")), "d": fnum(g(row, "vel_d"))}

        ev = g(row, "event") or ""
        if not ev:
            continue
        for tok in ev.split(";"):
            if tok.startswith("ALLIANCE_"):
                info["alliance"] = tok.split("_", 1)[1]
            elif tok.startswith("PIPELINE_"):
                info["pipeline"] = tok.split("_", 1)[1]
            sm = START_RE.fullmatch(tok)
            if sm:
                n = int(sm.group(1))
                dist = fnum(g(row, "distance_in"))
                tagid = fnum(g(row, "tag"))
                shots[n] = {
                    "n": n,
                    "t": r(t, 2),
                    "ball": g(row, "ball"),
                    "target": fnum(g(row, "target_rpm")),
                    "tilt": fnum(g(row, "tilt")),
                    "tag": int(tagid) if tagid is not None and tagid >= 0 else None,
                    "dist": r(dist, 1) if dist is not None and dist >= 0 else None,
                    "batt": r(v, 2),
                    "ready_at_start": g(row, "ready") == "1",
                }
            em = END_RE.fullmatch(tok)
            if em:
                n = int(em.group(1))
                s = shots.setdefault(n, {"n": n})
                # The end metrics on this row belong to shot n even when the
                # same row also starts the next shot.
                s.update({
                    "end": em.group(2),
                    "before": fnum(g(row, "rpm_before")),
                    "lowest": fnum(g(row, "lowest_rpm")),
                    "dip": fnum(g(row, "dip_rpm")),
                    "dip_pct": fnum(g(row, "dip_pct")),
                    "recover_s": fnum(g(row, "back_in_band_s")),
                    "ready_s": fnum(g(row, "ready_s")),
                    "gap_s": fnum(g(row, "since_prev_ball_s")),
                })

    shot_list = [shots[k] for k in sorted(shots)]
    ended = [s for s in shot_list if "end" in s]
    balls = {}
    for s in shot_list:
        b = s.get("ball") or "?"
        balls[b] = balls.get(b, 0) + 1

    return {
        "id": os.path.basename(path)[:-4],
        "file": os.path.basename(path),
        "folder": os.path.basename(os.path.dirname(path)),
        "started": started.isoformat(),
        "mode": tag or None,
        "alliance": info["alliance"],
        "pipeline": info["pipeline"],
        "duration_s": r(last_t, 1),
        "rows": nrows,
        "corrupted": corrupted,
        "battery_min": r(min(volts), 2) if volts else None,
        "battery_max": r(max(volts), 2) if volts else None,
        "peak_current_a": r(max(currents), 2) if currents else None,
        "pid": pid,
        "shots_total": len(shot_list),
        "shots_by_ball": balls,
        "median_dip_rpm": med([s.get("dip") for s in ended]),
        "median_dip_pct": med([s.get("dip_pct") for s in ended]),
        "median_recover_s": med([s.get("recover_s") for s in ended]),
        "median_gap_s": med([s.get("gap_s") for s in ended]),
        "end_reasons": {k: sum(1 for s in ended if s["end"] == k) for k in sorted({s["end"] for s in ended})},
        "shots": shot_list,
    }


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    logs_dir, out = sys.argv[1], sys.argv[2]
    by_name = {}
    for p in glob.glob(os.path.join(logs_dir, "**", "biobuzz_log_*.csv"), recursive=True):
        if NAME_RE.search(os.path.basename(p)):
            by_name.setdefault(os.path.basename(p), []).append(p)

    sessions, skipped = [], []
    for name in sorted(by_name):
        s = parse_log(pick_copy(by_name[name]))
        if s is None or s["rows"] == 0:
            skipped.append(name)
        else:
            sessions.append(s)
    sessions.sort(key=lambda s: s["started"])

    all_shots = [x for s in sessions for x in s["shots"] if "end" in x]
    summary = {
        "format": "apex30451-log-summary",
        "version": 1,
        "generated": datetime.now().isoformat(timespec="seconds"),
        "source_files": sum(len(v) for v in by_name.values()),
        "unique_logs": len(by_name),
        "skipped_empty": skipped,
        "totals": {
            "sessions": len(sessions),
            "sessions_with_shots": sum(1 for s in sessions if s["shots_total"]),
            "shots": sum(s["shots_total"] for s in sessions),
            "hours": round(sum(s["duration_s"] or 0 for s in sessions) / 3600, 2),
            "median_dip_rpm": med([x.get("dip") for x in all_shots]),
            "median_recover_s": med([x.get("recover_s") for x in all_shots]),
        },
        "sessions": sessions,
    }
    with open(out, "w") as fh:
        json.dump(summary, fh, separators=(",", ":"))
    t = summary["totals"]
    print(f"{summary['unique_logs']} unique logs ({summary['source_files']} files incl. copies), "
          f"{t['sessions']} sessions, {t['sessions_with_shots']} with shots, {t['shots']} shots, "
          f"{t['hours']} h; median dip {t['median_dip_rpm']} RPM, median recovery {t['median_recover_s']} s")
    print(f"skipped (empty): {len(skipped)}; wrote {out} ({os.path.getsize(out)//1024} KB)")


if __name__ == "__main__":
    main()
