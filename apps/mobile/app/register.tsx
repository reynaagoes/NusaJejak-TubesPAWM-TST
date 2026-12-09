import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ApiService } from '../src/ApiService';
import { ApiError } from '../src/request.mjs';
import { Action, Card, Feedback, Field, Page, PasswordField, ScreenIntro } from '../src/ui';

export default function Register() {
  const router = useRouter();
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
    } catch (error) {
      setError(error instanceof ApiError && error.status === 404
        ? 'Pendaftaran akun belum tersedia pada server ini. Anda masih bisa masuk dengan akun demo.'
        : error instanceof Error ? error.message : 'Pendaftaran akun gagal.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return <Page>
    <ScreenIntro title="Buat akun NusaJejak" description="Gunakan akun ini untuk mendaftar kegiatan budaya." />
    {created ? <Card title="Akun berhasil dibuat">
      <Feedback success message="Masuk dengan email dan kata sandi yang baru Anda buat." />
      <Action label="Masuk" onPress={goToLogin} />
    </Card> : <Card title="Data akun">
      <Field label="Nama lengkap" value={fullName} onChangeText={setName} autoComplete="name" maxLength={80} editable={!pending} />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address"
        autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120} editable={!pending} />
      <PasswordField label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 12 karakter"
        autoComplete="new-password" maxLength={128} editable={!pending} />
      <PasswordField label="Konfirmasi kata sandi" value={confirm} onChangeText={setConfirm}
        autoComplete="new-password" maxLength={128} editable={!pending} returnKeyType="done" onSubmitEditing={submit} />
      {error ? <Feedback message={error} /> : null}
      <Action label={pending ? 'Memproses…' : 'Daftar akun'} disabled={pending} onPress={submit} />
      <Action label="Sudah punya akun? Masuk" variant="link" disabled={pending} onPress={goToLogin} />
    </Card>}
  </Page>;
}
