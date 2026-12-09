import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ListRenderItem, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const palette = {
  navy: '#123B52', deep: '#0C2A3B', cream: '#F7F4EC',
  accent: '#A34F2C', terracotta: '#C8754B', accentLight: '#F3BEA1', accentSoft: '#FAEFE6',
  ink: '#202B31', muted: '#56636B', line: '#ECE6D6', white: '#FFFFFF', mist: '#EEF5F8',
};
export const font = { body: 'PlusJakartaSansRegular', heading: 'PlusJakartaSansExtraBold' };

export function Page({ children }: PropsWithChildren) {
  const focused = useIsFocused();
  return <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.page, Platform.OS === 'web' && !focused && styles.hidden]}
    accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function ResourceList<T extends { id: string }>({ items, renderItem, header, empty }: {
  items: T[]; renderItem: ListRenderItem<T>; header: React.ReactElement; empty: React.ReactElement | null;
}) {
  const focused = useIsFocused();
  return <SafeAreaView edges={['left', 'right']} style={[styles.page, Platform.OS === 'web' && !focused && styles.hidden]}
    accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
    <FlatList data={items} keyExtractor={item => item.id} renderItem={renderItem}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      style={styles.list} contentContainerStyle={styles.listContent}
      ListHeaderComponent={header} ListEmptyComponent={empty ?? undefined}
      ItemSeparatorComponent={ListSeparator} />
  </SafeAreaView>;
}

function ListSeparator() {
  return <View style={{ height: 12 }} />;
}

export function Heading({ children, section = false }: PropsWithChildren<{ section?: boolean }>) {
  return <Text accessibilityRole="header" style={[styles.heading, section && styles.sectionHeading]}>{children}</Text>;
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

export function Action({ label, onPress, disabled, selected, compact, variant = 'primary' }: {
  label: string; onPress: () => void; disabled?: boolean; selected?: boolean; variant?: 'primary' | 'secondary' | 'light' | 'link';
  compact?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, compact && styles.compactAction, styles[variant], selected && styles.selected, (pressed || disabled) && styles.dim]}>
    <Text style={[styles.actionText, variant === 'secondary' && styles.darkActionText, (variant === 'light' || variant === 'link') && styles.accentActionText]}>{label}</Text>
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

export function PasswordField(props: TextInputProps & { label: string }) {
  const [visible, setVisible] = useState(false);
  return <View style={styles.field}>
    <Field {...props} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} />
    <View style={{ alignSelf: 'flex-start' }}>
      <Action label={(visible ? 'Sembunyikan ' : 'Tampilkan ') + props.label.toLocaleLowerCase('id-ID')}
        variant="link" compact disabled={props.editable === false} onPress={() => setVisible(value => !value)} />
    </View>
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

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, refreshOnFocus = false) {
  const [result, setResult] = useState<{ load: typeof load; data?: T; error: string }>();
  const [attempt, setAttempt] = useState(0);
  const returning = useRef(false);
  const retry = useCallback(() => {
    setResult(previous => previous && { ...previous, error: '' });
    setAttempt(value => value + 1);
  }, []);
  useFocusEffect(useCallback(() => {
    if (!refreshOnFocus) return;
    if (returning.current) retry();
    return () => { returning.current = true; };
  }, [refreshOnFocus, retry]));
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ load, data, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) setResult(previous => ({
        load,
        data: previous?.load === load ? previous.data : undefined,
        error: error instanceof Error ? error.message : 'Gagal memuat data.',
      }));
    });
    return () => controller.abort();
  }, [load, attempt]);
  return { data: result?.load === load ? result.data : undefined, error: result?.load === load ? result.error : '', retry };
}

export function Loading({ error, retry }: { error: string; retry: () => void }) {
  return error
    ? <View style={styles.empty}><Feedback message={error} /><Action label="Coba lagi" variant="secondary" onPress={retry} /></View>
    : <View style={styles.loading}><ActivityIndicator accessibilityLabel="Memuat" color={palette.accent} /><Copy>Memuat…</Copy></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.cream },
  hidden: { display: 'none' },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 30, gap: 12 },
  list: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  listContent: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 30 },
  intro: { gap: 6, paddingVertical: 6 },
  heading: { color: palette.navy, fontSize: 27, lineHeight: 35, fontFamily: font.heading, letterSpacing: -0.6 },
  sectionHeading: { fontSize: 22, lineHeight: 29, letterSpacing: -0.35 },
  copy: { color: palette.ink, fontSize: 15, lineHeight: 24, fontFamily: font.body },
  card: { backgroundColor: palette.white, borderRadius: 20, borderWidth: 1, borderColor: palette.line, padding: 15, gap: 8 },
  cardTitle: { color: palette.navy, fontFamily: font.heading, fontSize: 19, lineHeight: 25 },
  meta: { color: palette.muted, fontWeight: '700', fontSize: 13, lineHeight: 19 },
  action: { minHeight: 46, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  compactAction: { minHeight: 44, paddingHorizontal: 13, paddingVertical: 8 },
  primary: { backgroundColor: palette.accent },
  secondary: { backgroundColor: palette.mist, borderWidth: 1, borderColor: palette.line },
  light: { backgroundColor: palette.accentSoft },
  link: { backgroundColor: 'transparent' },
  selected: { borderColor: palette.terracotta, borderWidth: 1 },
  actionText: { color: palette.white, fontWeight: '700', fontSize: 15, textAlign: 'center' },
  darkActionText: { color: palette.navy },
  accentActionText: { color: palette.accent },
  dim: { opacity: 0.65 },
  field: { gap: 6 },
  fieldLabel: { color: palette.navy, fontWeight: '700', fontSize: 14 },
  input: { minHeight: 48, backgroundColor: palette.white, borderColor: palette.line, borderWidth: 1, borderRadius: 12, padding: 12, color: palette.navy, fontSize: 16 },
  inputFocused: { borderColor: palette.accent },
  feedback: { backgroundColor: '#F9EAE3', borderRadius: 12, padding: 12 },
  feedbackText: { color: '#7B3524', fontWeight: '600', fontSize: 15, lineHeight: 21 },
  success: { backgroundColor: palette.mist },
  successText: { color: '#14574C' },
  empty: { borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 14, gap: 10 },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 76 },
});
