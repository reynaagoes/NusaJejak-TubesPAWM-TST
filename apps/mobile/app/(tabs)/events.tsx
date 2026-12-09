import { View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import type { Event } from '../../src/catalog';
import { EventCard } from '../../src/editorial';
import { EmptyState, Loading, ResourceList, ScreenIntro, useResource } from '../../src/ui';

export default function Events() {
  const { data, error, retry } = useResource<{ items: Event[] }>(ApiService.events, true);
  return <ResourceList items={data?.items ?? []} renderItem={({ item }) => <EventCard event={item} />}
    header={<View style={{ gap: 12, paddingBottom: 12 }}>
      <ScreenIntro title="Pertukaran Budaya" description="Temukan kegiatan mendatang dan ikut belajar bersama komunitas setempat." />
      {!data || error ? <Loading error={error} retry={retry} /> : null}
    </View>}
    empty={data && !error ? <EmptyState message="Belum ada kegiatan mendatang." /> : null} />;
}
