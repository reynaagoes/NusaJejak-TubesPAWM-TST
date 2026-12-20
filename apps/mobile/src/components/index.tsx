import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentProps, type PropsWithChildren } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBookmarks } from '../bookmarks';
import { availability, destinationLocation, type BadgeTier, type Destination, type Event, type ParticipantTrust, type UserProfile } from '../catalog';
import {
  avatarColorFor,
  eventDateBadge,
  initialsFor,
  resolveDestinationCover,
  resolveEventCover,
  resolveFallbackVisual,
} from '../constants/visualAssets';
import { badgeTierStyles, colors, fonts, gradients, iconThemes, radius, shadows } from '../theme/tokens';
import { Action, Feedback } from '../ui';
import { computePassportXp, XP_MILESTONES, XP_RULES } from '../utils/passportXp';
import { TIER_EMBLEM_STYLES, TierEmblem } from './TierEmblem';

export { TierEmblem };

export function GradientHeader({
  children,
  curved = false,
  colorsList = gradients.heroNavy,
  style,
}: PropsWithChildren<{
  curved?: boolean;
  colorsList?: readonly [string, string, ...string[]];
  style?: object;
}>) {
  return (
    <View style={[styles.gradientHeader, { backgroundColor: colorsList[0] }, curved && styles.gradientCurved, style]}>
      {children}
    </View>
  );
}

export function BadgeTierPill({ badge, showLevel = false }: { badge: BadgeTier; showLevel?: boolean }) {
  const theme = badgeTierStyles[badge.code] ?? badgeTierStyles.BRONZE;
  return (
    <View style={[styles.badgePill, { backgroundColor: theme.bg, borderColor: theme.border }]}>
      <Ionicons name={theme.icon} size={13} color={theme.text} />
      <Text style={[styles.badgeText, { color: theme.text }]}>
        {showLevel ? `Lv.${badge.level} · ` : ''}{badge.name}
      </Text>
    </View>
  );
}

export function PlusPill({ label = 'Trip Pass' }: { label?: string }) {
  return (
    <View style={styles.plusPill}>
      <Ionicons name="sparkles" size={11} color={colors.orangeDark} />
      <Text style={styles.plusPillText}>{label}</Text>
    </View>
  );
}

