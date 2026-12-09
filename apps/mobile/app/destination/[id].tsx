import { useCallback, useState } from 'react';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Linking } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationCoordinates, destinationLocation, destinationMapQuery, type DestinationDetail } from '../../src/catalog';
import { DestinationCover, EventCard } from '../../src/editorial';
import { Action, Card, Copy, EmptyState, Feedback, Heading, Loading, Page, ScreenIntro, palette, useResource } from '../../src/ui';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const load = useCallback((signal: AbortSignal) => ApiService.destination(id, signal), [id]);
  const { data, error, retry } = useResource<DestinationDetail>(load);
  const { ids, status, toggle } = useBookmarks();
  const [actionError, setActionError] = useState('');

  return <Page>
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data ? <>
      <ScreenIntro title={data.name} description={destinationLocation(data)} />
      <DestinationCover destination={data} showCredit />
      <Action label="Rangkai jejak dari sini" onPress={() => router.push({ pathname: '/journey/[id]', params: { id: data.id } })} />
      <Card title="Tentang destinasi" meta={data.category + (data.isSample ? ' · Katalog contoh' : '')}>
        <Copy>{data.summary}</Copy>
        {data.overview && data.overview !== data.summary ? <Copy>{data.overview}</Copy> : null}
      </Card>
      {data.narrative ? <Card title={data.narrative.title} meta="Narasi budaya">
        <Copy>{data.narrative.body}</Copy>
        {data.narrative.sourceUrl.startsWith('https://') ? <Link href={data.narrative.sourceUrl}
          style={{ color: palette.accent, fontWeight: '700', paddingVertical: 12 }}>
          {data.narrative.sourceLabel}
        </Link> : null}
      </Card> : null}
      {data.etiquette.length ? <Card title="Etika kunjungan">{data.etiquette.map((item, index) =>
        <Copy key={index}>{'• ' + item}</Copy>)}</Card> : null}
      <Card title="Lokasi">
        <Copy>{destinationLocation(data)}</Copy>
        {destinationCoordinates(data) ? <Copy>{destinationCoordinates(data)}</Copy> : null}
        <Action label="Cari di peta" variant="secondary" onPress={async () => {
          setActionError('');
          try {
            await Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(destinationMapQuery(data)));
          } catch {
            setActionError('Peta tidak dapat dibuka.');
          }
        }} />
      </Card>
      <Action label={ids.includes(data.id) ? 'Hapus dari tersimpan' : 'Simpan destinasi'}
        variant="secondary" disabled={status !== 'ready'} onPress={async () => {
          setActionError('');
          try { await toggle(data.id); }
          catch { setActionError('Destinasi tidak dapat disimpan. Coba lagi.'); }
        }} />
      {actionError ? <Feedback message={actionError} /> : null}
      {status === 'unavailable' ? <Copy>Penyimpanan lokal tidak tersedia.</Copy> : null}
      <Heading section>Kegiatan terkait</Heading>
      {data.events.length ? data.events.map(event => <EventCard key={event.id}
        event={event} />) : <EmptyState message="Belum ada kegiatan terkait." />}
    </> : null}
  </Page>;
}
