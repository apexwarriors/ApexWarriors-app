// Our OPR and rank in Michigan and in the world (FTCScout quick-stats)
import { useEffect, useState } from 'react';
import { getJson, paths, readSaved } from './ftcscout.js';

export function useRankings() {
  const load = () => ({ mi: readSaved(paths.quickStatsRegion()), world: readSaved(paths.quickStatsWorld()) });
  const [r, setR] = useState(load);
  useEffect(() => {
    let alive = true;
    (async () => {
      const [mi, world] = await Promise.all([getJson(paths.quickStatsRegion()), getJson(paths.quickStatsWorld())]);
      if (alive) setR({ mi: mi.ok ? mi : null, world: world.ok ? world : null });
    })();
    return () => { alive = false; };
  }, []);
  return r;
}
