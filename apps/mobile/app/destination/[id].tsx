import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ApiService } from '../../src/ApiService';
import type { DestinationDetail } from '../../src/catalog';
import { Card, Copy, Heading, Loading, Page, useResource } from '../../src/ui';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => ApiService.destination(id), [id]);
  const { data, error, retry } = useResource<DestinationDetail>(load);
  return <Page>
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data ? <>
      <Heading>{data.name}</Heading>
      <Copy>{data.regency} · {data.province}</Copy>
      <Copy>{data.overview}</Copy>
      <Card title="Etika kunjungan">{data.etiquette.map(item => <Copy key={item}>{item}</Copy>)}</Card>
      <Card title="Kegiatan terkait">{data.events.length ? data.events.map(event => <Copy key={event.id}>{event.title}</Copy>)
        : <Copy>Belum ada kegiatan.</Copy>}</Card>
    </> : null}
  </Page>;
}
