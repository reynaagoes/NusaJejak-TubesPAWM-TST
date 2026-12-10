import { Link, useRouter } from 'expo-router';
import { useRef, useState, type PropsWithChildren } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { useBookmarks } from './bookmarks';
import { availability, destinationLocation, eventDate, type Destination, type Event } from './catalog';
import { Copy, Feedback, font, palette } from './ui';

const covers = new Map<string, ImageSourcePropType>([
  ['wae-rebo', require('../assets/wae-rebo.jpg')],
  ['kampung-naga', require('../assets/destinations/kampung-naga.jpg')],
  ['pulau-penyengat', require('../assets/destinations/pulau-penyengat.jpg')],
  ['desa-penglipuran', require('../assets/destinations/desa-penglipuran.jpg')],
  ['museum-kaa', require('../assets/destinations/museum-kaa.jpg')],
  ['ubud', require('../assets/destinations/ubud.jpg')],
  ['kotagede', require('../assets/destinations/kotagede.jpg')],
]);

export function Brand() {
  return <View style={styles.brand} accessibilityLabel="NusaJejak">
    <Image source={require('../assets/brand-mark.png')} style={styles.mark} accessible={false} />
    <Text style={styles.wordmark}>Nusa<Text style={styles.wordmarkAccent}>Jejak</Text></Text>
  </View>;
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function Tag({ label, tone = 'soft' }: { label: string; tone?: 'soft' | 'mist' | 'navy' }) {
  return <View style={[styles.tag, tone === 'mist' && styles.tagMist, tone === 'navy' && styles.tagNavy]}>
    <Text style={[styles.tagText, tone === 'mist' && styles.tagMistText, tone === 'navy' && styles.tagNavyText]}>{label}</Text>
  </View>;
}

export function TimelineStep({ step, title, subtitle, last = false, active = false, children }: PropsWithChildren<{
  step: string;
  title: string;
  subtitle?: string;
  last?: boolean;
  active?: boolean;
}>) {
  return <View style={styles.timelineRow}>
    <View style={styles.timelineRail}>
      <View style={[styles.stepBadge, active && styles.stepBadgeActive]}>
        <Text style={[styles.stepBadgeText, active && styles.stepBadgeTextActive]}>{step}</Text>
      </View>
      {!last ? <View style={styles.timelineLine} /> : null}
    </View>
    <View style={[styles.timelineContent, last && styles.timelineContentLast]}>
      <View style={styles.timelineCard}>
        {subtitle ? <Eyebrow>{subtitle}</Eyebrow> : null}
        <Text accessibilityRole="header" style={styles.timelineTitle}>{title}</Text>
        <View style={styles.timelineBody}>{children}</View>
      </View>
    </View>
  </View>;
}

export function DetailRow({ label, value }: { label: string; value: string }) {
  return <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>;
}

export function DestinationCover({ destination, showCredit = false }: { destination: Destination; showCredit?: boolean }) {
  const url = destination.coverImageUrl?.startsWith('https://') ? destination.coverImageUrl : undefined;
  const local = destination.coverAsset ? covers.get(destination.coverAsset) : undefined;
  const [failedLocal, setFailedLocal] = useState<ImageSourcePropType>();
  const [failedUrl, setFailedUrl] = useState<string>();
  const bundled = local && local !== failedLocal ? local : undefined;
  const source = bundled ?? (url && url !== failedUrl ? { uri: url } : undefined);
  const credit = destination.coverCredit && `${destination.coverCredit} · ukuran tampilan disesuaikan`;
  if (!source) return <View style={styles.coverEmpty}>
    <Text style={styles.meta}>{local || url ? 'Foto gagal dimuat' : 'Foto belum tersedia'}</Text>
  </View>;
  return <View>
    <View style={styles.coverFrame}>
      <Image source={source} style={styles.cover} resizeMode="cover" accessibilityLabel={`Foto ${destination.name}`}
        onError={() => { if (bundled) setFailedLocal(bundled); else setFailedUrl(url); }} />
    </View>
    {showCredit && credit ? (destination.coverSourceUrl?.startsWith('https://')
      ? <Link href={destination.coverSourceUrl} style={[styles.credit, styles.link]}>{credit}</Link>
      : <Text style={styles.credit}>{credit}</Text>) : null}
  </View>;
}

export function DestinationCard({ destination }: { destination: Destination }) {
  const router = useRouter();
  const { ids, status, toggle } = useBookmarks();
  const saved = ids.includes(destination.id);
  const saving = useRef(false);
  const [error, setError] = useState('');

  async function toggleSaved() {
    if (saving.current) return;
    saving.current = true;
    setError('');
    try { await toggle(destination.id); }
    catch { setError('Perubahan tidak tersimpan. Coba lagi.'); }
    finally { saving.current = false; }
  }

  return <View style={styles.card}>
    <Pressable accessibilityRole="link" accessibilityLabel={`Lihat ${destination.name}`}
      onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })}
      style={({ pressed }) => pressed && styles.pressed}>
      <DestinationCover destination={destination} />
      <View style={styles.body}>
        <Eyebrow>{destination.category}{destination.isSample ? ' · Contoh' : ''}</Eyebrow>
        <Text style={styles.title}>{destination.name}</Text>
        <Text style={styles.meta}>{destinationLocation(destination)}</Text>
        <Copy>{destination.summary}</Copy>
        <Text style={styles.link}>Baca kisahnya →</Text>
      </View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={saved ? `Hapus ${destination.name} dari tersimpan` : `Simpan ${destination.name}`}
      accessibilityState={{ selected: saved, disabled: status !== 'ready' }} disabled={status !== 'ready'}
      style={({ pressed }) => [styles.save, saved && styles.saved, (pressed || status !== 'ready') && styles.pressed]}
      onPress={toggleSaved}>
      <Text style={styles.saveLabel}>{saved ? 'Tersimpan' : 'Simpan'}</Text>
    </Pressable>
    {error ? <View style={styles.body}><Feedback message={error} /></View> : null}
  </View>;
}

