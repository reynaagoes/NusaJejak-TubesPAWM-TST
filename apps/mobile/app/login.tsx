import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ApiService } from '../src/ApiService';
import { useSession } from '../src/session';
import { Action, Card, Feedback, Field, Page, ScreenIntro } from '../src/ui';

export default function Login() {
  const router = useRouter();
  const { setSession } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function login() {
    if (pending) return;
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return setError('Masukkan alamat email yang valid.');
    if (password.length < 8) return setError('Kata sandi minimal 8 karakter.');
    setPending(true);
    setError('');
    try {
      setSession(await ApiService.login(normalized, password));
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Gagal masuk.');
    } finally {
      setPending(false);
    }
  }

  return <Page>
    <ScreenIntro title="Masuk ke NusaJejak" description="Gunakan akun demo untuk mendaftar kegiatan budaya." />
    <Card title="Akun demo">
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@contoh.id"
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120} />
      <Field label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter"
        secureTextEntry autoComplete="current-password" maxLength={128} returnKeyType="done" onSubmitEditing={login} />
      {error ? <Feedback message={error} /> : null}
      <Action label={pending ? 'Memproses…' : 'Masuk'} disabled={pending} onPress={login} />
    </Card>
  </Page>;
}
