import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiService } from '../../src/ApiService';
import { useBookmarks } from '../../src/bookmarks';
import type { UserProfile } from '../../src/catalog';
import { BadgeTierPill, GradientHeader, NusaJejakPlusCard, PassportProgressCard, PlusPill, StateView, TierEmblem, type TripPassPlan } from '../../src/components';
import { initialsFor } from '../../src/constants/visualAssets';
import { useSession } from '../../src/session';
import { colors, fonts, iconThemes, radius, shadows } from '../../src/theme/tokens';
import { Action, Feedback, Field, useResource } from '../../src/ui';

const TRIP_PASS_PLAN_KEY = '@nusajejak/trip_pass_plan';

export default function Profile() {
  const router = useRouter();
  useFocusEffect(useCallback(() => {
    StatusBar.setBarStyle('light-content');
  }, []));
  const { session, signOut, restoring, restoreError, retryRestore } = useSession();
  const { ids, status } = useBookmarks();
  const token = session?.token;
  const [activePlan, setActivePlan] = useState<TripPassPlan>('30_DAYS');

  useEffect(() => {
    AsyncStorage.getItem(TRIP_PASS_PLAN_KEY).then(val => {
      if (val === '1_YEAR' || val === '30_DAYS') setActivePlan(val);
    }).catch(() => {});
  }, []);

  const loadProfile = useCallback((signal: AbortSignal) => {
    if (!token) return Promise.resolve(null);
    return ApiService.profile(token, signal);
  }, [token]);

  const profile = useResource<UserProfile | null>(loadProfile, true);
  const [bioOpen, setBioOpen] = useState(false);
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const bioInput = bioDraft ?? profile.data?.bio ?? '';
  const [savingBio, setSavingBio] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  async function saveBio() {
    if (!token || savingBio) return;
    setSavingBio(true);
    setProfileError('');
    setProfileNotice('');
    try {
      await ApiService.updateProfile(token, { bio: bioInput.trim() });
      setBioDraft(null);
      setBioOpen(false);
      setProfileNotice('Bio profil berhasil diperbarui.');
      profile.retry();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Gagal memperbarui bio.');
    } finally {
      setSavingBio(false);
    }
  }

  async function togglePlus(activate: boolean, plan: TripPassPlan) {
    if (!token || subscribing) return;
    setSubscribing(true);
    setProfileError('');
    setProfileNotice('');
    try {
      if (activate) {
        await ApiService.subscribePlus(token);
        await AsyncStorage.setItem(TRIP_PASS_PLAN_KEY, plan);
        setActivePlan(plan);
        setProfileNotice(plan === '1_YEAR'
          ? 'Selamat! NusaJejak Pass Tahunan (1 tahun) aktif.'
          : 'Selamat! NusaJejak Trip Pass (30 hari) aktif.');
      } else {
        await ApiService.cancelPlus(token);
        setProfileNotice('Trip Pass dinonaktifkan. Kembali ke paket Gratis.');
      }
      profile.retry();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Gagal memproses langganan.');
    } finally {
      setSubscribing(false);
    }
  }

  const displayName = profile.data?.fullName || session?.fullName || (session ? 'Akun NusaJejak' : 'Tamu NusaJejak');

  return (
    <SafeAreaView edges={['top']} style={styles.safeTop}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Solid Navy Hero Profile Card */}
        <GradientHeader curved style={{ paddingTop: 14, paddingHorizontal: 16, paddingBottom: 28 }}>
          <View style={styles.heroRow}>
            <View style={styles.avatar}>
              {profile.data ? (
                <TierEmblem code={profile.data.badge.code} size={56} />
              ) : session ? (
                <Text style={styles.avatarText}>{initialsFor(displayName)}</Text>
              ) : (
                <Ionicons name="person" size={26} color={colors.teal} />
              )}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.heroName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.heroEmail} numberOfLines={1}>
                {session ? session.email : 'Masuk untuk membuka Paspor Budaya & Trip Pass'}
              </Text>
              {profile.data ? (
                <View style={styles.tagRow}>
                  <BadgeTierPill badge={profile.data.badge} showLevel />
                  {profile.data.subscriptionTier === 'PLUS'
                    ? <PlusPill label={activePlan === '1_YEAR' ? 'Pass 1 Tahun Aktif' : 'Trip Pass 30 Hari Aktif'} />
                    : (
                    <View style={styles.freePill}>
                      <Text style={styles.freePillText}>Gratis</Text>
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          </View>
          {!session && !restoring ? (
            <View style={styles.guestBtns}>
              <Pressable onPress={() => router.push('/login')} style={styles.guestPrimary}>
                <Text style={styles.guestPrimaryText}>Masuk</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/register')} style={styles.guestSecondary}>
                <Text style={styles.guestSecondaryText}>Daftar Akun</Text>
              </Pressable>
            </View>
          ) : null}
        </GradientHeader>

        <View style={styles.body}>
          {restoring || restoreError ? (
            <StateView
              mode={restoreError ? 'error' : 'loading'}
              title={restoreError ? 'Sesi belum dapat dipulihkan' : 'Memulihkan sesi…'}
              message={restoreError || undefined}
              onRetry={retryRestore}
            />
          ) : null}

          {profileNotice ? <Feedback success message={profileNotice} /> : null}
          {profileError ? <Feedback message={profileError} /> : null}

          {session && (!profile.data || profile.error) ? (
            <StateView
              mode={profile.error ? 'error' : 'loading'}
              title={profile.error ? 'Gagal memuat profil' : 'Memuat Paspor Budaya…'}
              message={profile.error || undefined}
              onRetry={profile.retry}
            />
          ) : null}

          {profile.data ? (
            <>
              <PassportProgressCard
                profile={profile.data}
                onOpenPublic={() => router.push({ pathname: '/user/[id]', params: { id: profile.data!.userId } })}
              />

              <NusaJejakPlusCard
                active={profile.data.subscriptionTier === 'PLUS'}
                activePlan={activePlan}
                startedAt={profile.data.subscriptionStartedAt}
                busy={subscribing}
                onToggle={(activate, plan) => { void togglePlus(activate, plan); }}
              />
            </>
          ) : null}

          {/* Grouped Account Menu (Traveloka style) */}
          <View style={styles.menuCard}>
            <MenuItem
              icon="heart"
              theme={iconThemes.saved}
              label="Destinasi Tersimpan"
              badge={status === 'ready' ? String(ids.length) : undefined}
              onPress={() => router.navigate({ pathname: '/explore', params: { saved: '1', category: '', province: '' } })}
            />
            {profile.data ? (
              <MenuItem
                icon="create"
                theme={iconThemes.explore}
                label="Edit Bio & Profil Peserta"
                onPress={() => setBioOpen(prev => !prev)}
              />
            ) : null}
            <MenuItem
              icon="git-network"
              theme={iconThemes.journey}
              label="Rangkai Jejak Budaya"
              onPress={() => router.push('/journey')}
            />
            <MenuItem
              icon="information-circle"
              theme={iconThemes.passport}
              label="Tentang NusaJejak"
              last
              onPress={() => router.navigate('/explore')}
            />
          </View>

          {bioOpen && profile.data ? (
            <View style={styles.bioCard}>
              <Field label="Bio singkat" leftIcon="person-outline" value={bioInput} onChangeText={setBioDraft}
                placeholder="Ceritakan minat budaya atau pengalaman kunjunganmu" maxLength={280} editable={!savingBio} />
              <Action label={savingBio ? 'Menyimpan…' : 'Simpan Bio'} variant="teal" compact disabled={savingBio} onPress={saveBio} />
            </View>
          ) : null}

          {session ? (
            <Action label="Keluar dari Akun" variant="danger" icon="log-out-outline" onPress={signOut} />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, theme, label, badge, last = false, onPress }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  theme: { color: string; bg: string };
  label: string;
  badge?: string;
  last?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, !last && styles.menuBorder, pressed && { backgroundColor: colors.surfaceSoft }]}>
      <Ionicons name={icon} size={20} color={colors.iconGray} />
      <Text style={styles.menuLabel}>{label}</Text>
      {badge ? (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={colors.iconGray} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeTop: { flex: 1, backgroundColor: colors.navy },
  scroll: { flex: 1, backgroundColor: colors.canvas },
  screen: { flex: 1, backgroundColor: colors.canvas },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center', ...shadows.card,
  },
  avatarText: { fontSize: 20, fontFamily: fonts.heading, color: colors.tealDark },
  heroName: { fontSize: 20, fontFamily: fonts.heading, color: '#FFFFFF' },
  heroEmail: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  freePill: {
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  freePillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  guestBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
  guestPrimary: { flex: 1, backgroundColor: colors.orange, borderRadius: radius.button, paddingVertical: 11, alignItems: 'center' },
  guestPrimaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  guestSecondary: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.38)',
    borderRadius: radius.button, paddingVertical: 11, alignItems: 'center',
  },
  guestSecondaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  body: { padding: 16, gap: 14 },
  menuCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden', ...shadows.card,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  menuBorder: { borderBottomWidth: 1, borderColor: colors.border },
  menuIconBox: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  menuBadge: { backgroundColor: colors.orangeSoft, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 2 },
  menuBadgeText: { color: colors.orange, fontSize: 12, fontWeight: '800' },
  bioCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 10, ...shadows.card,
  },
});
