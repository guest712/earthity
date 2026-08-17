import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useEnergy } from '../../features/energy/energy.context';
import { CRAFT_RECIPES } from '../../features/crafting/craft.constants';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import {
  type RoomCameraState,
  roomSaveForHomeOrigin,
} from '../../features/homeRoom/homeRoom.logic';
import { useInventory } from '../../features/inventory/inventory.context';
import { useHomePerfumeState } from '../../features/perfume/homePerfume.context';
import { useDomQuestScreen } from '../../lib/home/useDomQuestScreen';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import { useFeatureGate } from '../../lib/tutorial/FeatureGateContext';
import type { HomeOrigin } from '../../lib/shared/types';
import AppToastLayer from '../ui/AppToastLayer';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';
import QuestDetailCard from '../home/QuestDetailCard';

import DomQuestList from './DomQuestList';
import HomeGardenScene from './HomeGardenScene';
import HomeOriginChoice from './HomeOriginChoice';
import HomeRoomScene from './HomeRoomScene';
import HomeSceneHud from './HomeSceneHud';
import HomeSceneSheet from './HomeSceneSheet';
import SortTrashMiniGame from './SortTrashMiniGame';

type Props = {
  visible: boolean;
  onClose: () => void;
};

type SceneView = 'room' | 'garden' | 'quests';

/** Last orbit for this app session. Not part of the save — only avoids a
 *  camera jump after closing Home or switching to the garden. */
const sessionCameraRef: { current: RoomCameraState | null } = { current: null };
const sessionYardCameraRef: { current: RoomCameraState | null } = { current: null };

/**
 * The home is a full-screen game location layered over the world map. The map
 * stays mounted underneath so its camera survives, but nothing of it is
 * visible, and its heavy layers are paused by the overlay context.
 */
export default function HomeSceneOverlay({ visible, onClose }: Props) {
  // Nothing of the home exists while it is closed: no canvas, no quest timer,
  // no contexts subscribed from this tree.
  if (!visible) return null;
  return <HomeSceneContent onClose={onClose} />;
}

