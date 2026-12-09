import { Link, useRouter } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { ApiService } from '../../src/ApiService';
import type { Destination, Event } from '../../src/catalog';
import { DestinationCard, EventCard, Eyebrow } from '../../src/editorial';
import { Action, Card, Copy, EmptyState, Heading, Loading, Page, font, palette, useResource } from '../../src/ui';

export default function Home() {
  const router = useRouter();
  const destinations = useResource<{ items: Destination[] }>(ApiService.destinations, true);
  const events = useResource<{ items: Event[] }>(ApiService.events);
  const categories = [...new Set(destinations.data?.items.map(item => item.category))];
  const items = destinations.data?.items ?? [];
  const featured = items.filter(item => item.id !== 'wae-rebo' && (item.coverAsset || item.coverImageUrl));

  return <Page>
    <View style={styles.hero}>
      <Image source={require('../../assets/wae-rebo.jpg')} style={styles.heroImage} accessibilityLabel="Kampung adat Wae Rebo" />
      <View style={styles.heroBody}>
        <Text style={styles.heroEyebrow}>WISATA BUDAYA NUSANTARA</Text>
        <Text accessibilityRole="header" style={styles.title}>Menapak jejak budaya di sudut-sudut Nusantara.</Text>
        <Text style={styles.lead}>Temukan destinasi tersembunyi dan kenali tradisi masyarakat setempat.</Text>
        <Action label="Jelajahi Nusantara" variant="light" onPress={() => router.navigate({
          pathname: '/explore', params: { category: '', province: '', saved: '' },
        })} />
        <Link href="https://commons.wikimedia.org/wiki/File:Wae_Rebo_di_Pagi_Hari.jpg" style={styles.credit}>
          Wae Rebo · Mahmur marganti / Wikimedia Commons · CC BY-SA 4.0
        </Link>
      </View>
    </View>

    <Card title="Rangkai Jejak">
      <Copy>Pilih destinasi budaya, temukan persinggahan tenang di Bali, dan susun panduan belajar keluarga.</Copy>
      <Action label="Rencanakan kunjungan" onPress={() => router.push('/journey')} />
    </Card>

    {categories.length ? <View style={styles.section}>
      <Eyebrow>Kategori budaya</Eyebrow>
      <Heading section>Mulai dari minat Anda</Heading>
      <View style={styles.categories}>
        {categories.map(category => <Action key={category} label={category} variant="secondary" compact
          onPress={() => router.navigate({ pathname: '/explore', params: { category, province: '', saved: '' } })} />)}
      </View>
    </View> : null}

    <View style={styles.section}>
      <Eyebrow>Destinasi tersembunyi</Eyebrow>
      <Heading section>Indonesia yang belum banyak dikenal</Heading>
      {!destinations.data || destinations.error ? <Loading error={destinations.error} retry={destinations.retry} /> : null}
      {destinations.data?.items.length === 0 ? <EmptyState message="Belum ada destinasi." /> : null}
      {(featured.length ? featured : items).slice(0, 3).map(item => <DestinationCard key={item.id} destination={item} />)}
    </View>

    <View style={styles.section}>
      <Eyebrow>Pertukaran budaya</Eyebrow>
      <Heading section>Kegiatan mendatang</Heading>
      {!events.data || events.error ? <Loading error={events.error} retry={events.retry} /> : null}
      {events.data?.items.length === 0 ? <EmptyState message="Belum ada kegiatan mendatang." /> : null}
      {events.data?.items.slice(0, 2).map(item => <EventCard key={item.id} event={item} />)}
      <Action label="Semua kegiatan" variant="secondary" onPress={() => router.navigate('/events')} />
    </View>
  </Page>;
}

const styles = StyleSheet.create({
  hero: { backgroundColor: palette.deep, borderRadius: 24, overflow: 'hidden' },
  heroImage: { width: '100%', aspectRatio: 2.05, maxHeight: 230, backgroundColor: palette.navy },
  heroBody: { padding: 16, gap: 8 },
  title: { color: palette.white, fontSize: 27, lineHeight: 34, letterSpacing: -0.7, fontFamily: font.heading },
  lead: { color: palette.cream, fontSize: 15, lineHeight: 23, fontFamily: font.body },
  heroEyebrow: { color: palette.accentLight, fontSize: 12, fontWeight: '800', letterSpacing: 1.3 },
  credit: { color: '#D5E6EE', fontSize: 11, lineHeight: 16 },
  section: { gap: 9, marginTop: 8 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
