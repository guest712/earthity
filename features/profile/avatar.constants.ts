import type { ImageRequireSource } from 'react-native';

export type AvatarOption = {
  id: string;
  image: ImageRequireSource;
  markerImage: ImageRequireSource;
};

export const DEFAULT_AVATAR_ID = 'earthity';

/** Free choice on first launch — before onboarding slides. */
export const STARTER_AVATAR_IDS = ['earthity', 'luna'] as const;

export type StarterAvatarId = (typeof STARTER_AVATAR_IDS)[number];

/** Paid avatars — unlocked via shop. */
export const SHOP_AVATAR_IDS = ['lumi', 'earthity1', 'halley', 'vea', 'red_moon'] as const;

export type ShopAvatarId = (typeof SHOP_AVATAR_IDS)[number];

export const AVATAR_LABELS: Record<string, string> = {
  earthity: 'Earthity',
  luna: 'Luna',
  lumi: 'Lumi',
  earthity1: 'Earthity II',
  halley: 'Halley',
  vea: 'Vea',
  red_moon: 'Red Moon',
};

export const AVATARS: AvatarOption[] = [
  {
    id: 'earthity',
    image: require('../../assets/images/avatars/earthity.png'),
    markerImage: require('../../assets/images/avatars/map-markers/earthity.png'),
  },
  {
    id: 'luna',
    image: require('../../assets/images/avatars/loone.png'),
    markerImage: require('../../assets/images/avatars/map-markers/loone.png'),
  },
  {
    id: 'lumi',
    image: require('../../assets/images/avatars/lumi.png'),
    markerImage: require('../../assets/images/avatars/map-markers/lumi.png'),
  },
  {
    id: 'earthity1',
    image: require('../../assets/images/avatars/earthity1.png'),
    markerImage: require('../../assets/images/avatars/map-markers/earthity1.png'),
  },
  {
    id: 'halley',
    image: require('../../assets/images/avatars/halley.png'),
    markerImage: require('../../assets/images/avatars/map-markers/halley.png'),
  },
  {
    id: 'vea',
    image: require('../../assets/images/avatars/vea.png'),
    markerImage: require('../../assets/images/avatars/map-markers/vea.png'),
  },
  {
    id: 'red_moon',
    image: require('../../assets/images/avatars/red_moon.png'),
    markerImage: require('../../assets/images/avatars/map-markers/red_moon.png'),
  },
];

export function getAvatarById(id: string): AvatarOption | undefined {
  return AVATARS.find((a) => a.id === id);
}

export function getStarterAvatars(): AvatarOption[] {
  return STARTER_AVATAR_IDS.map((id) => getAvatarById(id)).filter(
    (a): a is AvatarOption => a != null
  );
}
