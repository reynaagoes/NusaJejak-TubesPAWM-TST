import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationLocation, eventDate, type DestinationDetail } from '../../src/catalog';
import { DestinationCover, EventCard, Eyebrow } from '../../src/editorial';
import { journeyConfigured, type CommunityEvent, type Journey, type ParkingZone, type Source } from '../../src/journey';
import { Action, Card, Copy, Feedback, Heading, Loading, Page, ScreenIntro, font, palette, useResource } from '../../src/ui';

const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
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
  const events = result?.partners.localLoop;
  const parking = result?.partners.parkirIn;
  const recommended = parking?.data?.find(zone => zone.freeSlots > 0);
  const nearbyEvent = events?.data?.active[0];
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
        {recommended ? <Text style={styles.planCopy}>{recommended.name} tercatat sekitar {number.format(recommended.distanceKm)} km dari titik awal. Data parkir adalah simulasi.</Text> : null}
        {nearbyEvent ? <Text style={styles.planCopy}>Jika ingin melanjutkan di kota yang sama, lihat {nearbyEvent.title} pada {eventDate(nearbyEvent.startsAt)}.</Text> : null}
      </View>
      <Action label="Baca kisah destinasi" onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })} />
      <Action label={isSaved ? 'Hapus titik awal dari tersimpan' : 'Simpan titik awal jejak'} variant="secondary"
        disabled={saved.status !== 'ready' || saving} onPress={() => { void toggleSaved(destination.id); }} />
      {saved.status === 'unavailable' ? <Copy>Penyimpanan perangkat sedang tidak tersedia.</Copy> : null}
      {actionError ? <Feedback message={actionError} /> : null}

      {!journeyConfigured ? <Card title="Layanan mitra belum terhubung"><Copy>Destinasi dan kegiatan NusaJejak tetap dapat digunakan.</Copy></Card> : null}
      {journeyConfigured && (!result || integrationError) ? <Loading error={integrationError} retry={integration.retry} /> : null}
      {events ? <Card title="Kegiatan di kota yang sama" meta={events.name}>
        {events.status === 'unavailable' ? <Copy>Kegiatan dari LocalLoop sementara tidak dapat dimuat.</Copy> : null}
        {events.data && events.data.active.length === 0 ? <Copy>Belum ada kegiatan aktif yang cocok dengan lokasi ini.</Copy> : null}
        {events.data?.active.map(item => <EventSummary key={item.id} item={item} />)}
        {events.data?.archive.length ? <Eyebrow>Arsip komunitas</Eyebrow> : null}
        {events.data?.archive.map(item => <EventSummary key={item.id} item={item} />)}
        <SourceLink source={events} />
      </Card> : null}
      {parking ? <Card title="Parkir di sekitar titik awal" meta={parking.name + ' · Simulasi'}>
        {parking.status === 'unavailable' ? <Copy>Data ParkirIn sementara tidak dapat dimuat.</Copy> : null}
        {parking.status === 'no_coverage' ? <Copy>Koordinat destinasi belum tersedia untuk pencarian parkir.</Copy> : null}
        {parking.status === 'empty' ? <Copy>Tidak ada zona ParkirIn dalam radius 2 km.</Copy> : null}
        {parking.data?.length ? <Copy>Jarak garis lurus dari destinasi. Slot dan tarif berasal dari simulasi dan dapat berubah.</Copy> : null}
        {parking.data?.map(zone => <View key={zone.id} style={styles.result}>
          <Heading section>{zone.name}</Heading>
          <Copy>{number.format(zone.distanceKm)} km · {zone.freeSlots}/{zone.totalSlots} slot · {money.format(zone.tariffPerHour)}/jam</Copy>
          <Copy>Pembaruan sumber {eventDate(zone.updatedAt)}</Copy>
          <Action label="Lihat titik parkir di peta" variant="secondary" compact onPress={() => { void openZone(zone, setActionError); }} />
        </View>)}
        <SourceLink source={parking} />
      </Card> : null}
      {events?.status === 'unavailable' || parking?.status === 'unavailable'
        ? <Action label="Muat ulang data mitra" variant="secondary" onPress={integration.retry} /> : null}
      {destination.events.length > 0 ? <>
        <Heading section>Kegiatan di destinasi ini</Heading>
        {destination.events.map(event => <EventCard key={event.id} event={event} />)}
      </> : null}
      <Action label="Pilih destinasi lain" variant="link" onPress={() => router.navigate('/journey')} />
    </> : null}
  </Page>;
}

function EventSummary({ item }: { item: CommunityEvent }) {
  const status = item.isSample ? 'Simulasi' : item.phase === 'past' ? 'Selesai' : item.phase === 'ongoing' ? 'Berlangsung' : 'Mendatang';
  return <View style={styles.result}>
    <Eyebrow>{status}{item.category ? ' · ' + item.category : ''}</Eyebrow>
    <Heading section>{item.title}</Heading>
    <Copy>{eventDate(item.startsAt)} · {item.location}</Copy>
  </View>;
}

function SourceLink({ source }: { source: Source<unknown> }) {
  const href = source.name === 'LocalLoop' ? 'https://localloop.stei.fun/api/docs' : 'https://sebatskuy.stei.site/api/docs/';
  return <Link href={href} style={styles.source}>Dokumentasi {source.name}</Link>;
}

async function openZone(zone: ParkingZone, setError: (message: string) => void) {
  setError('');
  try { await Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(zone.latitude + ',' + zone.longitude)); }
  catch { setError('Peta tidak dapat dibuka.'); }
}

const styles = StyleSheet.create({
  plan: { backgroundColor: palette.deep, gap: 8, borderRadius: 20, padding: 18 },
  kicker: { fontFamily: font.heading, letterSpacing: 1.1, color: palette.accentLight, fontSize: 12 },
  planTitle: { fontFamily: font.heading, color: palette.white, fontSize: 22 },
  planCopy: { fontFamily: font.body, color: palette.cream, fontSize: 15, lineHeight: 23 },
  result: { gap: 4, paddingVertical: 10, borderTopWidth: 1, borderColor: palette.line },
  source: { color: palette.accent, fontFamily: font.heading, paddingVertical: 12 },
});