function HomeSceneContent({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<SceneView>('room');
  const [showResources, setShowResources] = useState(false);
  const [showFirstRest, setShowFirstRest] = useState(false);
  const [building, setBuilding] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const cameraStore = sessionCameraRef;

  const { isFeatureUnlocked } = useFeatureGate();
  const energyJourney = useEnergy();
  const { room, persistRoom, layoutEpoch } = useHomeRoomState();
  const { garden } = useHomeGardenState();
  const { homePerfume } = useHomePerfumeState();
  const { resources, crafted, workbenchCraftJobs } = useInventory();
  const {
    t,
    lang,
    filteredQuests,
    lockedQuests,
    cooldownQuests,
    drops,
    selected,
    setSelected,
    questFlow,
  } = useDomQuestScreen();

  const gardenUnlocked = isFeatureUnlocked('garden');
  const hasYardGate = room.placed.some((item) => item.itemId === 'yard_gate');

  useEffect(() => {
    if (!showFirstRest) return;
    const timer = setTimeout(() => setShowFirstRest(false), 5_000);
    return () => clearTimeout(timer);
  }, [showFirstRest]);

  const goBack = useCallback(() => {
    if (showResources) {
      setShowResources(false);
      return;
    }
    if (selected) {
      setSelected(null);
      questFlow.setConfirming(false);
      return;
    }
    if (view !== 'room') {
      setView('room');
      return;
    }
    onClose();
  }, [onClose, questFlow, selected, setSelected, showResources, view]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [goBack]);

  const chooseHomeOrigin = useCallback(
    async (origin: Exclude<HomeOrigin, 'unselected' | 'legacy'>) => {
      persistRoom(roomSaveForHomeOrigin(origin));
      await energyJourney.activateHome(origin);
      setShowFirstRest(true);
    },
    [energyJourney, persistRoom]
  );

  const activeJobs = useMemo(
    () =>
      (garden.compostJobs?.length ?? 0) +
      homePerfume.extractionJobs.length +
      workbenchCraftJobs.length,
    [garden.compostJobs, homePerfume.extractionJobs.length, workbenchCraftJobs.length]
  );

  const title =
    view === 'garden'
      ? t.domTabGarden
      : view === 'quests'
        ? t.domTabQuests
        : building
          ? `${t.homeSceneTitle} · ${t.domMiniRoomEdit}`
          : t.homeSceneTitle;

  const resourceRows = useMemo(
    () => [
      { key: 'water', emoji: '💧', label: t.homeSceneResWater, value: resources.water },
      { key: 'feed', emoji: '🌾', label: t.itemFeed, value: resources.feed },
      { key: 'plastic', emoji: '🥤', label: t.itemPlastic, value: resources.trash.plastic },
      { key: 'glass', emoji: '🫙', label: t.itemGlass, value: resources.trash.glass },
      { key: 'paper', emoji: '📄', label: t.itemPaper, value: resources.trash.paper },
      { key: 'bio', emoji: '🍂', label: t.itemBio, value: resources.trash.bio },
      { key: 'glue', emoji: '🧴', label: t.itemGlue, value: resources.glue },
      { key: 'fertilizer', emoji: '🌱', label: t.itemFertilizer, value: resources.fertilizer },
    ],
    [resources, t]
  );

  const placeableRows = useMemo(
    () =>
      Object.entries(crafted)
        .filter(([, count]) => (count ?? 0) > 0)
        .map(([id, count]) => ({ id, count: count ?? 0 })),
    [crafted]
  );

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={goBack}
    >
      <GestureHandlerRootView style={styles.root}>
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
              <View style={styles.questDetail}>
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
              </View>
            ) : view === 'garden' ? (
              <HomeGardenScene
                key={layoutEpoch}
                t={t}
                lang={lang}
                unlocked={gardenUnlocked}
                cameraStore={sessionYardCameraRef}
                onSheetOpenChange={setSheetOpen}
              />
            ) : view === 'quests' ? (
              <View style={styles.questList}>
                <DomQuestList
                  t={t}
                  lang={lang}
                  filteredQuests={filteredQuests}
                  lockedQuests={lockedQuests}
                  cooldownQuests={cooldownQuests}
                  drops={drops}
                  onQuestCardPress={questFlow.handleQuestCardPress}
                />
              </View>
            ) : (
              <HomeRoomScene
                key={layoutEpoch}
                t={t}
                lang={lang}
                cameraStore={cameraStore}
                gardenAvailable={gardenUnlocked && hasYardGate}
                onOpenGarden={() => setView('garden')}
                onOpenQuests={() => setView('quests')}
                onBuildModeChange={setBuilding}
                onSheetOpenChange={setSheetOpen}
              />
            )}

            {selected || sheetOpen || showResources ? null : (
              <HomeSceneHud
                title={title}
                backLabel={view === 'room' ? t.homeSceneClose : t.homeSceneBackToRoom}
                onBack={goBack}
                energyCurrent={energyJourney.energy.current}
                energyMax={energyJourney.energy.max}
                resourcesLabel={t.homeSceneResources}
                onOpenResources={() => setShowResources(true)}
                activeJobs={activeJobs}
                jobsLabel={t.homeSceneJobsActive}
                resting={
                  energyJourney.energy.regenEnabled &&
                  energyJourney.energy.current < energyJourney.energy.max
                }
                restingLabel={t.homeSceneResting}
              />
            )}

            {showFirstRest ? (
              <View style={styles.restBanner} pointerEvents="none">
                <Text style={styles.restBannerTitle}>
                  ϟ {energyJourney.energy.current}/{energyJourney.energy.max}
                </Text>
                <Text style={styles.restBannerBody}>{t.homeSceneFirstRestBody}</Text>
              </View>
            ) : null}

            <HomeSceneSheet
              visible={showResources}
              title={t.homeSceneResources}
              closeLabel={t.domMiniRoomDone}
              onClose={() => setShowResources(false)}
            >
              <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
                <View style={styles.resourceGrid}>
                  {resourceRows.map((row) => (
                    <View key={row.key} style={styles.resourceChip}>
                      <Text style={styles.resourceEmoji}>{row.emoji}</Text>
                      <Text style={styles.resourceLabel} numberOfLines={1}>
                        {row.label}
                      </Text>
                      <Text style={styles.resourceValue}>{row.value}</Text>
                    </View>
                  ))}
                </View>
                {placeableRows.length > 0 ? (
                  <>
                    <Text style={styles.resourceSection}>{t.domMiniRoomItems}</Text>
                    <View style={styles.resourceGrid}>
                      {placeableRows.map((row) => {
                        const recipe = CRAFT_RECIPES.find((candidate) => candidate.id === row.id);
                        const label = recipe ? pickTranslation(lang, recipe.label) : row.id;
                        return (
                        <View key={row.id} style={styles.resourceChip}>
                          <Text style={styles.resourceLabel} numberOfLines={1}>
                            {label}
                          </Text>
                          <Text style={styles.resourceValue}>×{row.count}</Text>
                        </View>
                        );
                      })}
                    </View>
                  </>
                ) : null}
              </ScrollView>
            </HomeSceneSheet>

            <HomeOriginChoice
              visible={
                energyJourney.isHydrated &&
                energyJourney.homeJourney.homeOrigin === 'unselected'
              }
              lang={lang}
              onChoose={chooseHomeOrigin}
            />
        <AppToastLayer inModal />
        <DevToolsLayer />
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0c120c' },
  questDetail: { flex: 1, paddingTop: 56 },
  questList: { flex: 1, paddingTop: 62 },
  restBanner: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 96,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(20, 42, 22, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(159,223,120,0.52)',
    zIndex: 7,
  },
  restBannerTitle: { color: '#b8f0a8', fontSize: 14, fontWeight: '900' },
  restBannerBody: { color: 'rgba(235,248,232,0.76)', fontSize: 11, lineHeight: 16 },
  resourceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 4 },
  resourceChip: {
    minWidth: 88,
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.28)',
    backgroundColor: '#0f1a0f',
    alignItems: 'center',
    gap: 2,
  },
  resourceEmoji: { fontSize: 18 },
  resourceLabel: { color: 'rgba(232,245,234,0.62)', fontSize: 10 },
  resourceValue: { color: '#e8f5ea', fontSize: 14, fontWeight: '800' },
  resourceSection: {
    color: 'rgba(232,245,234,0.62)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 7,
  },
});
