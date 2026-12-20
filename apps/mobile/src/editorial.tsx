import { Link } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { BadgeCode, Destination } from './catalog';
import { DestinationCard, EventCard, VisualCover } from './components';
import { badgeTierStyles, colors, fonts, radius, shadows } from './theme/tokens';

export { DestinationCard, EventCard };

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <View style={styles.brand} accessibilityLabel="NusaJejak">
      <Image source={require('../assets/brand-mark.png')} style={styles.mark} accessible={false} />
      <Text style={[styles.wordmark, light && { color: '#FFFFFF' }]}>
        Nusa<Text style={[styles.wordmarkAccent, light && { color: colors.orangeLight }]}>Jejak</Text>
      </Text>
    </View>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export type TagTone = 'soft' | 'mist' | 'navy' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'plus';

export function badgeTagTone(code: BadgeCode): TagTone {
  switch (code) {
    case 'PLATINUM': return 'platinum';
    case 'GOLD': return 'gold';
    case 'SILVER': return 'silver';
    default: return 'bronze';
  }
}

export function Tag({ label, tone = 'soft' }: { label: string; tone?: TagTone }) {
  const map: Record<TagTone, { bg: string; border: string; text: string }> = {
    soft: { bg: colors.orangeSoft, border: colors.orangeBorder, text: colors.orangeDark },
    mist: { bg: colors.surfaceMuted, border: colors.border, text: '#1E293B' },
    navy: { bg: colors.surfaceMuted, border: colors.borderStrong, text: colors.navy },
    bronze: badgeTierStyles.BRONZE,
    silver: badgeTierStyles.SILVER,
    gold: badgeTierStyles.GOLD,
    platinum: badgeTierStyles.PLATINUM,
    plus: { bg: colors.orangeSoft, border: colors.orangeBorder, text: colors.orangeDark },
  };
  const style = map[tone];
  return (
    <View style={[styles.tag, { backgroundColor: style.bg, borderColor: style.border }]}>
      <Text style={[styles.tagText, { color: style.text }]}>{label}</Text>
    </View>
  );
}

export function TimelineStep({ step, title, subtitle, last = false, active = false, color = colors.teal, children }: PropsWithChildren<{
  step: string;
  title: string;
  subtitle?: string;
  last?: boolean;
  active?: boolean;
  color?: string;
}>) {
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineRail}>
        <View style={[styles.stepBadge, { borderColor: color }, active && { backgroundColor: color }]}>
          <Text style={[styles.stepBadgeText, { color: active ? '#FFFFFF' : color }]}>{step}</Text>
        </View>
        {!last ? <View style={styles.timelineLine} /> : null}
      </View>
      <View style={[styles.timelineContent, last && styles.timelineContentLast]}>
        <View style={[styles.timelineCard, { borderLeftWidth: 3, borderLeftColor: color }]}>
          {subtitle ? <Text style={[styles.eyebrow, { color }]}>{subtitle}</Text> : null}
          <Text accessibilityRole="header" style={styles.timelineTitle}>{title}</Text>
          <View style={styles.timelineBody}>{children}</View>
        </View>
      </View>
    </View>
  );
}

export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export function DestinationCover({ destination, showCredit = false }: { destination: Destination; showCredit?: boolean }) {
  const credit = destination.coverCredit && `${destination.coverCredit} · ukuran tampilan disesuaikan`;
  return (
    <View>
      <View style={styles.coverWrap}>
        <VisualCover destination={destination} height={210} topLeftBadge={destination.province} />
      </View>
      {showCredit && credit ? (destination.coverSourceUrl?.startsWith('https://')
        ? <Link href={destination.coverSourceUrl} style={styles.creditLink}>{credit}</Link>
        : <Text style={styles.credit}>{credit}</Text>) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 34, height: 34 },
  wordmark: { fontSize: 20, color: colors.navy, fontFamily: fonts.heading, letterSpacing: -0.5 },
  wordmarkAccent: { color: colors.orange },
  eyebrow: { color: colors.orangeDark, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, fontSize: 11 },
  tag: {
    alignSelf: 'flex-start', borderRadius: radius.pill, borderWidth: 1,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  tagText: { fontSize: 11, fontWeight: '700' },
  coverWrap: { borderRadius: radius.card, overflow: 'hidden' },
  credit: { paddingVertical: 6, color: colors.textMuted, fontSize: 11, lineHeight: 16 },
  creditLink: { paddingVertical: 6, color: colors.orangeDark, fontSize: 11, fontWeight: '700' },
  timelineRow: { flexDirection: 'row', alignItems: 'stretch', gap: 12 },
  timelineRail: { width: 30, alignItems: 'center' },
  stepBadge: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', marginTop: 2, ...shadows.card,
  },
  stepBadgeText: { fontFamily: fonts.heading, fontSize: 12 },
  timelineLine: { flex: 1, width: 2, backgroundColor: colors.borderStrong, marginVertical: 4 },
  timelineContent: { flex: 1, paddingBottom: 14 },
  timelineContentLast: { paddingBottom: 4 },
  timelineCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 15, gap: 8, ...shadows.card,
  },
  timelineTitle: { fontSize: 16, lineHeight: 22, fontFamily: fonts.heading, color: colors.textPrimary },
  timelineBody: { gap: 10 },
  detailRow: { gap: 2, paddingTop: 7, borderTopWidth: 1, borderColor: colors.border },
  detailLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  detailValue: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, fontFamily: fonts.body },
});
