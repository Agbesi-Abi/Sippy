import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { colors } from '../theme';

type Bar = { label: string; value: number };
type Props = { bars: Bar[]; goal: number; width: number; height?: number; showEveryNthLabel?: number };

/** Simple bar chart with a dashed goal line. Bars that hit the goal turn green. */
export function BarChart({ bars, goal, width, height = 160, showEveryNthLabel = 1 }: Props) {
  const max = Math.max(goal * 1.15, ...bars.map((b) => b.value), 1);
  const gap = bars.length > 14 ? 3 : 10;
  const barW = Math.max(3, (width - gap * (bars.length - 1)) / bars.length);
  const goalY = height - (goal / max) * height;

  return (
    <View>
      <Svg width={width} height={height}>
        {bars.map((b, i) => {
          const h = Math.max(b.value > 0 ? 4 : 0, (b.value / max) * height);
          return (
            <Rect
              key={i}
              x={i * (barW + gap)}
              y={height - h}
              width={barW}
              height={h}
              rx={Math.min(6, barW / 2)}
              fill={b.value >= goal ? colors.success : colors.primary}
              opacity={b.value >= goal ? 1 : 0.85}
            />
          );
        })}
        <Line x1={0} x2={width} y1={goalY} y2={goalY} stroke={colors.muted} strokeDasharray="5 5" strokeWidth={1} />
      </Svg>
      <View style={[styles.labels, { width }]}>
        {bars.map((b, i) => (
          <Text key={i} style={[styles.label, { width: barW + (i === bars.length - 1 ? 0 : gap) }]} numberOfLines={1}>
            {i % showEveryNthLabel === 0 ? b.label : ''}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', marginTop: 6 },
  label: { fontSize: 11, color: colors.muted },
});
