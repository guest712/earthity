import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import DomHomeHero from '../../../components/dom/DomHomeHero';
import DomQuestList from '../../../components/dom/DomQuestList';
import SortTrashMiniGame from '../../../components/dom/SortTrashMiniGame';
import QuestDetailCard from '../../../components/home/QuestDetailCard';
import { useDomQuestScreen } from '../../../lib/home/useDomQuestScreen';

export default function DomScreen() {
  const {
    t,
    lang,
    filteredQuests,
    lockedQuests,
    drops,
    selected,
    setSelected,
    questFlow,
    setCompleted,
  } = useDomQuestScreen();

  return (
    <SafeAreaView style={styles.container}>
      {selected?.homeMiniGame === 'sort_trash' ? (
        <SortTrashMiniGame
          t={t}
          questTitle={selected.title[lang]}
          onComplete={questFlow.complete}
          onBack={() => {
            setSelected(null);
            questFlow.setConfirming(false);
          }}
        />
      ) : selected ? (
        <QuestDetailCard
          selected={selected}
          lang={lang}
          rewardLabel={t.reward}
          howLabel={t.how}
          doneLabel={t.done}
          backLabel={t.back}
          confirmLabel={t.confirm}
          yesLabel={t.yes}
          noLabel={t.no}
          mindfulPhrase={questFlow.mindfulPhrase}
          steps={questFlow.selectedSteps}
          confirming={questFlow.confirming}
          showConfirmBtn={questFlow.showConfirmBtn}
          onPressComplete={() => questFlow.showConfirmBtn && questFlow.setConfirming(true)}
          onPressConfirmYes={questFlow.complete}
          onPressConfirmNo={() => questFlow.setConfirming(false)}
          onPressBack={() => {
            setSelected(null);
            questFlow.setConfirming(false);
          }}
        />
      ) : (
        <View style={styles.content}>
          <DomHomeHero t={t} />
          <DomQuestList
            t={t}
            lang={lang}
            filteredQuests={filteredQuests}
            lockedQuests={lockedQuests}
            drops={drops}
            onQuestCardPress={questFlow.handleQuestCardPress}
            onClearCompletedQuests={() => setCompleted([])}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c120c',
  },
  content: {
    flex: 1,
  },
});
