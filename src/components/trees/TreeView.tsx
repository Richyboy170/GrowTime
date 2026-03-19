import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { TREE_COLORS, COLORS } from '../../constants/theme';
import type { TreeStage, TreeSpecies } from '../../types';

export type TreeHealth = 'thriving' | 'healthy' | 'okay' | 'stressed' | 'wilting';

interface TreeViewProps {
  stage: TreeStage;
  species: TreeSpecies;
  health: TreeHealth;
  size: 'small' | 'medium' | 'large';
  animated?: boolean;
}

const SIZE_SCALE = { small: 0.5, medium: 0.75, large: 1 } as const;

// Species-specific canopy shapes
type CanopyShape = 'round' | 'wide' | 'triangular' | 'droopy' | 'layered' | 'tall' | 'fan' | 'slender';

const SPECIES_CONFIG: Record<TreeSpecies, { canopyShape: CanopyShape; trunkColor: string }> = {
  oak: { canopyShape: 'wide', trunkColor: '#6B4226' },
  cherry: { canopyShape: 'round', trunkColor: '#8B5E3C' },
  pine: { canopyShape: 'triangular', trunkColor: '#5C4033' },
  maple: { canopyShape: 'round', trunkColor: '#7B4B2A' },
  willow: { canopyShape: 'droopy', trunkColor: '#6B5B3E' },
  bamboo: { canopyShape: 'tall', trunkColor: '#4A7C59' },
  palm: { canopyShape: 'fan', trunkColor: '#8B7355' },
  birch: { canopyShape: 'slender', trunkColor: '#D4C5A9' },
};

const HEALTH_OPACITY: Record<TreeHealth, number> = {
  thriving: 1,
  healthy: 0.95,
  okay: 0.8,
  stressed: 0.7,
  wilting: 0.5,
};

function getCanopyColor(species: TreeSpecies, health: TreeHealth): string {
  const base = TREE_COLORS[species] || COLORS.primaryGreen;
  if (health === 'stressed') return '#C9B458'; // yellowish
  if (health === 'wilting') return '#A0A090'; // grayish
  return base;
}

// ─── Stage 0: Seed ───
function SeedStage({ scale, species }: { scale: number; species: TreeSpecies }) {
  const s = 80 * scale;
  return (
    <View style={[styles.stageContainer, { width: s, height: s }]}>
      {/* Soil mound */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: s * 0.9,
          height: s * 0.3,
          backgroundColor: COLORS.earthBrown,
          borderTopLeftRadius: s * 0.45,
          borderTopRightRadius: s * 0.45,
          borderBottomLeftRadius: s * 0.1,
          borderBottomRightRadius: s * 0.1,
        }}
      />
      {/* Seed */}
      <View
        style={{
          position: 'absolute',
          bottom: s * 0.18,
          width: s * 0.18,
          height: s * 0.22,
          backgroundColor: '#8B6914',
          borderRadius: s * 0.09,
        }}
      />
    </View>
  );
}

// ─── Stage 1: Sprout ───
function SproutStage({
  scale,
  species,
  health,
  animated,
}: {
  scale: number;
  species: TreeSpecies;
  health: TreeHealth;
  animated: boolean;
}) {
  const s = 100 * scale;
  const canopyColor = getCanopyColor(species, health);

  const sway = useSharedValue(0);
  useEffect(() => {
    if (animated) {
      sway.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(3, { duration: 1500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }
  }, [animated]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  return (
    <View style={[styles.stageContainer, { width: s, height: s }]}>
      {/* Soil */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: s * 0.7,
          height: s * 0.15,
          backgroundColor: COLORS.earthBrown,
          borderTopLeftRadius: s * 0.35,
          borderTopRightRadius: s * 0.35,
        }}
      />
      {/* Stem + Leaves */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: s * 0.1,
            alignItems: 'center',
          },
          swayStyle,
        ]}
      >
        {/* Stem */}
        <View
          style={{
            width: s * 0.04,
            height: s * 0.35,
            backgroundColor: '#5B8C3B',
            borderRadius: 2,
          }}
        />
        {/* Left leaf */}
        <View
          style={{
            position: 'absolute',
            top: s * 0.02,
            left: -s * 0.1,
            width: s * 0.14,
            height: s * 0.08,
            backgroundColor: canopyColor,
            borderTopLeftRadius: s * 0.07,
            borderTopRightRadius: s * 0.07,
            borderBottomLeftRadius: s * 0.03,
            borderBottomRightRadius: s * 0.03,
            transform: [{ rotate: '-30deg' }],
          }}
        />
        {/* Right leaf */}
        <View
          style={{
            position: 'absolute',
            top: s * 0.08,
            right: -s * 0.1,
            width: s * 0.14,
            height: s * 0.08,
            backgroundColor: canopyColor,
            borderTopLeftRadius: s * 0.07,
            borderTopRightRadius: s * 0.07,
            borderBottomLeftRadius: s * 0.03,
            borderBottomRightRadius: s * 0.03,
            transform: [{ rotate: '30deg' }],
          }}
        />
      </Animated.View>
    </View>
  );
}

