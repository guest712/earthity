import { useCallback, useEffect, useRef, useState } from 'react';

import { collectReadyCompostJobs } from '../../features/garden/compost.logic';
import { defaultHomeGardenSave, normalizeHomeGardenSave } from '../../features/garden/garden.logic';
import type { HomeGardenSave } from '../../features/garden/garden.types';
import { onCloudSaveReconciled } from '../supabase/cloudSave';
import { loadSave, subscribeSaveSnapshots, updateSave } from '../storage/storage';
import { sameJsonSlice, shouldApplyExternalSaveSlice } from './saveSliceSync';

const PERSIST_DEBOUNCE_MS = 400;

export function useHomeGarden() {
  const [garden, setGarden] = useState<HomeGardenSave>(() => defaultHomeGardenSave());
  const [isHydrated, setIsHydrated] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingGardenRef = useRef<HomeGardenSave | null>(null);
  const confirmedGardenRef = useRef<HomeGardenSave | null>(null);
  const persistGenerationRef = useRef(0);

  const applyIncomingGarden = useCallback((incoming: HomeGardenSave) => {
    const decision = shouldApplyExternalSaveSlice({
      incoming,
      pending: pendingGardenRef.current,
      confirmed: confirmedGardenRef.current,
      same: sameJsonSlice,
    });
    if (decision === 'ignore') return;
    if (decision === 'ack-pending') {
      confirmedGardenRef.current = incoming;
      return;
    }
    persistGenerationRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingGardenRef.current = null;
    confirmedGardenRef.current = incoming;
    setGarden((current) => (sameJsonSlice(current, incoming) ? current : incoming));
  }, []);

  const reloadGarden = useCallback(async () => {
    let save = await loadSave();
    const garden = normalizeHomeGardenSave(save.homeGarden);
    const compost = collectReadyCompostJobs(garden, save.resources);
    if (compost.collected > 0) {
      save = await updateSave({
        homeGarden: compost.garden,
        resources: compost.resources,
      });
    }
    applyIncomingGarden(normalizeHomeGardenSave(save.homeGarden));
  }, [applyIncomingGarden]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        if (!cancelled) await reloadGarden();
      } catch (e) {
        console.warn('Home garden load error', e);
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadGarden]);

  useEffect(() => {
    return onCloudSaveReconciled(() => {
      void reloadGarden();
    });
  }, [reloadGarden]);

  useEffect(() => {
    return subscribeSaveSnapshots((save) => {
      applyIncomingGarden(normalizeHomeGardenSave(save.homeGarden));
    });
  }, [applyIncomingGarden]);

  const persistGarden = useCallback((next: HomeGardenSave) => {
    setGarden(next);
    pendingGardenRef.current = next;
    const generation = persistGenerationRef.current;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      const pending = pendingGardenRef.current;
      pendingGardenRef.current = null;
      timeoutRef.current = null;
      if (!pending) return;
      void updateSave(() => {
        if (persistGenerationRef.current !== generation) return {};
        return { homeGarden: pending };
      }).then(() => {
        if (persistGenerationRef.current !== generation) return;
        confirmedGardenRef.current = pending;
      });
    }, PERSIST_DEBOUNCE_MS);
  }, []);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    []
  );

  const adoptGarden = useCallback((incoming: HomeGardenSave) => {
    persistGenerationRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingGardenRef.current = null;
    confirmedGardenRef.current = incoming;
    setGarden(incoming);
  }, []);

  return { garden, isHydrated, persistGarden, setGarden: persistGarden, adoptGarden };
}
