import { useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApiService } from '../src/ApiService';
import { useSession } from '../src/session';
import { Action, Card, Feedback, Field, Page, PasswordField, ScreenIntro } from '../src/ui';

export default function Login() {
  const router = useRouter();
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const { setSession } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const sending = useRef(false);

  async function login() {
    if (sending.current) return;
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return setError('Masukkan alamat email yang valid.');
    if (password.length < 8) return setError('Kata sandi minimal 8 karakter.');
    sending.current = true;
    setPending(true);
    setError('');
    try {
      setSession(await ApiService.login(normalized, password));
      if (resume === 'registration' && router.canGoBack()) router.back();
      else router.dismissTo('/');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Gagal masuk.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return <Page>
    <ScreenIntro title="Masuk ke NusaJejak" description="Gunakan akun NusaJejak atau akun demo untuk mendaftar kegiatan budaya." />
    <Card title="Data masuk">
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@contoh.id"
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120} />
      <PasswordField label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter"
        autoComplete="current-password" maxLength={128} editable={!pending} returnKeyType="done" onSubmitEditing={login} />
      {error ? <Feedback message={error} /> : null}
      <Action label={pending ? 'Memproses…' : 'Masuk'} disabled={pending} onPress={login} />
      <Action label="Belum punya akun? Daftar" variant="link" disabled={pending} onPress={() => router.push({
        pathname: '/register', params: resume === 'registration' ? { resume } : {},
      })} />
    </Card>
  </Page>;
}
