import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiService } from '../../src/ApiService';
import { availability, destinationLocation, eventDate, type Event, type EventParticipantsResponse, type ParticipantTrust, type UserProfile } from '../../src/catalog';
import { ParticipantRow, PlusPill, QuotaProgressBar, StateView } from '../../src/components';
import { formatRupiah, PLATFORM_FEE_IDR } from '../../src/constants/visualAssets';
import { useSession } from '../../src/session';
import { colors, fonts, iconThemes, radius, shadows } from '../../src/theme/tokens';
import { Action, Copy, Feedback, Field, useResource } from '../../src/ui';

const QUICK_REVIEW_CHIPS = ['Tepat Waktu', 'Santun & Ramah', 'Menghargai Adat', 'Seru Diajak Diskusi'];
const DEMO_TICKET_PRICE = 50000;

export default function EventDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const token = session?.token;
  const load = useCallback((signal: AbortSignal) => ApiService.event(id, signal), [id]);
  const loadParticipants = useCallback((signal: AbortSignal) => ApiService.eventParticipants(id, token, signal), [id, token]);
  const loadProfile = useCallback((signal: AbortSignal) => token ? ApiService.profile(token, signal) : Promise.resolve(null), [token]);

  const { data, error, retry } = useResource<Event>(load, true);
  const participants = useResource<EventParticipantsResponse>(loadParticipants, true);
  const profile = useResource<UserProfile | null>(loadProfile, true);

  const [ratingTarget, setRatingTarget] = useState<ParticipantTrust | null>(null);
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');
  const [pendingRate, setPendingRate] = useState(false);
  const [rateError, setRateError] = useState('');

  const isPlusUser = profile.data?.subscriptionTier === 'PLUS';
  const feeAmount = isPlusUser ? 0 : PLATFORM_FEE_IDR;
  const totalAmount = DEMO_TICKET_PRICE + feeAmount;
  const alreadyJoined = Boolean(participants.data?.viewerIsParticipant);

  function openRateModal(person: ParticipantTrust) {
    setScore(5);
    setComment('');
    setRateError('');
    setRatingTarget(person);
  }

  function appendQuickChip(chip: string) {
    setComment(prev => {
      if (prev.includes(chip)) return prev;
      return prev.trim() ? `${prev.trim()}, ${chip}` : chip;
    });
  }

  async function submitRating() {
    if (!token || !ratingTarget || pendingRate) return;
    setPendingRate(true);
    setRateError('');
    try {
      await ApiService.rateParticipant(id, token, {
        targetUserId: ratingTarget.userId,
        score,
        comment: comment.trim(),
      });
      setRatingTarget(null);
      setComment('');
      participants.retry();
    } catch (err) {
      setRateError(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    } finally {
      setPendingRate(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {!data || error ? (
          <StateView
            mode={error ? 'error' : 'loading'}
            title={error ? 'Gagal memuat detail kegiatan' : 'Memuat detail kegiatan…'}
            message={error || undefined}
            onRetry={retry}
          />
        ) : (
          <>
            {/* Hero Card Kegiatan */}
            <View style={styles.card}>
              <View style={styles.tagRow}>
                <View style={styles.eventChip}>
                  <Ionicons name="calendar" size={12} color={iconThemes.event.color} />
                  <Text style={styles.eventChipText}>{data.isSample ? 'Lokakarya · Simulasi' : 'Kegiatan Komunitas'}</Text>
                </View>
                {isPlusUser ? <PlusPill label="Bebas Fee" /> : null}
              </View>
              <Text style={styles.title}>{data.title}</Text>
              <View style={styles.metaRow}>
                <Ionicons name="time-outline" size={16} color={colors.teal} />
                <Text style={styles.metaText}>{eventDate(data.startAt)}</Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={16} color={colors.orange} />
                <Text style={styles.metaText}>{data.destination.name} · {data.meetingPoint}</Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="business-outline" size={16} color={colors.textMuted} />
                <Text style={styles.metaText}>{destinationLocation(data.destination)}</Text>
              </View>
              <View style={{ paddingTop: 6 }}>
                <QuotaProgressBar
                  capacity={data.capacity}
                  registeredCount={data.registeredCount}
                  spotsLeft={data.spotsLeft}
                  registrationOpen={data.registrationOpen}
                />
              </View>
            </View>

            {/* Tentang */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Tentang Kegiatan</Text>
              <Copy>{data.description}</Copy>
              {data.isSample ? (
                <Text style={styles.sampleNote}>Kegiatan fiktif untuk demonstrasi aplikasi akademik.</Text>
              ) : null}
            </View>

            {/* Rincian Harga ala Checkout Traveloka */}
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <Ionicons name="receipt-outline" size={20} color={colors.iconGray} />
                <Text style={styles.cardTitle}>Rincian Biaya Sesi (Simulasi)</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Tiket Lokakarya Komunitas</Text>
                <Text style={styles.priceValue}>{formatRupiah(DEMO_TICKET_PRICE)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Biaya Platform</Text>
                {isPlusUser ? (
                  <View style={styles.feeFreeWrap}>
                    <Text style={styles.feeStrike}>{formatRupiah(PLATFORM_FEE_IDR)}</Text>
                    <Text style={styles.feeFree}>Rp0 · Trip Pass</Text>
                  </View>
                ) : (
                  <Text style={styles.priceValue}>{formatRupiah(PLATFORM_FEE_IDR)}</Text>
                )}
              </View>
              <View style={[styles.priceRow, styles.priceTotalRow]}>
                <Text style={styles.totalLabel}>Total Estimasi</Text>
                <Text style={styles.totalValue}>{formatRupiah(totalAmount)}</Text>
              </View>
            </View>

            {/* Daftar Peserta Cultural Social Trust */}
            <View style={{ gap: 10 }}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Peserta Terdaftar</Text>
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{participants.data?.items.length ?? 0} akun</Text>
                </View>
              </View>
              <Text style={styles.sectionSub}>
                Kenali sesama peserta lewat lencana reputasi & ulasan budaya. Email dan nomor HP disembunyikan.
              </Text>
              {!participants.data || participants.error ? (
                <StateView
                  mode={participants.error ? 'error' : 'loading'}
                  title={participants.error ? 'Gagal memuat daftar peserta' : 'Memuat peserta sesi…'}
                  message={participants.error || undefined}
                  onRetry={participants.retry}
                />
              ) : participants.data.items.length === 0 ? (
                <StateView
                  mode="empty"
                  icon="people-outline"
                  title="Belum ada peserta terdaftar"
                  message="Jadilah peserta pertama yang bergabung pada sesi ini."
                />
              ) : (
                participants.data.items.map(person => (
                  <ParticipantRow
                    key={person.userId}
                    person={person}
                    onOpenProfile={() => router.push({ pathname: '/user/[id]', params: { id: person.userId } })}
                    onOpenRate={() => openRateModal(person)}
                  />
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* Sticky Bottom Register Bar */}
      {data ? (
        <View style={[styles.stickyBar, { paddingBottom: Math.max(12, insets.bottom) }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stickyLabel}>Total Estimasi</Text>
            <Text style={styles.stickyPrice}>{formatRupiah(totalAmount)}</Text>
          </View>
          {alreadyJoined ? (
            <View style={styles.joinedBadge}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.joinedText}>Terdaftar ✓</Text>
            </View>
          ) : data.registrationOpen ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/event/register/[id]', params: { id } })}
              style={({ pressed }) => [styles.registerBtn, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.registerBtnText}>Daftar Sesi</Text>
            </Pressable>
          ) : (
            <View style={styles.closedBadge}>
              <Text style={styles.closedText}>{availability(data)}</Text>
            </View>
          )}
        </View>
      ) : null}

      {/* Bottom-Sheet Modal Two-Way Rating */}
      <Modal visible={Boolean(ratingTarget)} transparent animationType="slide" onRequestClose={() => { if (!pendingRate) setRatingTarget(null); }}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Tutup modal rating" onPress={() => { if (!pendingRate) setRatingTarget(null); }} />
          <View style={[styles.bottomSheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
            <View style={styles.sheetHandle} />
            <Text accessibilityRole="header" style={styles.sheetTitle}>
              Beri Rating · {ratingTarget?.fullName ?? ''}
            </Text>
            <Copy>Penilaian dua arah membantu membangun kepercayaan komunitas budaya.</Copy>
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map(val => (
                <Pressable
                  key={val}
                  accessibilityRole="button"
                  accessibilityLabel={`${val} bintang`}
                  onPress={() => setScore(val)}
                  style={styles.starBtn}
                >
                  <Ionicons name={val <= score ? 'star' : 'star-outline'} size={34} color={colors.star} />
                </Pressable>
              ))}
            </View>
            <Text style={styles.quickLabel}>Pilih catatan cepat:</Text>
            <View style={styles.quickChipRow}>
              {QUICK_REVIEW_CHIPS.map(chip => {
                const active = comment.includes(chip);
                return (
                  <Pressable key={chip} onPress={() => appendQuickChip(chip)} style={[styles.quickChip, active && styles.quickChipActive]}>
                    <Text style={[styles.quickChipText, active && styles.quickChipTextActive]}>{chip}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Field label="Komentar (opsional)" value={comment} onChangeText={setComment}
              placeholder="Ceritakan pengalaman interaksi selama sesi…" maxLength={400} editable={!pendingRate} />
            {rateError ? <Feedback message={rateError} /> : null}
            <View style={styles.sheetActions}>
              <View style={{ flex: 1 }}>
                <Action label="Batal" variant="secondary" disabled={pendingRate} onPress={() => setRatingTarget(null)} />
              </View>
              <View style={{ flex: 2 }}>
                <Action label={pendingRate ? 'Mengirim…' : 'Kirim Rating'} disabled={pendingRate} onPress={submitRating} icon="star" />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 110, width: '100%', maxWidth: 680, alignSelf: 'center' },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 10, ...shadows.card,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  eventChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.surfaceMuted, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4,
  },
  eventChipText: { color: '#1E293B', fontSize: 11, fontWeight: '800' },
  title: { fontSize: 22, fontFamily: fonts.heading, color: colors.textPrimary, lineHeight: 29 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { flex: 1, fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary },
  sampleNote: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { fontSize: 13, color: colors.textSecondary },
  priceValue: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  feeFreeWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feeStrike: { fontSize: 12, color: colors.textLight, textDecorationLine: 'line-through' },
  feeFree: { fontSize: 13, fontWeight: '800', color: colors.success },
  priceTotalRow: { paddingTop: 10, borderTopWidth: 1, borderColor: colors.border },
  totalLabel: { fontSize: 14, fontFamily: fonts.heading, color: colors.textPrimary },
  totalValue: { fontSize: 17, fontFamily: fonts.heading, color: colors.orange },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 18, fontFamily: fonts.heading, color: colors.textPrimary },
  countPill: { backgroundColor: colors.tealSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  countPillText: { color: colors.teal, fontSize: 12, fontWeight: '800' },
  sectionSub: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  stickyBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border,
    paddingHorizontal: 16, paddingTop: 12, ...shadows.tabBar,
  },
  stickyLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '700' },
  stickyPrice: { fontSize: 17, fontFamily: fonts.heading, color: colors.orange },
  registerBtn: {
    backgroundColor: colors.orange, borderRadius: radius.button,
    paddingHorizontal: 22, paddingVertical: 12, ...shadows.button,
  },
  registerBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  joinedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.successSoft, borderWidth: 1, borderColor: colors.successBorder,
    borderRadius: radius.button, paddingHorizontal: 16, paddingVertical: 10,
  },
  joinedText: { color: colors.success, fontSize: 14, fontWeight: '800' },
  closedBadge: { backgroundColor: colors.surfaceMuted, borderRadius: radius.button, paddingHorizontal: 14, paddingVertical: 10 },
  closedText: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'flex-end' },
  bottomSheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26,
    paddingHorizontal: 20, paddingTop: 12, gap: 12, ...shadows.floating,
  },
  sheetHandle: { width: 42, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: 'center', marginBottom: 4 },
  sheetTitle: { fontSize: 19, fontFamily: fonts.heading, color: colors.textPrimary },
  starRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingVertical: 4 },
  starBtn: { padding: 4 },
  quickLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  quickChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: {
    backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6,
  },
  quickChipActive: { backgroundColor: colors.orangeSoft, borderColor: colors.orangeBorder },
  quickChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  quickChipTextActive: { color: colors.orangeDark, fontWeight: '700' },
  sheetActions: { flexDirection: 'row', gap: 10, paddingTop: 4 },
});
