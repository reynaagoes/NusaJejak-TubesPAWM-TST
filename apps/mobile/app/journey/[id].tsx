import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationLocation, type DestinationDetail } from '../../src/catalog';
import { DestinationCover, DetailRow, EventCard, Eyebrow, Tag, TimelineStep } from '../../src/editorial';
import { journeyConfigured, type CuratedSpot, type Journey, type LearningPrompt, type Source } from '../../src/journey';
import { Action, Card, Copy, Feedback, Heading, Loading, Page, ScreenIntro, font, palette, useResource } from '../../src/ui';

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

  return <Page>
    {!destination || core.error ? <Loading error={core.error} retry={core.retry} /> : null}
    {destination ? <>
      <View style={styles.headerBlock}>
        <View style={styles.tagRow}>
          <Tag label={destination.category} tone="mist" />
          {destination.isSample ? <Tag label="Katalog contoh" tone="soft" /> : null}
        </View>
        <ScreenIntro title={destination.name} description={destinationLocation(destination)} />
      </View>

      <DestinationCover destination={destination} showCredit />

      <View style={styles.plan}>
        <Text style={styles.kicker}>RANGKAI JEJAK · ITINERARI</Text>
        <Text accessibilityRole="header" style={styles.planTitle}>Ringkasan rencana kunjungan</Text>
        <Text style={styles.planCopy}>{destination.summary}</Text>
        {nearestSpot ? <Text style={styles.planCopy}>
          Persinggahan terdekat kurasi Senandika Sunyi: {nearestSpot.title}
          {nearestSpot.distanceKm !== null ? ` (${number.format(nearestSpot.distanceKm)} km dari titik awal)` : ''}.
        </Text> : null}
        {primaryPrompt ? <Text style={styles.planCopy}>
          Fokus belajar keluarga ({primaryPrompt.label} · Tahap 1–{primaryPrompt.maxLevel}): {primaryPrompt.activity}
        </Text> : null}
      </View>

      <View style={styles.actionGroup}>
        <Action label="Baca kisah destinasi" onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })} />
        <Action label={isSaved ? 'Hapus titik awal dari tersimpan' : 'Simpan titik awal jejak'} variant="secondary"
          disabled={saved.status !== 'ready' || saving} onPress={() => { void toggleSaved(destination.id); }} />
      </View>
      {saved.status === 'unavailable' ? <Copy>Penyimpanan perangkat sedang tidak tersedia.</Copy> : null}
      {actionError ? <Feedback message={actionError} /> : null}

      {!journeyConfigured ? <Card title="Layanan mitra belum terhubung"><Copy>Destinasi dan kegiatan NusaJejak tetap dapat digunakan.</Copy></Card> : null}
      {journeyConfigured && (!result || integrationError) ? <Loading error={integrationError} retry={integration.retry} /> : null}

      <View style={styles.timelineSection}>
        <Eyebrow>RANGKAIAN PERJALANAN</Eyebrow>
        <Heading section>Linimasa kunjungan</Heading>

        <TimelineStep step="01" active title={destination.name} subtitle="Titik awal · NusaJejak"
          last={!senandika && !nex && !hasEvents}>
          <Copy>{destination.overview || destination.summary}</Copy>
          {destination.etiquette[0] ? <DetailRow label="Etika utama" value={destination.etiquette[0]} /> : null}
        </TimelineStep>

        {senandika ? <TimelineStep step="02" title="Persinggahan tenang di sekitar titik awal"
          subtitle={senandika.name} last={!nex && !hasEvents}>
          {senandika.status === 'unavailable' ? <Copy>Kurasi destinasi dari Senandika Sunyi sementara tidak dapat dimuat.</Copy> : null}
          {senandika.status === 'no_coverage' ? <Copy>Kurasi Senandika Sunyi saat ini khusus melayani wilayah Bali.</Copy> : null}
          {senandika.status === 'empty' ? <Copy>Belum ada persinggahan Senandika Sunyi dalam jangkauan perjalanan dari destinasi ini.</Copy> : null}
          {senandika.data?.map((spot, index) => <SpotSummary key={spot.slug} spot={spot} index={index} onMapError={setActionError} />)}
          <SourceLink source={senandika} />
        </TimelineStep> : null}

        {nex ? <TimelineStep step={senandika ? '03' : '02'} title="Jejak belajar keluarga"
          subtitle={nex.name} last={!hasEvents}>
          {nex.status === 'unavailable' ? <Copy>Panduan tahap keterampilan dari NEX LangkahBelajar belum tersedia (menunggu kunci mitra atau layanan sedang tidak terjangkau).</Copy> : null}
          {nex.status === 'empty' ? <Copy>Belum ada tahap keterampilan yang cocok untuk kategori destinasi ini.</Copy> : null}
          {nex.data ? <>
            <Tag label={nex.data.focus} tone="mist" />
            {nex.data.prompts.map(prompt => <PromptSummary key={prompt.code} item={prompt} />)}
          </> : null}
          <SourceLink source={nex} />
        </TimelineStep> : null}

        {hasEvents ? <TimelineStep step={senandika && nex ? '04' : senandika || nex ? '03' : '02'}
          title="Kegiatan budaya di destinasi" subtitle="Pertukaran budaya · NusaJejak" last>
          {destination.events.map(event => <EventCard key={event.id} event={event} />)}
        </TimelineStep> : null}
      </View>

      {senandika?.status === 'unavailable' || nex?.status === 'unavailable'
        ? <Action label="Muat ulang data mitra" variant="secondary" onPress={integration.retry} /> : null}
      <Action label="Pilih destinasi lain" variant="link" onPress={() => router.navigate('/journey')} />
    </> : null}
  </Page>;
}

