import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FastImage from '@d11/react-native-fast-image';
import useTheme from '../hooks/useTheme';
import BrandLogo from './BrandLogo';

// Deals cached before `hasOwnImage` existed only carry `image`; the category stock photos all come from Unsplash.
export const dealHasOwnImage = (deal) =>
  Boolean(deal?.image) && (deal.hasOwnImage ?? !/images\.unsplash\.com/.test(deal.image));

/** Full-bleed cover for a deal: the offer's own image when it has one,
 * otherwise a branded panel — never an unrelated stock photo. `topInset`
 * keeps the fallback's logo clear of the status bar it sits under. */
const DealHero = ({ deal, brand, height, topInset = 0, onImageError }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [failed, setFailed] = useState(false);
  const showImage = dealHasOwnImage(deal) && !failed;
  const name = brand?.name ?? 'this store';

  return (
    <View style={[styles.hero, { height }]}>
      {showImage ? (
        <FastImage
          source={{ uri: deal.image, priority: FastImage.priority.high }}
          style={styles.image}
          resizeMode={FastImage.resizeMode.cover}
          onError={() => {
            setFailed(true);
            onImageError?.();
          }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Promotional image from ${name}`}
          testID="deal-hero-image"
        />
      ) : (
        <View style={[styles.fallback, { paddingTop: topInset }]} testID="deal-hero-fallback">
          <BrandLogo
            initials={brand?.initials ?? '?'}
            logoUrl={brand?.logoUrl}
            website={brand?.website}
            logoScale={brand?.logoScale}
            logoOffsetX={brand?.logoOffsetX}
            logoOffsetY={brand?.logoOffsetY}
            size={88}
            tone="filled"
            elevated
          />
          <Text style={styles.fallbackLabel} numberOfLines={1}>
            {brand?.name ?? deal.category}
          </Text>
        </View>
      )}
    </View>
  );
};

export default DealHero;

const createStyles = (colors) =>
  StyleSheet.create({
    hero: {
      width: '100%',
      overflow: 'hidden',
      backgroundColor: colors.backgroundElement,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    fallback: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      backgroundColor: colors.primarySoft,
    },
    fallbackLabel: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.primary,
      maxWidth: '80%',
    },
  });
