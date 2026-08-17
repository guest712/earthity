import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GARDEN_CROP_LIST } from '../../features/garden/garden.constants';
import {
  canFertilizePlant,
  canHarvestPlant,
  canWaterPlant,
  findPlantAtContainer,
  getCropDef,
  getPlantStage,
} from '../../features/garden/garden.logic';
import type { GardenContainerKind, GardenCropId, HomeGardenSave } from '../../features/garden/garden.types';
import { pickTranslation } from '../../lib/i18n/pickTranslation';
import type { LanguageCode } from '../../lib/shared/types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';

type Props = {
  t: LocaleStrings;
  lang: LanguageCode;
  garden: HomeGardenSave;
  containerKind: GardenContainerKind;
  containerId: string;
  now?: number;
  water: number;
  fertilizer: number;
  seedCount: (id: GardenCropId) => number;
  onPlant: (cropId: GardenCropId) => void;
  onWater: () => void;
  onHarvest: () => void;
  onFertilize: () => void;
};

export default function GardenPlanterPanel({
  t,
  lang,
  garden,
  containerKind,
  containerId,
  now = Date.now(),
  water,
  fertilizer,
  seedCount,
  onPlant,
  onWater,
  onHarvest,
  onFertilize,
}: Props) {
  const plant = findPlantAtContainer(garden, containerKind, containerId);
  if (!plant) {
    return (
      <View style={styles.root}>
        <Text style={styles.hint}>{t.domGardenPickSeed}</Text>
        {GARDEN_CROP_LIST.map((crop) => {
          const count = seedCount(crop.id);
          return (
            <Pressable
              key={crop.id}
              style={[styles.seed, count < 1 && styles.seedEmpty]}
              onPress={() => onPlant(crop.id)}
            >
              <Text style={styles.emoji}>{crop.emoji}</Text>
              <Text style={styles.label}>{pickTranslation(lang, crop.label)}</Text>
              <Text style={styles.count}>×{count}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  const stage = getPlantStage(plant, now);
  const crop = getCropDef(plant.cropId);
  const ready = canHarvestPlant(plant, now);
  const needsWater = canWaterPlant(plant, now);
  const canFertilize = canFertilizePlant(plant, now) && fertilizer > 0;

  return (
    <View style={styles.root}>
      <Text style={styles.title}>
        {crop.emoji} {pickTranslation(lang, crop.label)}
      </Text>
      <Text style={styles.hint}>
        {stage === 'seed'
          ? t.domGardenStageSeed
          : stage === 'sprout'
            ? t.domGardenStageSprout
            : stage === 'growing'
              ? t.domGardenStageGrowing
              : t.domGardenStageReady}
        {plant.fertilized ? ` · ${t.domGardenFertilizedTag}` : ''}
      </Text>
      {needsWater ? (
        <Pressable style={styles.action} onPress={onWater}>
          <Text style={styles.actionText}>
            {t.domGardenWaterAction} · 💧{water}
          </Text>
        </Pressable>
      ) : null}
      {canFertilize ? (
        <Pressable style={styles.action} onPress={onFertilize}>
          <Text style={styles.actionText}>{t.domGardenFertilizeAction}</Text>
        </Pressable>
      ) : null}
      {ready ? (
        <Pressable style={[styles.action, styles.harvest]} onPress={onHarvest}>
          <Text style={styles.actionText}>{t.domGardenHarvestAction}</Text>
        </Pressable>
      ) : null}
      {!needsWater && !ready ? <Text style={styles.hint}>{t.domGardenWaterWait}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8, paddingBottom: 4 },
  title: { color: '#e8f5ea', fontSize: 15, fontWeight: '800' },
  hint: { color: 'rgba(232,245,234,0.7)', fontSize: 12, lineHeight: 17 },
  seed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(18, 32, 22, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(159, 212, 168, 0.35)',
  },
  seedEmpty: { opacity: 0.45 },
  emoji: { fontSize: 18 },
  label: { flex: 1, color: '#edf9ee', fontSize: 14, fontWeight: '700' },
  count: { color: '#c9f7b7', fontSize: 13, fontWeight: '700' },
  action: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#3d6b48',
  },
  harvest: { backgroundColor: '#6b5f3d' },
  actionText: { color: '#f4f1dc', fontSize: 14, fontWeight: '800' },
});
