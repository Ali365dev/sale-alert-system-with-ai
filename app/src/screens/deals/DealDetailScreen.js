import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Screen from '../../components/Screen';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';
import useTheme from '../../hooks/useTheme';
import useDataStore from '../../state/dataStore';
import useFavoritesStore from '../../state/favoritesStore';
import { channelTag, formatDiscountDisplay, formatExpiryShort, mapApiOfferToDeal, slugify } from '../../utils/dealAdapters';
import { toggleFavoriteDeal } from '../../utils/authGate';
import { getOffer } from '../../services/dealsService';
import BrandLogo from '../../components/BrandLogo';
import CouponCodeBlock from '../../components/CouponCodeBlock';
import DealHero, { dealHasOwnImage } from '../../components/DealHero';
import EmptyState from '../../components/EmptyState';
import FavoriteButton from '../../components/FavoriteButton';
import PrimaryButton from '../../components/PrimaryButton';
import TopAppBar from '../../components/TopAppBar';

const DAY_MS = 24 * 60 * 60 * 1000;
// Visible cover below the status bar, matching the bank offer detail cover.
const COVER_H = 220;
const CARD_OVERLAP = 24;

const termsToBullets = (terms) =>
  String(terms || '')
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 5);

const expiryInfo = (expiresAt) => {
  if (!expiresAt) return { label: 'Ongoing', urgent: false };
  const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / DAY_MS);
  if (days < 0) return { label: 'Expired', urgent: true };
  if (days === 0) return { label: 'Today', urgent: true };
  if (days === 1) return { label: 'Tomorrow', urgent: true };
  if (days <= 7) return { label: `${days} days left`, urgent: false };
  return { label: formatExpiryShort(expiresAt), urgent: false };
};

