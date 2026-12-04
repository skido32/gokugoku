import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { FeedButton } from '@/components/FeedButton';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AllFaces } from '../AllFaces';
import { ChildCard } from '../ChildCard';
import type { ChildView, Layout } from '../hooks';

export type FeedButtonsProps = {
  layout: Layout;
  childViews: ChildView[];
  allButton: { label: string; cooling: boolean } | null;
  onFeed: (childId: string) => void;
  onFeedAll: () => void;
};

export const FeedButtonsPresenter: FC<FeedButtonsProps> = ({ layout, childViews, allButton, onFeed, onFeedAll }) => {
  const { colors, childColors } = useTheme();

  // 1〜2人は「あおに授乳」(名前を大きく)。3〜4人は行の右の「授乳」
  const feedButton = (child: ChildView, height: number, named: boolean) => (
    <FeedButton
      key={child.id}
      label={named ? child.name : '授乳'}
      suffix={named ? 'に授乳' : undefined}
      stacked={named}
      accessibilityLabel={`${child.name}に授乳を記録`}
      fill={childColors[child.color].fill}
      onFill={childColors[child.color].onFill}
      height={height}
      cooling={child.cooling}
      onPress={() => onFeed(child.id)}
    />
  );

  return (
    <>
      {layout === 'one' && feedButton(childViews[0], sizes.feedButton.one, true)}
      {layout === 'two' && <View style={styles.pair}>{childViews.map((child) => feedButton(child, sizes.feedButton.two, true))}</View>}
      {layout === 'many' &&
        childViews.map((child) => (
          <View key={child.id} style={styles.manyRow}>
            <ChildCard child={child} size="compact" />
            <View style={styles.manyButton}>{feedButton(child, sizes.feedButton.many, false)}</View>
          </View>
        ))}
      {allButton && (
        <FeedButton
          label={allButton.label}
          accessibilityLabel={`${allButton.label}を記録`}
          fill={colors.accent}
          onFill={colors.onAccent}
          height={sizes.allButton}
          icon={<AllFaces childColors={childViews.map((child) => child.color)} ring={colors.accent} />}
          cooling={allButton.cooling}
          onPress={onFeedAll}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  manyRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  manyButton: { width: 112, flexDirection: 'row' },
});
