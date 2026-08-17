import { useEffect, useRef } from 'react';

import { dismissAppToast, type AppToastRequest } from '../../lib/ui/appAlert';

/**
 * Schedules removal for every toast exactly once, even when several layers
 * (root + in-modal) render the same store.
 */
const scheduled = new Set<number>();

export function useToastAutoDismiss(toasts: AppToastRequest[]) {
  const timersRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const timers = timersRef.current;

    toasts.forEach((toast) => {
      if (scheduled.has(toast.id)) return;
      scheduled.add(toast.id);
      const timer = setTimeout(() => {
        scheduled.delete(toast.id);
        timers.delete(toast.id);
        dismissAppToast(toast.id);
      }, toast.durationMs);
      timers.set(toast.id, timer);
    });

    const alive = new Set(toasts.map((toast) => toast.id));
    timers.forEach((timer, id) => {
      if (alive.has(id)) return;
      clearTimeout(timer);
      timers.delete(id);
      scheduled.delete(id);
    });
  }, [toasts]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer, id) => {
        clearTimeout(timer);
        scheduled.delete(id);
      });
      timers.clear();
    };
  }, []);
}
