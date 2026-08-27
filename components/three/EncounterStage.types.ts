import type { ImageSourcePropType } from 'react-native';

import type { ModelSource } from './Model';

export type EncounterStageVisual =
  | {
      kind: 'creature';
      modelSource?: ModelSource;
      fallbackImage: ImageSourcePropType;
      useDreiClone?: boolean;
      basicMaterialColor?: string;
    }
  | {
      kind: 'anomaly';
      state?: 'active' | 'cleansed';
    };

export type EncounterStageReaction = {
  key: number;
  kind: 'observe' | 'care';
};

export type EncounterStageProps = {
  visual: EncounterStageVisual;
  reaction?: EncounterStageReaction | null;
};
