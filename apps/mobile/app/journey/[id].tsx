import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationLocation, type DestinationDetail } from '../../src/catalog';
import { EventCard, GradientHeader, PlusPill, StateView } from '../../src/components';
import { DestinationCover, DetailRow, Tag, TimelineStep } from '../../src/editorial';
import { journeyConfigured, type CuratedSpot, type Journey, type LearningPrompt, type Source } from '../../src/journey';
import { colors, fonts, iconThemes, radius } from '../../src/theme/tokens';
import { Action, Copy, Feedback, Page, useResource } from '../../src/ui';

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export default function JourneyDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const loadCore = useCallback((signal: AbortSignal) => ApiService.destination(id, signal), [id]);
  const loadJourney = useCallback((signal: AbortSignal) => journeyConfigured ? ApiService.journey(id, signal) : Promise.resolve(null), [id]);
  const core = useResource<DestinationDetail>(loadCore);
  const integration = useResource<Journey | null>(loadJourney);
  const saved = useBookmarks();
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const destination = core.data;
  const result = destination && integration.data?.destinationId === destination.id ? integration.data : undefined;
  const integrationError = integration.error || (integration.data && !result
    ? 'Layanan mitra mengembalikan destinasi yang berbeda. Coba lagi.' : '');
  const senandika = result?.partners.senandikaSunyi;
  const nex = result?.partners.nex;
  const nearestSpot = senandika?.data?.[0];
  const primaryPrompt = nex?.data?.prompts[0];
  const isSaved = !!destination && saved.ids.includes(destination.id);
  const hasEvents = Boolean(destination?.events.length);

  async function toggleSaved(destinationId: string) {
    setActionError('');
    setSaving(true);
    try { await saved.toggle(destinationId); }
    catch { setActionError('Jejak tidak dapat disimpan. Coba lagi.'); }
    finally { setSaving(false); }
  }

  return (
    <Page>
      {!destination || core.error ? (
        <StateView
          mode={core.error ? 'error' : 'loading'}
          title={core.error ? 'Gagal memuat destinasi' : 'Menyusun rencana perjalanan…'}
          message={core.error || undefined}
          onRetry={core.retry}
        />
      ) : (
        <>
          {/* Trip Itinerary Summary Header */}
          <GradientHeader style={styles.itineraryHero}>
            <View style={styles.tagRow}>
              <View style={styles.heroPill}>
                <Ionicons name="git-network" size={12} color="#FDE68A" />
                <Text style={styles.heroPillText}>TRIP ITINERARY</Text>
              </View>
              {nearestSpot?.distanceKm !== null && nearestSpot?.distanceKm !== undefined ? (
                <View style={styles.heroPill}>
                  <Ionicons name="navigate" size={12} color="#FFFFFF" />
                  <Text style={styles.heroPillText}>~{number.format(nearestSpot.distanceKm)} km radius</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.heroTitle}>{destination.name}</Text>
            <Text style={styles.heroSub}>{destinationLocation(destination)} · {destination.category}</Text>
            {primaryPrompt ? (
              <Text style={styles.heroHint}>
                Fokus keluarga: {primaryPrompt.label} (Tahap 1–{primaryPrompt.maxLevel})
              </Text>
            ) : null}
          </GradientHeader>

          <DestinationCover destination={destination} showCredit />

          <View style={styles.plusBanner}>
            <PlusPill label="Trip Pass" />
            <Text style={styles.plusBannerText}>
              NusaJejak Trip Pass (Rp15.000 / 30 hari): bebas biaya platform Rp3.000 & akses penuh Rangkai Jejak.
            </Text>
          </View>

          <View style={styles.actionRow}>
            <View style={{ flex: 1 }}>
              <Action label="Kisah Destinasi" variant="teal" compact icon="book-outline"
                onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })} />
            </View>
            <View style={{ flex: 1 }}>
              <Action label={isSaved ? 'Tersimpan' : 'Simpan Jejak'} variant="light" compact
                icon={isSaved ? 'heart' : 'heart-outline'}
                disabled={saved.status !== 'ready' || saving}
                onPress={() => { void toggleSaved(destination.id); }} />
            </View>
          </View>
          {actionError ? <Feedback message={actionError} /> : null}

          {!journeyConfigured ? (
            <FallbackPartnerCard
              title="Layanan mitra belum terhubung"
              message="Destinasi dan kegiatan NusaJejak tetap dapat dijelajahi seperti biasa."
              icon="link-outline"
            />
          ) : null}
          {journeyConfigured && (!result || integrationError) ? (
            <StateView
              mode={integrationError ? 'error' : 'loading'}
              title={integrationError ? 'Gagal memuat mitra Rangkai Jejak' : 'Menghubungkan Senandika Sunyi & NEX…'}
              message={integrationError || undefined}
              onRetry={integration.retry}
            />
          ) : null}

          {/* Vertical Visual Timeline Stepper */}
          <View style={styles.timelineSection}>
            <Text style={styles.sectionTitle}>Linimasa Perjalanan</Text>

            <TimelineStep step="01" active color={colors.teal} title={destination.name}
              subtitle="NusaJejak · Titik Awal" last={!senandika && !nex && !hasEvents}>
              <Copy>{destination.overview || destination.summary}</Copy>
              {destination.etiquette[0] ? <DetailRow label="Etika utama" value={destination.etiquette[0]} /> : null}
            </TimelineStep>

            {senandika ? (
              <TimelineStep step="02" color={colors.orange} title="Persinggahan Tenang Sekitar Titik Awal"
                subtitle={`Senandika Sunyi · K02`} last={!nex && !hasEvents}>
                {senandika.source === 'cached_snapshot' ? (
                  <SnapshotNotice note={senandika.fallbackNote} onRetry={integration.retry} />
                ) : null}
                {senandika.status === 'unavailable' ? (
                  <FallbackPartnerCard
                    title="Senandika Sunyi sedang tidak terjangkau"
                    message="Kurasi tempat tenang Bali sementara belum dapat dimuat. Anda dapat mencoba muat ulang atau membuka dokumentasi mitra."
                    icon="cloud-offline-outline"
                    onRetry={integration.retry}
                  />
                ) : null}
                {senandika.status === 'no_coverage' ? (
                  <FallbackPartnerCard
                    title="Cakupan wilayah khusus Bali"
                    message="Saat ini kurasi Senandika Sunyi berfokus pada destinasi slow-travel di Provinsi Bali."
                    icon="map-outline"
                  />
                ) : null}
                {senandika.status === 'empty' ? (
                  <FallbackPartnerCard
                    title="Belum ada persinggahan terdekat"
                    message="Tidak ditemukan rekomendasi Senandika Sunyi dalam jangkauan perjalanan dari destinasi ini."
                    icon="compass-outline"
                  />
                ) : null}
                {senandika.data?.map((spot, index) => (
                  <SpotSummary key={spot.slug} spot={spot} index={index} onMapError={setActionError} />
                ))}
                <SourceLink source={senandika} />
              </TimelineStep>
            ) : null}

            {nex ? (
              <TimelineStep step={senandika ? '03' : '02'} color={colors.navyAccent}
                title="Jejak Belajar Keluarga" subtitle="NEX · LangkahBelajar" last={!hasEvents}>
                {nex.source === 'cached_snapshot' ? (
                  <SnapshotNotice note={nex.fallbackNote} onRetry={integration.retry} />
                ) : null}
                {nex.status === 'unavailable' ? (
                  <FallbackPartnerCard
                    title="NEX LangkahBelajar belum aktif"
                    message="Panduan tahap belajar keluarga membutuhkan koneksi aktif atau kunci mitra X-API-Key. Rencana utama tetap dapat digunakan."
                    icon="school-outline"
                    onRetry={integration.retry}
                  />
                ) : null}
                {nex.status === 'empty' ? (
                  <FallbackPartnerCard
                    title="Belum ada tahap keterampilan cocok"
                    message="Belum ada rekomendasi aktivitas belajar yang sesuai dengan kategori destinasi ini."
                    icon="sparkles-outline"
                  />
                ) : null}
                {nex.data ? (
                  <>
                    <Tag label={nex.data.focus} tone="platinum" />
                    {nex.data.prompts.map(prompt => <PromptSummary key={prompt.code} item={prompt} />)}
                  </>
                ) : null}
                <SourceLink source={nex} />
              </TimelineStep>
            ) : null}

            {hasEvents ? (
              <TimelineStep step={senandika && nex ? '04' : senandika || nex ? '03' : '02'}
                color={colors.success} title="Kegiatan Budaya di Destinasi"
                subtitle="Pertukaran Budaya · NusaJejak" last>
                {destination.events.map(event => <EventCard key={event.id} event={event} />)}
              </TimelineStep>
            ) : null}
          </View>

          <Action label="Pilih destinasi lain" variant="link" onPress={() => router.navigate('/journey')} />
        </>
      )}
    </Page>
  );
}

