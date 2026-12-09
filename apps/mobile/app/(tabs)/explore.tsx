import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationLocation, type Destination } from '../../src/catalog';
import { DestinationCard, Eyebrow } from '../../src/editorial';
import { Action, Card, Copy, EmptyState, Field, Loading, Page, ResourceList, ScreenIntro, useResource } from '../../src/ui';

export default function Explore() {
  const router = useRouter();
  const { category, province, saved } = useLocalSearchParams<{ category?: string; province?: string; saved?: string }>();
  const savedOnly = saved === '1';
  const [searchInput, setSearchInput] = useState({ savedOnly, value: '' });
  const search = searchInput.savedOnly === savedOnly ? searchInput.value : '';
  const setSearch = (value: string) => setSearchInput({ savedOnly, value });
  const term = useDeferredValue(search.trim().toLocaleLowerCase('id-ID'));
  const [sort, setSort] = useState<'curated' | 'name'>('curated');
  const bookmarks = useBookmarks();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations, true);

  function explore() {
    setSearchInput({ savedOnly: false, value: '' });
    setSort('curated');
    router.setParams({ category: '', province: '', saved: '' });
  }

  if (savedOnly && (bookmarks.status !== 'ready' || bookmarks.ids.length === 0)) {
    return <Page>
      <ScreenIntro title="Destinasi tersimpan" />
      {bookmarks.status === 'loading' ? <Loading error="" retry={retry} /> :
        <Card title={bookmarks.status === 'ready' ? 'Belum ada destinasi tersimpan' : 'Penyimpanan tidak tersedia'}>
          <Copy>{bookmarks.status === 'ready'
            ? 'Simpan destinasi favoritmu agar mudah ditemukan kembali.'
            : 'Destinasi tidak dapat dibaca dari penyimpanan perangkat ini.'}</Copy>
          <Action label="Jelajahi destinasi" onPress={explore} />
        </Card>}
    </Page>;
  }

  const items = [...(data?.items ?? [])].sort(sort === 'name'
    ? (a, b) => a.name.localeCompare(b.name, 'id-ID')
    : (a, b) => photoPriority(b) - photoPriority(a));
  const scope = savedOnly ? items.filter(item => bookmarks.ids.includes(item.id)) : items;
  const categories = [...new Set(items.map(item => item.category))].sort();
  const provinces = [...new Set(items.map(item => item.province))].sort();
  const filtered = scope.filter(item =>
    (savedOnly || ((!category || item.category === category) && (!province || item.province === province))) &&
    [item.name, destinationLocation(item), item.category, item.summary].join(' ').toLocaleLowerCase('id-ID').includes(term)
  );
  const filteredView = Boolean(term || (!savedOnly && (category || province || sort !== 'curated')));
  return <ResourceList items={filtered} renderItem={({ item }) => <DestinationCard destination={item} />}
    header={<View style={{ gap: 8, paddingBottom: 12 }}>
      <ScreenIntro title={savedOnly ? 'Destinasi tersimpan' : 'Jelajahi Nusantara'}
        description={savedOnly ? undefined : 'Temukan tempat, tradisi, dan kisah setempat.'} />
      {!savedOnly ? <>
        <Field label="Cari destinasi" value={search} onChangeText={setSearch} placeholder="Nama, kabupaten, atau kategori" returnKeyType="search" />
        {categories.length > 1 ? <Filters label="Kategori" values={categories} selected={category}
          select={value => router.setParams({ category: value })} /> : null}
        {provinces.length > 1 ? <Filters label="Provinsi" values={provinces} selected={province}
          select={value => router.setParams({ province: value })} /> : null}
        {items.length > 1 ? <Action label={sort === 'name' ? 'Urutan · Nama A–Z' : 'Urutan · Kurasi'} variant="secondary" compact
          onPress={() => setSort(sort === 'name' ? 'curated' : 'name')} /> : null}
        {filteredView ? <Action label="Hapus filter" variant="secondary" compact onPress={explore} /> : null}
      </> : null}
      {data && !error ? <Copy>{filtered.length} destinasi</Copy> : null}
      {!data || error ? <Loading error={error} retry={retry} /> : null}
    </View>}
    empty={data && !error ? (savedOnly
      ? <Card title="Destinasi tersimpan belum tersedia">
        <Copy>Destinasi yang kamu simpan tidak ada di katalog saat ini.</Copy>
        <Action label="Jelajahi destinasi" onPress={explore} />
      </Card>
      : <EmptyState message={filteredView ? 'Tidak ada hasil untuk filter ini.' : 'Katalog belum memuat destinasi.'} />) : null} />;
}

function photoPriority(destination: Destination) {
  return destination.coverAsset ? 2 : destination.coverImageUrl ? 1 : 0;
}

function Filters({ label, values, selected, select }: {
  label: string; values: string[]; selected?: string; select: (value: string) => void;
}) {
  return <View style={{ gap: 4 }}>
    <Eyebrow>{label}</Eyebrow>
    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator
      contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
      {values.map(value => <Action key={value} label={value} selected={selected === value} compact
        variant={selected === value ? 'primary' : 'secondary'} onPress={() => select(selected === value ? '' : value)} />)}
    </ScrollView>
  </View>;
}
