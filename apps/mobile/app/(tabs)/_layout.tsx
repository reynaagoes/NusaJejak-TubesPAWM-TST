import { Tabs } from 'expo-router';
import { Image, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../src/editorial';
import { palette } from '../../src/ui';

function tabIcon(active: ImageSourcePropType, inactive: ImageSourcePropType) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <Image source={focused ? active : inactive} accessible={false}
      resizeMode="contain" style={{ width: 22, height: 22 }} />;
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
    <Tabs.Screen name="index" options={{
      title: 'Beranda',
      tabBarIcon: tabIcon(require('../../assets/tab-home-active.png'), require('../../assets/tab-home-inactive.png')),
    }} />
    <Tabs.Screen name="explore" options={{
      title: 'Jelajahi',
      tabBarIcon: tabIcon(require('../../assets/tab-explore-active.png'), require('../../assets/tab-explore-inactive.png')),
    }} />
    <Tabs.Screen name="events" options={{
      title: 'Kegiatan',
      tabBarIcon: tabIcon(require('../../assets/tab-events-active.png'), require('../../assets/tab-events-inactive.png')),
    }} />
    <Tabs.Screen name="profile" options={{
      title: 'Profil',
      tabBarIcon: tabIcon(require('../../assets/tab-profile-active.png'), require('../../assets/tab-profile-inactive.png')),
    }} />
  </Tabs>;
}
