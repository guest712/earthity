import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../lib/ui/appAlert';

import { getDomCraftItemsForDomain } from '../../features/dom/domCraftItems.constants';
import { GARDEN_BED_IDS, GARDEN_CROP_LIST, GARDEN_CROPS } from '../../features/garden/garden.constants';
import {
  COMPOST_BIO_INPUT,
  COMPOST_FEED_OUTPUT,
  COMPOST_FERTILIZER_OUTPUT,
} from '../../features/garden/compost.constants';
import {
  activeCompostJobForBin,
  canStartCompost,
  collectReadyCompostJobs,
  compostJobRemainingMs,
  formatCompostRemaining,
  startCompostJob,
} from '../../features/garden/compost.logic';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import {
  canFertilizePlant,
  canHarvestPlant,
  canWaterPlant,
  fertilizePlant,
  findPlantAtContainer,
  formatGardenRemaining,
  getCropDef,
  getPlantStage,
  harvestYieldForPlant,
  remainingGrowMs,
  removePlant,
  tryPlantSeed,
  waterPlant,
} from '../../features/garden/garden.logic';
import type { GardenCropId, GardenPlant } from '../../features/garden/garden.types';
import {
  getDomCraftDomain,
  getPetProjectsForDomain,
} from '../../features/lifeDomains/lifeDomain.registry';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import { useInventory } from '../../features/inventory/inventory.context';
import { MAX_WATER } from '../../features/resources/resource.constants';
import { formatTemplate } from '../../lib/i18n/formatTemplate';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import type { LanguageCode } from '../../lib/shared/types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

import DomWorkbenchCraftPanel from './DomWorkbenchCraftPanel';

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
};

function seedChipEmoji(id: GardenCropId): string {
  if (id === 'carrot') return '🥕';
  if (id === 'radish') return '🥬';
  if (id === 'rose') return '🌹';
  return '🌱';
}

function stageLabel(t: LocaleStrings, stage: ReturnType<typeof getPlantStage>): string {
  if (stage === 'seed') return t.domGardenStageSeed;
  if (stage === 'sprout') return t.domGardenStageSprout;
  if (stage === 'growing') return t.domGardenStageGrowing;
  return t.domGardenStageReady;
}

