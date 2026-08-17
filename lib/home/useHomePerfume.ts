import { useCallback, useEffect, useRef, useState } from 'react';

import {
  collectReadyExtractionJobs,
  defaultHomePerfumeSave,
  normalizeHomePerfumeSave,
} from '../../features/perfume/perfume.logic';
import type { HomePerfumeSave } from '../../features/perfume/perfume.types';
import { onCloudSaveReconciled } from '../supabase/cloudSave';
import { loadSave, subscribeSaveSnapshots, updateSave } from '../storage/storage';
import { sameJsonSlice, shouldApplyExternalSaveSlice } from './saveSliceSync';

const PERSIST_DEBOUNCE_MS = 400;

export function useHomePerfume() {
  const [homePerfume, setHomePerfume] = useState<HomePerfumeSave>(() => defaultHomePerfumeSave());
  const [isHydrated, setIsHydrated] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPerfumeRef = useRef<HomePerfumeSave | null>(null);
  const confirmedPerfumeRef = useRef<HomePerfumeSave | null>(null);
  const persistGenerationRef = useRef(0);

  const applyIncomingPerfume = useCallback((incoming: HomePerfumeSave) => {
    const decision = shouldApplyExternalSaveSlice({
      incoming,
      pending: pendingPerfumeRef.current,
      confirmed: confirmedPerfumeRef.current,
      same: sameJsonSlice,
    });
    if (decision === 'ignore') return;
    if (decision === 'ack-pending') {
      confirmedPerfumeRef.current = incoming;
      return;
    }
    persistGenerationRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingPerfumeRef.current = null;
    confirmedPerfumeRef.current = incoming;
    setHomePerfume((current) => (sameJsonSlice(current, incoming) ? current : incoming));
  }, []);

  const reloadPerfume = useCallback(async () => {
    let save = await loadSave();
    const collected = collectReadyExtractionJobs(
      normalizeHomePerfumeSave(save.homePerfume),
      save.essentialOils ?? {}
    );
    if (collected.collected > 0) {
      save = await updateSave({
        homePerfume: collected.home,
        essentialOils: collected.essentialOils,
      });
    }
    applyIncomingPerfume(normalizeHomePerfumeSave(save.homePerfume));
  }, [applyIncomingPerfume]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        if (!cancelled) await reloadPerfume();
      } catch (e) {
        console.warn('Home perfume load error', e);
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadPerfume]);

  useEffect(() => {
    return onCloudSaveReconciled(() => {
      void reloadPerfume();
    });
  }, [reloadPerfume]);

  useEffect(() => {
    return subscribeSaveSnapshots((save) => {
      applyIncomingPerfume(normalizeHomePerfumeSave(save.homePerfume));
    });
  }, [applyIncomingPerfume]);

  const persistHomePerfume = useCallback((next: HomePerfumeSave) => {
    setHomePerfume(next);
    pendingPerfumeRef.current = next;
    const generation = persistGenerationRef.current;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      const pending = pendingPerfumeRef.current;
      pendingPerfumeRef.current = null;
      timeoutRef.current = null;
      if (!pending) return;
      void updateSave(() => {
        if (persistGenerationRef.current !== generation) return {};
        return { homePerfume: pending };
      }).then(() => {
        if (persistGenerationRef.current !== generation) return;
        confirmedPerfumeRef.current = pending;
      });
    }, PERSIST_DEBOUNCE_MS);
  }, []);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    []
  );

  const adoptPerfume = useCallback((incoming: HomePerfumeSave) => {
    persistGenerationRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingPerfumeRef.current = null;
    confirmedPerfumeRef.current = incoming;
    setHomePerfume(incoming);
  }, []);

  return { homePerfume, isHydrated, persistHomePerfume, adoptPerfume };
}
