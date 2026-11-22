import { useRouter } from 'expo-router';
import { ApiService } from '../../src/ApiService';
import type { Destination } from '../../src/catalog';
import { Action, Card, Copy, Heading, Loading, Page, useResource } from '../../src/ui';

export default function Explore() {
  const router = useRouter();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations);
  return <Page>
    <Heading>Jelajah Destinasi</Heading>
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data?.items.length === 0 ? <Copy>Belum ada destinasi.</Copy> : null}
    {data?.items.map(destination => <Card key={destination.id} title={destination.name}>
      <Copy>{destination.province} · {destination.category}</Copy>
      <Copy>{destination.summary}</Copy>
      <Action label={`Lihat ${destination.name}`} onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })} />
    </Card>)}
  </Page>;
}
