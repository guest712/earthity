import { useEffect, useState } from 'react';

import { resolveSolarCycle, type SolarCycle } from './solarCycle';

const TICK_MS = 30_000;

function coarseCoord(value?: number | null): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.round(value * 20) / 20;
}

export function useSolarCycle(
  latitude?: number | null,
  longitude?: number | null
): SolarCycle {
  const lat = coarseCoord(latitude);
  const lng = coarseCoord(longitude);
  const [cycle, setCycle] = useState(() => resolveSolarCycle(new Date(), lat, lng));

  useEffect(() => {
    const tick = () => setCycle(resolveSolarCycle(new Date(), lat, lng));
    tick();
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [lat, lng]);

  return cycle;
}
