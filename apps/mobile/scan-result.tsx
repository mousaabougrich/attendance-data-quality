import { SafeAreaView } from 'react-native-safe-area-context';
import { applyNameEdits, findNameHeader } from './table-review';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Platform, Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { printToFileAsync } from 'expo-print';
import { pdfTableHtml } from './pdf-table';
import Constants from 'expo-constants';
import { fetch } from 'expo/fetch';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Action } from './welcome';
import { color, layout } from './theme';
import type { Language, Messages } from './localization';
import { marksWorkbook, tableWorkbook } from './workbook';
import { offlineScan } from './offline-scan';
import { photoUploadBytes } from './photo-upload';

type Row = { name: string; raw_mark: string; issues?: string[] };

export function ScanResult({ offline, photo, messages: t, initialLanguage, onBack, onRetake }: {
  offline: boolean; photo: string; messages: Messages; initialLanguage: Language; onBack: () => void; onRetake: () => void;
}) {
  const [offlineSeconds, setOfflineSeconds] = useState<number | null>(null);
  const [cropped, setCropped] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [fallbackPdf, setFallbackPdf] = useState<string[][] | null>(null);
  const [busy, setBusy] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [table, setTable] = useState<string[][] | null>(null);
  const [reviewingNames, setReviewingNames] = useState(false);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [showPhoto, setShowPhoto] = useState(false);
  const [needsPhoto, setNeedsPhoto] = useState(false);
  const rtl = initialLanguage === 'ar';
  const request = useRef<AbortController | null>(null);

  async function convert() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    const timeout = setTimeout(() => controller.abort(), 600_000);
    let failure = t.photoPrepareFailed;
    let retake = true;
    try {
      const readFromPc = async () => {
        const bytes = await photoUploadBytes(photo);
        if (controller.signal.aborted) throw Error('Conversion cancelled');
        retake = false;
        failure = t.connectionFailed;
        const hostUri = Constants.expoConfig?.hostUri;
        if (!hostUri) throw Error('Local Expo host unavailable');
        const host = new URL('http://' + hostUri).hostname;
        const endpoint = 'http://' + host + ':8082/extract';
        const response = await fetch(endpoint, {
          method: 'POST', body: bytes, signal: controller.signal,
          headers: { 'Content-Type': 'image/jpeg', 'X-OCR-Language': initialLanguage },
        });
        failure = t.readFailed;
        if (!response.ok) {
          retake = [400, 413, 422].includes(response.status);
          failure = response.status === 429 ? t.pcBusy : response.status >= 500 ? t.gpuUnavailable : t.readFailed;
          const detail = response.status === 422 ? (await response.json().catch(() => null))?.detail : null;
          if (detail?.code === 'photo_small') failure = t.photoSmall;
          if (detail?.code === 'photo_contrast') failure = t.photoContrast;
          if (detail?.code === 'photo_blur') failure = t.photoBlur;
          failure += ` (HTTP ${response.status})`;
          throw Error('Conversion failed');
        }
        retake = true;
        return response.json();
      };
      if (offline) failure = Platform.OS === 'android' ? t.offlineAndroidFailed : t.offlineFailed;
      const result = offline ? await offlineScan(photo, controller.signal) : await readFromPc();
      const table = result.table;
      const validTable = Array.isArray(table) && table.length >= 2 && table.length <= 601 &&
        Array.isArray(table[0]) && table[0].length > 0 && table[0].length <= 60 &&
        table.every((row: unknown) => Array.isArray(row) && row.length === table[0].length &&
          row.every((cell: unknown) => typeof cell === 'string'));
      const validRows = Array.isArray(result.rows) && result.rows.length > 0 && result.rows.length <= 600 &&
          result.rows.every((row: Row) => typeof row.name === 'string' && typeof row.raw_mark === 'string' &&
            (row.issues === undefined || (Array.isArray(row.issues) && row.issues.every(issue => typeof issue === 'string'))));
      if (!validTable && !validRows) {
        throw Error('Invalid result');
      }
      if (offline) setOfflineSeconds(result.offlineSeconds);
      setCropped(result.page_cropped === true);
      if (!validTable && validRows) {
        setFallbackPdf([['Student', 'Mark', 'Review'], ...result.rows.map((row: Row) =>
          [row.name, row.raw_mark, (row.issues ?? []).join(', ')])]);
      }
      setTable(validTable ? result.table : null);
      if (controller.signal.aborted) throw Error('Conversion cancelled');
      retake = false;
      failure = t.excelSaveFailed;
      const output = new File(Paths.document, 'Mousaaid-' + Date.now() + '.xlsx');
      output.create();
      output.write(validTable ? tableWorkbook(table) : marksWorkbook(result.rows.map((row: Row) => ({
        name: row.name, mark: row.raw_mark, issues: row.issues,
      }))));
      setFile(output);
    } catch {
      if (request.current === controller) {
        setNeedsPhoto(retake && !controller.signal.aborted);
        setError(controller.signal.aborted ? t.conversionTimeout : failure);
      }
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  useEffect(() => {
    void convert();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, []);

  async function saveToFolder(source: File, type: string, name = source.name) {
    const folder = await Directory.pickDirectoryAsync();
    const destination = folder.createFile(name, type);
    destination.write(await source.bytes());
    Alert.alert(t.saved(destination.name));
  }

  async function share() {
    try {
      if (!file) return;
      if (offline && Platform.OS === 'android') {
        await saveToFolder(file, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        return;
      }
      if (!(await Sharing.isAvailableAsync())) throw Error();
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        UTI: 'org.openxmlformats.spreadsheetml.sheet',
      });
    } catch {
      Alert.alert(t.actionFailed, t.excelShareFailed);
    }
  }

  async function sharePdf() {
    const cells = table ?? fallbackPdf;
    if (!cells || exportingPdf) return;
    setExportingPdf(true);
    try {
      const pdf = await printToFileAsync({html: pdfTableHtml(cells, initialLanguage), width: 842, height: 595});
      if (offline && Platform.OS === 'android') {
        await saveToFolder(new File(pdf.uri), 'application/pdf', file?.name.replace(/\.xlsx$/, '.pdf'));
        return;
      }
      if (!(await Sharing.isAvailableAsync())) throw Error();
      await Sharing.shareAsync(pdf.uri, {mimeType: 'application/pdf', UTI: 'com.adobe.pdf'});
    } catch {
      Alert.alert(t.actionFailed, t.pdfFailed);
    } finally {
      setExportingPdf(false);
    }
  }

  function closeEditor() {
    setDraft({});
    setReviewingNames(false);
  }

  function saveNames() {
    if (!file || !table) return;
    try {
      const updated = applyNameEdits(table, draft);
      file.write(tableWorkbook(updated));
      setTable(updated);
      closeEditor();
    } catch {
      Alert.alert(t.actionFailed, t.excelSaveFailed);
    }
  }

  const header = table ? findNameHeader(table) : null;
  const direction = {direction: rtl ? 'rtl' as const : 'ltr' as const};
  return <View style={[styles.page, direction]}>
    <Action title={busy ? t.cancel : t.backToPhoto} run={onBack} compact />
    <Text accessibilityRole="header" style={layout.title}>{file ? t.sheetPreview : t.extractPhoto}</Text>
    {busy && <View style={styles.status}><ActivityIndicator color={color.orange} />
      <Text accessibilityLiveRegion="polite">{offline ? (Platform.OS === 'android' ? t.offlineAndroidReading : t.offlineReading) : t.processingPhoto}</Text></View>}
    {!!error && <ScrollView contentContainerStyle={styles.stack}>
      <Text selectable accessibilityRole="alert" style={styles.message}>{error}</Text>
      <Action title={needsPhoto ? t.retakePhoto : t.retryAction} run={needsPhoto ? onRetake : convert} primary />
    </ScrollView>}
    {file && <>
      {offlineSeconds !== null && <Text style={styles.identity}>{Platform.OS === 'android' ? t.offlineAndroidReading.replace('…', '') : t.offlineTest} · {offlineSeconds.toFixed(1)} s</Text>}
      {cropped && <Text style={styles.identity}>{t.pageCropped}</Text>}
      <View style={styles.toolbar}>
        <Action title={t.viewPhoto} run={() => setShowPhoto(true)} compact />
        {header && <Action title={t.reviewNames} run={() => setReviewingNames(true)} compact />}
      </View>
      {table ? <ScrollView horizontal style={styles.grid} contentContainerStyle={{flexGrow: 1}}>
        <FlatList data={table} nestedScrollEnabled keyExtractor={(_, index) => String(index)}
          renderItem={({item, index}) => <View style={[styles.row, index === (header?.row ?? 0) && styles.header]}>
            {item.map((cell, column) => <Text selectable key={column}
              style={[styles.cell, {width: column === header?.column ? 180 : 108}]}>{cell}</Text>)}
          </View>} />
      </ScrollView> : <Text style={styles.message}>{t.excelReady}</Text>}
      <Action title={offline && Platform.OS === 'android' ? t.savePdf : t.sharePdf} run={sharePdf} disabled={exportingPdf} />
      <Action title={offline && Platform.OS === 'android' ? t.saveExcel : t.shareExcel} run={share} primary />
    </>}
    <Modal visible={showPhoto} onRequestClose={() => setShowPhoto(false)} presentationStyle="fullScreen">
      <SafeAreaView style={[styles.page, direction]}>
        <Action title={t.sheetPreview} run={() => setShowPhoto(false)} compact />
        <ScrollView contentContainerStyle={{flexGrow: 1}} maximumZoomScale={5} minimumZoomScale={1}
          centerContent pinchGestureEnabled>
          <Image source={{uri: photo}} style={{flex: 1}} resizeMode="contain" accessibilityLabel={t.selectedPhoto} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
    <Modal visible={reviewingNames} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeEditor}>
      <SafeAreaView style={[styles.page, direction]}>
        <KeyboardAvoidingView style={styles.stackFill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.toolbar}>
            <Action title={t.cancel} run={closeEditor} compact />
            <Action title={t.doneNames} run={saveNames} primary />
          </View>
          <Text accessibilityRole="header" style={layout.title}>{t.reviewNames}</Text>
          <FlatList data={header && table ? table.slice(header.row + 1) : []} style={{flex: 1}}
            keyboardShouldPersistTaps="handled" keyExtractor={(_, i) => String(i)}
            renderItem={({item, index}) => {
              if (!header) return null;
              const row = header.row + index + 1;
              const identity = item.slice(0, header.column).filter(Boolean).join(' · ') || String(row + 1);
              return <View style={styles.editorRow}>
                <Text selectable style={styles.identity}>{identity}</Text>
                <TextInput value={draft[row] ?? item[header.column]} autoCorrect={false}
                  accessibilityLabel={t.reviewNames + ' ' + identity}
                  style={[styles.input, {textAlign: rtl ? 'right' : 'left'}]}
                  onChangeText={name => setDraft(current => ({...current, [row]: name}))} />
              </View>;
            }} />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  page: {flex: 1, padding: layout.inset, gap: layout.gap, backgroundColor: color.white},
  stack: {gap: layout.gap},
  stackFill: {flex: 1, gap: layout.gap},
  status: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: layout.gap},
  toolbar: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between'},
  grid: {flex: 1, direction: 'ltr', borderColor: color.line, borderWidth: 1},
  row: {flexDirection: 'row', direction: 'ltr', borderBottomWidth: 1, borderColor: color.line},
  header: {backgroundColor: color.peach},
  cell: {color: color.ink, padding: 8, borderRightWidth: 1, borderColor: color.line, fontVariant: ['tabular-nums']},
  message: {color: color.ink, fontSize: 16},
  editorRow: {paddingVertical: 8, gap: 4},
  identity: {color: color.muted, fontVariant: ['tabular-nums']},
  input: {color: color.ink, minHeight: 46, padding: 10, borderWidth: 1, borderColor: color.line, borderRadius: 8},
});
