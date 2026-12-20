import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import { destinationLocation, type Destination } from '../../src/catalog';
import { StateView } from '../../src/components';
import { Tag } from '../../src/editorial';
import { colors, fonts, iconThemes, radius, shadows } from '../../src/theme/tokens';
import { Field, ResourceList, useResource } from '../../src/ui';

export default function JourneyPicker() {
  const router = useRouter();
  const { data, error, retry } = useResource<{ items: Destination[] }>(ApiService.destinations);
  const [query, setQuery] = useState('');
  const term = useDeferredValue(query.trim().toLocaleLowerCase('id-ID'));
  const items = (data?.items ?? []).filter(item =>
    [item.name, destinationLocation(item), item.category].join(' ').toLocaleLowerCase('id-ID').includes(term));
  const suggested = items.find(item => item.id === 'ubud');
  const sorted = suggested ? [suggested, ...items.filter(item => item.id !== suggested.id)] : items;

  return (
    <ResourceList
      items={sorted}
      header={
        <View style={styles.header}>
          <View style={styles.introBanner}>
            <Ionicons name="git-network-outline" size={24} color={colors.iconGray} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.bannerTitle}>Rangkai Jejak Perjalanan</Text>
              <Text style={styles.bannerSub}>
                Pilih titik awal untuk menggabungkan destinasi NusaJejak, kurasi Bali Senandika Sunyi, dan panduan belajar NEX.
              </Text>
            </View>
          </View>
          <Field label="Cari titik awal" leftIcon="search" placeholder="Nama destinasi, provinsi, atau kategori"
            value={query} onChangeText={setQuery} returnKeyType="search" />
          {!data || error ? (
            <StateView
              mode={error ? 'error' : 'loading'}
              title={error ? 'Gagal memuat daftar destinasi' : 'Memuat pilihan titik awal…'}
              message={error || undefined}
              onRetry={retry}
            />
          ) : null}
        </View>
      }
      renderItem={({ item }) => {
        const isSuggested = item.id === suggested?.id;
        return (
          <Pressable
            onPress={() => router.push({ pathname: '/journey/[id]', params: { id: item.id } })}
            style={({ pressed }) => [styles.card, isSuggested && styles.cardSuggested, pressed && { opacity: 0.85 }]}
          >
            <View style={{ flex: 1, gap: 5 }}>
              <View style={styles.tagRow}>
                {isSuggested ? <Tag label="Rekomendasi Utama" tone="plus" /> : null}
                <Tag label={item.category} tone="navy" />
              </View>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.meta}>{destinationLocation(item)}</Text>
            </View>
            <View style={[styles.goBtn, isSuggested && { backgroundColor: colors.orange }]}>
              <Ionicons name="arrow-forward" size={18} color={isSuggested ? '#FFFFFF' : colors.teal} />
            </View>
          </Pressable>
        );
      }}
      empty={data && !error ? (
        <StateView mode="empty" icon="map-outline" title="Tidak ada destinasi yang cocok" message="Coba kata kunci destinasi atau kota lain." />
      ) : null}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: 12, paddingBottom: 14 },
  introBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 14, ...shadows.card,
  },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary },
  bannerSub: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 14, ...shadows.card,
  },
  cardSuggested: { borderColor: colors.orangeBorder, backgroundColor: '#FFFCFA' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  title: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  goBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.tealSoft,
    alignItems: 'center', justifyContent: 'center',
  },
});
