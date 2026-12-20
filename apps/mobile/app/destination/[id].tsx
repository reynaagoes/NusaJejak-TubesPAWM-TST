import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationCoordinates, destinationLocation, destinationMapQuery, type DestinationDetail } from '../../src/catalog';
import { EventCard, StateView } from '../../src/components';
import { resolveDestinationCover, resolveFallbackVisual } from '../../src/constants/visualAssets';
import { Tag } from '../../src/editorial';
import { colors, fonts, iconThemes, radius, shadows } from '../../src/theme/tokens';
import { Action, Feedback, useResource } from '../../src/ui';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const load = useCallback((signal: AbortSignal) => ApiService.destination(id, signal), [id]);
  const { data, error, retry } = useResource<DestinationDetail>(load);
  const { ids, status, toggle } = useBookmarks();
  const [actionError, setActionError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const saved = data ? ids.includes(data.id) : false;
  const cover = data ? resolveDestinationCover(data) : undefined;
  const fallback = resolveFallbackVisual(data?.category || data?.name);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Full-Bleed Hero Cover */}
        <View style={styles.heroWrap}>
          {cover && !imgFailed ? (
            <Image source={cover} style={styles.heroImage} resizeMode="cover" onError={() => setImgFailed(true)} />
          ) : (
            <LinearGradient colors={fallback.colors} style={[styles.heroImage, styles.fallbackHero]}>
              <Ionicons name={fallback.icon} size={52} color="rgba(255,255,255,0.85)" />
            </LinearGradient>
          )}
          <LinearGradient colors={['rgba(15,23,42,0.45)', 'rgba(15,23,42,0.0)', 'rgba(15,23,42,0.5)']} style={StyleSheet.absoluteFill} />

          <View style={[styles.heroTopBar, { top: Math.max(12, insets.top + 6) }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              onPress={() => router.canGoBack() ? router.back() : router.dismissTo('/')}
              style={styles.heroIconBtn}
            >
              <Ionicons name="arrow-back" size={20} color="#0F172A" />
            </Pressable>
            {data ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={saved ? `Hapus ${data.name} dari tersimpan` : `Simpan ${data.name}`}
                disabled={status !== 'ready'}
                onPress={async () => {
                  setActionError('');
                  try { await toggle(data.id); }
                  catch { setActionError('Destinasi tidak dapat disimpan. Coba lagi.'); }
                }}
                style={styles.heroIconBtn}
              >
                <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? iconThemes.saved.color : '#0F172A'} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Rounded Top Sheet Content */}
        <View style={styles.sheet}>
          {!data || error ? (
            <StateView
              mode={error ? 'error' : 'loading'}
              title={error ? 'Gagal memuat destinasi' : 'Memuat kisah destinasi…'}
              message={error || undefined}
              onRetry={retry}
            />
          ) : (
            <>
              <View style={styles.tagRow}>
                <Tag label={data.category} tone="navy" />
                <Tag label={data.province} tone="soft" />
                {data.isSample ? <Tag label="Katalog contoh" tone="mist" /> : null}
              </View>
              <Text style={styles.title}>{data.name}</Text>
              <View style={styles.locRow}>
                <Ionicons name="location" size={16} color={colors.orange} />
                <Text style={styles.locText}>{destinationLocation(data)}</Text>
              </View>
              {data.coverCredit ? (
                data.coverSourceUrl?.startsWith('https://') ? (
                  <Link href={data.coverSourceUrl} style={styles.creditLink}>
                    Foto: {data.coverCredit}
                  </Link>
                ) : (
                  <Text style={styles.creditText}>Foto: {data.coverCredit}</Text>
                )
              ) : null}
              {actionError ? <Feedback message={actionError} /> : null}

              {/* Tentang */}
              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <Ionicons name="information-circle-outline" size={20} color={colors.iconGray} />
                  <Text style={styles.cardTitle}>Tentang Destinasi</Text>
                </View>
                <Text style={styles.bodyText}>{data.summary}</Text>
                {data.overview && data.overview !== data.summary ? (
                  <Text style={styles.bodyText}>{data.overview}</Text>
                ) : null}
              </View>

              {/* Narasi Sejarah */}
              {data.narrative ? (
                <View style={styles.card}>
                  <View style={styles.cardHead}>
                    <Ionicons name="book-outline" size={20} color={colors.iconGray} />
                    <Text style={styles.cardTitle}>{data.narrative.title}</Text>
                  </View>
                  <Text style={styles.bodyText}>{data.narrative.body}</Text>
                  {data.narrative.sourceUrl.startsWith('https://') ? (
                    <Link href={data.narrative.sourceUrl} style={styles.sourceLink}>
                      Sumber: {data.narrative.sourceLabel} →
                    </Link>
                  ) : null}
                </View>
              ) : null}

              {/* Panduan Etika Adat */}
              {data.etiquette.length ? (
                <View style={styles.etiquetteCard}>
                  <View style={styles.cardHead}>
                    <Ionicons name="shield-checkmark" size={20} color={colors.success} />
                    <Text style={styles.cardTitle}>Panduan Etika Adat</Text>
                  </View>
                  <View style={{ gap: 8 }}>
                    {data.etiquette.map((item, idx) => (
                      <View key={idx} style={styles.etiquetteRow}>
                        <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                        <Text style={styles.etiquetteText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Ringkasan Lokasi */}
              <View style={styles.card}>
                <View style={styles.cardHead}>
                  <Ionicons name="map-outline" size={20} color={colors.iconGray} />
                  <Text style={styles.cardTitle}>Lokasi & Akses Peta</Text>
                </View>
                <Text style={styles.bodyText}>{destinationLocation(data)}</Text>
                {destinationCoordinates(data) ? (
                  <Text style={styles.coordText}>Koordinat: {destinationCoordinates(data)}</Text>
                ) : null}
                <Action
                  label="Buka di Google Maps"
                  variant="light"
                  compact
                  icon="navigate-outline"
                  onPress={async () => {
                    setActionError('');
                    try {
                      await Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(destinationMapQuery(data)));
                    } catch {
                      setActionError('Peta tidak dapat dibuka.');
                    }
                  }}
                />
              </View>

              {/* Kegiatan Terkait */}
              <View style={{ gap: 10 }}>
                <Text style={styles.sectionTitle}>Kegiatan Budaya Terkait</Text>
                {data.events.length ? (
                  data.events.map(event => <EventCard key={event.id} event={event} />)
                ) : (
                  <StateView mode="empty" icon="calendar-outline" title="Belum ada kegiatan terkait" message="Nantikan jadwal lokakarya komunitas di destinasi ini." />
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      {data ? (
        <View style={[styles.stickyBar, { paddingBottom: Math.max(12, insets.bottom) }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stickyLabel}>Itinerari Terpadu</Text>
            <Text style={styles.stickyTitle} numberOfLines={1}>{data.name}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/journey/[id]', params: { id: data.id } })}
            style={({ pressed }) => [styles.stickyBtn, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.stickyBtnText}>Rangkai Jejak Sekarang →</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  heroWrap: { width: '100%', height: 280, backgroundColor: colors.navyDark, position: 'relative', overflow: 'hidden' },
  heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  fallbackHero: { alignItems: 'center', justifyContent: 'center' },
  heroTopBar: {
    position: 'absolute', left: 16, right: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  heroIconBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center', justifyContent: 'center', ...shadows.card,
  },
  sheet: {
    marginTop: -24, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    backgroundColor: colors.canvas, paddingHorizontal: 16, paddingTop: 20, gap: 14,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  title: { fontSize: 25, fontFamily: fonts.heading, color: colors.textPrimary, lineHeight: 32, letterSpacing: -0.4 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  creditLink: { fontSize: 11, color: colors.teal, fontWeight: '700' },
  creditText: { fontSize: 11, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 10, ...shadows.card,
  },
  etiquetteCard: {
    backgroundColor: colors.successSoft, borderRadius: radius.card, borderWidth: 1, borderColor: colors.successBorder,
    padding: 16, gap: 10,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { flex: 1, fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary },
  bodyText: { fontSize: 14, lineHeight: 21, color: colors.textSecondary, fontFamily: fonts.body },
  sourceLink: { fontSize: 13, fontWeight: '700', color: colors.teal },
  etiquetteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  etiquetteText: { flex: 1, fontSize: 13, lineHeight: 20, color: '#065F46', fontWeight: '600' },
  coordText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontFamily: fonts.heading, color: colors.textPrimary, marginTop: 4 },
  stickyBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border,
    paddingHorizontal: 16, paddingTop: 12, ...shadows.tabBar,
  },
  stickyLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '700' },
  stickyTitle: { fontSize: 14, fontFamily: fonts.heading, color: colors.textPrimary },
  stickyBtn: {
    backgroundColor: colors.orange, borderRadius: radius.button,
    paddingHorizontal: 16, paddingVertical: 12, ...shadows.button,
  },
  stickyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