// ─── Canopy renderer per species shape ───
function Canopy({
  shape,
  color,
  width,
  height,
}: {
  shape: CanopyShape;
  color: string;
  width: number;
  height: number;
}) {
  switch (shape) {
    case 'triangular':
      // Pine tree: stack of triangles
      return (
        <View style={{ alignItems: 'center' }}>
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: width * 0.35,
              borderRightWidth: width * 0.35,
              borderBottomWidth: height * 0.45,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
              marginBottom: -height * 0.1,
            }}
          />
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: width * 0.45,
              borderRightWidth: width * 0.45,
              borderBottomWidth: height * 0.45,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
              marginBottom: -height * 0.08,
            }}
          />
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: width * 0.55,
              borderRightWidth: width * 0.55,
              borderBottomWidth: height * 0.4,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
            }}
          />
        </View>
      );
    case 'wide':
      // Oak: wide ellipse
      return (
        <View
          style={{
            width: width * 1.2,
            height: height * 0.75,
            backgroundColor: color,
            borderRadius: width * 0.6,
          }}
        />
      );
    case 'droopy':
      // Willow: round with "hanging" elements
      return (
        <View style={{ alignItems: 'center' }}>
          <View
            style={{
              width,
              height: height * 0.6,
              backgroundColor: color,
              borderRadius: width * 0.5,
            }}
          />
          {/* Hanging branches */}
          {[-0.35, -0.15, 0.15, 0.35].map((offset, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                top: height * 0.35,
                left: width * 0.5 + width * offset - 2,
                width: 4,
                height: height * 0.45,
                backgroundColor: color,
                borderBottomLeftRadius: 3,
                borderBottomRightRadius: 3,
                opacity: 0.8,
              }}
            />
          ))}
        </View>
      );
    case 'tall':
      // Bamboo: tall narrow clusters
      return (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
          {[0.7, 1, 0.85, 0.6].map((h, i) => (
            <View
              key={i}
              style={{
                width: width * 0.15,
                height: height * h,
                backgroundColor: color,
                borderTopLeftRadius: width * 0.06,
                borderTopRightRadius: width * 0.06,
              }}
            />
          ))}
        </View>
      );
    case 'fan':
      // Palm: fan-like fronds
      return (
        <View style={{ alignItems: 'center' }}>
          {[-45, -20, 0, 20, 45].map((angle, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                width: width * 0.18,
                height: height * 0.7,
                backgroundColor: color,
                borderTopLeftRadius: width * 0.09,
                borderTopRightRadius: width * 0.09,
                borderBottomLeftRadius: width * 0.04,
                borderBottomRightRadius: width * 0.04,
                transform: [{ rotate: `${angle}deg` }, { translateY: -height * 0.3 }],
              }}
            />
          ))}
        </View>
      );
    case 'slender':
      // Birch: slender oval
      return (
        <View
          style={{
            width: width * 0.6,
            height: height * 0.9,
            backgroundColor: color,
            borderRadius: width * 0.3,
          }}
        />
      );
    case 'layered':
      // Layered circles
      return (
        <View style={{ alignItems: 'center' }}>
          <View
            style={{
              width: width * 0.7,
              height: height * 0.5,
              backgroundColor: color,
              borderRadius: width * 0.35,
              marginBottom: -height * 0.1,
            }}
          />
          <View
            style={{
              width: width * 1.0,
              height: height * 0.6,
              backgroundColor: color,
              borderRadius: width * 0.5,
            }}
          />
        </View>
      );
    case 'round':
    default:
      return (
        <View
          style={{
            width,
            height: height * 0.85,
            backgroundColor: color,
            borderRadius: width * 0.5,
          }}
        />
      );
  }
}

