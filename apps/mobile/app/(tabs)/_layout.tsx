import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../src/editorial';
import { colors, fonts, shadows } from '../../src/theme/tokens';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function tabIcon(activeName: IconName, inactiveName: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={styles.iconWrap}>
        {focused ? <View style={styles.activeIndicator} /> : null}
        <Ionicons
          name={focused ? activeName : inactiveName}
          size={22}
          color={focused ? colors.orange : colors.textLight}
        />
      </View>
    );
  };
}

export default function Layout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerTitle: () => <Brand />,
        headerTitleAlign: 'left',
        headerStyle: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 62 + bottom,
          paddingTop: 4,
          paddingBottom: Math.max(8, bottom),
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          ...shadows.tabBar,
        },
        tabBarLabelPosition: 'below-icon',
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.heading, marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Beranda', headerShown: false, tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen name="explore" options={{ title: 'Jelajahi', tabBarIcon: tabIcon('compass', 'compass-outline') }} />
      <Tabs.Screen name="events" options={{ title: 'Kegiatan', tabBarIcon: tabIcon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', headerShown: false, tabBarIcon: tabIcon('person', 'person-outline') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 44,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: -6,
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: colors.orange,
  },
});
