import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '../../lib/i18n/useTranslation';
import { DevToolsLayer } from '../../lib/dev/DevToolsHostContext';

const GLOBE_DIAMETER = 480;
const GLOBE_RADIUS = GLOBE_DIAMETER / 2;
const PEEK_GLOBE_DIAMETER = 240;
const PEEK_GLOBE_RADIUS = PEEK_GLOBE_DIAMETER / 2;
const TRIGGER_SIZE = 56;
const ORBIT_BTN = 46;
const PEEK_BTN = 42;

// Crafting and upcycling are deliberately absent: they live on the workbench
// inside the home room, not as a menu entry reachable from anywhere.
const ORBIT_ROUTE_ORDER = [
  'index',
  'dom',
  'inventory',
  'shop',
  'daily',
  'diary',
  'profile',
] as const;

const PEEK_ROUTE_ORDER = ['index', 'dom', 'daily'] as const;

const ROUTE_EMOJI: Record<string, string> = {
  index: '🗺️',
  dom: '🏠',
  inventory: '🎒',
  shop: '🛒',
  daily: '☀️',
  diary: '📖',
  profile: '👤',
};

type Props = BottomTabBarProps & {
  enabledRouteNames: readonly string[];
  dailyBadge?: number;
  onOpenOverlay?: (routeName: string) => boolean;
};

type OrbitRoute = BottomTabBarProps['state']['routes'][number];
type Point = { x: number; y: number };

function routeLabel(routeName: string, t: ReturnType<typeof useTranslation>['t']): string {
  switch (routeName) {
    case 'index':
      return t.tabHome;
    case 'dom':
      return t.tabDom;
    case 'profile':
      return t.tabProfile;
    case 'inventory':
      return t.tabInventory;
    case 'shop':
      return t.tabShop;
    case 'daily':
      return t.tabDaily;
    case 'diary':
      return t.tabDiary;
    default:
      return routeName;
  }
}

function polarToPoint(
  centerX: number,
  centerY: number,
  radius: number,
  angle: number
): Point {
  return {
    x: centerX + radius * Math.cos(angle),
    y: centerY - radius * Math.sin(angle),
  };
}

