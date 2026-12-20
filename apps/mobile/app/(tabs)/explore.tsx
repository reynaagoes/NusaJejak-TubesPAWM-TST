import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useDeferredValue, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import { destinationLocation, type Destination } from '../../src/catalog';
import { DestinationCard, StateView } from '../../src/components';
import { colors, fonts, radius, shadows } from '../../src/theme/tokens';
import { Action, ResourceList, useResource } from '../../src/ui';

export default function Explore() {
  const router = useRouter();
  useFocusEffect(useCallback(() => {
    StatusBar.setBarStyle('dark-content');
  }, []));
  const { category, province, saved } = useLocalSearchParams<{ category?: string; province?: string; saved?: string }>();
  const savedOnly = saved === '1';
  const [searchInput, setSearchInput] = useState({ savedOnly, value: '' });
  const search = searchInput.savedOnly === savedOnly ? searchInput.value : '';
  const setSearch = (value: string) => setSearchInput({ savedOnly, value });
  const term = useDeferredValue(search.trim().toLocaleLowerCase('id-ID'));
  const [sort, setSort] = useState<'curated' | 'name'>('curated');
  const bookmarks = useBookmarks();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations, true);

  function resetFilters() {
    setSearchInput({ savedOnly: false, value: '' });
    setSort('curated');
    router.setParams({ category: '', province: '', saved: '' });
  }

  if (savedOnly && (bookmarks.status !== 'ready' || bookmarks.ids.length === 0)) {
    return (
      <View style={styles.emptyWrap}>
        {bookmarks.status === 'loading' ? (
          <StateView mode="loading" title="Memuat destinasi tersimpan…" />
        ) : (
          <StateView
            mode="empty"
            icon="heart-outline"
            title={bookmarks.status === 'ready' ? 'Belum ada destinasi tersimpan' : 'Penyimpanan tidak tersedia'}
            message={bookmarks.status === 'ready'
              ? 'Tekan ikon hati pada destinasi favoritmu agar mudah ditemukan kembali.'
              : 'Destinasi tidak dapat dibaca dari penyimpanan perangkat ini.'}
          />
        )}
        <Action label="Jelajahi destinasi" variant="teal" icon="compass-outline" onPress={resetFilters} />
      </View>
    );
  }

  const items = [...(data?.items ?? [])].sort(sort === 'name'
    ? (a, b) => a.name.localeCompare(b.name, 'id-ID')
    : (a, b) => photoPriority(b) - photoPriority(a));
  const scope = savedOnly ? items.filter(item => bookmarks.ids.includes(item.id)) : items;
  const categories = [...new Set(items.map(item => item.category))].sort();
  const provinces = [...new Set(items.map(item => item.province))].sort();
  const filtered = scope.filter(item =>
    (savedOnly || ((!category || item.category === category) && (!province || item.province === province))) &&
    [item.name, destinationLocation(item), item.category, item.summary].join(' ').toLocaleLowerCase('id-ID').includes(term),
  );
  const filteredView = Boolean(term || (!savedOnly && (category || province || sort !== 'curated')));

  return (
    <ResourceList
      items={filtered}
      renderItem={({ item }) => <DestinationCard destination={item} variant="list" />}
      header={
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heading}>{savedOnly ? 'Destinasi Tersimpan' : 'Jelajahi Nusantara'}</Text>
              <Text style={styles.subtitle}>
                {savedOnly ? 'Koleksi tempat budaya pilihanmu.' : 'Temukan desa adat, kriya, dan warisan sejarah Indonesia.'}
              </Text>
            </View>
            {data && !error ? (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{filtered.length}</Text>
              </View>
            ) : null}
          </View>

          {!savedOnly ? (
            <>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={18} color={colors.iconGray} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Cari nama, kota, atau kategori…"
                  placeholderTextColor={colors.textLight}
                  returnKeyType="search"
                  style={styles.searchInput}
                />
                {search ? (
                  <Pressable onPress={() => setSearch('')} accessibilityLabel="Bersihkan pencarian">
                    <Ionicons name="close-circle" size={18} color={colors.textLight} />
                  </Pressable>
                ) : null}
              </View>

              {categories.length > 1 ? (
                <FilterChips label="Kategori" icon="pricetag-outline" values={categories} selected={category}
                  select={val => router.setParams({ category: val })} />
              ) : null}
              {provinces.length > 1 ? (
                <FilterChips label="Provinsi" icon="location-outline" values={provinces} selected={province}
                  select={val => router.setParams({ province: val })} />
              ) : null}

              <View style={styles.toolbarRow}>
                <Pressable onPress={() => setSort(sort === 'name' ? 'curated' : 'name')} style={styles.sortChip}>
                  <Ionicons name="swap-vertical" size={14} color={colors.iconGray} />
                  <Text style={styles.sortChipText}>{sort === 'name' ? 'Urut: Nama A–Z' : 'Urut: Kurasi'}</Text>
                </Pressable>
                {filteredView ? (
                  <Pressable onPress={resetFilters} style={styles.clearChip}>
                    <Ionicons name="close" size={14} color={colors.orange} />
                    <Text style={styles.clearChipText}>Hapus filter</Text>
                  </Pressable>
                ) : null}
              </View>
            </>
          ) : null}

          {!data || error ? (
            <StateView
              mode={error ? 'error' : 'loading'}
              title={error ? 'Gagal memuat katalog' : 'Memuat destinasi…'}
              message={error || undefined}
              onRetry={retry}
            />
          ) : null}
        </View>
      }
      empty={data && !error ? (
        <StateView
          mode="empty"
          icon="search-outline"
          title={savedOnly ? 'Destinasi tersimpan belum tersedia' : 'Tidak ada hasil yang cocok'}
          message={filteredView ? 'Coba ubah kata kunci atau hapus sebagian filter.' : 'Katalog belum memuat destinasi.'}
          onRetry={filteredView ? resetFilters : undefined}
        />
      ) : null}
    />
  );
}

function photoPriority(destination: Destination) {
  return destination.coverAsset ? 2 : destination.coverImageUrl ? 1 : 0;
}

function FilterChips({ label, icon, values, selected, select }: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  values: string[];
  selected?: string;
  select: (value: string) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {values.map(val => {
          const active = selected === val;
          return (
            <Pressable
              key={val}
              onPress={() => select(active ? '' : val)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Ionicons name={icon} size={13} color={active ? colors.orange : colors.iconGray} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{val}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyWrap: { flex: 1, backgroundColor: colors.canvas, padding: 20, justifyContent: 'center', gap: 14 },
  header: { gap: 12, paddingBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  heading: { fontSize: 23, fontFamily: fonts.heading, color: colors.textPrimary, letterSpacing: -0.3 },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  countBadge: {
    backgroundColor: colors.tealSoft, borderWidth: 1, borderColor: colors.tealBorder,
    borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 4,
  },
  countText: { color: colors.teal, fontSize: 13, fontFamily: fonts.heading },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 12, minHeight: 46, ...shadows.card,
  },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 14, fontFamily: fonts.body, paddingVertical: 8 },
  filterLabel: { fontSize: 11, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: 'transparent',
    borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7,
  },
  chipActive: { backgroundColor: colors.orangeSoft, borderColor: colors.orangeBorder },
  chipText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  chipTextActive: { color: colors.orangeDark },
  toolbarRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sortChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.tealSoft, borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 6,
  },
  sortChipText: { color: colors.teal, fontSize: 12, fontWeight: '700' },
  clearChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.orangeSoft, borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 6,
  },
  clearChipText: { color: colors.orange, fontSize: 12, fontWeight: '700' },
});
