import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Switch, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import type { Event } from '../../src/catalog';
import { useSession } from '../../src/session';
import { Action, Card, Copy, EmptyState, Feedback, Field, Loading, Page, ScreenIntro, palette, useResource } from '../../src/ui';

function Registration({ event, token, email, onRegistered }: { event: Event; token: string; email: string; onRegistered: () => void }) {
  const [fullName, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [participants, setParticipants] = useState('1');
  const [agree, setAgree] = useState(false);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function submit() {
    if (pending || !event.registrationOpen) return;
    if (fullName.trim().length < 2 || !/^(\+62|62|0)8[0-9]{7,12}$/.test(phone.trim()) || !/^(?:[1-9]|10)$/.test(participants) || !agree) {
      return setMessage('Periksa nama, nomor telepon, jumlah peserta (1–10), dan persetujuan.');
    }
    setPending(true);
    setMessage('');
    try {
      const receipt = await ApiService.register(event.id, token, { fullName, email, phone, participants: Number(participants), agree });
      setRegistered(true);
      setMessage(`Pendaftaran dikonfirmasi untuk ${receipt.participants} peserta.`);
      onRegistered();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal mendaftar.');
    } finally {
      setPending(false);
    }
  }

  return <View style={{ gap: 10 }}>
    {registered ? null : <>
      <Field label="Nama lengkap" value={fullName} onChangeText={setName} maxLength={80} />
      <Field label="Nomor telepon" value={phone} onChangeText={setPhone} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" maxLength={20} />
      <Field label="Jumlah peserta" value={participants} onChangeText={setParticipants} keyboardType="number-pad" maxLength={2} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}><Copy>Saya setuju data kontak disimpan untuk pendaftaran ini.</Copy></View>
        <Switch accessibilityLabel="Setuju menyimpan data pendaftaran" value={agree} onValueChange={setAgree} trackColor={{ true: palette.teal }} />
      </View>
      <Action label={pending ? 'Mengirim…' : 'Konfirmasi pendaftaran'} disabled={pending || !event.registrationOpen} onPress={submit} />
    </>}
    {message ? <Feedback message={message} success={registered} /> : null}
  </View>;
}

export default function Events() {
  const router = useRouter();
  const { session } = useSession();
  const [selected, setSelected] = useState('');
  const { data, error, retry } = useResource<{ items: Event[] }>(ApiService.events);
  return <Page>
    <ScreenIntro title="Kegiatan Budaya" description="Lihat jadwal, lokasi, dan kuota sebelum mendaftar." />
    {!data || error ? <Loading error={error} retry={retry} /> : null}
    {data?.items.length === 0 ? <EmptyState message="Belum ada kegiatan mendatang." /> : null}
    {data?.items.map(event => <Card key={event.id} title={event.title} meta={event.isSample ? "Kegiatan demo" : undefined}>
      <Copy>{event.destination.name} · {new Date(event.startAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB</Copy>
      <Copy>{event.description}</Copy>
      <Copy>Titik temu · {event.meetingPoint}</Copy>
      <Copy>{event.spotsLeft === null ? 'Tanpa batas kuota' : `Sisa kuota ${event.spotsLeft}`}</Copy>
      {selected === event.id && session ? <Registration event={event} token={session.token} email={session.email} onRegistered={retry} />
        : <Action label={event.registrationOpen ? 'Daftar' : 'Pendaftaran ditutup'} disabled={!event.registrationOpen}
            onPress={() => { setSelected(event.id); if (!session) router.push('/login'); }} />}
    </Card>)}
  </Page>;
}
