import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { destinationLocation, type Destination } from '../../src/catalog';
import { Action, Card, EmptyState, Field, Loading, ResourceList, ScreenIntro, useResource } from '../../src/ui';

export default function JourneyPicker() {
  const router = useRouter();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations);
  const [query, setQuery] = useState('');
  const term = useDeferredValue(query.trim().toLocaleLowerCase('id-ID'));
  const items = (data?.items ?? []).filter(item =>
    [item.name, destinationLocation(item), item.category].join(' ').toLocaleLowerCase('id-ID').includes(term));
  const suggested = items.find(item => item.id === 'museum-kaa');
  const sorted = suggested ? [suggested, ...items.filter(item => item.id !== suggested.id)] : items;

  return <ResourceList items={sorted}
    header={<View style={{ gap: 10 }}>
      <ScreenIntro title="Pilih titik awal" description="Susun kunjungan dari satu destinasi budaya. Lihat kegiatan se-kota dan pilihan parkir di sekitar destinasi, jika tersedia." />
      <Field label="Cari titik awal" placeholder="Nama destinasi atau kota" value={query} onChangeText={setQuery} returnKeyType="search" />
      {!data || error ? <Loading error={error} retry={retry} /> : null}
    </View>}
    renderItem={({ item }) => <Card title={item.name} meta={destinationLocation(item)}>
      <Action label={'Rangkai jejak · ' + item.name} compact variant={item.id === suggested?.id ? 'primary' : 'secondary'}
        onPress={() => router.push({ pathname: '/journey/[id]', params: { id: item.id } })} />
    </Card>}
    empty={data && !error ? <EmptyState message={term ? 'Tidak ada destinasi yang cocok.' : 'Katalog destinasi masih kosong.'} /> : null} />;
}
