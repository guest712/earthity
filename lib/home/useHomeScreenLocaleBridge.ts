import { useMemo } from 'react';

import { LANGS } from '../i18n/i18n';
import type { LanguageCode } from '../shared/types';

export function useHomeScreenLocaleBridge(lang: LanguageCode | null) {
  return useMemo(
    () => ({
      mapBridgeT: lang ? LANGS[lang] : LANGS.en,
      mapBridgeLang: (lang ?? 'en') as LanguageCode,
    }),
    [lang]
  );
}
