import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationLocation, type DestinationDetail } from '../../src/catalog';
import { DestinationCover, EventCard, Eyebrow } from '../../src/editorial';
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
      <ScreenIntro title={destination.name} description={destinationLocation(destination)} />
      <DestinationCover destination={destination} showCredit />
      <View style={styles.plan}>
        <Text style={styles.kicker}>RANGKAI JEJAK</Text>
        <Text accessibilityRole="header" style={styles.planTitle}>Rencana kunjungan</Text>
        <Text style={styles.planCopy}>{destination.summary}</Text>
        {nearestSpot ? <Text style={styles.planCopy}>
          Persinggahan terdekat kurasi Senandika Sunyi adalah {nearestSpot.title}
          {nearestSpot.distanceKm !== null ? ` (${number.format(nearestSpot.distanceKm)} km dari titik awal)` : ''}.
        </Text> : null}
        {primaryPrompt ? <Text style={styles.planCopy}>
          Fokus belajar keluarga ({primaryPrompt.label} · Tahap 1–{primaryPrompt.maxLevel}): {primaryPrompt.activity}
        </Text> : null}
      </View>
      <Action label="Baca kisah destinasi" onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })} />
      <Action label={isSaved ? 'Hapus titik awal dari tersimpan' : 'Simpan titik awal jejak'} variant="secondary"
        disabled={saved.status !== 'ready' || saving} onPress={() => { void toggleSaved(destination.id); }} />
      {saved.status === 'unavailable' ? <Copy>Penyimpanan perangkat sedang tidak tersedia.</Copy> : null}
      {actionError ? <Feedback message={actionError} /> : null}

      {!journeyConfigured ? <Card title="Layanan mitra belum terhubung"><Copy>Destinasi dan kegiatan NusaJejak tetap dapat digunakan.</Copy></Card> : null}
      {journeyConfigured && (!result || integrationError) ? <Loading error={integrationError} retry={integration.retry} /> : null}

      {senandika ? <Card title="Persinggahan tenang di sekitar titik awal" meta={senandika.name}>
        {senandika.status === 'unavailable' ? <Copy>Kurasi destinasi dari Senandika Sunyi sementara tidak dapat dimuat.</Copy> : null}
        {senandika.status === 'no_coverage' ? <Copy>Kurasi Senandika Sunyi saat ini khusus melayani wilayah Bali.</Copy> : null}
        {senandika.status === 'empty' ? <Copy>Belum ada persinggahan Senandika Sunyi dalam jangkauan perjalanan dari destinasi ini.</Copy> : null}
        {senandika.data?.map(spot => <SpotSummary key={spot.slug} spot={spot} onMapError={setActionError} />)}
        <SourceLink source={senandika} />
      </Card> : null}

      {nex ? <Card title="Jejak belajar keluarga" meta={nex.name}>
        {nex.status === 'unavailable' ? <Copy>Panduan tahap keterampilan dari NEX LangkahBelajar belum tersedia (menunggu kunci mitra atau layanan sedang tidak terjangkau).</Copy> : null}
        {nex.status === 'empty' ? <Copy>Belum ada tahap keterampilan yang cocok untuk kategori destinasi ini.</Copy> : null}
        {nex.data ? <>
          <Copy>Fokus: {nex.data.focus}</Copy>
          {nex.data.prompts.map(prompt => <PromptSummary key={prompt.code} item={prompt} />)}
        </> : null}
        <SourceLink source={nex} />
      </Card> : null}

      {senandika?.status === 'unavailable' || nex?.status === 'unavailable'
        ? <Action label="Muat ulang data mitra" variant="secondary" onPress={integration.retry} /> : null}
      {destination.events.length > 0 ? <>
        <Heading section>Kegiatan di destinasi ini</Heading>
        {destination.events.map(event => <EventCard key={event.id} event={event} />)}
      </> : null}
      <Action label="Pilih destinasi lain" variant="link" onPress={() => router.navigate('/journey')} />
    </> : null}
  </Page>;
}

function SpotSummary({ spot, onMapError }: { spot: CuratedSpot; onMapError: (message: string) => void }) {
  const distanceLabel = spot.distanceKm !== null ? `${number.format(spot.distanceKm)} km · ` : '';
  const ratingLabel = spot.ratingAverage !== null && spot.ratingCount > 0
    ? ` · ★ ${number.format(spot.ratingAverage)} (${spot.ratingCount})` : '';
  return <View style={styles.result}>
    <Eyebrow>{spot.category}{spot.isSample ? ' · Contoh kurasi' : ''}</Eyebrow>
    <Heading section>{spot.title}</Heading>
    <Copy>{distanceLabel}Biaya: {spot.cost}{ratingLabel}</Copy>
    <Copy>{spot.review}</Copy>
    <Copy>Akses: {spot.access} · Etika: {spot.etiquette}</Copy>
    <Copy>Dicek lapangan: {spot.checkedOn}</Copy>
    <Action label="Lihat lokasi di peta" variant="secondary" compact onPress={() => { void openSpot(spot, onMapError); }} />
  </View>;
}

function PromptSummary({ item }: { item: LearningPrompt }) {
  return <View style={styles.result}>
    <Eyebrow>{item.code} · Tahap 1–{item.maxLevel}</Eyebrow>
    <Heading section>{item.label}</Heading>
    <Copy>{item.activity}</Copy>
  </View>;
}

function SourceLink({ source }: { source: Source<unknown> }) {
  if (!source.docs.startsWith('https://')) return null;
  return <Link href={source.docs} style={styles.source}>Dokumentasi {source.name}</Link>;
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
  plan: { backgroundColor: palette.deep, gap: 8, borderRadius: 20, padding: 18 },
  kicker: { fontFamily: font.heading, letterSpacing: 1.1, color: palette.accentLight, fontSize: 12 },
  planTitle: { fontFamily: font.heading, color: palette.white, fontSize: 22 },
  planCopy: { fontFamily: font.body, color: palette.cream, fontSize: 15, lineHeight: 23 },
  result: { gap: 4, paddingVertical: 10, borderTopWidth: 1, borderColor: palette.line },
  source: { color: palette.accent, fontFamily: font.heading, paddingVertical: 12 },
});
