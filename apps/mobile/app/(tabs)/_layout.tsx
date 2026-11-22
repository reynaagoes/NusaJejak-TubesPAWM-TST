import { Tabs } from 'expo-router';
import { palette } from '../../src/ui';

export default function Layout() {
  return <Tabs screenOptions={{ headerTintColor: palette.navy, headerStyle: { backgroundColor: palette.cream }, headerShadowVisible: false,
    tabBarActiveTintColor: palette.navy, tabBarInactiveTintColor: palette.muted,
    tabBarStyle: { backgroundColor: palette.white, borderTopColor: palette.line },
    tabBarActiveBackgroundColor: palette.mist,
    tabBarLabelStyle: { fontSize: 14, fontWeight: '600' }, tabBarIconStyle: { display: 'none' } }}>
    <Tabs.Screen name="index" options={{ title: 'Beranda' }} />
    <Tabs.Screen name="explore" options={{ title: 'Jelajah' }} />
    <Tabs.Screen name="events" options={{ title: 'Kegiatan' }} />
  </Tabs>;
}
