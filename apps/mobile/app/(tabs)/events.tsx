import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import type { Event, UserProfile } from '../../src/catalog';
import { EventCard, StateView } from '../../src/components';
import { useSession } from '../../src/session';
import { colors, fonts, radius } from '../../src/theme/tokens';
import { ResourceList, useResource } from '../../src/ui';

type FilterMode = 'all' | 'open' | 'joined';

export default function Events() {
  const { session } = useSession();
  useFocusEffect(useCallback(() => {
    StatusBar.setBarStyle('dark-content');
  }, []));
  const token = session?.token;
  const { data, error, retry } = useResource<{ items: Event[] }>(ApiService.events, true);
  const loadProfile = useCallback((signal: AbortSignal) => token ? ApiService.profile(token, signal) : Promise.resolve(null), [token]);
  const profile = useResource<UserProfile | null>(loadProfile, true);
  const [filter, setFilter] = useState<FilterMode>('all');

  const isPlusUser = profile.data?.subscriptionTier === 'PLUS';
  const joinedIds = new Set((profile.data?.registrations ?? []).map(r => r.eventId));
  const allItems = data?.items ?? [];
  const filtered = allItems.filter(item => {
    if (filter === 'open') return item.registrationOpen;
    if (filter === 'joined') return joinedIds.has(item.id);
    return true;
  });

  const filters: { key: FilterMode; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
    { key: 'all', label: 'Semua', icon: 'apps-outline' },
    { key: 'open', label: 'Tersedia', icon: 'checkmark-circle-outline' },
    { key: 'joined', label: 'Diikuti', icon: 'ticket-outline' },
  ];

  return (
    <ResourceList
      items={filtered}
      renderItem={({ item }) => <EventCard event={item} isPlusUser={isPlusUser} />}
      header={
        <View style={styles.header}>
          <Text style={styles.heading}>Kegiatan Komunitas</Text>
          <Text style={styles.subtitle}>Lokakarya budaya autentik bersama komunitas & perajin lokal.</Text>
          <View style={styles.chipRow}>
            {filters.map(f => {
              const active = filter === f.key;
              return (
                <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, active && styles.chipActive]}>
                  <Ionicons name={f.icon} size={14} color={active ? colors.orange : colors.iconGray} />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {!data || error ? (
            <StateView
              mode={error ? 'error' : 'loading'}
              title={error ? 'Gagal memuat kegiatan' : 'Memuat jadwal kegiatan…'}
              message={error || undefined}
              onRetry={retry}
            />
          ) : null}
        </View>
      }
      empty={data && !error ? (
        <StateView
          mode="empty"
          icon="calendar-outline"
          title={filter === 'joined' ? 'Belum ada sesi yang diikuti' : 'Belum ada kegiatan'}
          message={filter === 'joined'
            ? (session ? 'Daftar kegiatan komunitas untuk menambah jejak Paspor Budaya Anda.' : 'Masuk ke akun Anda untuk melihat sesi yang diikuti.')
            : 'Nantikan jadwal kegiatan budaya berikutnya.'}
        />
      ) : null}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: 10, paddingBottom: 14 },
  heading: { fontSize: 23, fontFamily: fonts.heading, color: colors.textPrimary, letterSpacing: -0.3 },
  subtitle: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: 'transparent',
    borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 7,
  },
  chipActive: { backgroundColor: colors.orangeSoft, borderColor: colors.orangeBorder },
  chipText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  chipTextActive: { color: colors.orangeDark },
});
