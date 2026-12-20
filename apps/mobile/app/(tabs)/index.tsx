import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiService } from '../../src/ApiService';
import type { Destination, Event, UserProfile } from '../../src/catalog';
import { BadgeTierPill, DestinationCard, EventCard, GradientHeader, PlusPill, StateView } from '../../src/components';
import { Brand } from '../../src/editorial';
import { useSession } from '../../src/session';
import { colors, fonts, gradients, radius, shadows } from '../../src/theme/tokens';
import { useResource } from '../../src/ui';

export default function Home() {
  const router = useRouter();
  const { session } = useSession();
  const token = session?.token;

  useFocusEffect(useCallback(() => {
    StatusBar.setBarStyle('light-content');
  }, []));

  const destinations = useResource<{ items: Destination[] }>(ApiService.destinations, true);
  const events = useResource<{ items: Event[] }>(ApiService.events, true);
  const loadProfile = useCallback((signal: AbortSignal) => token ? ApiService.profile(token, signal) : Promise.resolve(null), [token]);
  const profile = useResource<UserProfile | null>(loadProfile, true);

  const items = destinations.data?.items ?? [];
  const featured = items.filter(item => item.coverAsset || item.coverImageUrl);
  const isPlusUser = profile.data?.subscriptionTier === 'PLUS';
  const greetingName = profile.data?.fullName?.split(' ')[0] || session?.fullName?.split(' ')[0] || 'Sahabat';

  const quickMenus = [
    { label: 'Destinasi', icon: 'compass-outline' as const, onPress: () => router.navigate('/explore') },
    { label: 'Lokakarya', icon: 'calendar-outline' as const, onPress: () => router.navigate('/events') },
    { label: 'Rangkai\nJejak', icon: 'git-network-outline' as const, onPress: () => router.push('/journey') },
    { label: 'Paspor\nBudaya', icon: 'ribbon-outline' as const, onPress: () => router.navigate('/profile') },
    { label: 'Trip Pass', icon: 'sparkles-outline' as const, onPress: () => router.navigate('/profile') },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safeTop}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <GradientHeader curved colorsList={gradients.heroNavy} style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: 42 }}>
          <View style={styles.headerTop}>
            <Brand light />
          </View>
          <Text style={styles.greeting}>Halo, {greetingName}!</Text>
          <Text style={styles.greetingSub}>Menapak jejak budaya di sudut-sudut Nusantara.</Text>
          {profile.data?.badge ? (
            <View style={{ marginTop: 10, flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <BadgeTierPill badge={profile.data.badge} showLevel />
              {isPlusUser ? <PlusPill label="Trip Pass" /> : null}
            </View>
          ) : null}
        </GradientHeader>

        {/* Floating Search Bar */}
        <View style={styles.floatingSearchWrap}>
          <Pressable
            accessibilityRole="search"
            onPress={() => router.navigate({ pathname: '/explore', params: { category: '', province: '', saved: '' } })}
            style={({ pressed }) => [styles.searchBar, pressed && { opacity: 0.9 }]}
          >
            <Ionicons name="search" size={19} color={colors.iconGray} />
            <Text style={styles.searchPlaceholder}>Mau jelajahi budaya mana hari ini?</Text>
            <Ionicons name="options-outline" size={18} color={colors.iconGray} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {/* Clean Single-Gray Icon Quick-Menu Grid */}
          <View style={styles.quickCard}>
            {quickMenus.map(item => (
              <Pressable key={item.label} accessibilityRole="button" onPress={item.onPress}
                style={({ pressed }) => [styles.quickItem, pressed && { opacity: 0.65 }]}>
                <View style={styles.quickIcon}>
                  <Ionicons name={item.icon} size={25} color={colors.iconGray} />
                </View>
                <Text style={styles.quickLabel} numberOfLines={2}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* Promo Banner Trip Pass (Solid Deep Petrol Navy) */}
          <Pressable onPress={() => router.navigate('/profile')} style={({ pressed }) => pressed && { opacity: 0.92 }}>
            <View style={[styles.promoBanner, { backgroundColor: colors.navy }]}>
              <View style={styles.promoLeft}>
                <View style={styles.promoBadge}>
                  <Ionicons name="sparkles-outline" size={12} color={colors.orangeLight} />
                  <Text style={styles.promoBadgeText}>NUSAJEJAK TRIP PASS</Text>
                </View>
                <Text style={styles.promoTitle}>Mulai Rp15.000 / 30 Hari · Rp49.000 / Tahun</Text>
                <Text style={styles.promoSub}>Sekali bayar saat liburan, tanpa perpanjangan otomatis.</Text>
              </View>
              <View style={styles.promoBtn}>
                <Text style={styles.promoBtnText}>{isPlusUser ? 'Aktif' : 'Lihat Paket'}</Text>
              </View>
            </View>
          </Pressable>

          {/* Horizontal Carousel Destinasi Budaya */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Destinasi Budaya Tersembunyi</Text>
              <Pressable onPress={() => router.navigate('/explore')}>
                <Text style={styles.seeAll}>Lihat semua →</Text>
              </Pressable>
            </View>
            {!destinations.data || destinations.error ? (
              <StateView
                mode={destinations.error ? 'error' : 'loading'}
                title={destinations.error ? 'Destinasi belum dapat dimuat' : 'Memuat destinasi…'}
                message={destinations.error || undefined}
                onRetry={destinations.retry}
              />
            ) : items.length === 0 ? (
              <StateView mode="empty" title="Belum ada destinasi" message="Katalog destinasi sedang diperbarui." />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
                {(featured.length ? featured : items).slice(0, 6).map(item => (
                  <DestinationCard key={item.id} destination={item} variant="carousel" />
                ))}
              </ScrollView>
            )}
          </View>

          {/* Kegiatan Komunitas Terdekat */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Kegiatan Komunitas Terdekat</Text>
              <Pressable onPress={() => router.navigate('/events')}>
                <Text style={styles.seeAll}>Lihat semua →</Text>
              </Pressable>
            </View>
            {!events.data || events.error ? (
              <StateView
                mode={events.error ? 'error' : 'loading'}
                title={events.error ? 'Kegiatan belum dapat dimuat' : 'Memuat kegiatan…'}
                message={events.error || undefined}
                onRetry={events.retry}
              />
            ) : events.data.items.length === 0 ? (
              <StateView mode="empty" title="Belum ada kegiatan mendatang" message="Nantikan jadwal lokakarya komunitas berikutnya." />
            ) : (
              <View style={{ gap: 12 }}>
                {events.data.items.slice(0, 3).map(item => (
                  <EventCard key={item.id} event={item} isPlusUser={isPlusUser} />
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeTop: { flex: 1, backgroundColor: colors.navy },
  scroll: { flex: 1, backgroundColor: colors.canvas },
  screen: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { paddingBottom: 32 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  statusChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 5,
  },
  statusChipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  greeting: { color: '#FFFFFF', fontSize: 25, lineHeight: 31, fontFamily: fonts.heading, letterSpacing: -0.4 },
  greetingSub: { color: 'rgba(255,255,255,0.88)', fontSize: 13, lineHeight: 19, fontFamily: fonts.body, marginTop: 2 },
  floatingSearchWrap: { paddingHorizontal: 16, marginTop: -24, zIndex: 10 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 11,
    borderWidth: 1, borderColor: colors.border, ...shadows.floating,
  },
  searchIconBox: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: colors.tealSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  searchPlaceholder: { flex: 1, fontSize: 14, color: colors.textMuted, fontFamily: fonts.body },
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 18 },
  quickCard: {
    flexDirection: 'row', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    paddingVertical: 14, paddingHorizontal: 8, ...shadows.card,
  },
  quickItem: { flex: 1, alignItems: 'center', gap: 6 },
  quickIcon: { width: 32, height: 32, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 11, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', lineHeight: 14 },
  promoBanner: {
    borderRadius: radius.card, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12,
    ...shadows.card,
  },
  promoLeft: { flex: 1, gap: 4 },
  promoBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  promoBadgeText: { color: colors.orangeLight, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  promoTitle: { color: '#FFFFFF', fontSize: 16, fontFamily: fonts.heading, lineHeight: 21 },
  promoSub: { color: 'rgba(255,255,255,0.86)', fontSize: 12, lineHeight: 17, fontFamily: fonts.body },
  promoBtn: { backgroundColor: colors.orangeSoft, borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 8 },
  promoBtnText: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  section: { gap: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontSize: 18, fontFamily: fonts.heading, color: colors.textPrimary, letterSpacing: -0.2 },
  seeAll: { fontSize: 12, fontWeight: '800', color: colors.orangeDark },
  carousel: { gap: 12, paddingRight: 8, paddingBottom: 4 },
});