export function QuotaProgressBar({ capacity, registeredCount, spotsLeft, registrationOpen }: {
  capacity?: number | null;
  registeredCount?: number;
  spotsLeft: number | null;
  registrationOpen: boolean;
}) {
  const total = typeof capacity === 'number' && capacity > 0 ? capacity : null;
  const used = typeof registeredCount === 'number' ? Math.max(0, registeredCount) : 0;
  const ratio = total ? Math.min(1, used / total) : 0;
  const barColor = !registrationOpen || spotsLeft === 0 ? colors.danger
    : spotsLeft !== null && spotsLeft <= 3 ? colors.warning
      : colors.success;
  const label = !registrationOpen ? 'Pendaftaran ditutup'
    : spotsLeft === 0 ? 'Kuota penuh'
      : spotsLeft === null ? 'Kuota terbuka'
        : `Sisa ${spotsLeft} tempat`;

  return (
    <View style={styles.quotaWrap}>
      <View style={styles.quotaTop}>
        <Text style={[styles.quotaLabel, { color: barColor }]}>{label}</Text>
        {total ? <Text style={styles.quotaMeta}>{used}/{total} terisi</Text> : null}
      </View>
      <View style={styles.quotaTrack}>
        <View style={[styles.quotaFill, { width: `${Math.max(8, Math.round(ratio * 100))}%`, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

export function VisualCover({
  destination,
  height = 160,
  topLeftBadge,
  showBookmark = false,
  bookmarkId,
  bookmarkName,
  children,
}: PropsWithChildren<{
  destination: { id: string; slug?: string; name: string; category?: string; coverAsset?: string | null; coverImageUrl?: string | null };
  height?: number;
  topLeftBadge?: string;
  showBookmark?: boolean;
  bookmarkId?: string;
  bookmarkName?: string;
}>) {
  const source = resolveDestinationCover(destination);
  const [failed, setFailed] = useState(false);
  const fallback = resolveFallbackVisual(destination.category || destination.name);
  const { ids, status, toggle } = useBookmarks();
  const saved = bookmarkId ? ids.includes(bookmarkId) : false;
  const saving = useRef(false);

  async function onToggleBookmark() {
    if (!bookmarkId || saving.current || status !== 'ready') return;
    saving.current = true;
    try { await toggle(bookmarkId); }
    finally { saving.current = false; }
  }

  return (
    <View style={[styles.coverBox, { height }]}>
      {source && !failed ? (
        <Image
          source={source}
          style={styles.coverImage}
          resizeMode="cover"
          accessibilityLabel={`Foto ${destination.name}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <LinearGradient colors={fallback.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.coverImage, styles.fallbackCover]}>
          <Ionicons name={fallback.icon} size={40} color="rgba(255,255,255,0.85)" />
        </LinearGradient>
      )}
      <LinearGradient
        colors={['rgba(15,23,42,0.0)', 'rgba(15,23,42,0.28)']}
        style={styles.coverScrim}
        pointerEvents="none"
      />
      {topLeftBadge ? (
        <View style={styles.coverTopLeft}>
          <Ionicons name="location-outline" size={12} color={colors.iconGray} />
          <Text style={styles.coverBadgeText} numberOfLines={1}>{topLeftBadge}</Text>
        </View>
      ) : null}
      {showBookmark && bookmarkId ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? `Hapus ${bookmarkName ?? 'destinasi'} dari tersimpan` : `Simpan ${bookmarkName ?? 'destinasi'}`}
          disabled={status !== 'ready'}
          onPress={onToggleBookmark}
          style={({ pressed }) => [styles.bookmarkBtn, pressed && { opacity: 0.75 }]}
        >
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={18} color={saved ? colors.orange : colors.iconGray} />
        </Pressable>
      ) : null}
      {children}
    </View>
  );
}

export function DestinationCard({ destination, variant = 'list' }: { destination: Destination; variant?: 'carousel' | 'list' }) {
  const router = useRouter();
  const isCarousel = variant === 'carousel';
  const [error, setError] = useState('');

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Lihat ${destination.name}`}
      onPress={() => {
        setError('');
        router.push({ pathname: '/destination/[id]', params: { id: destination.id } });
      }}
      style={({ pressed }) => [
        styles.destCard,
        isCarousel && styles.destCardCarousel,
        pressed && styles.pressed,
      ]}
    >
      <VisualCover
        destination={destination}
        height={isCarousel ? 138 : 172}
        topLeftBadge={destination.province}
        showBookmark
        bookmarkId={destination.id}
        bookmarkName={destination.name}
      />
      <View style={styles.destBody}>
        <View style={styles.rowBetween}>
          <View style={styles.categoryChip}>
            <Text style={styles.categoryChipText}>{destination.category}</Text>
          </View>
          {destination.isSample ? <Text style={styles.sampleLabel}>Contoh</Text> : null}
        </View>
        <Text style={styles.destTitle} numberOfLines={1}>{destination.name}</Text>
        <View style={styles.locRow}>
          <Ionicons name="location-outline" size={13} color={colors.iconGray} />
          <Text style={styles.locText} numberOfLines={1}>{destinationLocation(destination)}</Text>
        </View>
        <Text style={styles.destSummary} numberOfLines={2}>{destination.summary}</Text>
        {!isCarousel ? <Text style={styles.cardCta}>Jelajahi cerita →</Text> : null}
        {error ? <Feedback message={error} /> : null}
      </View>
    </Pressable>
  );
}

export function EventCard({ event, isPlusUser = false }: { event: Event; isPlusUser?: boolean }) {
  const router = useRouter();
  const badge = eventDateBadge(event.startAt);
  const thumbSource = resolveEventCover(event);
  const [thumbFailed, setThumbFailed] = useState(false);
  const fallback = resolveFallbackVisual(event.title);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Lihat ${event.title}`}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      style={({ pressed }) => [styles.eventCard, pressed && styles.pressed]}
    >
      <View style={styles.eventTopRow}>
        <View style={styles.eventThumb}>
          {thumbSource && !thumbFailed ? (
            <Image source={thumbSource} style={styles.coverImage} resizeMode="cover" onError={() => setThumbFailed(true)} />
          ) : (
            <LinearGradient colors={fallback.colors} style={[styles.coverImage, styles.fallbackCover]}>
              <Ionicons name={fallback.icon} size={22} color="#FFFFFF" />
            </LinearGradient>
          )}
          <View style={styles.dateBadge}>
            <Text style={styles.dateDay}>{badge.day}</Text>
            <Text style={styles.dateMonth}>{badge.month}</Text>
          </View>
        </View>
        <View style={styles.eventInfo}>
          <View style={styles.rowWrap}>
            <View style={styles.eventCategoryPill}>
              <Text style={styles.eventCategoryText}>{event.isSample ? 'Lokakarya · Simulasi' : 'Kegiatan Budaya'}</Text>
            </View>
            {isPlusUser ? (
              <View style={styles.freeFeePill}>
                <Ionicons name="checkmark-circle" size={11} color={colors.success} />
                <Text style={styles.freeFeeText}>Bebas Fee</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.eventTitle} numberOfLines={2}>{event.title}</Text>
          <View style={styles.locRow}>
            <Ionicons name="pin-outline" size={13} color={colors.iconGray} />
            <Text style={styles.locText} numberOfLines={1}>{event.destination.name} · {event.meetingPoint}</Text>
          </View>
          <Text style={styles.eventTime}>{badge.time}</Text>
        </View>
      </View>
      <View style={styles.eventBottom}>
        <View style={{ flex: 1 }}>
          <QuotaProgressBar
            capacity={event.capacity}
            registeredCount={event.registeredCount}
            spotsLeft={event.spotsLeft}
            registrationOpen={event.registrationOpen}
          />
        </View>
        <View style={styles.eventDetailBtn}>
          <Text style={styles.eventDetailBtnText}>Lihat Detail</Text>
        </View>
      </View>
      <View style={styles.eventMetaFooter}>
        <View style={styles.avatarStack}>
          {['#F1F5F9', '#FFF4EE', '#E2E8F0'].map((bg, i) => (
            <View key={i} style={[styles.miniAvatar, { backgroundColor: bg, marginLeft: i === 0 ? 0 : -8 }]}>
              <Ionicons name="person" size={10} color={colors.navy} />
            </View>
          ))}
          <Text style={styles.avatarStackText}>
            {event.registeredCount ? `${event.registeredCount} peserta bergabung` : availability(event)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export function ParticipantRow({ person, onOpenProfile, onOpenRate }: {
  person: ParticipantTrust;
  onOpenProfile: () => void;
  onOpenRate?: () => void;
}) {
  const av = avatarColorFor(person.userId);
  return (
    <Pressable onPress={onOpenProfile} style={({ pressed }) => [styles.participantCard, pressed && styles.pressed]}>
      <View style={styles.participantTop}>
        <View style={[styles.avatar, { backgroundColor: av.bg }]}>
          <Text style={[styles.avatarText, { color: av.text }]}>{initialsFor(person.fullName)}</Text>
        </View>
        <View style={styles.participantMain}>
          <View style={styles.rowWrap}>
            <Text style={styles.participantName} numberOfLines={1}>{person.fullName}</Text>
            {person.isSelf ? <Text style={styles.selfBadge}>Anda</Text> : null}
            {person.subscriptionTier === 'PLUS' ? <PlusPill label="Trip Pass" /> : null}
          </View>
          <View style={styles.rowWrap}>
            <TierEmblem code={person.badge.code} size={26} />
            <BadgeTierPill badge={person.badge} />
            <View style={styles.starInline}>
              <Ionicons name="star" size={13} color={colors.star} />
              <Text style={styles.starText}>
                {person.ratingCount > 0 ? `${person.avgRating.toFixed(1)} (${person.ratingCount})` : 'Baru'}
              </Text>
            </View>
          </View>
          {person.bio ? <Text style={styles.participantBio} numberOfLines={2}>{person.bio}</Text> : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
      </View>
      <View style={styles.participantFooter}>
        <Text style={styles.participantMeta}>
          {person.completedEventsCount} sesi · {person.provincesVisitedCount} provinsi · {person.participants} tempat
        </Text>
        {person.canRate && onOpenRate ? (
          <Pressable
            accessibilityRole="button"
            onPress={event => { event.stopPropagation(); onOpenRate(); }}
            style={styles.rateBtn}
          >
            <Ionicons name="star-outline" size={13} color={colors.orange} />
            <Text style={styles.rateBtnText}>Beri Rating</Text>
          </Pressable>
        ) : null}
      </View>
      {person.myRating ? (
        <View style={styles.myRatingBox}>
          <Ionicons name="checkmark-circle" size={14} color={colors.success} />
          <Text style={styles.myRatingText}>
            Rating Anda: ★ {person.myRating.score}/5{person.myRating.comment ? ` · "${person.myRating.comment}"` : ''}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function PassportProgressCard({ profile, onOpenPublic }: { profile: UserProfile; onOpenPublic: () => void }) {
  const [showHowXp, setShowHowXp] = useState(false);
  const xp = computePassportXp({
    completedEventsCount: profile.completedEventsCount,
    provincesVisitedCount: profile.provincesVisitedCount,
    ratingCount: profile.ratingCount,
    avgRating: profile.avgRating,
  });
  const activeEmblemTheme = TIER_EMBLEM_STYLES[xp.code];
  const progressPct = Math.max(8, Math.round(xp.progressRatio * 100));

  return (
    <View style={styles.passportCard}>
      <View style={styles.rowBetween}>
        <View style={styles.passportTitleWrap}>
          <TierEmblem code={profile.badge.code} size={58} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.passportEyebrow}>PASPOR BUDAYA · POIN JEJAK</Text>
            <Text style={styles.passportName}>Tier {profile.badge.level} · {profile.badge.name}</Text>
            <Text style={styles.xpHeadline}>
              {xp.nextTierXp !== null ? `${xp.currentXp} / ${xp.nextTierXp} XP` : `${xp.currentXp} XP · Maksimal`}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.passportBenefit}>{profile.badge.benefit}</Text>

      <View style={styles.passportProgressWrap}>
        <View style={styles.rowBetween}>
          <Text style={styles.passportProgressLabel}>
            {xp.nextTierName && xp.nextTierCode
              ? `Butuh ${xp.xpToNextTier} XP lagi untuk naik ke ${xp.nextTierName} (${xp.nextTierCode})`
              : 'Selamat! Anda mencapai tier Duta Budaya (Platinum)'}
          </Text>
        </View>

        {/* Gradient XP Progress Bar */}
        <View style={styles.passportTrack}>
          <LinearGradient
            colors={activeEmblemTheme.ring}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.passportFill, { width: `${progressPct}%` }]}
          />
        </View>

        {/* Milestone Dots (Bronze -> Silver -> Gold -> Platinum) */}
        <View style={styles.milestoneRow}>
          {XP_MILESTONES.map(m => {
            const reached = xp.currentXp >= m.minXp;
            const dotTheme = TIER_EMBLEM_STYLES[m.code];
            return (
              <View key={m.code} style={styles.milestoneItem}>
                <View style={[
                  styles.milestoneDot,
                  reached && { backgroundColor: dotTheme.ring[0], borderColor: dotTheme.ring[1] },
                ]} />
                <Text style={[styles.milestoneLabel, reached && { color: colors.textPrimary, fontWeight: '800' }]}>
                  {m.name}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.statGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>
            {profile.ratingCount > 0 ? `★ ${profile.avgRating.toFixed(1)}` : '—'}
          </Text>
          <Text style={styles.statLabel}>Rating ({profile.ratingCount})</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{profile.completedEventsCount}</Text>
          <Text style={styles.statLabel}>Sesi Selesai</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{profile.provincesVisitedCount}</Text>
          <Text style={styles.statLabel}>Provinsi</Text>
        </View>
      </View>

      {/* Collapsible Cara Mendapatkan XP */}
      <Pressable
        accessibilityRole="button"
        onPress={() => setShowHowXp(prev => !prev)}
        style={styles.howXpToggle}
      >
        <View style={styles.rowWrap}>
          <Ionicons name="sparkles-outline" size={16} color={iconThemes.passport.color} />
          <Text style={styles.howXpTitle}>Cara Mendapatkan XP</Text>
        </View>
        <Ionicons name={showHowXp ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </Pressable>
      {showHowXp ? (
        <View style={styles.howXpList}>
          <HowXpItem icon="calendar" theme={iconThemes.event} label="Selesaikan kegiatan budaya" points={`+${XP_RULES.perEvent} XP`} />
          <HowXpItem icon="location" theme={iconThemes.explore} label="Jelajahi provinsi baru" points={`+${XP_RULES.perProvince} XP`} />
          <HowXpItem icon="star" theme={iconThemes.star} label="Terima ulasan/rating baik" points={`+${XP_RULES.perRating} XP`} />
          <HowXpItem icon="trophy" theme={iconThemes.passport} label="Bonus reputasi tinggi (≥ 4.5)" points={`+${XP_RULES.highRatingBonus} XP`} />
        </View>
      ) : null}

      <View style={styles.meritNote}>
        <Ionicons name="shield-checkmark-outline" size={14} color={colors.iconGray} />
        <Text style={styles.meritNoteText}>Diraih dari partisipasi & reputasi, bukan berbayar.</Text>
      </View>
      <Action label="Lihat profil publik saya" variant="light" compact icon="person-circle-outline" onPress={onOpenPublic} />
    </View>
  );
}

function HowXpItem({ icon, theme, label, points }: {
  icon: ComponentProps<typeof Ionicons>['name'];
  theme: { color: string; bg: string };
  label: string;
  points: string;
}) {
  return (
    <View style={styles.howXpRow}>
      <View style={styles.howXpIconWrap}>
        <Ionicons name={icon} size={17} color={theme.color} />
      </View>
      <Text style={styles.howXpLabel}>{label}</Text>
      <Text style={styles.howXpPoints}>{points}</Text>
    </View>
  );
}

export type TripPassPlan = '30_DAYS' | '1_YEAR';

export function NusaJejakPlusCard({ active, activePlan = '30_DAYS', selectedPlan, onSelectPlan, startedAt, busy, onToggle }: {
  active: boolean;
  activePlan?: TripPassPlan;
  selectedPlan?: TripPassPlan;
  onSelectPlan?: (plan: TripPassPlan) => void;
  startedAt: string | null;
  busy: boolean;
  onToggle: (activate: boolean, plan: TripPassPlan) => void;
}) {
  const [localPlan, setLocalPlan] = useState<TripPassPlan>('30_DAYS');
  const plan = selectedPlan ?? localPlan;
  const setPlan = (next: TripPassPlan) => {
    setLocalPlan(next);
    onSelectPlan?.(next);
  };
  const isYearly = plan === '1_YEAR';
  const activeLabel = activePlan === '1_YEAR' ? 'Pass 1 Tahun Aktif' : 'Trip Pass 30 Hari Aktif';
  const perks = [
    isYearly
      ? 'Bebas platform fee Rp3.000 di semua pendaftaran selama 1 tahun'
      : 'Bebas platform fee Rp3.000 di semua pendaftaran selama 30 hari',
    'Prioritas antrean kuota lokakarya terbatas',
    'Orkestrasi penuh Rangkai Jejak (Senandika Sunyi + NEX)',
    'Akses penuh riwayat jejak budaya pada Profil Publik Peserta',
  ];
  return (
    <View style={[styles.plusCard, { backgroundColor: colors.navy }]}>
      <View style={styles.rowBetween}>
        <View style={styles.plusHeaderLeft}>
          <Ionicons name="sparkles-outline" size={20} color={colors.orangeLight} />
          <View>
            <Text style={styles.plusEyebrow}>{isYearly ? 'PENJELAJAH RUTIN' : 'OPSIONAL SAAT LIBURAN'}</Text>
            <Text style={styles.plusTitle}>NusaJejak Trip Pass</Text>
          </View>
        </View>
        <View style={[styles.plusStatusBadge, active && styles.plusStatusActive]}>
          <Text style={[styles.plusStatusText, active && styles.plusStatusTextActive]}>
            {active ? activeLabel : 'GRATIS'}
          </Text>
        </View>
      </View>

      {/* Segmented Plan Toggle */}
      <View style={styles.planToggle}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPlan('30_DAYS')}
          style={[styles.planOption, !isYearly && styles.planOptionActive]}
        >
          <Text style={[styles.planOptionLabel, !isYearly && styles.planOptionLabelActive]}>30 Hari</Text>
          <Text style={[styles.planOptionSub, !isYearly && styles.planOptionSubActive]}>Rp15.000</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPlan('1_YEAR')}
          style={[styles.planOption, isYearly && styles.planOptionActive]}
        >
          <View style={styles.planLabelRow}>
            <Text style={[styles.planOptionLabel, isYearly && styles.planOptionLabelActive]}>1 Tahun</Text>
            <View style={styles.savePill}>
              <Text style={styles.savePillText}>Hemat 73%</Text>
            </View>
          </View>
          <Text style={[styles.planOptionSub, isYearly && styles.planOptionSubActive]}>Rp49.000</Text>
        </Pressable>
      </View>

      <Text style={styles.plusPrice}>
        {isYearly ? 'Rp49.000' : 'Rp15.000'}
        <Text style={styles.plusPriceUnit}>{isYearly ? ' / tahun' : ' / 30 hari'}</Text>
      </Text>
      {isYearly ? (
        <Text style={styles.plusEquiv}>Setara Rp4.083/bulan · untuk penjelajah rutin</Text>
      ) : null}
      <Text style={styles.plusSubNote}>
        {isYearly
          ? 'Satu kali bayar untuk 12 bulan penuh, tanpa perpanjangan otomatis. Pendapatan utama platform berasal dari kemitraan komunitas.'
          : 'Sekali bayar saat liburan, tanpa perpanjangan otomatis. Pendapatan utama platform berasal dari kemitraan komunitas; Trip Pass adalah opsi hemat bagi wisatawan aktif.'}
      </Text>
      <View style={styles.plusPerks}>
        {perks.map((perk, idx) => (
          <View key={idx} style={styles.perkRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.orangeLight} />
            <Text style={styles.perkText}>{perk}</Text>
          </View>
        ))}
      </View>
      <View style={styles.plusCompare}>
        <View style={styles.plusCompareCol}>
          <Text style={styles.plusCompareTitle}>Gratis</Text>
          <Text style={styles.plusCompareItem}>• Katalog & Paspor XP</Text>
          <Text style={styles.plusCompareItem}>• Fee Rp3.000/sesi</Text>
        </View>
        <View style={[styles.plusCompareCol, styles.plusCompareDivider]}>
          <Text style={[styles.plusCompareTitle, { color: colors.orangeLight }]}>
            {isYearly ? 'Pass Tahunan (1 Tahun)' : 'Trip Pass (30 Hari)'}
          </Text>
          <Text style={styles.plusCompareItem}>• Bebas Fee Rp3.000</Text>
          <Text style={styles.plusCompareItem}>• Prioritas & Rangkai Jejak</Text>
        </View>
      </View>
      {active && startedAt ? (
        <Text style={styles.plusSince}>Aktif sejak {startedAt.slice(0, 10)}</Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => onToggle(!active, plan)}
        style={({ pressed }) => [
          styles.plusBtn,
          active && styles.plusBtnActive,
          pressed && !busy && styles.pressed,
          busy && { opacity: 0.6 },
        ]}
      >
        <Text style={[styles.plusBtnText, active && { color: '#FFFFFF' }]}>
          {busy
            ? 'Memproses…'
            : active
              ? `Nonaktifkan ${activePlan === '1_YEAR' ? 'Pass 1 Tahun' : 'Trip Pass'} (Kembali ke Gratis)`
              : isYearly
                ? 'Aktifkan Pass 1 Tahun (Simulasi)'
                : 'Aktifkan Trip Pass 30 Hari (Simulasi)'}
        </Text>
      </Pressable>
    </View>
  );
}

export function StateView({ mode, title, message, icon, onRetry }: {
  mode: 'loading' | 'empty' | 'error';
  title?: string;
  message?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  onRetry?: () => void;
}) {
  if (mode === 'loading') {
    return (
      <View style={styles.stateBox}>
        <View style={[styles.stateIconCircle, { backgroundColor: colors.tealSoft }]}>
          <ActivityIndicator color={colors.teal} />
        </View>
        <Text style={styles.stateTitle}>{title ?? 'Memuat data…'}</Text>
        {message ? <Text style={styles.stateMessage}>{message}</Text> : null}
      </View>
    );
  }
  const isError = mode === 'error';
  return (
    <View style={styles.stateBox}>
      <View style={[styles.stateIconCircle, { backgroundColor: isError ? colors.dangerSoft : colors.surfaceMuted }]}>
        <Ionicons
          name={icon ?? (isError ? 'cloud-offline-outline' : 'compass-outline')}
          size={26}
          color={isError ? colors.danger : colors.navy}
        />
      </View>
      <Text style={styles.stateTitle}>{title ?? (isError ? 'Terjadi kendala' : 'Belum ada data')}</Text>
      {message ? <Text style={styles.stateMessage}>{message}</Text> : null}
      {onRetry ? <Action label="Coba Muat Ulang" variant="teal" compact icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gradientHeader: { overflow: 'hidden', position: 'relative' },
  gradientCurved: { borderBottomLeftRadius: radius.headerCurve, borderBottomRightRadius: radius.headerCurve },
  badgePill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill,
    borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  plusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill,
    backgroundColor: colors.orangeSoft, borderWidth: 1, borderColor: colors.orangeBorder,
    paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start',
  },
  plusPillText: { color: colors.orangeDark, fontSize: 11, fontWeight: '800' },
  quotaWrap: { gap: 4 },
  quotaTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quotaLabel: { fontSize: 12, fontWeight: '700' },
  quotaMeta: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  quotaTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  quotaFill: { height: 6, borderRadius: 3 },
  coverBox: { width: '100%', overflow: 'hidden', backgroundColor: colors.navyDark, position: 'relative' },
  coverImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  fallbackCover: { alignItems: 'center', justifyContent: 'center' },
  coverScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%' },
  coverTopLeft: {
    position: 'absolute', top: 10, left: 10, maxWidth: '72%',
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.pill,
    paddingHorizontal: 9, paddingVertical: 4,
  },
  coverBadgeText: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
  bookmarkBtn: {
    position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center',
    ...shadows.card,
  },
  destCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden', ...shadows.card,
  },
  destCardCarousel: { width: 252 },
  destBody: { padding: 13, gap: 5 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  categoryChip: {
    backgroundColor: colors.surfaceMuted, borderRadius: radius.pill,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  categoryChipText: { color: '#1E293B', fontSize: 11, fontWeight: '700' },
  sampleLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  destTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary, lineHeight: 22 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locText: { flex: 1, fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  destSummary: { fontSize: 13, color: colors.textSecondary, lineHeight: 19, fontFamily: fonts.body },
  cardCta: { color: colors.orangeDark, fontWeight: '700', fontSize: 13, marginTop: 2 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  eventCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 13, gap: 10, ...shadows.card,
  },
  eventTopRow: { flexDirection: 'row', gap: 12 },
  eventThumb: { width: 92, height: 96, borderRadius: 14, overflow: 'hidden', position: 'relative' },
  dateBadge: {
    position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, alignItems: 'center',
  },
  dateDay: { fontSize: 13, fontFamily: fonts.heading, color: colors.orange, lineHeight: 15 },
  dateMonth: { fontSize: 9, fontWeight: '800', color: colors.textPrimary },
  eventInfo: { flex: 1, gap: 4 },
  eventCategoryPill: { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  eventCategoryText: { color: '#1E293B', fontSize: 10, fontWeight: '800' },
  freeFeePill: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.successSoft, borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 2,
  },
  freeFeeText: { color: colors.success, fontSize: 10, fontWeight: '800' },
  eventTitle: { fontSize: 15, fontFamily: fonts.heading, color: colors.textPrimary, lineHeight: 20 },
  eventTime: { fontSize: 12, color: colors.teal, fontWeight: '700' },
  eventBottom: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eventDetailBtn: { backgroundColor: colors.orange, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  eventDetailBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  eventMetaFooter: { paddingTop: 8, borderTopWidth: 1, borderColor: colors.border },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  miniAvatar: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarStackText: { marginLeft: 8, fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  participantCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 14, gap: 10, ...shadows.card,
  },
  participantTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontFamily: fonts.heading },
  participantMain: { flex: 1, gap: 5 },
  participantName: { fontSize: 15, fontFamily: fonts.heading, color: colors.textPrimary },
  selfBadge: {
    backgroundColor: colors.tealSoft, color: colors.teal, fontSize: 10, fontWeight: '800',
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill,
  },
  starInline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  starText: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  participantBio: { fontSize: 12, color: colors.textSecondary, lineHeight: 17 },
  participantFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 8, borderTopWidth: 1, borderColor: colors.border,
  },
  participantMeta: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  rateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.orangeSoft, borderWidth: 1, borderColor: colors.orangeBorder,
    borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5,
  },
  rateBtnText: { color: colors.orange, fontSize: 12, fontWeight: '700' },
  myRatingBox: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.successSoft, borderRadius: 10, padding: 8,
  },
  myRatingText: { flex: 1, fontSize: 12, color: '#065F46', fontWeight: '600' },
  passportCard: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 12, ...shadows.card,
  },
  passportTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  passportIconBox: {
    width: 44, height: 44, borderRadius: 14, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  passportEyebrow: { fontSize: 10, fontWeight: '800', color: colors.orangeDark, letterSpacing: 1 },
  passportName: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary },
  xpHeadline: { fontSize: 13, fontWeight: '800', color: colors.navy },
  passportBenefit: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  passportProgressWrap: { gap: 8, backgroundColor: colors.surfaceSoft, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border },
  passportProgressLabel: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  passportProgressValue: { fontSize: 12, fontWeight: '800', color: colors.teal },
  passportTrack: { height: 9, borderRadius: 5, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  passportFill: { height: 9, borderRadius: 5 },
  milestoneRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  milestoneItem: { alignItems: 'center', gap: 4, flex: 1 },
  milestoneDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.borderStrong, borderWidth: 1.5, borderColor: colors.surface },
  milestoneLabel: { fontSize: 9, fontWeight: '700', color: colors.textMuted },
  howXpToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surfaceSoft, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  howXpTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  howXpList: { gap: 10, paddingHorizontal: 2 },
  howXpRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24 },
  howXpIconWrap: { width: 22, alignItems: 'center', justifyContent: 'center' },
  howXpLabel: { flex: 1, fontSize: 12, color: colors.textSecondary, fontWeight: '600', lineHeight: 16 },
  howXpPoints: { fontSize: 12, fontFamily: fonts.heading, color: colors.navy },
  planToggle: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 4, gap: 6 },
  planOption: { flex: 1, borderRadius: 9, paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', gap: 2 },
  planOptionActive: { backgroundColor: colors.orangeSoft },
  planLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  planOptionLabel: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.88)' },
  planOptionLabelActive: { color: colors.navy },
  planOptionSub: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.72)' },
  planOptionSubActive: { color: colors.orange },
  savePill: { backgroundColor: colors.orange, borderRadius: radius.pill, paddingHorizontal: 5, paddingVertical: 1 },
  savePillText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  plusEquiv: { fontSize: 12, color: colors.orangeLight, fontWeight: '700', marginTop: -8 },
  plusSubNote: { fontSize: 12, color: 'rgba(255,255,255,0.82)', lineHeight: 17 },
  statGrid: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1, alignItems: 'center', backgroundColor: colors.surfaceSoft,
    borderRadius: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.border,
  },
  statNum: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary },
  statLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600', marginTop: 2 },
  meritNote: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meritNoteText: { fontSize: 12, color: colors.teal, fontWeight: '600', flex: 1 },
  plusCard: { borderRadius: radius.card, padding: 18, gap: 12, ...shadows.floating },
  plusHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  crownCircle: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(242, 116, 53, 0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  plusEyebrow: { fontSize: 10, fontWeight: '800', color: colors.orangeLight, letterSpacing: 1 },
  plusTitle: { fontSize: 20, fontFamily: fonts.heading, color: '#FFFFFF' },
  plusStatusBadge: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  plusStatusActive: { backgroundColor: colors.orangeBright },
  plusStatusText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  plusStatusTextActive: { color: '#FFFFFF' },
  plusPrice: { fontSize: 26, fontFamily: fonts.heading, color: '#FFFFFF' },
  plusPriceUnit: { fontSize: 13, fontFamily: fonts.body, color: 'rgba(255,255,255,0.82)' },
  plusPerks: { gap: 7 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  perkText: { flex: 1, fontSize: 13, color: '#F8FAFC', fontWeight: '600' },
  plusCompare: {
    flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12, padding: 10, gap: 10,
  },
  plusCompareCol: { flex: 1, gap: 3 },
  plusCompareDivider: { borderLeftWidth: 1, borderColor: 'rgba(255,255,255,0.18)', paddingLeft: 10 },
  plusCompareTitle: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  plusCompareItem: { fontSize: 11, color: 'rgba(255,255,255,0.86)' },
  plusSince: { fontSize: 11, color: colors.orangeLight, fontWeight: '600' },
  plusBtn: {
    backgroundColor: colors.orangeSoft, borderRadius: radius.button, minHeight: 46,
    alignItems: 'center', justifyContent: 'center',
  },
  plusBtnActive: { backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.38)' },
  plusBtnText: { color: colors.navy, fontSize: 14, fontWeight: '800' },
  stateBox: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 24, alignItems: 'center', gap: 10, ...shadows.card,
  },
  stateIconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  stateTitle: { fontSize: 16, fontFamily: fonts.heading, color: colors.textPrimary, textAlign: 'center' },
  stateMessage: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 19 },
});
