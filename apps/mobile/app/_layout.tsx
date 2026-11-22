import { Stack } from 'expo-router';
import { SessionProvider } from '../src/session';
import { palette } from '../src/ui';

export default function Layout() {
  return <SessionProvider>
    <Stack screenOptions={{ headerTintColor: palette.navy, headerShadowVisible: false, headerStyle: { backgroundColor: palette.cream } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ title: 'Masuk' }} />
      <Stack.Screen name="destination/[id]" options={{ title: 'Detail destinasi' }} />
    </Stack>
  </SessionProvider>;
}
