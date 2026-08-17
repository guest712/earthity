import { useAuth } from '@/lib/auth/AuthContext';
import { reconcileCloudSave } from '@/lib/supabase/cloudSave';
import { withTimeout } from '@/lib/auth/supabaseSession';
import React, { useEffect } from 'react';
import { InteractionManager } from 'react-native';

type Props = {
  children: React.ReactNode;
};

/**
 * Starts cloud ↔ local reconcile after the first UI interactions.
 * Local AsyncStorage state renders immediately; contexts reload through
 * onCloudSaveReconciled when a newer cloud snapshot is applied.
 */
export default function CloudSaveGate({ children }: Props) {
  const { accessToken } = useAuth();

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;
    const task = InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;
      void withTimeout(reconcileCloudSave(), 12_000, 'cloud_reconcile').catch(
        (e) => {
          if (__DEV__ && !cancelled) {
            console.warn('[CloudSaveGate] background reconcile failed', e);
          }
        }
      );
    });

    return () => {
      cancelled = true;
      task.cancel();
    };
  }, [accessToken]);

  return <>{children}</>;
}
