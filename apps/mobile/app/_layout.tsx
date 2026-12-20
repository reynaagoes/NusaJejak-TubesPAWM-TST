import { Stack } from 'expo-router';
import { StatusBar } from 'react-native';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { BookmarksProvider } from '../src/bookmarks';
import { SessionProvider } from '../src/session';
import { colors, fonts } from '../src/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

export default function Layout() {
  const [loaded, error] = useFonts({
    [fonts.body]: PlusJakartaSans_400Regular,
    [fonts.heading]: PlusJakartaSans_800ExtraBold,
  });
  if (!loaded && !error) return null;

  return (
    <SessionProvider>
      <BookmarksProvider>
        <StatusBar barStyle="dark-content" />
        <Stack
          screenOptions={{
            headerTintColor: colors.textPrimary,
            headerBackButtonDisplayMode: 'minimal',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.surface },
            headerTitleStyle: { fontFamily: fonts.heading, color: colors.textPrimary },
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="register" options={{ headerShown: false }} />
          <Stack.Screen name="destination/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="journey/index" options={{ title: 'Pilih Titik Awal' }} />
          <Stack.Screen name="journey/[id]" options={{ title: 'Rangkai Jejak' }} />
          <Stack.Screen name="event/[id]" options={{ title: 'Detail Kegiatan' }} />
          <Stack.Screen name="event/register/[id]" options={{ title: 'Daftar Kegiatan' }} />
          <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
        </Stack>
      </BookmarksProvider>
    </SessionProvider>
  );
}
