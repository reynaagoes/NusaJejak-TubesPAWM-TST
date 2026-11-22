import { useCallback, useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const palette = { navy: '#123B52', teal: '#168B86', cream: '#F7F4EC', terracotta: '#C8754B' };

export function Page({ children }: PropsWithChildren) {
  return <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.page}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
  </SafeAreaView>;
}

export function Heading({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Copy({ children }: PropsWithChildren) {
  return <Text style={styles.copy}>{children}</Text>;
}

export function Card({ title, children }: PropsWithChildren<{ title: string }>) {
  return <View style={styles.card}><Text accessibilityRole="header" style={styles.cardTitle}>{title}</Text>{children}</View>;
}

export function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, (pressed || disabled) && styles.dim]}>
    <Text style={styles.actionText}>{label}</Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={styles.field}><Text style={styles.cardTitle}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor="#526875" {...props} style={styles.input} />
  </View>;
}

export function Feedback({ message }: { message: string }) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>;
}

export function useResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setError('');
    setAttempt(value => value + 1);
  }, []);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setData(value); })
      .catch(error => { if (active) setError(error instanceof Error ? error.message : 'Gagal memuat data.'); });
    return () => { active = false; };
  }, [load, attempt]);
  return { data, error, retry };
}

export function Loading({ error, retry }: { error: string; retry: () => void }) {
  return error ? <><Feedback message={error} /><Action label="Coba lagi" onPress={retry} /></>
    : <ActivityIndicator accessibilityLabel="Memuat" color={palette.teal} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.cream },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 24, gap: 16 },
  heading: { color: palette.navy, fontSize: 34, fontWeight: '800' },
  copy: { color: palette.navy, fontSize: 16, lineHeight: 24 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, borderLeftWidth: 4, borderLeftColor: palette.terracotta, padding: 18, gap: 10 },
  cardTitle: { color: palette.navy, fontWeight: '700', fontSize: 17 },
  action: { backgroundColor: palette.navy, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  actionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  dim: { opacity: 0.65 },
  field: { gap: 6 },
  input: { backgroundColor: '#FFFFFF', borderColor: palette.teal, borderWidth: 1, borderRadius: 10, padding: 12, color: palette.navy, fontSize: 16 },
  feedback: { color: '#8B3824', fontWeight: '600', fontSize: 16 },
});
