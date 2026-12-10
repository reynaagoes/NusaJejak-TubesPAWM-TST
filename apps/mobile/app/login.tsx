import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApiService } from '../src/ApiService';
import { useSession } from '../src/session';
import { Action, Card, Copy, Feedback, Field, Page, PasswordField, ScreenIntro, font, palette } from '../src/ui';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const router = useRouter();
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

  if (mode === 'forgot') {
    return <Page>
      <ScreenIntro title="Lupa kata sandi" description="Masukkan email akun NusaJejak Anda untuk meminta token pemulihan." />
      <Card title="Langkah 1 · Minta token pemulihan">
        <Field label="Email" value={resetEmail} onChangeText={setResetEmail} placeholder="nama@contoh.id"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
          maxLength={120} editable={!pending} returnKeyType="done" onSubmitEditing={submitForgot} />
        {error ? <Feedback message={error} /> : null}
        <Action label={pending ? 'Memproses…' : 'Kirim Token Pemulihan'} disabled={pending} onPress={submitForgot} />
        <Action label="Kembali ke masuk" variant="link" disabled={pending} onPress={() => { setError(''); setMode('login'); }} />
      </Card>
    </Page>;
  }

  if (mode === 'reset') {
    return <Page>
      <ScreenIntro title="Reset kata sandi" description="Masukkan token pemulihan dan kata sandi baru minimal 8 karakter." />
      <Card title="Langkah 2 · Perbarui kata sandi">
        {notice ? <Feedback message={notice} success /> : null}
        {debugToken ? <View style={styles.demoBox}>
          <Text style={styles.demoLabel}>Mode Demo (tanpa SMTP)</Text>
          <Copy>Token pemulihan:</Copy>
          <Text selectable style={styles.demoToken}>{debugToken}</Text>
          <Action label="Gunakan token ini" variant="secondary" compact disabled={pending}
            onPress={() => setToken(debugToken)} />
        </View> : null}
        <Field label="Email" value={resetEmail} onChangeText={setResetEmail} placeholder="nama@contoh.id"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
          maxLength={120} editable={!pending} />
        <Field label="Token pemulihan" value={token} onChangeText={setToken} placeholder="Tempel token pemulihan"
          autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!pending} />
        <PasswordField label="Kata sandi baru" value={newPassword} onChangeText={setNewPassword} placeholder="Minimal 8 karakter"
          autoComplete="new-password" maxLength={128} editable={!pending} />
        <PasswordField label="Konfirmasi kata sandi baru" value={confirmPassword} onChangeText={setConfirmPassword}
          placeholder="Ulangi kata sandi baru" autoComplete="new-password" maxLength={128} editable={!pending}
          returnKeyType="done" onSubmitEditing={submitReset} />
        {error ? <Feedback message={error} /> : null}
        <Action label={pending ? 'Menyimpan…' : 'Simpan Kata Sandi'} disabled={pending} onPress={submitReset} />
        <Action label="Kembali ke masuk" variant="link" disabled={pending} onPress={() => { setError(''); setNotice(''); setMode('login'); }} />
      </Card>
    </Page>;
  }

  return <Page>
    <ScreenIntro title="Masuk ke NusaJejak" description="Gunakan akun NusaJejak atau akun demo untuk mendaftar kegiatan budaya." />
    <Card title="Data masuk">
      {notice ? <Feedback message={notice} success /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@contoh.id"
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120} />
      <PasswordField label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter"
        autoComplete="current-password" maxLength={128} editable={!pending} returnKeyType="done" onSubmitEditing={login} />
      <Action label="Lupa kata sandi?" variant="link" compact disabled={pending} onPress={openForgot} />
      {error ? <Feedback message={error} /> : null}
      <Action label={pending ? 'Memproses…' : 'Masuk'} disabled={pending} onPress={login} />
      <Action label="Belum punya akun? Daftar" variant="link" disabled={pending} onPress={() => router.push({
        pathname: '/register', params: resume === 'registration' ? { resume } : {},
      })} />
    </Card>
  </Page>;
}

const styles = StyleSheet.create({
  demoBox: { backgroundColor: palette.mist, borderColor: palette.line, borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  demoLabel: { color: palette.navy, fontFamily: font.heading, fontSize: 13 },
  demoToken: { color: palette.accent, fontWeight: '700', fontSize: 13, lineHeight: 19 },
});
