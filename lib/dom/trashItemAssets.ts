import type { ImageSourcePropType } from 'react-native';

import type { TrashId } from '../shared/types';

export const TRASH_ITEM_IMAGES: Record<TrashId, ImageSourcePropType> = {
  plastic: require('../../assets/images/items/plastictrash.png'),
  glass: require('../../assets/images/items/glasstrash.png'),
  paper: require('../../assets/images/items/papertrash.png'),
  bio: require('../../assets/images/items/bio.png'),
};