function SpotSummary({ spot, index, onMapError }: { spot: CuratedSpot; index: number; onMapError: (message: string) => void }) {
  const distanceLabel = spot.distanceKm !== null ? `${number.format(spot.distanceKm)} km` : 'Jarak belum tersedia';
  const ratingLabel = spot.ratingAverage !== null && spot.ratingCount > 0
    ? `★ ${number.format(spot.ratingAverage)} (${spot.ratingCount})` : null;
  return <View style={[styles.subStop, index === 0 && styles.subStopFirst]}>
    <View style={styles.tagRow}>
      <Tag label={spot.category} tone="soft" />
      <Tag label={distanceLabel} tone="mist" />
      {ratingLabel ? <Tag label={ratingLabel} tone="mist" /> : null}
      {spot.isSample ? <Tag label="Contoh kurasi" tone="soft" /> : null}
    </View>
    <Text style={styles.subStopTitle}>{spot.title}</Text>
    <Copy>{spot.review}</Copy>
    <DetailRow label="Biaya" value={spot.cost} />
    <DetailRow label="Akses" value={spot.access} />
    <DetailRow label="Etika" value={spot.etiquette} />
    <DetailRow label="Dicek lapangan" value={spot.checkedOn} />
    <Action label="Lihat lokasi di peta" variant="secondary" compact onPress={() => { void openSpot(spot, onMapError); }} />
  </View>;
}

function PromptSummary({ item }: { item: LearningPrompt }) {
  return <View style={styles.subStop}>
    <View style={styles.tagRow}>
      <Tag label={item.code} tone="soft" />
      <Tag label={`Tahap 1–${item.maxLevel}`} tone="mist" />
    </View>
    <Text style={styles.subStopTitle}>{item.label}</Text>
    <Copy>{item.activity}</Copy>
  </View>;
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
  headerBlock: { gap: 4 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  plan: { backgroundColor: palette.deep, gap: 8, borderRadius: 20, padding: 18 },
  kicker: { fontFamily: font.heading, letterSpacing: 1.1, color: palette.accentLight, fontSize: 12 },
  planTitle: { fontFamily: font.heading, color: palette.white, fontSize: 21, lineHeight: 28 },
  planCopy: { fontFamily: font.body, color: palette.cream, fontSize: 15, lineHeight: 23 },
  actionGroup: { gap: 10 },
  timelineSection: { gap: 10, marginTop: 6 },
  subStop: { gap: 8, paddingTop: 12, borderTopWidth: 1, borderColor: palette.line },
  subStopFirst: { paddingTop: 4, borderTopWidth: 0 },
  subStopTitle: { fontFamily: font.heading, color: palette.navy, fontSize: 17, lineHeight: 23 },
  source: { color: palette.accent, fontFamily: font.heading, paddingTop: 6, paddingBottom: 2 },
});
