import { useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApiService } from '../../src/ApiService';
import type { DestinationDetail } from '../../src/catalog';
import { Action, Card, Copy, Loading, Page, ScreenIntro, useResource } from '../../src/ui';

export default function Detail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => ApiService.destination(id), [id]);
  const { data, error, retry } = useResource<DestinationDetail>(load);
  return <Page>
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data ? <>
      <ScreenIntro title={data.name} description={data.regency + " · " + data.province} />
      <Card title="Tentang destinasi" meta={data.category}><Copy>{data.overview}</Copy></Card>
      <Card title="Etika kunjungan">{data.etiquette.map(item => <Copy key={item}>{item}</Copy>)}</Card>
      <Card title="Kegiatan terkait">{data.events.length ? data.events.map(event => <Copy key={event.id}>{event.title}</Copy>)
        : <Copy>Belum ada kegiatan.</Copy>}
        {data.events.some(event => event.registrationOpen) ? <Action label="Lihat jadwal kegiatan" variant="secondary"
          onPress={() => router.navigate('/events')} /> : null}
      </Card>
    </> : null}
  </Page>;
}
