import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSession } from '../../src/session';
import { Action, Card, Copy, Page, palette } from '../../src/ui';

export default function Home() {
  const router = useRouter();
  const { session, setSession } = useSession();
  return <Page>
    <View style={styles.hero}>
      <View accessible={false} pointerEvents="none" style={styles.ring} />
      <Text accessibilityRole="header" style={styles.title}>NusaJejak</Text>
      <Text style={styles.lead}>Kenali tempat, tradisi, dan orang-orang yang merawat budaya Nusantara.</Text>
      <Action label="Jelajahi destinasi" variant="light" onPress={() => router.navigate('/explore')} />
    </View>

    <Card title="Pertukaran Budaya">
      <Copy>Temukan lokakarya bersama komunitas setempat dan daftar untuk ikut serta.</Copy>
      <Action label="Lihat kegiatan" variant="secondary" onPress={() => router.navigate('/events')} />
    </Card>

    <Card title={session ? 'Akun demo' : 'Ikut kegiatan'}>
      <Copy>{session ? `Masuk sebagai ${session.email}` : 'Masuk dengan akun demo untuk mendaftar kegiatan budaya.'}</Copy>
      <Action label={session ? 'Keluar' : 'Masuk'} variant="secondary"
        onPress={() => session ? setSession(null) : router.push('/login')} />
    </Card>
  </Page>;
}

const styles = StyleSheet.create({
  hero: { backgroundColor: palette.navy, borderRadius: 25, padding: 22, gap: 13, overflow: 'hidden' },
  ring: { position: 'absolute', width: 210, height: 210, right: -88, top: -99, borderRadius: 105, borderWidth: 26, borderColor: '#286468' },
  title: { color: palette.white, fontSize: 40, lineHeight: 46, letterSpacing: -1.4, fontWeight: '800' },
  lead: { color: '#E0F0ED', fontSize: 16, lineHeight: 24, maxWidth: 310, marginBottom: 9 },
});
