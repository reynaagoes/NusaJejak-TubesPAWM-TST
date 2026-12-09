import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { BookmarksProvider } from '../src/bookmarks';
import { SessionProvider } from '../src/session';
import { font, palette } from '../src/ui';

export const unstable_settings = { anchor: '(tabs)' };

export default function Layout() {
  const [loaded, error] = useFonts({
    [font.body]: PlusJakartaSans_400Regular,
    [font.heading]: PlusJakartaSans_800ExtraBold,
  });
  if (!loaded && !error) return null;

  return <SessionProvider>
    <BookmarksProvider>
      <Stack screenOptions={{
        headerTintColor: palette.navy, headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false, headerStyle: { backgroundColor: palette.cream },
        headerTitleStyle: { fontFamily: font.heading },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: 'Masuk' }} />
        <Stack.Screen name="register" options={{ title: 'Daftar' }} />
        <Stack.Screen name="destination/[id]" options={{ title: 'Detail destinasi' }} />
        <Stack.Screen name="journey/index" options={{ title: 'Rangkai Jejak' }} />
        <Stack.Screen name="journey/[id]" options={{ title: 'Rangkai Jejak' }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Detail kegiatan' }} />
        <Stack.Screen name="event/register/[id]" options={{ title: 'Daftar kegiatan' }} />
      </Stack>
    </BookmarksProvider>
  </SessionProvider>;
}
