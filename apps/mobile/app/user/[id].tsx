import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiService } from '../../src/ApiService';
import type { PublicUserProfile } from '../../src/catalog';
import { BadgeTierPill, GradientHeader, PlusPill, StateView, TierEmblem } from '../../src/components';
import { avatarColorFor, initialsFor } from '../../src/constants/visualAssets';
import { colors, fonts, radius, shadows } from '../../src/theme/tokens';
import { useResource } from '../../src/ui';

export default function PublicParticipantProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const load = useCallback((signal: AbortSignal) => ApiService.userProfile(id, signal), [id]);
  const { data, error, retry } = useResource<PublicUserProfile>(load, true);
  const av = avatarColorFor(data?.userId ?? id);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <GradientHeader curved style={{ paddingTop: Math.max(16, insets.top + 8), paddingHorizontal: 16, paddingBottom: 56 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={() => router.canGoBack() ? router.back() : router.dismissTo('/')}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerLabel}>Profil Kepercayaan Peserta</Text>
        </GradientHeader>

        <View style={styles.body}>
          {!data || error ? (
            <StateView
              mode={error ? 'error' : 'loading'}
              title={error ? 'Profil tidak dapat dimuat' : 'Memuat profil peserta…'}
              message={error || undefined}
              onRetry={retry}
            />
          ) : (
            <>
              {/* Floating Identity Card */}
              <View style={styles.identityCard}>
                <View style={styles.avatarWrap}>
                  <View style={[styles.avatarLg, { backgroundColor: av.bg }]}>
                    <Text style={[styles.avatarLgText, { color: av.text }]}>{initialsFor(data.fullName)}</Text>
                  </View>
                  <View style={styles.emblemOverlay}>
                    <TierEmblem code={data.badge.code} size={34} />
                  </View>
                </View>
                <Text style={styles.name}>{data.fullName}</Text>
                <View style={styles.tagRow}>
                  <BadgeTierPill badge={data.badge} showLevel />
                  {data.subscriptionTier === 'PLUS' ? <PlusPill label="Trip Pass" /> : null}
                </View>
                <Text style={styles.bio}>{data.bio || 'Peserta komunitas pertukaran budaya NusaJejak.'}</Text>
              </View>

              {/* 3-Column Trust Stat Card */}
              <View style={styles.statCard}>
                <View style={styles.statCol}>
                  <View style={styles.statIconRow}>
                    <Ionicons name="star" size={16} color={colors.star} />
                    <Text style={styles.statValue}>{data.ratingCount > 0 ? data.avgRating.toFixed(1) : '—'}</Text>
                  </View>
                  <Text style={styles.statLabel}>Rating ({data.ratingCount})</Text>
                </View>
                <View style={[styles.statCol, styles.statBorder]}>
                  <Text style={styles.statValue}>{data.completedEventsCount}</Text>
                  <Text style={styles.statLabel}>Sesi Selesai</Text>
                </View>
                <View style={[styles.statCol, styles.statBorder]}>
                  <Text style={styles.statValue}>{data.provincesVisitedCount}</Text>
                  <Text style={styles.statLabel}>Provinsi</Text>
                </View>
              </View>

              {/* Benefit Badge Card */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Status Reputasi Budaya</Text>
                <Text style={styles.cardBody}>{data.badge.benefit}</Text>
                {data.visitedProvinces.length ? (
                  <View style={styles.tagRow}>
                    {data.visitedProvinces.map(prov => (
                      <View key={prov} style={styles.provChip}>
                        <Ionicons name="location-outline" size={12} color={colors.teal} />
                        <Text style={styles.provText}>{prov}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>

              {/* Ulasan Rekan Peserta */}
              <View style={{ gap: 10 }}>
                <Text style={styles.sectionTitle}>Ulasan Rekan Peserta</Text>
                {data.recentRatings.length === 0 ? (
                  <StateView mode="empty" icon="chatbubbles-outline" title="Belum ada ulasan" message="Ulasan akan tampil setelah sesi selesai dan dinilai sesama peserta." />
                ) : (
                  data.recentRatings.map(review => (
                    <View key={review.id} style={styles.reviewCard}>
                      <View style={styles.reviewHead}>
                        <Text style={styles.reviewerName}>{review.raterName}</Text>
                        <View style={styles.reviewScore}>
                          <Ionicons name="star" size={13} color={colors.star} />
                          <Text style={styles.reviewScoreText}>{review.score}/5</Text>
                        </View>
                      </View>
                      <Text style={styles.reviewEvent}>{review.eventTitle}</Text>
                      <Text style={styles.reviewBody}>{review.comment || 'Memberi penilaian positif untuk sesi ini.'}</Text>
                    </View>
                  ))
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  headerLabel: { color: '#FFFFFF', fontSize: 18, fontFamily: fonts.heading, textAlign: 'center' },
  body: { paddingHorizontal: 16, marginTop: -40, gap: 14 },
  identityCard: {
    backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border,
    padding: 18, alignItems: 'center', gap: 8, ...shadows.floating,
  },
  avatarWrap: { position: 'relative', marginTop: -46 },
  avatarLg: {
    width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center', ...shadows.card,
  },
  emblemOverlay: { position: 'absolute', bottom: -4, right: -8 },
  avatarLgText: { fontSize: 26, fontFamily: fonts.heading },
  name: { fontSize: 21, fontFamily: fonts.heading, color: colors.textPrimary, textAlign: 'center' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  bio: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginTop: 2 },
  statCard: {
    flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.border, paddingVertical: 14, ...shadows.card,
  },
  statCol: { flex: 1, alignItems: 'center', gap: 2 },
  statBorder: { borderLeftWidth: 1, borderColor: colors.border },
  statIconRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statValue: { fontSize: 18, fontFamily: fonts.heading, color: colors.textPrimary },
  statLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 10, ...shadows.card,
  },
  cardTitle: { fontSize: 15, fontFamily: fonts.heading, color: colors.textPrimary },
  cardBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  provChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.tealSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4,
  },
  provText: { color: colors.teal, fontSize: 11, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontFamily: fonts.heading, color: colors.textPrimary },
  reviewCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 14, gap: 4, ...shadows.card,
  },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewerName: { fontSize: 14, fontFamily: fonts.heading, color: colors.textPrimary },
  reviewScore: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FEF3C7', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  reviewScoreText: { fontSize: 11, fontWeight: '800', color: '#B45309' },
  reviewEvent: { fontSize: 11, fontWeight: '700', color: colors.teal },
  reviewBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19, marginTop: 2 },
});
