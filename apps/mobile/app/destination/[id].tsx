import { useCallback, useState } from 'react';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationCoordinates, destinationLocation, destinationMapQuery, type DestinationDetail } from '../../src/catalog';
import { DestinationCover, DetailRow, EventCard, Eyebrow, Tag, TimelineStep } from '../../src/editorial';
import { Action, Copy, EmptyState, Feedback, Heading, Loading, Page, ScreenIntro, palette, useResource } from '../../src/ui';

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
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Tag label={data.category} tone="mist" />
          {data.isSample ? <Tag label="Katalog contoh" tone="soft" /> : null}
        </View>
        <ScreenIntro title={data.name} description={destinationLocation(data)} />
      </View>
      <DestinationCover destination={data} showCredit />
      <Action label="Rangkai jejak dari sini" onPress={() => router.push({ pathname: '/journey/[id]', params: { id: data.id } })} />
      <Action label={ids.includes(data.id) ? 'Hapus dari tersimpan' : 'Simpan destinasi'}
        variant="secondary" disabled={status !== 'ready'} onPress={async () => {
          setActionError('');
          try { await toggle(data.id); }
          catch { setActionError('Destinasi tidak dapat disimpan. Coba lagi.'); }
        }} />
      {actionError ? <Feedback message={actionError} /> : null}
      {status === 'unavailable' ? <Copy>Penyimpanan lokal tidak tersedia.</Copy> : null}

      <View style={{ gap: 10, marginTop: 4 }}>
        <Eyebrow>PANDUAN DESTINASI</Eyebrow>
        <Heading section>Ringkasan & konteks</Heading>

        <TimelineStep step="01" active title="Tentang destinasi" subtitle={data.category}
          last={!data.narrative && !data.etiquette.length && !data.events.length && false}>
          <Copy>{data.summary}</Copy>
          {data.overview && data.overview !== data.summary ? <Copy>{data.overview}</Copy> : null}
        </TimelineStep>

        {data.narrative ? <TimelineStep step="02" title={data.narrative.title} subtitle="Narasi budaya">
          <Copy>{data.narrative.body}</Copy>
          {data.narrative.sourceUrl.startsWith('https://') ? <Link href={data.narrative.sourceUrl}
            style={{ color: palette.accent, fontWeight: '700', paddingVertical: 6 }}>
            {data.narrative.sourceLabel} →
          </Link> : null}
        </TimelineStep> : null}

        {data.etiquette.length ? <TimelineStep step={data.narrative ? '03' : '02'} title="Etika kunjungan" subtitle="Tata krama setempat">
          {data.etiquette.map((item, index) => <Copy key={index}>{'• ' + item}</Copy>)}
        </TimelineStep> : null}

        <TimelineStep
          step={data.narrative && data.etiquette.length ? '04' : data.narrative || data.etiquette.length ? '03' : '02'}
          title="Lokasi & akses peta" subtitle="Koordinat wilayah" last={!data.events.length}>
          <DetailRow label="Wilayah" value={destinationLocation(data)} />
          {destinationCoordinates(data) ? <DetailRow label="Koordinat" value={destinationCoordinates(data) ?? ''} /> : null}
          <Action label="Cari di peta" variant="secondary" compact onPress={async () => {
            setActionError('');
            try {
              await Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(destinationMapQuery(data)));
            } catch {
              setActionError('Peta tidak dapat dibuka.');
            }
          }} />
        </TimelineStep>

        {data.events.length ? <TimelineStep
          step={data.narrative && data.etiquette.length ? '05' : data.narrative || data.etiquette.length ? '04' : '03'}
          title="Kegiatan terkait" subtitle="Pertukaran budaya" last>
          {data.events.map(event => <EventCard key={event.id} event={event} />)}
        </TimelineStep> : null}
      </View>

      {!data.events.length ? <>
        <Heading section>Kegiatan terkait</Heading>
        <EmptyState message="Belum ada kegiatan terkait." />
      </> : null}
    </> : null}
  </Page>;
}
