import { useRouter } from 'expo-router';
import { useSession } from '../../src/session';
import { Action, Card, Copy, Heading, Page } from '../../src/ui';

export default function Home() {
  const router = useRouter();
  const { session, setSession } = useSession();
  return <Page>
    <Heading>NusaJejak</Heading>
    <Copy>Jelajahi destinasi dan temui komunitas budaya Nusantara.</Copy>
    <Card title="Pertukaran Budaya">
      <Copy>Temukan lokakarya budaya dan daftar untuk ikut serta.</Copy>
      <Action label="Lihat kegiatan" onPress={() => router.navigate('/events')} />
    </Card>
    <Action label="Jelajahi destinasi" onPress={() => router.navigate('/explore')} />
    {session ? <><Copy>Masuk sebagai {session.email}</Copy><Action label="Keluar" onPress={() => setSession(null)} /></>
      : <Action label="Masuk" onPress={() => router.push('/login')} />}
  </Page>;
}