// ─── Stage 2: Sapling ───
function SaplingStage({
  scale,
  species,
  health,
  animated,
}: {
  scale: number;
  species: TreeSpecies;
  health: TreeHealth;
  animated: boolean;
}) {
  const s = 120 * scale;
  const config = SPECIES_CONFIG[species];
  const canopyColor = getCanopyColor(species, health);

  const sway = useSharedValue(0);
  useEffect(() => {
    if (animated) {
      sway.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
          withTiming(2, { duration: 2000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }
  }, [animated]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  return (
    <View style={[styles.stageContainer, { width: s, height: s }]}>
      {/* Soil */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: s * 0.6,
          height: s * 0.08,
          backgroundColor: COLORS.earthBrown,
          borderTopLeftRadius: s * 0.3,
          borderTopRightRadius: s * 0.3,
        }}
      />
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: s * 0.05,
            alignItems: 'center',
          },
          swayStyle,
        ]}
      >
        {/* Trunk */}
        <View
          style={{
            width: s * 0.05,
            height: s * 0.35,
            backgroundColor: config.trunkColor,
            borderRadius: 2,
          }}
        />
        {/* Canopy */}
        <View style={{ position: 'absolute', top: -s * 0.15 }}>
          <Canopy shape={config.canopyShape} color={canopyColor} width={s * 0.4} height={s * 0.35} />
        </View>
      </Animated.View>
    </View>
  );
}

// ─── Stage 3: Young Tree ───
function YoungTreeStage({
  scale,
  species,
  health,
  animated,
}: {
  scale: number;
  species: TreeSpecies;
  health: TreeHealth;
  animated: boolean;
}) {
  const s = 140 * scale;
  const config = SPECIES_CONFIG[species];
  const canopyColor = getCanopyColor(species, health);

  const sway = useSharedValue(0);
  useEffect(() => {
    if (animated) {
      sway.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
          withTiming(2, { duration: 2500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }
  }, [animated]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  return (
    <View style={[styles.stageContainer, { width: s, height: s }]}>
      {/* Soil */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: s * 0.55,
          height: s * 0.06,
          backgroundColor: COLORS.earthBrown,
          borderTopLeftRadius: s * 0.28,
          borderTopRightRadius: s * 0.28,
        }}
      />
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: s * 0.03,
            alignItems: 'center',
          },
          swayStyle,
        ]}
      >
        {/* Trunk */}
        <View
          style={{
            width: s * 0.07,
            height: s * 0.4,
            backgroundColor: config.trunkColor,
            borderRadius: 3,
          }}
        />
        {/* Left branch */}
        <View
          style={{
            position: 'absolute',
            bottom: s * 0.28,
            left: -s * 0.08,
            width: s * 0.12,
            height: s * 0.035,
            backgroundColor: config.trunkColor,
            borderRadius: 2,
            transform: [{ rotate: '-30deg' }],
          }}
        />
        {/* Right branch */}
        <View
          style={{
            position: 'absolute',
            bottom: s * 0.32,
            right: -s * 0.1,
            width: s * 0.14,
            height: s * 0.035,
            backgroundColor: config.trunkColor,
            borderRadius: 2,
            transform: [{ rotate: '25deg' }],
          }}
        />
        {/* Canopy */}
        <View style={{ position: 'absolute', top: -s * 0.2 }}>
          <Canopy shape={config.canopyShape} color={canopyColor} width={s * 0.55} height={s * 0.45} />
        </View>
      </Animated.View>
    </View>
  );
}