export default function DomGardenTab({ t, lang }: Props) {
  const { garden, persistGarden } = useHomeGardenState();
  const { room } = useHomeRoomState();
  const {
    resources,
    gardenSeeds,
    gardenHarvest,
    consumeGardenSeed,
    addGardenHarvest,
    consumeWater,
    consumeTrash,
    consumeFertilizer,
    setResourcesSnapshot,
  } = useInventory();
  const [selectedCrop, setSelectedCrop] = useState<GardenCropId | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const compostAlertRef = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const domain = getDomCraftDomain('gardening');
  const recipeIds = getDomCraftItemsForDomain('gardening');
  const petLinks = getPetProjectsForDomain('gardening');

  const flowerpots = room.placed.filter(
    (p) => p.itemId === 'flowerpot' || p.itemId === 'earth_planter'
  );
  const compostBins = room.placed.filter((p) => p.itemId === 'compost_bin');
  const bioCount = resources.trash.bio;
  const fertilizerCount = resources.fertilizer ?? 0;

  const compostBin = compostBins[0];
  const activeCompostJob = compostBin
    ? activeCompostJobForBin(garden, compostBin.id, now)
    : null;
  const compostRemainingMs = activeCompostJob
    ? compostJobRemainingMs(activeCompostJob, now)
    : 0;

  const syncCompostRewards = useCallback(() => {
    const result = collectReadyCompostJobs(garden, resources, Date.now());
    if (result.collected === 0) return;
    persistGarden(result.garden);
    setResourcesSnapshot(result.resources);
    if (!compostAlertRef.current) {
      compostAlertRef.current = true;
      Alert.alert(
        formatTemplate(t.domGardenCompostSuccess, {
          fertilizer: String(COMPOST_FERTILIZER_OUTPUT),
          feed: String(COMPOST_FEED_OUTPUT),
        })
      );
    }
  }, [garden, persistGarden, resources, setResourcesSnapshot, t]);

  useEffect(() => {
    if (!activeCompostJob) {
      compostAlertRef.current = false;
      return;
    }
    if (compostRemainingMs <= 0) {
      syncCompostRewards();
    }
  }, [activeCompostJob, compostRemainingMs, syncCompostRewards]);

  const handleCompost = () => {
    if (!compostBin) return;
    const check = canStartCompost(bioCount, resources, garden, compostBin.id, now);
    if (!check.ok) {
      if (check.reason === 'not_enough_bio') {
        Alert.alert(formatTemplate(t.domGardenCompostNeedBio, { n: String(COMPOST_BIO_INPUT) }));
      } else if (check.reason === 'fertilizer_full') {
        Alert.alert(t.domGardenCompostFertilizerFull);
      } else if (check.reason === 'feed_full') {
        Alert.alert(t.domGardenCompostFeedFull);
      } else {
        Alert.alert(t.domGardenCompostBusy);
      }
      return;
    }
    if (!consumeTrash('bio', COMPOST_BIO_INPUT)) return;
    compostAlertRef.current = false;
    persistGarden(startCompostJob(garden, compostBin.id, now));
    Alert.alert(t.domGardenCompostStarted);
  };

  const handleFertilize = (plantId: string) => {
    if (fertilizerCount < 1) {
      Alert.alert(t.domGardenNoFertilizer);
      return;
    }
    const next = fertilizePlant(garden, plantId, now);
    if (!next || !consumeFertilizer(1)) return;
    persistGarden(next);
  };

  const renderPlantActions = (plant: GardenPlant, compact = false) => {
    const needsWater = canWaterPlant(plant, now);
    const ready = canHarvestPlant(plant, now);
    const canFertilize = canFertilizePlant(plant, now) && fertilizerCount > 0;
    const btnStyle = compact ? styles.actionBtnSmall : styles.actionBtn;
    return (
      <>
        {plant.fertilized ? (
          <Text style={styles.fertilizedTag}>{t.domGardenFertilizedTag}</Text>
        ) : null}
        {canFertilize ? (
          <Pressable style={[btnStyle, styles.fertilizeBtn]} onPress={() => handleFertilize(plant.id)}>
            <Text style={styles.actionBtnText}>{t.domGardenFertilizeAction}</Text>
          </Pressable>
        ) : null}
        {needsWater ? (
          <Pressable style={btnStyle} onPress={() => handleWater(plant.id)}>
            <Text style={styles.actionBtnText}>{t.domGardenWaterAction}</Text>
          </Pressable>
        ) : null}
        {ready ? (
          <Pressable style={[btnStyle, styles.harvestBtn]} onPress={() => handleHarvest(plant.id)}>
            <Text style={styles.actionBtnText}>{t.domGardenHarvestAction}</Text>
          </Pressable>
        ) : null}
      </>
    );
  };

  const handlePlant = (containerKind: 'bed' | 'pot', containerId: string) => {
    if (!selectedCrop) {
      Alert.alert(t.domGardenPickSeed);
      return;
    }
    const seeds = gardenSeeds[selectedCrop] ?? 0;
    const result = tryPlantSeed(garden, selectedCrop, containerKind, containerId, seeds, now);
    if (!result.ok) {
      if (result.reason === 'no_seeds') Alert.alert(t.domGardenNoSeeds);
      else if (result.reason === 'occupied') Alert.alert(t.domGardenOccupied);
      else Alert.alert(t.domGardenPlantFailed);
      return;
    }
    if (!consumeGardenSeed(selectedCrop, 1)) return;
    persistGarden(result.garden);
    Alert.alert(
      formatTemplate(t.domGardenPlanted, {
        name: pickTranslation(lang, GARDEN_CROPS[selectedCrop].label),
      })
    );
  };

  const handleWater = (plantId: string) => {
    if (resources.water < 1) {
      Alert.alert(t.alertNoWater);
      return;
    }
    const next = waterPlant(garden, plantId, now);
    if (!next) {
      Alert.alert(t.domGardenWaterWait);
      return;
    }
    consumeWater(1);
    persistGarden(next);
  };

  const handleHarvest = (plantId: string) => {
    const plant = garden.plants.find((p) => p.id === plantId);
    if (!plant || !canHarvestPlant(plant, now)) return;
    const yieldAmount = harvestYieldForPlant(plant, plant.containerKind);
    addGardenHarvest(plant.cropId, yieldAmount);
    persistGarden(removePlant(garden, plantId));
    Alert.alert(
      formatTemplate(t.domGardenHarvested, {
        amount: String(yieldAmount),
        name: pickTranslation(lang, getCropDef(plant.cropId).label),
      })
    );
  };

  const seedSummary = useMemo(
    () =>
      GARDEN_CROP_LIST.map((crop) => ({
        id: crop.id,
        count: gardenSeeds[crop.id] ?? 0,
        label: pickTranslation(lang, crop.label),
        emoji: crop.emoji,
      })),
    [gardenSeeds, lang]
  );

  if (!domain) return null;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.gardenHero}>
        <Text style={styles.gardenHeroEyebrow}>🌿 {t.domTabGarden}</Text>
        <Text style={styles.gardenHeroTitle}>{t.domGardenBedsTitle}</Text>
        <Text style={styles.gardenHeroBody}>{t.domGardenBedHint}</Text>
      </View>

      <Text style={styles.sectionTitle}>{t.domGardenSeedsTitle}</Text>
      <Text style={styles.sectionMuted}>{t.domGardenShopHint}</Text>
      <View style={styles.seedRow}>
        {seedSummary.map((s) => {
          const active = selectedCrop === s.id;
          return (
            <Pressable
              key={s.id}
              style={[styles.seedChip, active && styles.seedChipActive, s.count < 1 && styles.seedChipEmpty]}
              onPress={() => setSelectedCrop(s.count > 0 ? s.id : null)}
            >
              <Text style={styles.seedEmoji}>{seedChipEmoji(s.id)}</Text>
              <Text style={styles.seedLabel}>{s.label}</Text>
              <Text style={styles.seedCount}>×{s.count}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>{t.domGardenBedsTitle}</Text>
      <Text style={styles.sectionMuted}>{t.domGardenBedHint}</Text>
      <View style={styles.plotRow}>
        {GARDEN_BED_IDS.map((bedId, index) => {
          const plant = findPlantAtContainer(garden, 'bed', bedId);
          if (!plant) {
            return (
              <Pressable key={bedId} style={styles.plotEmpty} onPress={() => handlePlant('bed', bedId)}>
                <Text style={styles.plotEmoji}>🟫</Text>
                <Text style={styles.plotLabel}>
                  {formatTemplate(t.domGardenBedLabel, { n: String(index + 1) })}
                </Text>
                <Text style={styles.plotAction}>{t.domGardenPlantAction}</Text>
              </Pressable>
            );
          }
          const crop = getCropDef(plant.cropId);
          const stage = getPlantStage(plant, now);
          const ready = canHarvestPlant(plant, now);
          return (
            <View key={bedId} style={[styles.plotFilled, ready && styles.plotReady]}>
              <Text style={styles.plotEmoji}>{ready ? crop.harvestEmoji : crop.emoji}</Text>
              <Text style={styles.plotLabel}>{pickTranslation(lang, crop.label)}</Text>
              <Text style={styles.plotStage}>{stageLabel(t, stage)}</Text>
              <Text style={styles.plotMeta}>
                💧 {plant.waterings}/{crop.minWaterings}
                {!ready ? ` · ${formatGardenRemaining(remainingGrowMs(plant, now))}` : ''}
              </Text>
              {renderPlantActions(plant)}
            </View>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>{t.domGardenPotsTitle}</Text>
      <Text style={styles.sectionMuted}>{t.domGardenPotHint}</Text>
      {flowerpots.length === 0 ? (
        <Text style={styles.empty}>{t.domGardenNoPots}</Text>
      ) : (
        flowerpots.map((pot, index) => {
          const plant = findPlantAtContainer(garden, 'pot', pot.id);
          if (!plant) {
            return (
              <Pressable key={pot.id} style={styles.potRow} onPress={() => handlePlant('pot', pot.id)}>
                <Text style={styles.potEmoji}>🪴</Text>
                <View style={styles.potInfo}>
                  <Text style={styles.potTitle}>
                    {formatTemplate(t.domGardenPotLabel, { n: String(index + 1) })}
                  </Text>
                  <Text style={styles.potSub}>{t.domGardenPlantAction}</Text>
                </View>
              </Pressable>
            );
          }
          const crop = getCropDef(plant.cropId);
          const stage = getPlantStage(plant, now);
          const ready = canHarvestPlant(plant, now);
          return (
            <View key={pot.id} style={[styles.potRow, styles.potRowFilled]}>
              <Text style={styles.potEmoji}>{ready ? crop.harvestEmoji : '🪴'}</Text>
              <View style={styles.potInfo}>
                <Text style={styles.potTitle}>{pickTranslation(lang, crop.label)}</Text>
                <Text style={styles.potSub}>
                  {stageLabel(t, stage)} · 💧 {plant.waterings}/{crop.minWaterings}
                </Text>
              </View>
              {renderPlantActions(plant, true)}
            </View>
          );
        })
      )}

      <Text style={styles.sectionTitle}>{t.domGardenCompostTitle}</Text>
      <Text style={styles.sectionMuted}>{t.domGardenCompostHint}</Text>
      {compostBins.length === 0 ? (
        <Text style={styles.empty}>{t.domGardenNoComposter}</Text>
      ) : (
        <View style={styles.compostCard}>
          <Text style={styles.compostEmoji}>♻️</Text>
          <View style={styles.compostInfo}>
            <Text style={styles.compostTitle}>
              {activeCompostJob ? t.domGardenCompostProcessing : t.domGardenCompostReady}
            </Text>
            <Text style={styles.compostSub}>
              {activeCompostJob
                ? formatTemplate(t.domGardenCompostTimer, {
                    time: formatCompostRemaining(compostRemainingMs),
                  })
                : formatTemplate(t.domGardenCompostRatio, {
                    bio: String(COMPOST_BIO_INPUT),
                    fertilizer: String(COMPOST_FERTILIZER_OUTPUT),
                    feed: String(COMPOST_FEED_OUTPUT),
                    minutes: '15',
                  })}
            </Text>
            <Text style={styles.compostStock}>
              {formatTemplate(t.domGardenCompostStock, {
                bio: String(bioCount),
                fertilizer: String(fertilizerCount),
              })}
            </Text>
          </View>
          {!activeCompostJob ? (
            <Pressable
              style={[
                styles.actionBtnSmall,
                bioCount >= COMPOST_BIO_INPUT && styles.compostBtnActive,
              ]}
              onPress={handleCompost}
            >
              <Text style={styles.actionBtnText}>{t.domGardenCompostAction}</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      <View style={styles.statRow}>
        <View style={styles.statPill}>
          <Text style={styles.statEmoji}>💧</Text>
          <Text style={styles.statLabel}>{t.domGardenWaterLabel}</Text>
          <Text style={styles.statValue}>
            {resources.water}/{MAX_WATER}
          </Text>
        </View>
        <View style={styles.statPill}>
          <Text style={styles.statEmoji}>🥕</Text>
          <Text style={styles.statLabel}>{t.domGardenHarvestLabel}</Text>
          <Text style={styles.statValue}>
            {(gardenHarvest.carrot ?? 0) + (gardenHarvest.radish ?? 0)}
          </Text>
        </View>
      </View>

      {recipeIds.length > 0 ? (
        <View style={styles.craftSection}>
          <Text style={styles.sectionTitle}>{t.domCraftItemsTitle}</Text>
          <DomWorkbenchCraftPanel t={t} lang={lang} recipeIds={recipeIds} compact />
        </View>
      ) : null}

      {petLinks.map((link) => (
        <View key={link.id} style={styles.linkRow}>
          <Text style={styles.linkTitle}>
            {pickTranslation(lang, link.title)} · {link.slug}
          </Text>
          <Text style={styles.linkNote}>{pickTranslation(lang, link.mergeNote)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
    marginTop: 8,
  },
  sectionMuted: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    lineHeight: 16,
    marginBottom: 8,
  },
  seedRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  seedChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0f1a0f',
    padding: 10,
    alignItems: 'center',
  },
  seedChipActive: { borderColor: '#5aad6a', backgroundColor: 'rgba(90,173,106,0.15)' },
  seedChipEmpty: { opacity: 0.45 },
  seedEmoji: { fontSize: 22 },
  seedLabel: { fontSize: 10, color: '#dceee0', marginTop: 4, textAlign: 'center' },
  seedCount: { fontSize: 12, color: '#e8c97a', fontWeight: '600', marginTop: 2 },
  plotRow: { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  plotEmpty: {
    width: '31%',
    minWidth: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a2a1a',
    backgroundColor: 'rgba(80,55,30,0.25)',
    padding: 8,
    alignItems: 'center',
  },
  plotFilled: {
    width: '31%',
    minWidth: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2d6a3f',
    backgroundColor: '#0f1a0f',
    padding: 8,
    alignItems: 'center',
    gap: 2,
  },
  plotReady: { borderColor: '#e8c97a' },
  plotEmoji: { fontSize: 24 },
  plotLabel: { fontSize: 10, color: '#dceee0', textAlign: 'center' },
  plotAction: { fontSize: 9, color: 'rgba(120,220,150,0.85)', marginTop: 2 },
  plotStage: { fontSize: 9, color: 'rgba(255,255,255,0.5)' },
  plotMeta: { fontSize: 8, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },
  actionBtn: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#2d4a6a',
  },
  actionBtnSmall: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#2d4a6a',
  },
  harvestBtn: { backgroundColor: '#2d6a3f' },
  fertilizeBtn: { backgroundColor: '#4a6a2d' },
  fertilizedTag: { fontSize: 8, color: '#a8e06a', marginTop: 2 },
  actionBtnText: { color: '#e8f5ea', fontSize: 10, fontWeight: '600' },
  compostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a4a2a',
    backgroundColor: 'rgba(60,80,40,0.2)',
    padding: 12,
    marginBottom: 14,
  },
  compostEmoji: { fontSize: 32 },
  compostInfo: { flex: 1 },
  compostTitle: { fontSize: 13, color: '#e8f5ea', fontWeight: '600' },
  compostSub: { fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 2, lineHeight: 14 },
  compostStock: { fontSize: 10, color: '#c8efd0', marginTop: 4 },
  compostBtnActive: { backgroundColor: '#3d6a2d' },
  potRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0f1a0f',
    padding: 10,
    marginBottom: 8,
  },
  potRowFilled: { borderColor: '#2d6a3f' },
  potEmoji: { fontSize: 28 },
  potInfo: { flex: 1 },
  potTitle: { fontSize: 13, color: '#e8f5ea', fontWeight: '600' },
  potSub: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  empty: { color: 'rgba(255,255,255,0.45)', fontSize: 12, marginBottom: 12 },
  statRow: { flexDirection: 'row', gap: 10, marginVertical: 12 },
  statPill: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e3020',
    backgroundColor: '#0f1a0f',
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  statEmoji: { fontSize: 20 },
  statLabel: { fontSize: 10, color: 'rgba(255,255,255,0.45)', textAlign: 'center' },
  statValue: { fontSize: 14, fontWeight: '600', color: '#c8efd0' },
  craftSection: { marginBottom: 12 },
  gardenHero: {
    marginBottom: 18,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(90,173,106,0.35)',
    backgroundColor: 'rgba(47,91,55,0.2)',
  },
  gardenHeroEyebrow: {
    color: '#9ed7a8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },
  gardenHeroTitle: {
    color: '#e8f5ea',
    fontSize: 22,
    fontWeight: '700',
  },
  gardenHeroBody: {
    color: 'rgba(232,245,234,0.58)',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  linkRow: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  linkTitle: { fontSize: 11, color: 'rgba(232,228,216,0.65)', fontWeight: '600' },
  linkNote: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2, lineHeight: 16 },
});