function pointDistance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function buildZigzagPoints(
  count: number,
  centerX: number,
  centerY: number,
  globeRadius: number,
  buttonSize: number
): Point[] {
  if (count === 0) return [];

  const laneInner = globeRadius * 0.8;
  const laneOuter = globeRadius * 0.94;
  const angleStart = Math.PI * 0.05;
  const angleMax = Math.PI * 0.7;
  const buttonSpacing = buttonSize * 1.2;

  const points: Point[] = [];
  let angle = angleStart;

  for (let i = 0; i < count; i++) {
    const radius = i % 2 === 0 ? laneInner : laneOuter;
    points.push(polarToPoint(centerX, centerY, radius, angle));

    if (i >= count - 1) break;

    const nextRadius = (i + 1) % 2 === 0 ? laneInner : laneOuter;
    let lo = angle;
    let hi = angleMax;

    while (hi - lo > 0.0005) {
      const mid = (lo + hi) / 2;
      const candidate = polarToPoint(centerX, centerY, nextRadius, mid);
      if (pointDistance(points[i], candidate) < buttonSpacing) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    angle = hi;
  }

  return points;
}

function EarthGlobe({ size }: { size: number }) {
  return (
    <View style={[styles.globe, { width: size, height: size, borderRadius: size / 2 }]}>
      <View style={[styles.ocean, { borderRadius: size / 2 }]} />
      <View style={[styles.continentA, { width: size * 0.38, height: size * 0.28 }]} />
      <View style={[styles.continentB, { width: size * 0.26, height: size * 0.22 }]} />
      <View style={[styles.continentC, { width: size * 0.18, height: size * 0.14 }]} />
      <View style={[styles.rimGlow, { width: size, height: size, borderRadius: size / 2 }]} />
      <View style={[styles.atmosphere, { width: size, height: size, borderRadius: size / 2 }]} />
    </View>
  );
}

function StaticMenuButton({
  target,
  size,
  focused,
  emoji,
  label,
  badge,
  onPress,
}: {
  target: Point;
  size: number;
  focused: boolean;
  emoji: string;
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  const half = size / 2;

  return (
    <View
      style={[
        styles.rimBtnWrap,
        { width: size, height: size, left: target.x - half, top: target.y - half },
      ]}
    >
      <TouchableOpacity
        style={[
          styles.rimBtn,
          { width: size, height: size, borderRadius: size / 2 },
          focused && styles.rimBtnActive,
        ]}
        activeOpacity={0.88}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={[styles.rimEmoji, size < ORBIT_BTN && styles.rimEmojiSmall]}>{emoji}</Text>
        {badge != null ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </View>
  );
}

function ZigzagMenuButton({
  index,
  target,
  openProgress,
  centerX,
  centerY,
  focused,
  emoji,
  label,
  badge,
  onPress,
}: {
  index: number;
  target: Point;
  openProgress: SharedValue<number>;
  centerX: number;
  centerY: number;
  focused: boolean;
  emoji: string;
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  const half = ORBIT_BTN / 2;

  const style = useAnimatedStyle(() => {
    const p = openProgress.value;
    const t = Math.max(0, Math.min(1, (p - index * 0.06) / 0.7));
    const ease = 1 - Math.pow(1 - t, 3);
    const x = centerX + (target.x - centerX) * ease;
    const y = centerY + (target.y - centerY) * ease;
    return {
      opacity: ease,
      transform: [{ scale: 0.4 + ease * 0.6 }],
      left: x - half,
      top: y - half,
    };
  });

  return (
    <Animated.View style={[styles.rimBtnWrap, style]}>
      <TouchableOpacity
        style={[styles.rimBtn, focused && styles.rimBtnActive]}
        activeOpacity={0.88}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={styles.rimEmoji}>{emoji}</Text>
        {badge != null ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function EarthOrbitTabBar({
  state,
  navigation,
  enabledRouteNames,
  dailyBadge = 0,
  onOpenOverlay,
}: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const openProgress = useSharedValue(0);
  const backdrop = useSharedValue(0);

  const bottomInset = Math.max(insets.bottom, 8);

  const fullPanelHeight = GLOBE_RADIUS + ORBIT_BTN + 36;
  const peekPanelHeight = PEEK_GLOBE_RADIUS + PEEK_BTN + 28;
  const globeCenterX = 0;
  const fullGlobeCenterY = fullPanelHeight;
  const peekGlobeCenterY = peekPanelHeight;
  const routes = state.routes;
  const enabledRouteSet = useMemo(() => new Set(enabledRouteNames), [enabledRouteNames]);

  const orbitRoutes = useMemo(() => {
    return ORBIT_ROUTE_ORDER.map((name) => routes.find((r) => r.name === name)).filter(
      (r): r is OrbitRoute => r != null && enabledRouteSet.has(r.name)
    );
  }, [enabledRouteSet, routes]);

  const peekRoutes = useMemo(() => {
    return PEEK_ROUTE_ORDER.map((name) => routes.find((r) => r.name === name)).filter(
      (r): r is OrbitRoute => r != null && enabledRouteSet.has(r.name)
    );
  }, [enabledRouteSet, routes]);

  const zigzagPoints = useMemo(
    () =>
      buildZigzagPoints(
        orbitRoutes.length,
        globeCenterX,
        fullGlobeCenterY,
        GLOBE_RADIUS,
        ORBIT_BTN
      ),
    [orbitRoutes.length, fullGlobeCenterY]
  );

  const peekPoints = useMemo(
    () =>
      buildZigzagPoints(
        peekRoutes.length,
        globeCenterX,
        peekGlobeCenterY,
        PEEK_GLOBE_RADIUS,
        PEEK_BTN
      ),
    [peekRoutes.length, peekGlobeCenterY]
  );

  const activeRouteName = state.routes[state.index]?.name;
  const showPeek = peekRoutes.length > 1 && activeRouteName === 'index' && !open;

  useEffect(() => {
    if (!open) {
      openProgress.value = 0;
      backdrop.value = 0;
    }
  }, [open, openProgress, backdrop]);

  const finishClose = () => setOpen(false);

  const closeMenu = useCallback(() => {
    backdrop.value = withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) });
    openProgress.value = withTiming(
      0,
      { duration: 200, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) runOnJS(finishClose)();
      }
    );
  }, [backdrop, openProgress]);

  const navigateToRoute = useCallback(
    (route: OrbitRoute, closeAfter = false) => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!event.defaultPrevented) {
        const openedAsOverlay = onOpenOverlay?.(route.name) ?? false;
        if (openedAsOverlay) {
          if (activeRouteName !== 'index') navigation.navigate('index');
        } else {
          navigation.navigate(route.name);
        }
      }
      if (closeAfter) {
        closeMenu();
      }
      void Haptics.selectionAsync();
    },
    [activeRouteName, closeMenu, navigation, onOpenOverlay]
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value * 0.5,
  }));

  const globeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.86 + openProgress.value * 0.14 }],
  }));

  const openMenu = () => {
    setOpen(true);
    backdrop.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) });
    openProgress.value = withSpring(1, { damping: 14, stiffness: 170, mass: 0.8 });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const activeEmoji = ROUTE_EMOJI[activeRouteName ?? 'index'] ?? '🌍';

  return (
    <>
      {showPeek ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.peekPanel,
            {
              width: PEEK_GLOBE_RADIUS + PEEK_BTN + 24,
              height: peekPanelHeight,
              bottom: bottomInset,
            },
          ]}
        >
          <View
            pointerEvents="none"
            style={[
              styles.globeLayer,
              {
                width: PEEK_GLOBE_DIAMETER,
                height: PEEK_GLOBE_DIAMETER,
                left: -PEEK_GLOBE_RADIUS,
                bottom: -PEEK_GLOBE_RADIUS,
              },
            ]}
          >
            <EarthGlobe size={PEEK_GLOBE_DIAMETER} />
          </View>

          {peekRoutes.map((route, index) => (
            <StaticMenuButton
              key={route.key}
              target={peekPoints[index] ?? { x: globeCenterX, y: peekGlobeCenterY }}
              size={PEEK_BTN}
              focused={route.name === activeRouteName}
              emoji={ROUTE_EMOJI[route.name] ?? '•'}
              label={routeLabel(route.name, t)}
              badge={route.name === 'daily' && dailyBadge > 0 ? dailyBadge : undefined}
              onPress={() => navigateToRoute(route)}
            />
          ))}
        </View>
      ) : null}

      <View
        pointerEvents="box-none"
        style={[styles.dock, { paddingBottom: bottomInset, paddingLeft: 10 }]}
      >
        <TouchableOpacity
          style={styles.trigger}
          onPress={openMenu}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={t.orbitMenuOpen}
        >
          <View style={styles.triggerClip}>
            <EarthGlobe size={TRIGGER_SIZE + 20} />
          </View>
          <View style={styles.triggerEmojiBadge}>
            <Text style={styles.triggerEmoji}>{activeEmoji}</Text>
          </View>
          <View style={styles.triggerRing} />
        </TouchableOpacity>
      </View>

      <Modal visible={open} transparent animationType="none" onRequestClose={closeMenu}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu}>
            <Animated.View style={[styles.backdrop, backdropStyle]} />
          </Pressable>

          <View
            pointerEvents="box-none"
            style={[
              styles.orbitPanel,
              {
                width: windowWidth,
                height: fullPanelHeight,
                left: 0,
                bottom: Math.max(insets.bottom, 0),
              },
            ]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.globeLayer,
                globeStyle,
                {
                  width: GLOBE_DIAMETER,
                  height: GLOBE_DIAMETER,
                  left: -GLOBE_RADIUS,
                  bottom: -GLOBE_RADIUS,
                },
              ]}
            >
              <EarthGlobe size={GLOBE_DIAMETER} />
            </Animated.View>

            {orbitRoutes.map((route, index) => (
              <ZigzagMenuButton
                key={route.key}
                index={index}
                target={zigzagPoints[index] ?? { x: globeCenterX, y: fullGlobeCenterY }}
                openProgress={openProgress}
                centerX={globeCenterX}
                centerY={fullGlobeCenterY}
                focused={route.name === activeRouteName}
                emoji={ROUTE_EMOJI[route.name] ?? '•'}
                label={routeLabel(route.name, t)}
                badge={route.name === 'daily' && dailyBadge > 0 ? dailyBadge : undefined}
                onPress={() => navigateToRoute(route, true)}
              />
            ))}
          </View>
          <DevToolsLayer />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  peekPanel: {
    position: 'absolute',
    left: 0,
    zIndex: 38,
    overflow: 'visible',
  },
  dock: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    zIndex: 40,
  },
  trigger: {
    width: TRIGGER_SIZE,
    height: TRIGGER_SIZE,
    borderRadius: TRIGGER_SIZE / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f1a12',
    borderWidth: 2,
    borderColor: '#3d8b52',
    shadowColor: '#5aad6a',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  triggerClip: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    opacity: 0.55,
  },
  triggerEmojiBadge: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerEmoji: {
    fontSize: 26,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  triggerRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: TRIGGER_SIZE / 2,
    borderWidth: 1,
    borderColor: 'rgba(200,230,210,0.25)',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#020804',
  },
  orbitPanel: {
    position: 'absolute',
    overflow: 'visible',
  },
  globeLayer: {
    position: 'absolute',
    zIndex: 1,
  },
  globe: {
    overflow: 'hidden',
    backgroundColor: '#174a7a',
    borderWidth: 3,
    borderColor: 'rgba(120,190,255,0.45)',
  },
  ocean: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1a5fa0',
  },
  continentA: {
    position: 'absolute',
    left: '34%',
    top: '28%',
    borderRadius: 999,
    backgroundColor: '#3d8b52',
    transform: [{ rotate: '-18deg' }],
    opacity: 0.92,
  },
  continentB: {
    position: 'absolute',
    left: '18%',
    top: '52%',
    borderRadius: 999,
    backgroundColor: '#2f7044',
    transform: [{ rotate: '12deg' }],
    opacity: 0.88,
  },
  continentC: {
    position: 'absolute',
    left: '58%',
    top: '46%',
    borderRadius: 999,
    backgroundColor: '#4a9e62',
    opacity: 0.85,
  },
  rimGlow: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(180,230,255,0.18)',
    backgroundColor: 'transparent',
  },
  atmosphere: {
    position: 'absolute',
    borderWidth: 4,
    borderColor: 'rgba(160,220,255,0.28)',
    backgroundColor: 'transparent',
  },
  rimBtnWrap: {
    position: 'absolute',
    width: ORBIT_BTN,
    height: ORBIT_BTN,
    zIndex: 12,
  },
  rimBtn: {
    width: ORBIT_BTN,
    height: ORBIT_BTN,
    borderRadius: ORBIT_BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8,16,11,0.88)',
    borderWidth: 2,
    borderColor: 'rgba(90,150,110,0.75)',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  rimBtnActive: {
    borderColor: '#7ee896',
    backgroundColor: '#1a3426',
  },
  rimEmoji: { fontSize: 22 },
  rimEmojiSmall: { fontSize: 19 },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#c9a227',
    borderWidth: 1,
    borderColor: '#0c120c',
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#0c120c' },
});
