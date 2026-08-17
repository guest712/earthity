import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import { defaultRaccoonSitStorySave } from '../../features/storyQuests/raccoonSit/raccoonSit.logic';
import { defaultFirstAnomalyStorySave } from '../../features/storyQuests/firstAnomaly/firstAnomaly.logic';
import type {
  AnimonStorySave,
  BumblebeeStorySave,
  FirstAnomalyStorySave,
  OiledCrowStorySave,
  RaccoonSitStorySave,
  WhiteFoxStorySave,
} from '../shared/storyQuest.types';
import { defaultAnimonStorySave } from './useAnimonStoryQuest';
import { defaultBumblebeeStorySave } from './useBumblebeeStoryQuest';
import { defaultOiledCrowStorySave } from './useOiledCrowStoryQuest';
import { defaultWhiteFoxStorySave } from './useWhiteFoxStoryQuest';
import type { HomeScreenBootstrapSetters } from './useHomeScreenPersist';

export type HomeScreenStorySaveState = {
  firstAnomalyStory: FirstAnomalyStorySave;
  whiteFoxStory: WhiteFoxStorySave;
  raccoonSitStory: RaccoonSitStorySave;
  bumblebeeStory: BumblebeeStorySave;
  animonStory: AnimonStorySave;
  oiledCrowStory: OiledCrowStorySave;
};

export type HomeScreenStorySaveSetters = {
  setFirstAnomalyStory: Dispatch<SetStateAction<FirstAnomalyStorySave>>;
  setWhiteFoxStory: Dispatch<SetStateAction<WhiteFoxStorySave>>;
  setRaccoonSitStory: Dispatch<SetStateAction<RaccoonSitStorySave>>;
  setBumblebeeStory: Dispatch<SetStateAction<BumblebeeStorySave>>;
  setAnimonStory: Dispatch<SetStateAction<AnimonStorySave>>;
  setOiledCrowStory: Dispatch<SetStateAction<OiledCrowStorySave>>;
};

type UseHomeScreenStorySaveResult = HomeScreenStorySaveState &
  HomeScreenStorySaveSetters & {
    persistBootstrap: Pick<
      HomeScreenBootstrapSetters,
      | 'setFirstAnomalyStory'
      | 'setWhiteFoxStory'
      | 'setRaccoonSitStory'
      | 'setBumblebeeStory'
      | 'setAnimonStory'
      | 'setOiledCrowStory'
    >;
  };

export function useHomeScreenStorySave(): UseHomeScreenStorySaveResult {
  const [firstAnomalyStory, setFirstAnomalyStory] = useState<FirstAnomalyStorySave>(() =>
    defaultFirstAnomalyStorySave()
  );
  const [whiteFoxStory, setWhiteFoxStory] = useState<WhiteFoxStorySave>(() =>
    defaultWhiteFoxStorySave()
  );
  const [raccoonSitStory, setRaccoonSitStory] = useState<RaccoonSitStorySave>(() =>
    defaultRaccoonSitStorySave()
  );
  const [bumblebeeStory, setBumblebeeStory] = useState<BumblebeeStorySave>(() =>
    defaultBumblebeeStorySave()
  );
  const [animonStory, setAnimonStory] = useState<AnimonStorySave>(() => defaultAnimonStorySave());
  const [oiledCrowStory, setOiledCrowStory] = useState<OiledCrowStorySave>(() =>
    defaultOiledCrowStorySave()
  );

  const persistBootstrap = useMemo(
    () => ({
      setFirstAnomalyStory,
      setWhiteFoxStory,
      setRaccoonSitStory,
      setBumblebeeStory,
      setAnimonStory,
      setOiledCrowStory,
    }),
    []
  );

  return {
    firstAnomalyStory,
    whiteFoxStory,
    raccoonSitStory,
    bumblebeeStory,
    animonStory,
    oiledCrowStory,
    setFirstAnomalyStory,
    setWhiteFoxStory,
    setRaccoonSitStory,
    setBumblebeeStory,
    setAnimonStory,
    setOiledCrowStory,
    persistBootstrap,
  };
}
