import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps, type PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, shadows } from './theme/tokens';

export const palette = {
  white: colors.surface,
  canvas: colors.canvas,
  surface: colors.surfaceSoft,
  surfaceMuted: colors.surfaceMuted,
  line: colors.border,
  lineStrong: colors.borderStrong,
  ink: colors.textPrimary,
  body: colors.textSecondary,
  muted: colors.textMuted,
  navy: colors.tealDark,
  deep: colors.tealDark,
  cream: colors.canvas,
  mist: colors.tealSoft,
  accent: colors.orange,
  terracotta: colors.orangeBright,
  accentLight: colors.orangeBright,
  accentSoft: colors.orangeSoft,
  accentBorder: colors.orangeBorder,
  teal: colors.teal,
  tealDark: colors.tealDark,
  tealSoft: colors.tealSoft,
  tealBorder: colors.tealBorder,
  backdrop: colors.backdrop,
};
export const font = fonts;

export function Page({ children, noPaddingTop = false }: PropsWithChildren<{ noPaddingTop?: boolean }>) {
  const focused = useIsFocused();
  return <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.page, Platform.OS === 'web' && !focused && styles.hidden]}
    accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, noPaddingTop && styles.contentFlush]}>
        {children}
      </ScrollView>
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
      showsVerticalScrollIndicator={false}
      style={styles.list} contentContainerStyle={styles.listContent}
      ListHeaderComponent={header} ListEmptyComponent={empty ?? undefined}
      ItemSeparatorComponent={ListSeparator} />
  </SafeAreaView>;
}

function ListSeparator() {
  return <View style={{ height: 14 }} />;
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

export function Action({ label, onPress, disabled, selected, compact, variant = 'primary', icon }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  variant?: 'primary' | 'teal' | 'secondary' | 'light' | 'link' | 'danger';
  compact?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
}) {
  const textColor = variant === 'secondary' ? colors.textPrimary
    : variant === 'light' || variant === 'link' ? colors.teal
      : variant === 'danger' ? colors.danger
        : '#FFFFFF';
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [
      styles.action,
      compact && styles.compactAction,
      styles[variant],
      selected && styles.selected,
      pressed && !disabled && styles.pressed,
      disabled && styles.disabled,
    ]}>
    {icon ? <Ionicons name={icon} size={17} color={textColor} /> : null}
    <Text style={[styles.actionText, { color: textColor }]}>{label}</Text>
  </Pressable>;
}

export function Field({ label, leftIcon, ...props }: TextInputProps & {
  label: string;
  leftIcon?: ComponentProps<typeof Ionicons>['name'];
}) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={[styles.inputWrap, focused && styles.inputFocused]}>
      {leftIcon ? <Ionicons name={leftIcon} size={18} color={focused ? colors.teal : colors.textMuted} /> : null}
      <TextInput {...props} accessibilityLabel={label} placeholderTextColor={colors.textLight}
        onFocus={event => { setFocused(true); props.onFocus?.(event); }}
        onBlur={event => { setFocused(false); props.onBlur?.(event); }}
        style={[styles.input, props.style]} />
    </View>
  </View>;
}

export function PasswordField(props: TextInputProps & { label: string; leftIcon?: ComponentProps<typeof Ionicons>['name'] }) {
  const [visible, setVisible] = useState(false);
  return <View style={styles.field}>
    <Field {...props} leftIcon={props.leftIcon ?? 'lock-closed-outline'} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} />
    <Pressable accessibilityRole="button" disabled={props.editable === false}
      onPress={() => setVisible(value => !value)} style={styles.toggleRow}>
      <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.teal} />
      <Text style={styles.toggleText}>
        {(visible ? 'Sembunyikan ' : 'Tampilkan ') + props.label.toLocaleLowerCase('id-ID')}
      </Text>
    </Pressable>
  </View>;
}

export function Feedback({ message, success = false }: { message: string; success?: boolean }) {
  return <View style={[styles.feedback, success && styles.success]}>
    <Ionicons name={success ? 'checkmark-circle' : 'alert-circle'} size={18} color={success ? colors.success : colors.danger} />
    <Text accessibilityRole={success ? undefined : 'alert'} accessibilityLiveRegion="polite"
      style={[styles.feedbackText, success && styles.successText]}>{message}</Text>
  </View>;
}

export function EmptyState({ message }: { message: string }) {
  return <View style={styles.empty}>
    <View style={styles.emptyIcon}>
      <Ionicons name="compass-outline" size={24} color={colors.teal} />
    </View>
    <Copy>{message}</Copy>
  </View>;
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
    ? <View style={styles.empty}><Feedback message={error} /><Action label="Coba lagi" variant="secondary" compact icon="refresh" onPress={retry} /></View>
    : <View style={styles.loading}><ActivityIndicator accessibilityLabel="Memuat" color={colors.teal} /><Copy>Memuat…</Copy></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  hidden: { display: 'none' },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },
  contentFlush: { paddingHorizontal: 0, paddingTop: 0, gap: 0 },
  list: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  listContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32 },
  intro: { gap: 4, paddingVertical: 4 },
  heading: { color: colors.textPrimary, fontSize: 25, lineHeight: 32, fontFamily: font.heading, letterSpacing: -0.4 },
  sectionHeading: { fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  copy: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, fontFamily: font.body },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border,
    padding: 16, gap: 10, ...shadows.card,
  },
  cardTitle: { color: colors.textPrimary, fontFamily: font.heading, fontSize: 17, lineHeight: 23 },
  meta: { color: colors.textMuted, fontWeight: '700', fontSize: 12, lineHeight: 16 },
  action: {
    minHeight: 46, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.button,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  compactAction: { minHeight: 40, paddingHorizontal: 13, paddingVertical: 8 },
  primary: { backgroundColor: colors.orange, ...shadows.button },
  teal: { backgroundColor: colors.teal },
  secondary: { backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border },
  light: { backgroundColor: colors.tealSoft, borderWidth: 1, borderColor: colors.tealBorder },
  danger: { backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: colors.dangerBorder },
  link: { backgroundColor: 'transparent', paddingHorizontal: 4 },
  selected: { borderColor: colors.teal, borderWidth: 1.5 },
  actionText: { fontWeight: '700', fontSize: 14, textAlign: 'center' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.55 },
  field: { gap: 6 },
  fieldLabel: { color: colors.textPrimary, fontWeight: '700', fontSize: 13 },
  inputWrap: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surfaceSoft, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.input, paddingHorizontal: 12,
  },
  input: { flex: 1, minHeight: 46, color: colors.textPrimary, fontSize: 15, fontFamily: font.body },
  inputFocused: { backgroundColor: colors.surface, borderColor: colors.teal },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 2 },
  toggleText: { color: colors.teal, fontWeight: '700', fontSize: 12 },
  feedback: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: colors.dangerBorder,
    borderRadius: 12, padding: 12,
  },
  feedbackText: { flex: 1, color: '#991B1B', fontWeight: '600', fontSize: 13, lineHeight: 19 },
  success: { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
  successText: { color: '#065F46' },
  empty: {
    alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.card, padding: 20, gap: 10, ...shadows.card,
  },
  emptyIcon: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.tealSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 76 },
});