export function EventCard({ event }: { event: Event }) {
  const router = useRouter();
  return <Pressable accessibilityRole="link" accessibilityLabel={`Lihat ${event.title}`}
    onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
    style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <View style={styles.body}>
      <Eyebrow>{event.isSample ? 'Kegiatan simulasi' : 'Kegiatan budaya'}</Eyebrow>
      <Text style={styles.title}>{event.title}</Text>
      <Text style={styles.meta}>{eventDate(event.startAt)}</Text>
      <Text style={styles.meta}>{event.destination.name} · {event.meetingPoint}</Text>
      <View style={styles.eventFooter}>
        <Text style={styles.capacity}>{availability(event)}</Text>
        <Text style={styles.link}>Lihat detail →</Text>
      </View>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 34, height: 34 },
  wordmark: { fontSize: 20, color: palette.navy, fontFamily: font.heading, letterSpacing: -0.5 },
  wordmarkAccent: { color: palette.accent },
  eyebrow: { color: palette.accent, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.1, fontSize: 12 },
  card: { borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, borderRadius: 20, overflow: 'hidden' },
  pressed: { opacity: 0.75 },
  coverFrame: { width: '100%', aspectRatio: 1.9, minHeight: 124, backgroundColor: palette.mist, overflow: 'hidden' },
  cover: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  coverEmpty: { minHeight: 76, backgroundColor: palette.accentSoft, justifyContent: 'center', padding: 12, paddingRight: 105 },
  credit: { paddingVertical: 6, color: palette.muted, fontSize: 12, lineHeight: 16 },
  body: { padding: 13, gap: 4 },
  title: { fontSize: 20, lineHeight: 26, fontFamily: font.heading, color: palette.navy },
  meta: { fontSize: 13, color: palette.muted },
  link: { color: palette.accent, fontWeight: '700', marginTop: 3 },
  save: { position: 'absolute', top: 8, right: 8, alignItems: 'center', justifyContent: 'center',
    minHeight: 44, minWidth: 68, paddingHorizontal: 10, backgroundColor: palette.white, borderRadius: 12 },
  saved: { backgroundColor: palette.accentSoft, borderWidth: 1, borderColor: palette.terracotta },
  saveLabel: { color: palette.accent, fontWeight: '700', fontSize: 13 },
  eventFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 4 },
  capacity: { borderRadius: 8, backgroundColor: palette.accentSoft, color: palette.navy, fontSize: 13,
    fontWeight: '700', paddingVertical: 5, paddingHorizontal: 8 },
  tag: { alignSelf: 'flex-start', borderRadius: 999, backgroundColor: palette.accentSoft, paddingHorizontal: 10, paddingVertical: 4 },
  tagMist: { backgroundColor: palette.mist },
  tagNavy: { backgroundColor: palette.navy },
  tagText: { color: palette.accent, fontSize: 12, fontWeight: '700' },
  tagMistText: { color: palette.navy },
  tagNavyText: { color: palette.white },
  timelineRow: { flexDirection: 'row', alignItems: 'stretch', gap: 12 },
  timelineRail: { width: 28, alignItems: 'center' },
  stepBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: palette.white, borderWidth: 1.5, borderColor: palette.terracotta,
    alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  stepBadgeActive: { backgroundColor: palette.navy, borderColor: palette.navy },
  stepBadgeText: { color: palette.accent, fontFamily: font.heading, fontSize: 12 },
  stepBadgeTextActive: { color: palette.white },
  timelineLine: { flex: 1, width: 2, backgroundColor: palette.line, marginVertical: 4 },
  timelineContent: { flex: 1, paddingBottom: 14 },
  timelineContentLast: { paddingBottom: 4 },
  timelineCard: { backgroundColor: palette.white, borderRadius: 20, borderWidth: 1, borderColor: palette.line, padding: 16, gap: 8 },
  timelineTitle: { fontSize: 19, lineHeight: 25, fontFamily: font.heading, color: palette.navy },
  timelineBody: { gap: 10 },
  detailRow: { gap: 2, paddingTop: 6, borderTopWidth: 1, borderColor: palette.line },
  detailLabel: { color: palette.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  detailValue: { color: palette.ink, fontSize: 14, lineHeight: 21, fontFamily: font.body },
});
