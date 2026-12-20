import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiService } from '../src/ApiService';
import { GradientHeader } from '../src/components';
import { Brand } from '../src/editorial';
import { useSession } from '../src/session';
import { colors, fonts, radius, shadows } from '../src/theme/tokens';
import { Action, Copy, Feedback, Field, PasswordField } from '../src/ui';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const { setSession } = useSession();
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [debugToken, setDebugToken] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  const sending = useRef(false);

  async function login() {
    if (sending.current) return;
    const normalized = email.trim().toLowerCase();
    if (!emailPattern.test(normalized)) return setError('Masukkan alamat email yang valid.');
    if (password.length < 8) return setError('Kata sandi minimal 8 karakter.');
    sending.current = true;
    setPending(true);
    setError('');
    setNotice('');
    try {
      setSession(await ApiService.login(normalized, password));
      if (resume === 'registration' && router.canGoBack()) router.back();
      else router.dismissTo('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  function openForgot() {
    setResetEmail(email.trim());
    setDebugToken('');
    setToken('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setNotice('');
    setMode('forgot');
  }

  async function submitForgot() {
    if (sending.current) return;
    const normalized = resetEmail.trim().toLowerCase();
    if (!emailPattern.test(normalized)) return setError('Masukkan alamat email yang valid.');
    sending.current = true;
    setPending(true);
    setError('');
    try {
      const response = await ApiService.forgotPassword(normalized);
      setResetEmail(normalized);
      setDebugToken(typeof response?.debugToken === 'string' ? response.debugToken : '');
      setNotice(typeof response?.message === 'string' ? response.message : 'Jika email terdaftar, kode pemulihan telah dikirim.');
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim permintaan pemulihan.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  async function submitReset() {
    if (sending.current) return;
    const normalized = resetEmail.trim().toLowerCase();
    if (!emailPattern.test(normalized)) return setError('Masukkan alamat email yang valid.');
    if (!token.trim()) return setError('Masukkan token pemulihan.');
    if (newPassword.length < 8) return setError('Kata sandi baru minimal 8 karakter.');
    if (newPassword !== confirmPassword) return setError('Konfirmasi kata sandi baru tidak cocok.');
    sending.current = true;
    setPending(true);
    setError('');
    try {
      const response = await ApiService.resetPassword({
        email: normalized,
        token: token.trim(),
        newPassword,
      });
      setEmail(normalized);
      setPassword('');
      setDebugToken('');
      setToken('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice(typeof response?.message === 'string' ? response.message : 'Kata sandi berhasil diperbarui.');
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  const title = mode === 'forgot' ? 'Lupa Kata Sandi' : mode === 'reset' ? 'Reset Kata Sandi' : 'Selamat Datang Kembali';
  const subtitle = mode === 'forgot'
    ? 'Masukkan email akun NusaJejak Anda untuk menerima token pemulihan.'
    : mode === 'reset'
      ? 'Masukkan token pemulihan dan kata sandi baru minimal 8 karakter.'
      : 'Masuk untuk menyimpan jejak budaya dan mendaftar kegiatan komunitas.';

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
            <Text style={styles.heroTitle}>{title}</Text>
            <Text style={styles.heroSub}>{subtitle}</Text>
          </View>
        </GradientHeader>

        <View style={styles.cardWrap}>
          <View style={styles.formCard}>
            {mode === 'forgot' ? (
              <>
                <Text style={styles.cardTitle}>Langkah 1 · Minta token pemulihan</Text>
                <Field label="Email" leftIcon="mail-outline" value={resetEmail} onChangeText={setResetEmail} placeholder="nama@contoh.id"
                  keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
                  maxLength={120} editable={!pending} returnKeyType="done" onSubmitEditing={submitForgot} />
                {error ? <Feedback message={error} /> : null}
                <Action label={pending ? 'Memproses…' : 'Kirim Token Pemulihan'} disabled={pending} onPress={submitForgot} icon="paper-plane-outline" />
                <Action label="Kembali ke masuk" variant="link" disabled={pending} onPress={() => { setError(''); setMode('login'); }} />
              </>
            ) : mode === 'reset' ? (
              <>
                <Text style={styles.cardTitle}>Langkah 2 · Perbarui kata sandi</Text>
                {notice ? <Feedback message={notice} success /> : null}
                {debugToken ? (
                  <View style={styles.demoBox}>
                    <View style={styles.demoHead}>
                      <Ionicons name="information-circle" size={16} color={colors.teal} />
                      <Text style={styles.demoLabel}>Mode Demo (tanpa SMTP)</Text>
                    </View>
                    <Copy>Token pemulihan:</Copy>
                    <Text selectable style={styles.demoToken}>{debugToken}</Text>
                    <Action label="Gunakan token ini" variant="light" compact disabled={pending}
                      onPress={() => setToken(debugToken)} />
                  </View>
                ) : null}
                <Field label="Email" leftIcon="mail-outline" value={resetEmail} onChangeText={setResetEmail} placeholder="nama@contoh.id"
                  keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
                  maxLength={120} editable={!pending} />
                <Field label="Token pemulihan" leftIcon="key-outline" value={token} onChangeText={setToken} placeholder="Tempel token pemulihan"
                  autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!pending} />
                <PasswordField label="Kata sandi baru" value={newPassword} onChangeText={setNewPassword} placeholder="Minimal 8 karakter"
                  autoComplete="new-password" maxLength={128} editable={!pending} />
                <PasswordField label="Konfirmasi kata sandi baru" value={confirmPassword} onChangeText={setConfirmPassword}
                  placeholder="Ulangi kata sandi baru" autoComplete="new-password" maxLength={128} editable={!pending}
                  returnKeyType="done" onSubmitEditing={submitReset} />
                {error ? <Feedback message={error} /> : null}
                <Action label={pending ? 'Menyimpan…' : 'Simpan Kata Sandi'} disabled={pending} onPress={submitReset} icon="checkmark-circle-outline" />
                <Action label="Kembali ke masuk" variant="link" disabled={pending} onPress={() => { setError(''); setNotice(''); setMode('login'); }} />
              </>
            ) : (
              <>
                <Text style={styles.cardTitle}>Data masuk akun</Text>
                {notice ? <Feedback message={notice} success /> : null}
                <Field label="Email" leftIcon="mail-outline" value={email} onChangeText={setEmail} placeholder="nama@contoh.id"
                  keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120} />
                <PasswordField label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter"
                  autoComplete="current-password" maxLength={128} editable={!pending} returnKeyType="done" onSubmitEditing={login} />
                <View style={{ alignSelf: 'flex-end' }}>
                  <Action label="Lupa kata sandi?" variant="link" compact disabled={pending} onPress={openForgot} />
                </View>
                {error ? <Feedback message={error} /> : null}
                <Action label={pending ? 'Memproses…' : 'Masuk Sekarang'} disabled={pending} onPress={login} icon="log-in-outline" />
                <Action label="Belum punya akun? Daftar" variant="light" disabled={pending} onPress={() => router.push({
                  pathname: '/register', params: resume === 'registration' ? { resume } : {},
                })} />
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
  demoBox: { backgroundColor: colors.tealSoft, borderColor: colors.tealBorder, borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  demoHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  demoLabel: { color: colors.tealDark, fontFamily: fonts.heading, fontSize: 13 },
  demoToken: { color: colors.orange, fontWeight: '700', fontSize: 13, lineHeight: 19 },
});
