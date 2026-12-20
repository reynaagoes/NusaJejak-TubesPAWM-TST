import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import type { BadgeCode } from '../catalog';

type EmblemStyle = {
  ring: readonly [string, string];
  innerBg: readonly [string, string];
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconColor: string;
  sparkleColor: string;
  borderTint: string;
};

export const TIER_EMBLEM_STYLES: Record<BadgeCode, EmblemStyle> = {
  BRONZE: {
    ring: ['#CD7F32', '#9A3412'],
    innerBg: ['#FFF7ED', '#FFEDD5'],
    icon: 'compass',
    iconColor: '#B45309',
    sparkleColor: '#FDBA74',
    borderTint: '#FDBA74',
  },
  SILVER: {
    ring: ['#94A3B8', '#475569'],
    innerBg: ['#FFFFFF', '#F1F5F9'],
    icon: 'ribbon',
    iconColor: '#334155',
    sparkleColor: '#CBD5E1',
    borderTint: '#CBD5E1',
  },
  GOLD: {
    ring: ['#F59E0B', '#B45309'],
    innerBg: ['#FFFBEB', '#FEF3C7'],
    icon: 'medal',
    iconColor: '#D97706',
    sparkleColor: '#FDE68A',
    borderTint: '#FCD34D',
  },
  PLATINUM: {
    ring: ['#334155', '#1E3A8A'],
    innerBg: ['#FFFFFF', '#F1F5F9'],
    icon: 'diamond',
    iconColor: '#1E3A8A',
    sparkleColor: '#CBD5E1',
    borderTint: '#94A3B8',
  },
};

export function TierEmblem({ code, size = 48 }: { code: BadgeCode; size?: number }) {
  const theme = TIER_EMBLEM_STYLES[code] ?? TIER_EMBLEM_STYLES.BRONZE;
  const ringPadding = Math.max(3, Math.round(size * 0.08));
  const innerSize = size - ringPadding * 2;
  const iconSize = Math.round(size * 0.44);
  const badgeSize = Math.max(14, Math.round(size * 0.3));

  return (
    <View style={[styles.wrap, { width: size, height: size }]} accessibilityLabel={`Emblem tier ${code}`}>
      <LinearGradient
        colors={theme.ring}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.outerRing,
          { width: size, height: size, borderRadius: size / 2, padding: ringPadding },
        ]}
      >
        <LinearGradient
          colors={theme.innerBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.innerCircle,
            { width: innerSize, height: innerSize, borderRadius: innerSize / 2, borderColor: theme.borderTint },
          ]}
        >
          <Ionicons name={theme.icon} size={iconSize} color={theme.iconColor} />
        </LinearGradient>
      </LinearGradient>
      <View
        style={[
          styles.sparkleBadge,
          {
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2,
            backgroundColor: theme.ring[0],
          },
        ]}
      >
        <Ionicons name="star" size={Math.max(8, Math.round(badgeSize * 0.55))} color="#FFFFFF" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  outerRing: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
  },
  innerCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  sparkleBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
