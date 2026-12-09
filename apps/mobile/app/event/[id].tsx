import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ApiService } from '../../src/ApiService';
import { availability, destinationLocation, eventDate, type Event } from '../../src/catalog';
import { Action, Card, Copy, Loading, Page, ScreenIntro, useResource } from '../../src/ui';

export default function EventDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback((signal: AbortSignal) => ApiService.event(id, signal), [id]);
  const { data, error, retry } = useResource<Event>(load, true);

  return <Page>
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data ? <>
      <ScreenIntro title={data.title} description={eventDate(data.startAt)} />
      <Card title="Tentang kegiatan" meta={data.isSample ? 'Kegiatan simulasi' : undefined}>
        <Copy>{data.description}</Copy>
        {data.isSample ? <Copy>Kegiatan fiktif untuk demonstrasi aplikasi.</Copy> : null}
      </Card>
      <Card title="Titik temu">
        <Copy>{data.meetingPoint}</Copy>
        <Copy>{data.destination.name} · {destinationLocation(data.destination)}</Copy>
      </Card>
      <Card title="Ketersediaan">
        <Copy>{availability(data)}</Copy>
        {typeof data.capacity === 'number' ? <Copy>Kapasitas {data.capacity} peserta</Copy> : null}
        {typeof data.registeredCount === 'number' ? <Copy>Peserta terdaftar {data.registeredCount}</Copy> : null}
        {data.registrationOpen ? <Action label="Daftar kegiatan" onPress={() => router.push({
          pathname: '/event/register/[id]', params: { id },
        })} /> : null}
      </Card>
    </> : null}
  </Page>;
}
