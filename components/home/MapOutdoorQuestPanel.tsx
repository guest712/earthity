import React from 'react';
import { ScrollView, Text } from 'react-native';

import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import { homeScreenStyles as styles } from './homeScreen.styles';

type Props = {
  t: LocaleStrings;
};

/** Outdoor quests live on the map (cleanup_spots); home quests moved to the Dom tab. */
export default function MapOutdoorQuestPanel({ t }: Props) {
  return (
    <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 24 }}>
      <Text style={styles.sectionTitle}>{t.outdoorQuestsMapHint}</Text>
      <Text style={styles.outdoorMapHint}>{t.outdoorQuestsMapHintDetail}</Text>
    </ScrollView>
  );
}
