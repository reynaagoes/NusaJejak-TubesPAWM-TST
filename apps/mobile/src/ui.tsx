import { useCallback, useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const palette = {
  navy: '#123B52', teal: '#168B86', cream: '#F7F4EC', terracotta: '#C8754B',
  ink: '#233C43', muted: '#50656A', line: '#D9E2DC', white: '#FFFFFF', mist: '#E2F1ED',
};

export function Page({ children }: PropsWithChildren) {
  const content = <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>;

  if (Platform.OS === 'web') {
    return <div style={{
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      minHeight: 0,
      backgroundColor: palette.cream,
      paddingLeft: 'env(safe-area-inset-left, 0px)',
      paddingRight: 'env(safe-area-inset-right, 0px)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>{content}</div>;
  }

  return <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.page}>{content}</SafeAreaView>;
}

export function Heading({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Copy({ children }: PropsWithChildren) {
  return <Text style={styles.copy}>{children}</Text>;
}

export function ScreenIntro({ title, description }: { title: string; description?: string }) {
  return <View style={styles.intro}>
    <Heading>{title}</Heading>
    {description ? <Copy>{description}</Copy> : null}
  </View>;
}

export function Card({ title, meta, children }: PropsWithChildren<{ title: string; meta?: string }>) {
  return <View style={styles.card}>
    {meta ? <Text style={styles.meta}>{meta}</Text> : null}
    <Text accessibilityRole="header" style={styles.cardTitle}>{title}</Text>
    {children}
  </View>;
}

export function Action({ label, onPress, disabled, variant = 'primary' }: {
  label: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' | 'light';
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, styles[variant], (pressed || disabled) && styles.dim]}>
    <Text style={[styles.actionText, variant !== 'primary' && styles.darkActionText]}>{label}</Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput {...props} accessibilityLabel={label} placeholderTextColor={palette.muted}
      onFocus={event => { setFocused(true); props.onFocus?.(event); }}
      onBlur={event => { setFocused(false); props.onBlur?.(event); }}
      style={[styles.input, focused && styles.inputFocused]} />
  </View>;
}

export function Feedback({ message, success = false }: { message: string; success?: boolean }) {
  return <View style={[styles.feedback, success && styles.success]}>
    <Text accessibilityRole={success ? undefined : 'alert'} accessibilityLiveRegion="polite"
      style={[styles.feedbackText, success && styles.successText]}>{message}</Text>
  </View>;
}

export function EmptyState({ message }: { message: string }) {
  return <View style={styles.empty}><Copy>{message}</Copy></View>;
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
  return error
    ? <View style={styles.empty}><Feedback message={error} /><Action label="Coba lagi" variant="secondary" onPress={retry} /></View>
    : <View style={styles.loading}><ActivityIndicator accessibilityLabel="Memuat" color={palette.teal} /><Copy>Memuat…</Copy></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.cream },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, gap: 14 },
  intro: { gap: 6, paddingVertical: 6 },
  heading: { color: palette.navy, fontSize: 33, lineHeight: 39, fontWeight: '800', letterSpacing: -0.8 },
  copy: { color: palette.ink, fontSize: 15, lineHeight: 23 },
  card: { backgroundColor: palette.white, borderRadius: 22, borderWidth: 1, borderColor: palette.line, padding: 18, gap: 10 },
  cardTitle: { color: palette.navy, fontWeight: '800', fontSize: 20, lineHeight: 26 },
  meta: { color: palette.muted, fontWeight: '700', fontSize: 13, lineHeight: 19 },
  action: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: palette.navy },
  secondary: { backgroundColor: palette.mist, borderWidth: 1, borderColor: palette.line },
  light: { backgroundColor: palette.white },
  actionText: { color: palette.white, fontWeight: '700', fontSize: 15, textAlign: 'center' },
  darkActionText: { color: palette.navy },
  dim: { opacity: 0.65 },
  field: { gap: 6 },
  fieldLabel: { color: palette.navy, fontWeight: '700', fontSize: 14 },
  input: { minHeight: 48, backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1, borderRadius: 12, padding: 12, color: palette.navy, fontSize: 16 },
  inputFocused: { borderColor: palette.teal },
  feedback: { backgroundColor: '#F9EAE3', borderRadius: 12, padding: 12 },
  feedbackText: { color: '#7B3524', fontWeight: '600', fontSize: 15, lineHeight: 21 },
  success: { backgroundColor: palette.mist },
  successText: { color: '#14574C' },
  empty: { borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 14, gap: 10 },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 76 },
});
