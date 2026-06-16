import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { formatHomeQuestCooldownLabel } from '../../features/quests/homeQuestCooldowns';
import { DROP_INFO } from '../../lib/shared/game-engine';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { DropId, LanguageCode, Quest } from '../../lib/shared/types';
import type { HomeQuestCooldownEntry } from '../../lib/home/useHomeQuestLists';
import { homeScreenStyles as styles } from '../home/homeScreen.styles';

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  filteredQuests: Quest[];
  lockedQuests: Quest[];
  cooldownQuests: HomeQuestCooldownEntry[];
  drops: Partial<Record<DropId, number>>;
  onQuestCardPress: (q: Quest) => void;
};

export default function DomQuestList({
  t,
  lang,
  filteredQuests,
  lockedQuests,
  cooldownQuests,
  drops,
  onQuestCardPress,
}: Props) {
  return (
    <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 24 }}>
      <Text style={styles.sectionTitle}>
        {filteredQuests.length > 0 ? `${filteredQuests.length} ${t.domQuestsActive}` : t.domQuestsEmpty}
      </Text>
      {filteredQuests.map((q) => (
        <TouchableOpacity key={q.id} style={styles.card} onPress={() => onQuestCardPress(q)}>
          <Text style={styles.cardEmoji}>{q.emoji}</Text>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{q.title[lang]}</Text>
            <Text style={styles.cardDesc}>{q.desc[lang]}</Text>
          </View>
          <Text style={styles.cardReward}>+{q.reward}🪙</Text>
        </TouchableOpacity>
      ))}

      {filteredQuests.length === 0 && cooldownQuests.length > 0 && (
        <View style={{ alignItems: 'center', marginTop: 16, marginBottom: 8, paddingHorizontal: 12 }}>
          <Text style={[styles.empty, { textAlign: 'center' }]}>{t.domQuestsAllDoneTimers}</Text>
        </View>
      )}

      {cooldownQuests.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 8, color: 'rgba(255,255,255,0.45)' }]}>
            ⏳ {t.domQuestsOnCooldown}
          </Text>
          {cooldownQuests.map(({ quest, remainingMs }) => (
            <View key={quest.id} style={styles.cardLocked}>
              <Text style={styles.cardEmoji}>{quest.emoji}</Text>
              <View style={styles.cardBody}>
                <Text style={styles.cardTitleLocked}>{quest.title[lang]}</Text>
                <Text style={styles.cardDesc}>
                  {formatHomeQuestCooldownLabel(remainingMs, t)}
                </Text>
              </View>
              <Text style={styles.cardRewardLocked}>+{quest.reward}🪙</Text>
            </View>
          ))}
        </>
      )}

      {filteredQuests.length === 0 && lockedQuests.length === 0 && cooldownQuests.length === 0 && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Text style={styles.empty}>{t.domQuestsAllDone}</Text>
        </View>
      )}

      {lockedQuests.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 12, color: 'rgba(255,255,255,0.25)' }]}>
            🔒 {lockedQuests.length}
          </Text>
          {lockedQuests.map((q) => {
            const cond = q.unlockedBy!;
            const have = drops[cond.dropId] ?? 0;
            const info = DROP_INFO[cond.dropId];
            return (
              <View key={q.id} style={styles.cardLocked}>
                <Text style={styles.cardEmoji}>{q.emoji}</Text>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitleLocked}>{q.title[lang]}</Text>
                  <Text style={styles.cardDesc}>
                    {t.questLockedNeed}: {have}/{cond.amount} {info.emoji}
                  </Text>
                </View>
                <Text style={styles.cardRewardLocked}>+{q.reward}🪙</Text>
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}
