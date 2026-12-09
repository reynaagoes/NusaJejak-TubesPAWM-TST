import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { destinationLocation, type Destination } from '../../src/catalog';
import { Eyebrow, Tag } from '../../src/editorial';
import { Action, Card, EmptyState, Field, Loading, ResourceList, ScreenIntro, useResource } from '../../src/ui';

export default function JourneyPicker() {
  const router = useRouter();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations);
  const [query, setQuery] = useState('');
  const term = useDeferredValue(query.trim().toLocaleLowerCase('id-ID'));
  const items = (data?.items ?? []).filter(item =>
    [item.name, destinationLocation(item), item.category].join(' ').toLocaleLowerCase('id-ID').includes(term));
  const suggested = items.find(item => item.id === 'ubud');
  const sorted = suggested ? [suggested, ...items.filter(item => item.id !== suggested.id)] : items;

  return <ResourceList items={sorted}
    header={<View style={{ gap: 10, paddingBottom: 4 }}>
      <Eyebrow>ITINERARI BUDAYA</Eyebrow>
      <ScreenIntro title="Pilih titik awal" description="Susun kunjungan dari satu destinasi budaya. Lihat persinggahan tenang kurasi Senandika Sunyi di Bali dan panduan belajar keluarga dari NEX LangkahBelajar, jika tersedia." />
      <Field label="Cari titik awal" placeholder="Nama destinasi, provinsi, atau kategori" value={query} onChangeText={setQuery} returnKeyType="search" />
      {!data || error ? <Loading error={error} retry={retry} /> : null}
    </View>}
    renderItem={({ item }) => <Card title={item.name} meta={destinationLocation(item)}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {item.id === suggested?.id ? <Tag label="Rekomendasi titik awal" tone="navy" /> : null}
        <Tag label={item.category} tone="mist" />
      </View>
      <Action label={'Rangkai jejak · ' + item.name} compact variant={item.id === suggested?.id ? 'primary' : 'secondary'}
        onPress={() => router.push({ pathname: '/journey/[id]', params: { id: item.id } })} />
    </Card>}
    empty={data && !error ? <EmptyState message={term ? 'Tidak ada destinasi yang cocok.' : 'Katalog destinasi masih kosong.'} /> : null} />;
}