const Stat = ({ label, value, valueStyle, styles, last }) => (
  <View style={[styles.stat, !last && styles.statDivider]}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={[styles.statValue, valueStyle]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
      {value}
    </Text>
  </View>
);

const DealDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const id = route.params?.id;
  const deals = useDataStore((state) => state.deals);
  const brandsById = useDataStore((state) => state.brandsById);
  const favorite = useFavoritesStore((state) => state.favoriteIds.includes(id));
  const [imageFailed, setImageFailed] = useState(false);
  const [coverHidden, setCoverHidden] = useState(false);

  const storeDeal = useMemo(() => deals.find((d) => d.id === id), [deals, id]);
  const [fetchedDeal, setFetchedDeal] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [fetchFailed, setFetchFailed] = useState(false);

  // When the deal isn't in the local catalog (e.g. notification for a new
  // offer not yet synced), fetch it individually from the API.
  useEffect(() => {
    if (storeDeal || !id) return;
    setFetching(true);
    setFetchFailed(false);
    getOffer(id)
      .then((raw) => {
        if (!raw || raw.error) { setFetchFailed(true); return; }
        setFetchedDeal(mapApiOfferToDeal(raw, slugify(raw.brand)));
      })
      .catch(() => setFetchFailed(true))
      .finally(() => setFetching(false));
  }, [id, storeDeal]);

  const deal = storeDeal ?? fetchedDeal;
  const brand = deal ? (brandsById[deal.brandId] ?? null) : undefined;

  if (fetching) {
    return (
      <Screen style={styles.container}>
        <TopAppBar showBack title="Coupon Details" hideProfile hideBorder />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (!deal || fetchFailed) {
    return (
      <Screen style={styles.container}>
        <TopAppBar showBack title="Coupon Details" hideProfile hideBorder />
        <EmptyState
          icon="alert-circle-outline"
          title="Coupon not found"
          body="This offer may have expired or been removed."
          ctaLabel="Go Back"
          onPressCta={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  const linkUrl = deal.website ?? brand?.website ?? null;
  const tag = channelTag(deal);
  const expiry = expiryInfo(deal.expiresAt);
  const highlights = deal.highlights?.length > 0 ? deal.highlights : null;
  const bullets = highlights ?? termsToBullets(deal.terms);
  const brandName = brand?.name ?? 'Featured store';
  const showAbout = deal.description && deal.description !== deal.title;
  const darkCover = dealHasOwnImage(deal) && !imageFailed;
  const lightHeader = darkCover && !coverHidden;
  const iconColor = coverHidden ? colors.text : '#fff';

  // Once the cover scrolls away, the floating buttons would sit over content,
  // so the header turns into a solid bar. Only re-render when crossing the line.
  const onScroll = (event) => {
    const hidden = event.nativeEvent.contentOffset.y > COVER_H - 56;
    if (hidden !== coverHidden) setCoverHidden(hidden);
  };

  const onShare = () =>
    Share.share({ message: [`${deal.title} at ${brandName}`, linkUrl].filter(Boolean).join('\n') }).catch(() => {});

  return (
    <View style={styles.container}>
      {isFocused ? <StatusBar barStyle={lightHeader ? 'light-content' : 'dark-content'} /> : null}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}>
        <DealHero
          deal={deal}
          brand={brand}
          height={insets.top + COVER_H}
          topInset={insets.top}
          onImageError={() => setImageFailed(true)}
        />

        <View style={styles.card}>
          <Pressable
            style={({ pressed }) => [styles.brandRow, pressed && styles.pressed]}
            disabled={!brand?.id}
            onPress={() => navigation.navigate('BrandDetailScreen', { id: brand.id })}
            accessibilityRole="button"
            accessibilityLabel={`View ${brandName} brand details`}>
            <BrandLogo
              initials={brand?.initials ?? '?'}
              logoUrl={brand?.logoUrl}
              website={brand?.website}
              logoScale={brand?.logoScale}
              logoOffsetX={brand?.logoOffsetX}
              logoOffsetY={brand?.logoOffsetY}
              size={56}
              tone="filled"
            />
            <View style={styles.brandText}>
              <Text style={styles.brandName} numberOfLines={1}>
                {brandName}
              </Text>
              <Text style={styles.brandMeta} numberOfLines={1}>
                {[deal.category, brand?.id ? 'See all deals' : null].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {brand?.id ? <Icon name="chevron-forward" size={18} color={colors.textSecondary} /> : null}
          </Pressable>

          <Text style={styles.title}>{deal.title}</Text>

          <View style={styles.stats}>
            <Stat label="Save" value={formatDiscountDisplay(deal) || 'Deal'} valueStyle={styles.statSale} styles={styles} />
            <Stat
              label="Valid"
              value={expiry.label}
              valueStyle={expiry.urgent ? styles.statUrgent : null}
              styles={styles}
            />
            <Stat label="Shop" value={tag === 'ONLINE' ? 'Online' : 'In store'} styles={styles} last />
          </View>
        </View>

        <View style={styles.body}>
          {deal.promoCode ? (
            <CouponCodeBlock code={deal.promoCode} />
          ) : (
            <View style={styles.noCode}>
              <Icon name="flash-outline" size={18} color={colors.success} />
              <Text style={styles.noCodeText}>No code needed. The discount applies automatically.</Text>
            </View>
          )}

          {showAbout ? (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>About this offer</Text>
              <Text style={styles.about}>{deal.description}</Text>
            </View>
          ) : null}

          {bullets.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>{highlights ? 'Highlights' : 'Terms and conditions'}</Text>
              <View style={styles.bulletList}>
                {bullets.map((item, index) => (
                  <View key={`${index}-${item.slice(0, 12)}`} style={styles.bulletRow}>
                    <Icon name="checkmark-circle-outline" size={18} color={colors.primary} style={styles.bulletIcon} />
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.headerOverlay,
          { paddingTop: insets.top + 4, height: insets.top + 56 },
          coverHidden && styles.headerSolid,
        ]}
        pointerEvents="box-none">
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.headerBtn, coverHidden && styles.headerBtnPlain]}
          accessibilityRole="button"
          accessibilityLabel="Back">
          <Icon name="chevron-back" size={22} color={iconColor} />
        </Pressable>
        {coverHidden ? (
          <Text style={styles.headerTitle} numberOfLines={1}>
            {brandName}
          </Text>
        ) : null}
        <View style={styles.headerRight}>
          <Pressable
            onPress={onShare}
            style={[styles.headerBtn, coverHidden && styles.headerBtnPlain]}
            accessibilityRole="button"
            accessibilityLabel="Share offer">
            <Icon name="share-outline" size={20} color={iconColor} />
          </Pressable>
          <View style={[styles.headerBtn, coverHidden && styles.headerBtnPlain]}>
            <FavoriteButton
              active={favorite}
              onPress={() => toggleFavoriteDeal(deal.id)}
              tint={favorite ? colors.primary : iconColor}
              hitSlop={12}
            />
          </View>
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.three }]}>
        <PrimaryButton
          label={linkUrl ? `Shop at ${brandName}` : 'Store link unavailable'}
          pill
          disabled={!linkUrl}
          onPress={() => linkUrl && Linking.openURL(linkUrl)}
        />
      </View>
    </View>
  );
};

export default DealDetailScreen;

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scroll: {
      paddingBottom: SPACING.four,
    },
    headerOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8,
      paddingHorizontal: 12,
    },
    headerSolid: {
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      flex: 1,
      marginTop: 10,
      textAlign: 'center',
      fontSize: 17,
      lineHeight: 24,
      fontWeight: '700',
      color: colors.text,
    },
    headerBtnPlain: {
      backgroundColor: 'transparent',
    },
    headerRight: {
      flexDirection: 'row',
      gap: 8,
    },
    // Dark glass circles stay legible over any promo artwork, light or dark.
    headerBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(0,0,0,0.38)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    card: {
      marginHorizontal: SPACING.three,
      marginTop: -CARD_OVERLAP,
      padding: SPACING.three,
      paddingBottom: 0,
      gap: SPACING.three,
      borderRadius: 20,
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 56,
    },
    pressed: {
      opacity: 0.7,
    },
    brandText: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    brandName: {
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '800',
      color: colors.text,
    },
    brandMeta: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.textSecondary,
    },
    title: {
      ...TYPOGRAPHY.subtitle,
      fontSize: 20,
      lineHeight: 26,
      color: colors.text,
    },
    stats: {
      flexDirection: 'row',
      marginHorizontal: -SPACING.three,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    stat: {
      flex: 1,
      alignItems: 'center',
      gap: 4,
      paddingVertical: 12,
      paddingHorizontal: 8,
    },
    statDivider: {
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: colors.border,
    },
    statLabel: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    statValue: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '800',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    statSale: {
      color: colors.sale,
    },
    statUrgent: {
      color: colors.primary,
    },
    body: {
      paddingHorizontal: SPACING.three,
      paddingTop: SPACING.four,
      gap: SPACING.four,
    },
    noCode: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: SPACING.three,
      borderRadius: 16,
      backgroundColor: colors.successBg,
    },
    noCodeText: {
      ...TYPOGRAPHY.small,
      flex: 1,
      fontWeight: '600',
      color: colors.text,
    },
    section: {
      gap: 12,
    },
    sectionHeading: {
      ...TYPOGRAPHY.subtitle,
      color: colors.text,
    },
    about: {
      ...TYPOGRAPHY.default,
      fontWeight: '400',
      color: colors.textSecondary,
    },
    bulletList: {
      gap: 12,
    },
    bulletRow: {
      flexDirection: 'row',
      gap: 12,
    },
    bulletIcon: {
      marginTop: 3,
    },
    bulletText: {
      ...TYPOGRAPHY.default,
      fontWeight: '400',
      color: colors.text,
      flex: 1,
    },
    footer: {
      paddingHorizontal: SPACING.three,
      paddingTop: SPACING.three,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
  });
