import { Tabs } from 'expo-router';
import { Image, type ColorValue, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../src/editorial';
import { palette } from '../../src/ui';

function tabIcon(source: ImageSourcePropType) {
  return function TabIcon({ color }: { color: ColorValue | null }) {
    return <Image source={source} accessible={false}
      style={{ width: 22, height: 22, tintColor: color ?? palette.muted }} />;
  };
}

export default function Layout() {
  const { bottom } = useSafeAreaInsets();
  return <Tabs screenOptions={{
    headerTitle: () => <Brand />, headerTitleAlign: 'left', headerStyle: { backgroundColor: palette.cream }, headerShadowVisible: false,
    tabBarActiveTintColor: palette.accent, tabBarInactiveTintColor: palette.muted,
    tabBarStyle: { height: 60 + bottom, backgroundColor: palette.white, borderTopColor: palette.line },
    tabBarLabelPosition: 'below-icon',
    tabBarHideOnKeyboard: true,
    tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
  }}>
    <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: tabIcon(require('../../assets/tab-home.png')) }} />
    <Tabs.Screen name="explore" options={{ title: 'Jelajahi', tabBarIcon: tabIcon(require('../../assets/tab-explore.png')) }} />
    <Tabs.Screen name="events" options={{ title: 'Kegiatan', tabBarIcon: tabIcon(require('../../assets/tab-events.png')) }} />
    <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: tabIcon(require('../../assets/tab-profile.png')) }} />
  </Tabs>;
}
