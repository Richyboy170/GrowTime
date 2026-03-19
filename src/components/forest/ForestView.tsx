import React, { useMemo } from 'react';
import { View, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import TreePlot from '../trees/TreePlot';
import type { TreeHealth } from '../trees/TreeView';
import { COLORS, SPACING } from '../../constants/theme';
import type { TreeState, TrackedApp } from '../../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ForestViewProps {
  trees: TreeState[];
  apps: TrackedApp[];
  onTreePress: (appId: string) => void;
  healthMap?: Record<string, TreeHealth>;
}

function getTreeSize(count: number): 'small' | 'medium' | 'large' {
  if (count <= 3) return 'large';
  if (count <= 6) return 'medium';
  return 'small';
}

// Scatter small decorative elements on the ground
function GroundDecorations() {
  const decorations = useMemo(
    () =>
      Array.from({ length: 8 }).map((_, i) => ({
        left: Math.random() * (SCREEN_WIDTH - 20),
        bottom: Math.random() * 30 + 5,
        size: 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#FFB7C5' : i % 3 === 1 ? '#E9C46A' : '#A8DADC',
        type: i % 4 === 0 ? 'rock' : 'flower',
      })),
    []
  );

  return (
    <>
      {decorations.map((d, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: d.left,
            bottom: d.bottom,
            width: d.size,
            height: d.type === 'rock' ? d.size * 0.7 : d.size,
            backgroundColor: d.type === 'rock' ? COLORS.gray400 : d.color,
            borderRadius: d.size / 2,
            opacity: 0.6,
          }}
        />
      ))}
    </>
  );
}

export default function ForestView({ trees, apps, onTreePress, healthMap }: ForestViewProps) {
  const treeCount = trees.length;
  const treeSize = getTreeSize(treeCount);

  // Match trees with their apps
  const treePairs = useMemo(() => {
    return trees
      .map((tree) => {
        const app = apps.find((a) => a.id === tree.trackedAppId);
        return app ? { tree, app } : null;
      })
      .filter(Boolean) as { tree: TreeState; app: TrackedApp }[];
  }, [trees, apps]);

  // Organize into rows
  const rows = useMemo(() => {
    if (treeCount <= 3) return [treePairs];
    if (treeCount <= 6) {
      return [treePairs.slice(0, 3), treePairs.slice(3)];
    }
    // Chunk into rows of 3-4
    const result: typeof treePairs[] = [];
    const perRow = treeCount <= 8 ? 3 : 4;
    for (let i = 0; i < treePairs.length; i += perRow) {
      result.push(treePairs.slice(i, i + perRow));
    }
    return result;
  }, [treePairs, treeCount]);

  const needsScroll = treeCount > 6;

  const content = (
    <View style={styles.forestGround}>
      <GroundDecorations />
      {rows.map((row, rowIndex) => (
        <Animated.View
          key={rowIndex}
          entering={FadeIn.delay(rowIndex * 150).duration(500)}
          style={styles.row}
        >
          {row.map(({ tree, app }, colIndex) => {
            const health: TreeHealth = healthMap?.[app.id] ?? 'healthy';
            return (
              <TreePlot
                key={tree.id}
                treeState={tree}
                trackedApp={app}
                health={health}
                size={treeSize}
                onPress={() => onTreePress(app.id)}
              />
            );
          })}
        </Animated.View>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Sky gradient */}
      <LinearGradient
        colors={['#A8DADC', '#D4EAED', '#E8F4F8', '#FFFFFF']}
        style={styles.sky}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Grass strip */}
      <View style={styles.grassContainer}>
        <LinearGradient
          colors={['#74C69D', '#52B788', '#40916C']}
          style={styles.grass}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>

      {/* Trees */}
      {needsScroll ? (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={styles.staticArea}>{content}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  sky: {
    ...StyleSheet.absoluteFillObject,
  },
  grassContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '35%',
  },
  grass: {
    flex: 1,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingBottom: SPACING.xl,
  },
  staticArea: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  forestGround: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    position: 'relative',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: SPACING.sm,
  },
});
