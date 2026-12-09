import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Switch, View } from 'react-native';
import { ApiService } from '../../../src/ApiService';
import { availability, type Event } from '../../../src/catalog';
import { ApiError } from '../../../src/request.mjs';
import { useSession } from '../../../src/session';
import { Action, Card, Copy, Feedback, Field, Loading, Page, ScreenIntro, palette, useResource } from '../../../src/ui';

export default function RegisterEvent() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, setSession, restoring, restoreError, retryRestore } = useSession();
  const [expired, setExpired] = useState(false);
  const load = useCallback((signal: AbortSignal) => ApiService.event(id, signal), [id]);
  const { data, error, retry } = useResource<Event>(load);
  return <Page>
    <ScreenIntro title="Pendaftaran kegiatan" description={data?.title} />
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data?.isSample ? <Copy>Kegiatan ini adalah simulasi. Gunakan data contoh untuk menguji pendaftaran.</Copy> : null}
    {data ? <Card title={data.registrationOpen ? 'Data peserta' : availability(data)}>
      {data.registrationOpen && (restoring ? <Loading error="" retry={retryRestore} /> : session
        ? <Registration key={id + session.token} event={data} session={session} onDone={() => router.dismissTo({
          pathname: '/event/[id]', params: { id },
        })} onExpired={() => {
          setExpired(true);
          setSession(null);
        }} />
        : <>
          {restoreError ? <Loading error={restoreError} retry={retryRestore} /> : null}
          {expired ? <Feedback message="Sesi berakhir. Masuk kembali untuk mendaftar." /> : null}
          <Action label="Masuk untuk mendaftar" onPress={() => router.push({
            pathname: '/login', params: { resume: 'registration' },
          })} />
        </>)}
    </Card> : null}
  </Page>;
}

function Registration({ event, session, onExpired, onDone }: {
  event: Event; session: { token: string; email: string }; onExpired: () => void; onDone: () => void;
}) {
  const [fullName, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [participants, setParticipants] = useState('1');
  const [agree, setAgree] = useState(false);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [confirmed, setConfirmed] = useState<{ participants: number; id: string }>();
  const [updatedEvent, setUpdatedEvent] = useState<Event>();
  const [availabilityError, setAvailabilityError] = useState(false);
  const sending = useRef(false);

  async function submit() {
    if (sending.current || !event.registrationOpen) return;
    const name = fullName.trim();
    const phoneNumber = phone.trim();
    if (name.length < 2 || !/^(\+62|62|0)8[0-9]{7,12}$/.test(phoneNumber)
      || !/^(?:[1-9]|10)$/.test(participants) || !agree) {
      setMessage('Periksa nama, nomor telepon, jumlah peserta (1–10), dan persetujuan.');
      return;
    }
    const count = Number(participants);
    if (event.spotsLeft !== null && count > event.spotsLeft) {
      setMessage('Jumlah peserta melebihi sisa kuota.');
      return;
    }
    sending.current = true;
    setPending(true);
    setMessage('');
    try {
      const receipt = await ApiService.register(event.id, session.token, {
        fullName: name, email: session.email, phone: phoneNumber, participants: count, agree,
      });
      if (receipt.status === 'CONFIRMED' && receipt.eventId === event.id
        && receipt.participants === count && typeof receipt.id === 'string' && receipt.id) {
        setConfirmed({ participants: receipt.participants, id: receipt.id });
        void ApiService.event(event.id).then(setUpdatedEvent).catch(() => setAvailabilityError(true));
      } else {
        setMessage('Konfirmasi belum diterima. Periksa status sebelum mencoba lagi.');
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) onExpired();
      else setMessage(error instanceof Error ? error.message : 'Gagal mendaftar.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  if (confirmed !== undefined) {
    return <>
      <Feedback success message={`Pendaftaran dikonfirmasi untuk ${confirmed.participants} peserta.`} />
      <Copy>Kode konfirmasi {confirmed.id}</Copy>
      <Copy>{updatedEvent ? availability(updatedEvent)
        : availabilityError ? 'Periksa kuota terbaru pada detail kegiatan.' : 'Memperbarui kuota…'}</Copy>
      <Action label="Lihat detail kegiatan" variant="secondary" onPress={onDone} />
    </>;
  }

  return <View style={{ gap: 12 }}>
    <Copy>{availability(event)}</Copy>
    <Field label="Nama lengkap" value={fullName} onChangeText={setName} autoComplete="name" maxLength={80} />
    <Field label="Nomor telepon" value={phone} onChangeText={setPhone} placeholder="08xxxxxxxxxx"
      keyboardType="phone-pad" autoComplete="tel" maxLength={20} />
    <Field label="Jumlah peserta" value={participants} onChangeText={setParticipants} keyboardType="number-pad" maxLength={2} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><Copy>Saya setuju data kontak disimpan untuk pendaftaran ini.</Copy></View>
      <Switch accessibilityLabel="Setuju menyimpan data pendaftaran" value={agree} onValueChange={setAgree} trackColor={{ true: palette.accent }} />
    </View>
    {message ? <Feedback message={message} /> : null}
    <Action label={pending ? 'Mengirim…' : 'Konfirmasi pendaftaran'} disabled={pending} onPress={submit} />
  </View>;
}