// ─── Stage 4: Mature Tree ───
function MatureTreeStage({
  scale,
  species,
  health,
  animated,
}: {
  scale: number;
  species: TreeSpecies;
  health: TreeHealth;
  animated: boolean;
}) {
  const s = 160 * scale;
  const config = SPECIES_CONFIG[species];
  const canopyColor = getCanopyColor(species, health);

  const sway = useSharedValue(0);
  const birdBob = useSharedValue(0);

  useEffect(() => {
    if (animated) {
      sway.value = withRepeat(
        withSequence(
          withTiming(-1.5, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.5, { duration: 3000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
      birdBob.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 800, easing: Easing.inOut(Easing.sin) }),
          withTiming(2, { duration: 800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }
  }, [animated]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  const birdStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: birdBob.value }],
  }));

  return (
    <View style={[styles.stageContainer, { width: s, height: s }]}>
      {/* Soil */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: s * 0.5,
          height: s * 0.05,
          backgroundColor: COLORS.earthBrown,
          borderTopLeftRadius: s * 0.25,
          borderTopRightRadius: s * 0.25,
        }}
      />
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: s * 0.02,
            alignItems: 'center',
          },
          swayStyle,
        ]}
      >
        {/* Trunk */}
        <View
          style={{
            width: s * 0.09,
            height: s * 0.4,
            backgroundColor: config.trunkColor,
            borderRadius: 4,
          }}
        />
        {/* Canopy */}
        <View style={{ position: 'absolute', top: -s * 0.18 }}>
          <Canopy shape={config.canopyShape} color={canopyColor} width={s * 0.7} height={s * 0.55} />
        </View>
        {/* Small bird */}
        {health === 'thriving' && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: s * 0.05,
                right: -s * 0.2,
              },
              birdStyle,
            ]}
          >
            <View
              style={{
                width: s * 0.05,
                height: s * 0.035,
                backgroundColor: '#F4A261',
                borderRadius: s * 0.02,
              }}
            />
            {/* Beak */}
            <View
              style={{
                position: 'absolute',
                right: -s * 0.015,
                top: s * 0.008,
                width: 0,
                height: 0,
                borderTopWidth: s * 0.008,
                borderBottomWidth: s * 0.008,
                borderLeftWidth: s * 0.02,
                borderTopColor: 'transparent',
                borderBottomColor: 'transparent',
                borderLeftColor: '#E9C46A',
              }}
            />
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

// ─── Stage 5: Grand Tree ───
function GrandTreeStage({
  scale,
  species,
  health,
  animated,
}: {
  scale: number;
  species: TreeSpecies;
  health: TreeHealth;
  animated: boolean;
}) {
  const s = 180 * scale;
  const config = SPECIES_CONFIG[species];
  const canopyColor = getCanopyColor(species, health);

  const sway = useSharedValue(0);

  useEffect(() => {
    if (animated) {
      sway.value = withRepeat(
        withSequence(
          withTiming(-1, { duration: 3500, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    }
  }, [animated]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  // Decorative fruit/flower dots
  const dots = species === 'cherry'
    ? ['#FFB7C5', '#FF8FAB', '#FFD6E0']
    : ['#E9C46A', '#F4A261', '#FFEAA7'];

  return (
    <View style={[styles.stageContainer, { width: s, height: s }]}>
      {/* Soil */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: s * 0.45,
          height: s * 0.04,
          backgroundColor: COLORS.earthBrown,
          borderTopLeftRadius: s * 0.23,
          borderTopRightRadius: s * 0.23,
        }}
      />
      {/* Small flowers on ground */}
      {health === 'thriving' &&
        [
          { left: -s * 0.2, bottom: s * 0.01 },
          { left: s * 0.18, bottom: s * 0.02 },
        ].map((pos, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              ...pos,
              width: s * 0.035,
              height: s * 0.035,
              backgroundColor: '#FFB7C5',
              borderRadius: s * 0.02,
            }}
          />
        ))}
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: s * 0.02,
            alignItems: 'center',
          },
          swayStyle,
        ]}
      >
        {/* Wide trunk */}
        <View
          style={{
            width: s * 0.12,
            height: s * 0.42,
            backgroundColor: config.trunkColor,
            borderRadius: 5,
          }}
        />
        {/* Trunk roots */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            width: s * 0.18,
            height: s * 0.05,
            backgroundColor: config.trunkColor,
            borderTopLeftRadius: s * 0.04,
            borderTopRightRadius: s * 0.04,
            borderBottomLeftRadius: s * 0.09,
            borderBottomRightRadius: s * 0.09,
          }}
        />
        {/* Multi-layered canopy */}
        <View style={{ position: 'absolute', top: -s * 0.22, alignItems: 'center' }}>
          {/* Bottom layer */}
          <Canopy shape={config.canopyShape} color={canopyColor} width={s * 0.85} height={s * 0.6} />
          {/* Top highlight layer */}
          <View
            style={{
              position: 'absolute',
              top: s * 0.03,
              width: s * 0.5,
              height: s * 0.35,
              backgroundColor: canopyColor,
              borderRadius: s * 0.25,
              opacity: 0.7,
            }}
          />
        </View>
        {/* Fruit/flower dots */}
        {dots.map((color, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              top: s * (0.05 + i * 0.08),
              left: s * (-0.15 + i * 0.12),
              width: s * 0.04,
              height: s * 0.04,
              backgroundColor: color,
              borderRadius: s * 0.02,
            }}
          />
        ))}
      </Animated.View>
    </View>
  );
}

