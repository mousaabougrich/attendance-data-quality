import { ActionSheetIOS, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { color } from './theme';
import { languages, translations, type Language, type Messages } from './localization';

export function Brand() {
  return (
    <View style={styles.brand}>
      <View accessible={false} style={styles.icon}>
        <View style={styles.bubble}>
          <View style={styles.eye} /><View style={styles.eye} />
        </View>
      </View>
      <Text style={styles.wordmark}>Mousaaid</Text>
    </View>
  );
}

export function Action({ title, run, primary = false, disabled = false, compact = false }: {
  title: string; run: () => void; primary?: boolean; disabled?: boolean; compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={run}
      style={({ pressed }) => [styles.action, compact && styles.compact, primary && styles.primary, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={[styles.actionText, primary && styles.primaryText]}>{title}</Text>
    </Pressable>
  );
}

export function SheetArtwork() {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.art}>
      <View style={styles.halo} />
      <View style={styles.pageBehind} />
      <View style={styles.sheet}>
        <View style={styles.sheetHeader} />
        {[[0, 1, 2], [3, 4, 5], [6, 7, 8]].map((row, index) => (
          <View key={index} style={styles.artRow}>
            {row.map(cell => <View key={cell} style={[styles.cell, (cell === 4 || cell === 8) && styles.activeCell]} />)}
          </View>
        ))}
      </View>
      <View style={styles.check}><Text style={styles.checkText}>✓</Text></View>
    </View>
  );
}

export function LanguageMenu({ language, onChange }: { language: Language; onChange: (value: Language) => void }) {
  const t = translations[language];
  const options = Object.keys(languages) as Language[];
  const title = `${t.language}: ${languages[language]}`;
  function open() {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({
        title: t.language,
        options: [...options.map(value => languages[value]), t.cancel],
        cancelButtonIndex: options.length,
      }, index => {
        const value = options[index];
        if (value) onChange(value);
      });
      return;
    }
    Alert.alert(title, undefined, options.map(value => ({
      text: languages[value],
      onPress: () => onChange(value),
    })), { cancelable: true });
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={open}
      style={({ pressed }) => [styles.language, pressed && styles.pressed]}>
      <Text style={styles.languageText}>{languages[language]}</Text>
      <View style={styles.chevron} accessible={false} />
    </Pressable>
  );
}

export function Welcome({ messages, rtl, onStart }: { messages: Messages; rtl: boolean; onStart: () => void }) {
  const alignment = rtl ? styles.right : styles.left;
  return (
    <>
      <SheetArtwork />
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={[styles.title, alignment]}>{messages.hello}</Text>
        <Text style={[styles.subtitle, alignment]}>{messages.welcome}</Text>
      </View>
      <Action title={messages.start} run={onStart} primary />
    </>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 40, height: 40, borderRadius: 13, borderCurve: 'continuous', backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' },
  bubble: { width: 20, height: 16, borderRadius: 7, borderBottomLeftRadius: 2, backgroundColor: color.white, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 3 },
  eye: { width: 3, height: 3, borderRadius: 2, backgroundColor: color.orange },
  wordmark: { fontSize: 22, fontWeight: '800', color: color.ink, letterSpacing: -0.6 },
  art: { height: 226, borderRadius: 28, borderCurve: 'continuous', backgroundColor: color.peach, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  halo: { position: 'absolute', width: 270, height: 270, borderRadius: 135, borderWidth: 1, borderColor: '#F7CFB4' },
  pageBehind: { position: 'absolute', width: 142, height: 142, backgroundColor: '#F6A676', borderRadius: 16, transform: [{ rotate: '15deg' }, { translateX: 14 }] },
  sheet: { width: 144, borderRadius: 16, borderCurve: 'continuous', backgroundColor: color.white, padding: 14, gap: 6, transform: [{ rotate: '-9deg' }], boxShadow: '0 8px 20px rgba(109, 38, 14, 0.12)' },
  sheetHeader: { height: 12, width: 55, borderRadius: 4, backgroundColor: color.orange, marginBottom: 5 },
  artRow: { flexDirection: 'row', gap: 5 },
  cell: { height: 20, flex: 1, borderRadius: 4, backgroundColor: color.peach },
  activeCell: { backgroundColor: '#F8B387' },
  check: { position: 'absolute', top: 137, left: '63%', width: 44, height: 44, borderRadius: 22, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center', borderColor: color.white, borderWidth: 3 },
  checkText: { color: color.white, fontSize: 21, fontWeight: '800', includeFontPadding: false },
  copy: { gap: 10 },
  title: { color: color.ink, fontSize: 43, fontWeight: '800', letterSpacing: -2 },
  subtitle: { color: color.muted, fontSize: 17, lineHeight: 25, maxWidth: 340 },
  language: { minHeight: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: color.line, backgroundColor: color.white },
  languageText: { fontSize: 14, color: color.ink, fontWeight: '600', textAlign: 'center' },
  chevron: { width: 7, height: 7, marginTop: -3, borderBottomWidth: 1.5, borderRightWidth: 1.5, borderColor: color.orange, transform: [{ rotate: '45deg' }] },
  right: { textAlign: 'right', writingDirection: 'rtl', letterSpacing: 0 },
  left: { textAlign: 'left', writingDirection: 'ltr' },
  action: { minHeight: 50, borderRadius: 15, borderCurve: 'continuous', justifyContent: 'center', alignItems: 'center', backgroundColor: color.white, borderWidth: 1, borderColor: color.line, paddingHorizontal: 16, paddingVertical: 12 },
  compact: { alignSelf: 'flex-start', borderWidth: 0, minHeight: 44, paddingHorizontal: 4, paddingVertical: 8 },
  primary: { backgroundColor: color.orange, borderColor: color.orange },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
  actionText: { color: color.orange, fontWeight: '700', fontSize: 16, textAlign: 'center' },
  primaryText: { color: color.white },
});
