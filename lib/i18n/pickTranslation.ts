import type { LanguageCode, Translation } from '../shared/types';

export function pickTranslation(lang: LanguageCode, translation: Translation): string {
  return translation[lang] ?? translation.en;
}