function SnapshotNotice({ note, onRetry }: { note?: string; onRetry: () => void }) {
  return (
    <View style={styles.snapshotBox}>
      <View style={styles.snapshotRow}>
        <View style={styles.snapshotPill}>
          <Ionicons name="cloud-offline-outline" size={12} color={colors.orange} />
          <Text style={styles.snapshotPillText}>Data tersimpan terakhir · Mitra offline</Text>
        </View>
        <Text accessibilityRole="button" onPress={onRetry} style={styles.snapshotRetry}>
          Muat ulang live
        </Text>
      </View>
      {note ? <Text style={styles.snapshotNote}>{note}</Text> : null}
    </View>
  );
}

function FallbackPartnerCard({ title, message, icon, onRetry }: {
  title: string;
  message: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onRetry?: () => void;
}) {
  return (
    <View style={styles.fallbackCard}>
      <View style={styles.fallbackHead}>
        <View style={styles.fallbackIcon}>
          <Ionicons name={icon} size={18} color={colors.warning} />
        </View>
        <Text style={styles.fallbackTitle}>{title}</Text>
      </View>
      <Text style={styles.fallbackMsg}>{message}</Text>
      {onRetry ? <Action label="Coba Muat Ulang" variant="secondary" compact icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

function SpotSummary({ spot, index, onMapError }: { spot: CuratedSpot; index: number; onMapError: (message: string) => void }) {
  const distanceLabel = spot.distanceKm !== null ? `${number.format(spot.distanceKm)} km` : 'Jarak belum tersedia';
  const ratingLabel = spot.ratingAverage !== null && spot.ratingCount > 0
    ? `★ ${number.format(spot.ratingAverage)} (${spot.ratingCount})` : null;
  return (
    <View style={[styles.subStop, index === 0 && styles.subStopFirst]}>
      <View style={styles.tagRow}>
        <Tag label={spot.category} tone="soft" />
        <Tag label={distanceLabel} tone="navy" />
        {ratingLabel ? <Tag label={ratingLabel} tone="gold" /> : null}
        {spot.isSample ? <Tag label="Contoh kurasi" tone="mist" /> : null}
      </View>
      <Text style={styles.subStopTitle}>{spot.title}</Text>
      <Copy>{spot.review}</Copy>
      <DetailRow label="Biaya" value={spot.cost} />
      <DetailRow label="Akses" value={spot.access} />
      <DetailRow label="Etika" value={spot.etiquette} />
      <DetailRow label="Dicek lapangan" value={spot.checkedOn} />
      <Action label="Lihat lokasi di peta" variant="light" compact icon="navigate-outline" onPress={() => { void openSpot(spot, onMapError); }} />
    </View>
  );
}

function PromptSummary({ item }: { item: LearningPrompt }) {
  return (
    <View style={styles.subStop}>
      <View style={styles.tagRow}>
        <Tag label={item.code} tone="platinum" />
        <Tag label={`Tahap 1–${item.maxLevel}`} tone="navy" />
      </View>
      <Text style={styles.subStopTitle}>{item.label}</Text>
      <Copy>{item.activity}</Copy>
    </View>
  );
}

function SourceLink({ source }: { source: Source<unknown> }) {
  if (!source.docs.startsWith('https://')) return null;
  return <Link href={source.docs} style={styles.source}>Dokumentasi {source.name} →</Link>;
}

async function openSpot(spot: CuratedSpot, setError: (message: string) => void) {
  setError('');
  try {
    await Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(spot.latitude + ',' + spot.longitude));
  } catch {
    setError('Peta tidak dapat dibuka.');
  }
}

const styles = StyleSheet.create({
  itineraryHero: { borderRadius: radius.card, padding: 18, gap: 6 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  heroPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.pill,
    paddingHorizontal: 9, paddingVertical: 3,
  },
  heroPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  heroTitle: { color: '#FFFFFF', fontSize: 23, fontFamily: fonts.heading, marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 13, fontWeight: '600' },
  heroHint: { color: '#FDE68A', fontSize: 12, fontWeight: '700', marginTop: 2 },
  plusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.orangeSoft, borderWidth: 1, borderColor: colors.orangeBorder,
    borderRadius: 14, padding: 12,
  },
  plusBannerText: { flex: 1, fontSize: 12, color: colors.navy, fontWeight: '600', lineHeight: 17 },
  actionRow: { flexDirection: 'row', gap: 10 },
  timelineSection: { gap: 10, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontFamily: fonts.heading, color: colors.textPrimary },
  fallbackCard: {
    backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningBorder,
    borderRadius: 14, padding: 12, gap: 8,
  },
  fallbackHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fallbackIcon: {
    width: 30, height: 30, borderRadius: 10, backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
  },
  fallbackTitle: { flex: 1, fontSize: 13, fontFamily: fonts.heading, color: '#92400E' },
  fallbackMsg: { fontSize: 12, color: '#78350F', lineHeight: 18 },
  subStop: { gap: 8, paddingTop: 12, borderTopWidth: 1, borderColor: colors.border },
  subStopFirst: { paddingTop: 4, borderTopWidth: 0 },
  subStopTitle: { fontFamily: fonts.heading, color: colors.textPrimary, fontSize: 15, lineHeight: 21 },
  source: { color: colors.teal, fontFamily: fonts.heading, fontSize: 12, paddingTop: 4 },
  snapshotBox: {
    backgroundColor: colors.orangeSoft, borderWidth: 1, borderColor: colors.orangeBorder,
    borderRadius: 10, padding: 10, gap: 6,
  },
  snapshotRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  snapshotPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  snapshotPillText: { fontSize: 11, fontWeight: '800', color: colors.orange },
  snapshotRetry: { fontSize: 11, fontWeight: '800', color: colors.navy, textDecorationLine: 'underline' },
  snapshotNote: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
});
