import { Canvas, useFrame } from '@react-three/fiber/native';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Group } from 'three';

import Model from './Model';
import type {
  EncounterStageProps,
  EncounterStageReaction,
  EncounterStageVisual,
} from './EncounterStage.types';

export type {
  EncounterStageReaction,
  EncounterStageVisual,
} from './EncounterStage.types';

function LivingPresentation({
  visual,
  reaction,
}: {
  visual: Extract<EncounterStageVisual, { kind: 'creature' }>;
  reaction?: EncounterStageReaction | null;
}) {
  const rootRef = useRef<Group>(null);
  const reactionElapsedRef = useRef(Number.POSITIVE_INFINITY);
  const [fit, setFit] = useState<{
    scale: number;
    x: number;
    y: number;
    z: number;
  } | null>(null);

  useEffect(() => {
    if (reaction) reactionElapsedRef.current = 0;
  }, [reaction]);

  useFrame(({ clock }, delta) => {
    if (!rootRef.current) return;
    reactionElapsedRef.current += delta;

    const duration = reaction?.kind === 'care' ? 0.62 : 0.82;
    const progress = Math.min(reactionElapsedRef.current / duration, 1);
    const envelope = progress < 1 ? Math.sin(progress * Math.PI) : 0;
    const observeTurn = reaction?.kind === 'observe' ? envelope * 0.34 : 0;
    const careBounce = reaction?.kind === 'care' ? envelope * 0.11 : 0;
    const careTilt = reaction?.kind === 'care' ? Math.sin(progress * Math.PI * 2) * envelope * 0.045 : 0;

    rootRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.42) * 0.12 + observeTurn;
    rootRef.current.rotation.z = careTilt;
    rootRef.current.position.y = careBounce;
  });

  const onMetrics = useCallback((metrics: {
    bottom: number;
    center: { x: number; y: number; z: number };
    maxDim: number;
  }) => {
    const scale = 2.2 / Math.max(0.0001, metrics.maxDim);
    setFit((current) => {
      const next = {
        scale,
        x: -metrics.center.x * scale,
        y: -metrics.bottom * scale - 0.72,
        z: -metrics.center.z * scale,
      };
      if (
        current &&
        Math.abs(current.scale - next.scale) < 0.0001 &&
        Math.abs(current.x - next.x) < 0.0001 &&
        Math.abs(current.y - next.y) < 0.0001 &&
        Math.abs(current.z - next.z) < 0.0001
      ) {
        return current;
      }
      return next;
    });
  }, []);

  if (!visual.modelSource) return <FallbackCreature />;

  return (
    <group ref={rootRef} visible={fit != null}>
      <group position={fit ? [fit.x, fit.y, fit.z] : [0, -0.72, 0]} scale={fit?.scale ?? 1}>
        <Suspense fallback={null}>
          <Model
            source={visual.modelSource}
            useDreiClone={visual.useDreiClone ?? true}
            basicMaterialColor={visual.basicMaterialColor}
            skinAnimation="idle"
            onModelMetrics={onMetrics}
          />
        </Suspense>
      </group>
    </group>
  );
}

function FallbackCreature() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = -0.05 + Math.sin(clock.elapsedTime * 1.3) * 0.04;
  });
  return (
    <group ref={ref} position={[0, -0.3, 0]}>
      <mesh scale={[1.15, 0.65, 1.35]}>
        <sphereGeometry args={[0.8, 24, 18]} />
        <meshStandardMaterial color="#6aa36f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.15, 0.92]} scale={[0.62, 0.48, 0.58]}>
        <sphereGeometry args={[0.55, 20, 16]} />
        <meshStandardMaterial color="#8fc28d" roughness={0.9} />
      </mesh>
    </group>
  );
}

function AnomalyPresentation({ state = 'active' }: { state?: 'active' | 'cleansed' }) {
  const ref = useRef<Group>(null);
  const cleansed = state === 'cleansed';

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * (cleansed ? 0.18 : 0.34);
    ref.current.position.y = -0.18 + Math.sin(clock.elapsedTime * 1.7) * 0.07;
  });

  if (cleansed) {
    return (
      <group ref={ref} position={[0, -0.18, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.82, 2]} />
          <meshStandardMaterial
            color="#d9ff9e"
            emissive="#78bd62"
            emissiveIntensity={0.7}
            roughness={0.38}
          />
        </mesh>
        <mesh scale={1.28}>
          <icosahedronGeometry args={[0.82, 1]} />
          <meshBasicMaterial color="#b9f781" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={ref} position={[0, -0.18, 0]}>
      <mesh scale={[1.05, 1.2, 0.9]}>
        <icosahedronGeometry args={[0.95, 2]} />
        <meshStandardMaterial color="#33412f" roughness={0.94} />
      </mesh>
      <mesh position={[-0.28, 0.2, 0.78]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshBasicMaterial color="#e4ffad" />
      </mesh>
      <mesh position={[0.28, 0.2, 0.78]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshBasicMaterial color="#e4ffad" />
      </mesh>
      <mesh position={[-0.72, 0.48, 0.12]} rotation={[0.25, 0.1, -0.55]}>
        <boxGeometry args={[0.54, 0.08, 0.42]} />
        <meshStandardMaterial color="#d6c78e" roughness={0.9} />
      </mesh>
      <mesh position={[0.68, 0.18, 0.08]} rotation={[-0.2, 0.2, 0.4]}>
        <cylinderGeometry args={[0.12, 0.16, 0.62, 12]} />
        <meshStandardMaterial color="#62b6c8" roughness={0.45} />
      </mesh>
      <mesh position={[-0.5, -0.62, 0.3]} rotation={[0.4, 0.2, 0.65]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#73b591" roughness={0.3} />
      </mesh>
    </group>
  );
}

export default function EncounterStage({ visual, reaction }: EncounterStageProps) {
  return (
    <View style={styles.root} pointerEvents="none">
      <Canvas
        style={styles.canvas}
        frameloop="always"
        camera={{ position: [0, 1.15, 5.4], fov: 38, near: 0.1, far: 50 }}
        gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x07130c, 1);
          gl.debug.checkShaderErrors = false;
        }}
      >
        <ambientLight intensity={1.15} />
        <hemisphereLight args={['#dfffe2', '#172019', 1.35]} />
        <directionalLight position={[3.5, 5, 4]} intensity={2.2} color="#f0ffe4" />
        <directionalLight position={[-3, 1.5, 2]} intensity={0.7} color="#77bfa0" />

        <mesh position={[0, -0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.25, 48]} />
          <meshStandardMaterial color="#193122" roughness={1} />
        </mesh>
        <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.4, 2.08, 48]} />
          <meshBasicMaterial color="#77c986" transparent opacity={0.18} depthWrite={false} />
        </mesh>

        {visual.kind === 'creature' ? (
          <LivingPresentation visual={visual} reaction={reaction} />
        ) : (
          <AnomalyPresentation state={visual.state} />
        )}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#07130c',
  },
  canvas: {
    ...StyleSheet.absoluteFillObject,
  },
});
