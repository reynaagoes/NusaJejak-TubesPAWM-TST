import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiService } from '../src/ApiService';
import { GradientHeader } from '../src/components';
import { Brand } from '../src/editorial';
import { ApiError } from '../src/request.mjs';
import { colors, fonts, shadows } from '../src/theme/tokens';
import { Action, Feedback, Field, PasswordField } from '../src/ui';

export default function Register() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const [fullName, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);

  function goToLogin() {
    router.dismissTo({ pathname: '/login', params: resume === 'registration' ? { resume } : {} });
  }

  async function submit() {
    if (sending.current || created) return;
    const name = fullName.trim();
    const address = email.trim().toLowerCase();
    if (name.length < 2) return setError('Masukkan nama lengkap minimal 2 karakter.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return setError('Masukkan alamat email yang valid.');
    if (password.length < 12) return setError('Kata sandi minimal 12 karakter.');
    if (confirm !== password) return setError('Konfirmasi kata sandi tidak cocok.');
    sending.current = true;
    setPending(true);
    setError('');
    try {
      const account = await ApiService.signUp({ fullName: name, email: address, password });
      if (account.email !== address || typeof account.fullName !== 'string') throw new Error('Respons pendaftaran tidak valid.');
      setPassword('');
      setConfirm('');
      setCreated(true);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404
        ? 'Pendaftaran akun belum tersedia pada server ini. Anda masih bisa masuk dengan akun demo.'
        : err instanceof Error ? err.message : 'Pendaftaran akun gagal.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <GradientHeader curved style={{ paddingTop: Math.max(16, insets.top + 8), paddingHorizontal: 18, paddingBottom: 46 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={() => router.canGoBack() ? router.back() : router.dismissTo('/')}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
          <View style={styles.heroCenter}>
            <Brand light />
            <Text style={styles.heroTitle}>Buat Akun NusaJejak</Text>
            <Text style={styles.heroSub}>Mulai kumpulkan Paspor Budaya dan terhubung dengan komunitas lokal.</Text>
          </View>
        </GradientHeader>

        <View style={styles.cardWrap}>
          <View style={styles.formCard}>
            {created ? (
              <>
                <Text style={styles.cardTitle}>Akun berhasil dibuat</Text>
                <Feedback success message="Masuk dengan email dan kata sandi yang baru Anda buat." />
                <Action label="Masuk Sekarang" onPress={goToLogin} icon="log-in-outline" />
              </>
            ) : (
              <>
                <Text style={styles.cardTitle}>Data akun baru</Text>
                <Field label="Nama lengkap" leftIcon="person-outline" value={fullName} onChangeText={setName} autoComplete="name" maxLength={80} editable={!pending} />
                <Field label="Email" leftIcon="mail-outline" value={email} onChangeText={setEmail} keyboardType="email-address"
                  autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120} editable={!pending} />
                <PasswordField label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 12 karakter"
                  autoComplete="new-password" maxLength={128} editable={!pending} />
                <PasswordField label="Konfirmasi kata sandi" value={confirm} onChangeText={setConfirm}
                  autoComplete="new-password" maxLength={128} editable={!pending} returnKeyType="done" onSubmitEditing={submit} />
                {error ? <Feedback message={error} /> : null}
                <Action label={pending ? 'Memproses…' : 'Daftar Akun'} disabled={pending} onPress={submit} icon="person-add-outline" />
                <Action label="Sudah punya akun? Masuk" variant="link" disabled={pending} onPress={goToLogin} />
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  scroll: { paddingBottom: 32 },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  heroCenter: { alignItems: 'center', gap: 8 },
  heroTitle: { color: '#FFFFFF', fontSize: 23, fontFamily: fonts.heading, textAlign: 'center', letterSpacing: -0.3 },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 13, lineHeight: 19, textAlign: 'center', maxWidth: 320 },
  cardWrap: { paddingHorizontal: 16, marginTop: -26 },
  formCard: {
    width: '100%', maxWidth: 480, alignSelf: 'center',
    backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border,
    padding: 18, gap: 12, ...shadows.floating,
  },
  cardTitle: { fontSize: 17, fontFamily: fonts.heading, color: colors.textPrimary },
});
