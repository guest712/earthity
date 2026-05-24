import { useEffect, useState } from 'react';

import { getCleanupPhotoSignedUrl } from '../supabase/cleanupPhoto';

const urlCache = new Map<string, { url: string; expiresAt: number }>();

export function useCleanupSpotPhotoUrl(storagePath: string | null | undefined): {
  url: string | null;
  loading: boolean;
} {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!storagePath?.trim()) {
      setUrl(null);
      setLoading(false);
      return;
    }

    const path = storagePath.trim();
    const cached = urlCache.get(path);
    if (cached && cached.expiresAt > Date.now() + 60_000) {
      setUrl(cached.url);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void getCleanupPhotoSignedUrl(path).then((signed) => {
      if (cancelled) return;
      if (signed) {
        urlCache.set(path, { url: signed, expiresAt: Date.now() + 3_500_000 });
      }
      setUrl(signed);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [storagePath]);

  return { url, loading };
}