// ─── Floating leaf particles for "thriving" health ───
function LeafParticles({ scale, color }: { scale: number; color: string }) {
  const particles = [0, 1, 2].map((i) => {
    const y = useSharedValue(0);
    const x = useSharedValue(0);
    const opacity = useSharedValue(1);

    useEffect(() => {
      const delay = i * 1200;
      y.value = withDelay(
        delay,
        withRepeat(
          withTiming(60 * scale, { duration: 3000, easing: Easing.out(Easing.quad) }),
          -1
        )
      );
      x.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(15 * scale * (i % 2 === 0 ? 1 : -1), { duration: 1500 }),
            withTiming(-10 * scale * (i % 2 === 0 ? 1 : -1), { duration: 1500 })
          ),
          -1
        )
      );
      opacity.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 500 }),
            withTiming(0, { duration: 2500 })
          ),
          -1
        )
      );
    }, []);

    const style = useAnimatedStyle(() => ({
      transform: [{ translateY: y.value }, { translateX: x.value }],
      opacity: opacity.value,
    }));

    return (
      <Animated.View
        key={i}
        style={[
          {
            position: 'absolute',
            top: 20 * scale,
            left: (20 + i * 18) * scale,
            width: 6 * scale,
            height: 6 * scale,
            backgroundColor: color,
            borderRadius: 3 * scale,
          },
          style,
        ]}
      />
    );
  });

  return <>{particles}</>;
}

// ─── Main TreeView ───
export default function TreeView({
  stage,
  species,
  health,
  size,
  animated = true,
}: TreeViewProps) {
  const scale = SIZE_SCALE[size];
  const canopyColor = getCanopyColor(species, health);
  const opacity = HEALTH_OPACITY[health];

  const renderTree = () => {
    switch (stage) {
      case 0:
        return <SeedStage scale={scale} species={species} />;
      case 1:
        return <SproutStage scale={scale} species={species} health={health} animated={animated} />;
      case 2:
        return <SaplingStage scale={scale} species={species} health={health} animated={animated} />;
      case 3:
        return <YoungTreeStage scale={scale} species={species} health={health} animated={animated} />;
      case 4:
        return <MatureTreeStage scale={scale} species={species} health={health} animated={animated} />;
      case 5:
        return <GrandTreeStage scale={scale} species={species} health={health} animated={animated} />;
      default:
        return <SeedStage scale={scale} species={species} />;
    }
  };

  return (
    <View style={[styles.wrapper, { opacity }]}>
      {renderTree()}
      {health === 'thriving' && animated && stage >= 2 && (
        <LeafParticles scale={scale} color={canopyColor} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  stageContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
