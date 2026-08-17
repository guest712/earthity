import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { defaultHomeRoomSave, normalizeHomeRoomSave } from '../../features/homeRoom/homeRoom.logic';
import type { HomeRoomSave } from '../../features/homeRoom/homeRoom.types';
import { loadSave, subscribeSaveSnapshots, updateSave } from '../storage/storage';
import { onCloudSaveReconciled } from '../supabase/cloudSave';
import { sameJsonSlice, shouldApplyExternalSaveSlice } from './saveSliceSync';

const PERSIST_DEBOUNCE_MS = 400;

type RoomPersistError = { message: string };

let roomPersistErrorListener: ((error: RoomPersistError) => void) | null = null;

/**
 * The room screen registers here so a failed disk write can be surfaced as an
 * in-game toast without this hook importing UI.
 */
export function onHomeRoomPersistError(
  listener: ((error: RoomPersistError) => void) | null
): () => void {
  roomPersistErrorListener = listener;
  return () => {
    if (roomPersistErrorListener === listener) roomPersistErrorListener = null;
  };
}

export function useHomeRoom() {
  const [room, setRoom] = useState<HomeRoomSave>(() => defaultHomeRoomSave());
  const [layoutEpoch, setLayoutEpoch] = useState(0);
  const [isHydrated, setIsHydrated] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRoomRef = useRef<HomeRoomSave | null>(null);
  /** Last layout known to be on disk. A failed write rolls the UI back to it. */
  const confirmedRoomRef = useRef<HomeRoomSave | null>(null);
  /** Bumped when an external snapshot replaces the room so a queued flush cannot write the old layout back. */
  const persistGenerationRef = useRef(0);

  const applyIncomingRoom = useCallback((incoming: HomeRoomSave) => {
    const decision = shouldApplyExternalSaveSlice({
      incoming,
      pending: pendingRoomRef.current,
      confirmed: confirmedRoomRef.current,
      same: sameJsonSlice,
    });
    if (decision === 'ignore') return;
    if (decision === 'ack-pending') {
      confirmedRoomRef.current = incoming;
      return;
    }
    persistGenerationRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingRoomRef.current = null;
    confirmedRoomRef.current = incoming;
    setRoom((current) => (sameJsonSlice(current, incoming) ? current : incoming));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const save = await loadSave();
        if (!cancelled) {
          const loaded = normalizeHomeRoomSave(save.homeRoom);
          confirmedRoomRef.current = loaded;
          setRoom(loaded);
        }
      } catch (e) {
        console.warn('Home room load error', e);
      } finally {
        if (!cancelled) setIsHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return subscribeSaveSnapshots((save) => {
      applyIncomingRoom(normalizeHomeRoomSave(save.homeRoom));
    });
  }, [applyIncomingRoom]);

  useEffect(() => {
    return onCloudSaveReconciled(() => {
      void (async () => {
        try {
          const save = await loadSave();
          applyIncomingRoom(normalizeHomeRoomSave(save.homeRoom));
        } catch (e) {
          console.warn('Home room cloud reload error', e);
        }
      })();
    });
  }, [applyIncomingRoom]);

  const flush = useCallback((pending: HomeRoomSave, generation: number) => {
    void updateSave(() => {
      if (persistGenerationRef.current !== generation) return {};
      return { homeRoom: pending };
    })
      .then(() => {
        if (persistGenerationRef.current !== generation) return;
        confirmedRoomRef.current = pending;
      })
      .catch((error) => {
        console.warn('Home room save error', error);
        if (persistGenerationRef.current !== generation) return;
        const confirmed = confirmedRoomRef.current;
        if (confirmed) setRoom(confirmed);
        roomPersistErrorListener?.({ message: String(error?.message ?? error) });
      });
  }, []);

  const persistRoom = useCallback(
    (next: HomeRoomSave) => {
      setRoom(next);
      pendingRoomRef.current = next;
      const generation = persistGenerationRef.current;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        const pending = pendingRoomRef.current;
        pendingRoomRef.current = null;
        timeoutRef.current = null;
        if (pending) flush(pending, generation);
      }, PERSIST_DEBOUNCE_MS);
    },
    [flush]
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'background' && state !== 'inactive') return;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      const pending = pendingRoomRef.current;
      pendingRoomRef.current = null;
      if (pending) flush(pending, persistGenerationRef.current);
    });
    return () => subscription.remove();
  }, [flush]);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      const pending = pendingRoomRef.current;
      pendingRoomRef.current = null;
      if (pending) flush(pending, persistGenerationRef.current);
    },
    [flush]
  );

  const adoptRoom = useCallback((incoming: HomeRoomSave) => {
    persistGenerationRef.current += 1;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingRoomRef.current = null;
    confirmedRoomRef.current = incoming;
    setRoom(incoming);
    setLayoutEpoch((value) => value + 1);
  }, []);

  return { room, isHydrated, persistRoom, setRoom: persistRoom, adoptRoom, layoutEpoch };
}
