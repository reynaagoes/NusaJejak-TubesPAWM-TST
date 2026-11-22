import { useRouter } from 'expo-router';
import { ApiService } from '../../src/ApiService';
import type { Destination } from '../../src/catalog';
import { Action, Card, Copy, EmptyState, Loading, Page, ScreenIntro, useResource } from '../../src/ui';

export default function Explore() {
  const router = useRouter();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations);
  return <Page>
    <ScreenIntro title="Jelajah Destinasi" description="Temukan tempat untuk mengenal seni dan kriya setempat." />
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data?.items.length === 0 ? <EmptyState message="Belum ada destinasi." /> : null}
    {data?.items.map(destination => <Card key={destination.id} title={destination.name} meta={`${destination.category} · ${destination.province}`}>
      <Copy>{destination.summary}</Copy>
      <Action variant="secondary" label={`Lihat ${destination.name}`} onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })} />
    </Card>)}
  </Page>;
}
