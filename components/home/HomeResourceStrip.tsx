import { useState } from 'react';
import {
  Image,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { homeScreenStyles as styles } from './homeScreen.styles';

export type HomeResourceStripProps = {
  water: number;
  feedCount: number;
  plastic: number;
  glass: number;
  paper: number;
  bio: number;
  /** Map HUD starts compact; tap the backpack to reveal resources downward. */
  collapsible?: boolean;
  style?: StyleProp<ViewStyle>;
  visibleKinds?: readonly ResourceHudKind[];
};

export type ResourceHudKind =
  | 'water'
  | 'feed'
  | 'trash_total'
  | 'plastic'
  | 'glass'
  | 'paper'
  | 'bio';

export default function HomeResourceStrip({
  water,
  feedCount,
  plastic,
  glass,
  paper,
  bio,
  collapsible = false,
  style,
  visibleKinds,
}: HomeResourceStripProps) {
  const [detailsVisible, setDetailsVisible] = useState(false);
  const showDetails = !collapsible || detailsVisible;
  const trashTotal = plastic + glass + paper + bio;
  const visible = (kind: ResourceHudKind) => !visibleKinds || visibleKinds.includes(kind);

  return (
    <View style={[styles.resourcesStrip, style]}>
      {collapsible ? (
        <TouchableOpacity
          style={[styles.resourcePill, styles.resourcePanelTrigger]}
          onPress={() => setDetailsVisible((visible) => !visible)}
          accessibilityRole="button"
          accessibilityLabel={detailsVisible ? 'Hide resources' : 'Show resources'}
        >
          <Text style={styles.resourceEmoji}>🎒</Text>
          <Text style={styles.resourceDisclosure}>{detailsVisible ? '⌃' : '⌄'}</Text>
        </TouchableOpacity>
      ) : null}
      {showDetails ? (
        <View style={styles.resourcePanelList}>
          {visible('water') ? <View style={styles.resourcePill}>
            <Text style={styles.resourceEmoji}>💧</Text>
            <Text style={styles.resourceText}>{water}</Text>
          </View> : null}
          {visible('feed') ? <View style={styles.resourcePill}>
            <Image
              source={require('../../assets/images/items/feed.png')}
              style={styles.resourceItemImage}
              resizeMode="contain"
            />
            <Text style={styles.resourceText}>{feedCount}</Text>
          </View> : null}
          {visible('trash_total') ? <View style={styles.resourcePill}>
            <Text style={styles.resourceEmoji}>♻️</Text>
            <Text style={styles.resourceText}>{trashTotal}</Text>
          </View> : null}
          {visible('plastic') ? <View style={styles.resourcePill}>
            <Image
              source={require('../../assets/images/items/plastictrash.png')}
              style={styles.resourceItemImage}
              resizeMode="contain"
            />
            <Text style={styles.resourceText}>{plastic}</Text>
          </View> : null}
          {visible('glass') ? <View style={styles.resourcePill}>
            <Image
              source={require('../../assets/images/items/glasstrash.png')}
              style={styles.resourceItemImage}
              resizeMode="contain"
            />
            <Text style={styles.resourceText}>{glass}</Text>
          </View> : null}
          {visible('paper') ? <View style={styles.resourcePill}>
            <Image
              source={require('../../assets/images/items/papertrash.png')}
              style={styles.resourceItemImage}
              resizeMode="contain"
            />
            <Text style={styles.resourceText}>{paper}</Text>
          </View> : null}
          {visible('bio') ? <View style={styles.resourcePill}>
            <Image
              source={require('../../assets/images/items/bio.png')}
              style={styles.resourceItemImage}
              resizeMode="contain"
            />
            <Text style={styles.resourceText}>{bio}</Text>
          </View> : null}
        </View>
      ) : null}
    </View>
  );
}
