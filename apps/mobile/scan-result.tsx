import { TemplatePicker } from './template-picker';
import { discardCache } from './discard-cache';
import { GradeReview } from './grade-review';
import type { GradePage } from './grade-block';
import { gradeWorkbook } from './workbook';
import { SafeAreaView } from 'react-native-safe-area-context';
import { applyCellEdit, applyNameEdits, directionOf, findIdColumn, findNameHeader, reviewCells, type CellEdit } from './table-review';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Platform, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { printToFileAsync } from 'expo-print';
import { pdfTableHtml } from './pdf-table';
import { TurboModuleRegistry, type TurboModule } from 'react-native';
import { previewEndpoint } from './preview-endpoint';
import { fetch } from 'expo/fetch';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Action } from './welcome';
import { themed, usePalette, layout } from './theme';
import { Scanner } from './scanner';
import { isolate, type Language, type Messages } from './localization';
import { marksTable, structuredMarksTableWorkbook, tableWorkbook } from './workbook';
import { prepareAndroidModels } from './android-models';
import { offlineScan } from './offline-scan';
import { photoUploadBytes } from './photo-upload';

interface BundleSource extends TurboModule {
  getConstants(): {scriptURL: string};
}

type Row = { name: string; raw_mark: string; issues?: string[] };


export function ScanResult({ templateMode, offline, grades, photo, originalPhoto, messages: t, initialLanguage, onBack, onRetake }: {
  templateMode:boolean; grades: boolean;
  offline: boolean; photo: string; originalPhoto: string; messages: Messages; initialLanguage: Language; onBack: () => void; onRetake: () => void;
}) {
  const styles = useStyles();
  const color = usePalette();
  function textFlow(value:string, rtl=false) {
    return directionOf(value, rtl ? 'rtl' : 'ltr') === 'rtl' ? styles.right : styles.left;
  }
  const [seconds, setSeconds] = useState<number | null>(null);
  const [cropped, setCropped] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<CellEdit | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(true);
  const [section,setSection]=useState(0);
  const [gradePage,setGradePage]=useState<GradePage>();
  const [file, setFile] = useState<File | null>(null);
  useEffect(()=>()=>discardCache(file?.uri),[file]);
  const [error, setError] = useState('');
  const [table, setTable] = useState<string[][] | null>(null);
  const [structured, setStructured] = useState(false);
  const [reviewingNames, setReviewingNames] = useState(false);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [showPhoto, setShowPhoto] = useState(false);
  const [needsPhoto, setNeedsPhoto] = useState(false);
  const rtl = initialLanguage === 'ar';
  const alignment = rtl ? styles.right : styles.left;
  const request = useRef<AbortController | null>(null);

  async function convert() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setSection(0);
    const started = Date.now();
    setError('');
    const timeout = setTimeout(() => controller.abort(), offline ? 600_000 : 120_000);
    let failure = t.photoPrepareFailed;
    let retake = true;
    try {
      const readFromPc = async () => {
        const bytes = await photoUploadBytes(photo);
        if (controller.signal.aborted) throw Error('Conversion cancelled');
        retake = false;
        failure = Platform.OS === 'ios' ? t.connectionFailed + ' ' + t.localNetworkIOS : t.connectionFailed;
        const source = TurboModuleRegistry.get<BundleSource>('SourceCode');
        const endpoint = previewEndpoint(source?.getConstants().scriptURL, __DEV__);
        const response = await fetch(endpoint, {
          method: 'POST', body: bytes, signal: controller.signal, redirect: 'error',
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
          failure += ' ' + isolate(`(HTTP ${response.status})`);
          throw Error('Conversion failed');
        }
        retake = true;
        return response.json();
      };
      if (offline && Platform.OS === 'android') {
        retake = false;
        failure = t.offlineImportFailed;
        setPreparing(true);
        try {
          await prepareAndroidModels();
        } finally {
          if (request.current === controller) setPreparing(false);
        }
        if (controller.signal.aborted) throw Error('Cancelled');
        retake = true;
      }
      if (offline) failure = Platform.OS === 'android' ? t.offlineAndroidFailed : t.offlineFailed;
      if (grades) failure=t.gradeError;
      const result = offline ? await offlineScan(photo, controller.signal, grades?setSection:undefined) : await readFromPc();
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
      if (controller.signal.aborted) throw Error('Conversion cancelled');
      const records = validTable ? null : result.rows.map((row: Row) => ({
        name: row.name, mark: row.raw_mark, issues: row.issues,
      }));
      setCropped(result.page_cropped === true);
      const cells = records ? marksTable(records, initialLanguage) : table;
      setStructured(!!records);
      setTable(cells);
      if (grades) {
        if(!result.grades || !validTable || cells.length!==25 || cells[0].length!==13) throw Error('Incomplete grid');
        setGradePage(result.grades);
        return;
      }
      retake = false;
      failure = t.excelSaveFailed;
      const output = new File(Paths.cache, 'Mousaaid-' + Date.now() + '.xlsx');
      const bytes = records ? structuredMarksTableWorkbook(cells, initialLanguage) : tableWorkbook(cells, initialLanguage);
      output.create();
      try { await output.write(bytes); } catch(error){discardCache(output.uri);throw error}
      if (request.current !== controller || controller.signal.aborted) {
        output.delete();
        throw Error('Conversion cancelled');
      }
      setSeconds(offline ? result.offlineSeconds : (Date.now() - started) / 1000);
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
    await destination.write(await source.bytes());
    Alert.alert(t.saved(destination.name));
  }

  async function sendWorkbook(file: File) {
      if (offline && Platform.OS === 'android') {
        await saveToFolder(file, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        return;
      }
      if (!(await Sharing.isAvailableAsync())) throw Error();
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        UTI: 'org.openxmlformats.spreadsheetml.sheet',
      });
  }

  async function share() {
    try {
      if (file) await sendWorkbook(file);
    } catch {
      Alert.alert(t.actionFailed, t.excelShareFailed);
    }
  }

  async function sharePdf() {
    const cells = table;
    if (!cells || exportingPdf) return;
    setExportingPdf(true);
    let temporaryPdf:string|undefined;
    try {
      const pdf = await printToFileAsync({html: pdfTableHtml(cells, initialLanguage), width: 842, height: 595});
      temporaryPdf=pdf.uri;
      if (offline && Platform.OS === 'android') {
        await saveToFolder(new File(pdf.uri), 'application/pdf', file?.name.replace(/\.xlsx$/, '.pdf'));
        return;
      }
      if (!(await Sharing.isAvailableAsync())) throw Error();
      await Sharing.shareAsync(pdf.uri, {mimeType: 'application/pdf', UTI: 'com.adobe.pdf'});
    } catch {
      Alert.alert(t.actionFailed, t.pdfFailed);
    } finally {
      if(offline&&Platform.OS==='android')discardCache(temporaryPdf);
      setExportingPdf(false);
    }
  }

  function closeEditor() {
    setDraft({});
    setReviewingNames(false);
  }

  async function saveCorrections(updated: string[][]) {
    if (!file || saving) return;
    setSaving(true);
    try {
      const toWorkbook = structured ? structuredMarksTableWorkbook : tableWorkbook;
      await file.write(toWorkbook(updated, initialLanguage));
      if(editing)setConfirmed(previous=>({...previous,[editing.row+':'+editing.column]:editing.value}));
      if(editing && editing.row<=(header?.row??0))setConfirmed({});
      setTable(updated);
      setEditing(null);
      closeEditor();
    } catch {
      Alert.alert(t.actionFailed, t.excelSaveFailed);
    } finally {
      setSaving(false);
    }
  }

  const [confirmed,setConfirmed]=useState<Record<string,string>>({});
  const warnings=useMemo(()=>{
    const flags=reviewCells(table??[],structured);
    if(!table)return flags;
    for(const [key,reason] of flags){
      const [r,c]=key.split(':').map(Number);
      if(reason!=='checkId' && confirmed[key]===table[r][c])flags.delete(key);
    }
    return flags;
  },[table,structured,confirmed]);
  function reviewNext(){
    const key=warnings.keys().next().value;
    if(!key||!table)return;
    const [row,column]=key.split(':').map(Number);
    setEditing({row,column,value:table[row][column]});
  }
  const reason=editing && warnings.get(editing.row+':'+editing.column);
  const header = useMemo(() => table ? findNameHeader(table) : null, [table]);
  const idColumn = table && header ? findIdColumn(table[header.row]) : -1;
  const direction = {direction: rtl ? 'rtl' as const : 'ltr' as const};
  return <View style={[styles.page, direction]}>
    {!gradePage&&<Action title={busy ? t.cancel : t.backToPhoto} run={onBack} compact />}
    {!gradePage&&<Text accessibilityRole="header" style={[layout.title, {color:color.ink}, alignment]}>{file ? t.readyTitle : grades?t.gradeSheet:t.extractPhoto}</Text>}
    {gradePage&&table&&<GradeReview back={onBack} page={gradePage} table={table} t={t} rtl={rtl} photo={()=>setShowPhoto(true)}
      save={async data=>{
        const bytes=gradeWorkbook(data,initialLanguage);
        const folder=await Directory.pickDirectoryAsync();
        const dest=folder.createFile('Mousaaid-'+Date.now()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        await dest.write(bytes);
        Alert.alert(t.saved(dest.name));
      }}/>}
    {busy && <View style={styles.status}><Scanner height={160} live={false}/><ActivityIndicator color={color.orange} />
      {section>0&&<Text style={styles.time}>{section} / 5</Text>}
      <Text accessibilityLiveRegion="polite" style={[styles.message,alignment]}>{preparing ? t.offlineSetup : offline ? (Platform.OS === 'android' ? t.offlineAndroidReading : t.offlineReading) : t.processingPhoto}</Text></View>}
    {!!error && <ScrollView contentContainerStyle={styles.stack}>
      <Text selectable accessibilityRole="alert" style={[styles.message, alignment]}>{error}</Text>
      <Action title={needsPhoto ? t.retakePhoto : t.retryAction} run={needsPhoto ? onRetake : convert} primary />
    </ScrollView>}
    {file && <>
      <View style={styles.summary}>
        {seconds != null && <Text style={[styles.time, alignment]}>{t.readTime(seconds)}</Text>}
        {table && <Text style={[styles.identity, alignment]}>{t.tableSize(table.length,table[0].length)}</Text>}
      </View>
      <Text style={[styles.identity, alignment]}>{[cropped && t.pageCropped, t.editHint].filter(Boolean).join(' · ')}</Text>
      {templateMode&&table&&<TemplatePicker primary table={table} t={t} rtl={rtl} share={sendWorkbook}/>}
      <View style={styles.toolbar}>
        <Action title={t.viewPhoto} icon="gallery" run={() => setShowPhoto(true)} compact />
        {!templateMode && table && <TemplatePicker table={table} t={t} rtl={rtl} share={sendWorkbook}/>}
        {warnings.size>0 && <Action compact title={t.exportReview+' ('+warnings.size+')'} run={reviewNext}/>}
        {header && <Action title={t.reviewNames} icon="pencil" run={() => setReviewingNames(true)} compact />}
      </View>
      {table ? <ScrollView horizontal style={styles.grid} contentContainerStyle={{flexGrow: 1}}>
        <FlatList data={table} nestedScrollEnabled keyExtractor={(_, index) => String(index)}
          renderItem={({item, index}) => <View style={[styles.row, index%2===0 && styles.alternate, index === (header?.row ?? 0) && styles.header]}>
            {item.map((cell, column) => <Pressable key={column} accessibilityRole="button"
              accessibilityLabel={t.location(index + 1, column + 1) + ' · ' + (cell || t.blank)}
              accessibilityHint={warnings.has(index+':'+column) ? t[warnings.get(index+':'+column)!] : t.editCell}
              onPress={() => setEditing({row: index, column, value: cell})}
              style={({pressed}) => [styles.cell, {width: column === header?.column ? 180 : 108}, (pressed || warnings.has(index+':'+column)) && styles.header]}>
              <Text style={[styles.cellText, index === (header?.row ?? 0) && styles.heading, textFlow(cell)]}>{cell}</Text>
              {warnings.has(index+':'+column) && <Text style={[styles.warning, alignment]}>{t.exportReview}</Text>}
            </Pressable>)}
          </View>} />
      </ScrollView> : <Text style={styles.message}>{t.excelReady}</Text>}
      <Action title={offline && Platform.OS === 'android' ? t.savePdf : t.sharePdf} icon="pdf" run={sharePdf} disabled={exportingPdf} />
      <Action title={offline && Platform.OS === 'android' ? t.saveExcel : t.shareExcel} icon="sheet" run={share} primary />
    </>}
    <Modal visible={showPhoto} onRequestClose={() => setShowPhoto(false)} presentationStyle="fullScreen">
      <SafeAreaView style={[styles.page, direction]}>
        <Action title={t.sheetPreview} run={() => setShowPhoto(false)} compact />
        <ScrollView contentContainerStyle={{flexGrow: 1}} maximumZoomScale={5} minimumZoomScale={1}
          centerContent pinchGestureEnabled>
          <Image source={{uri: originalPhoto}} style={{flex: 1}} resizeMode="contain" accessibilityLabel={t.selectedPhoto} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
    <Modal visible={reviewingNames} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!saving) closeEditor(); }}>
      <SafeAreaView style={[styles.page, direction]}>
        <KeyboardAvoidingView style={styles.stackFill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.toolbar}>
            <Action title={t.cancel} disabled={saving} run={closeEditor} compact />
            <Action title={t.doneNames} disabled={saving} run={() => table && saveCorrections(applyNameEdits(table, draft))} primary />
          </View>
          <Text accessibilityRole="header" style={[layout.title, {color:color.ink}, alignment]}>{t.reviewNames}</Text>
          <FlatList data={header && table ? table.slice(header.row + 1) : []} style={{flex: 1}}
            keyboardShouldPersistTaps="handled" keyExtractor={(_, i) => String(i)}
            renderItem={({item, index}) => {
              if (!header) return null;
              const row = header.row + index + 1;
              const identity = item[idColumn] ? isolate(item[idColumn]) : t.location(row + 1, header.column + 1);
              return <View style={styles.editorRow}>
                <Text selectable style={[styles.identity, alignment]}>{identity}</Text>
                <TextInput editable={!saving} value={draft[row] ?? item[header.column]} autoCorrect={false}
                  accessibilityLabel={t.reviewNames + ' ' + identity}
                  style={[styles.input, textFlow(draft[row] ?? item[header.column], rtl)]}
                  onChangeText={name => setDraft(current => ({...current, [row]: name}))} />
              </View>;
            }} />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
    {editing && table && <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!saving) setEditing(null); }}>
      <SafeAreaView style={[styles.page, direction]}>
        <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>
          <Text accessibilityRole="header" style={[layout.title, {color:color.ink}, alignment]}>{t.editCell}</Text>
          <Text style={[styles.identity, alignment]}>{t.location(editing.row + 1, editing.column + 1)}</Text>
          {editing.row > (header?.row ?? 0) && <Text style={[styles.message, alignment]}>
            {[table[header?.row ?? 0][editing.column], table[editing.row][header?.column ?? 0]]
              .filter(Boolean).map(isolate).join(' · ')}
          </Text>}
          {reason && <Text style={[styles.warning, alignment]}>{t[reason]}</Text>}
          <ScrollView maximumZoomScale={5} minimumZoomScale={1} style={{height:220}}>
            <Image source={{uri:originalPhoto}} style={{height:220,width:'100%'}} resizeMode="contain" accessibilityLabel={t.selectedPhoto}/>
          </ScrollView>
          <TextInput editable={!saving} value={editing.value} onChangeText={value => setEditing({...editing, value})}
            autoFocus autoCorrect={false} autoCapitalize="none" multiline
            accessibilityLabel={t.editCell} placeholder={t.blank} placeholderTextColor={color.muted}
            style={[styles.input, textFlow(editing.value, rtl)]} />
          <Action title={t.saveCell} disabled={saving} run={() => saveCorrections(applyCellEdit(table, editing))} primary />
          <Action title={t.cancel} disabled={saving} run={() => setEditing(null)} />
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </View>;
}

const useStyles = themed(color => StyleSheet.create({
  page: {flex: 1, paddingHorizontal: layout.inset, paddingVertical: 10, gap: 9, backgroundColor: color.white},
  summary:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
  time:{backgroundColor:color.mint,color:color.green,fontWeight:'600',fontSize:13,borderRadius:9,overflow:'hidden',paddingVertical:5,paddingHorizontal:9},
  alternate:{backgroundColor:color.paper},
  heading:{fontWeight:'700'},
  stack: {gap: layout.gap},
  stackFill: {flex: 1, gap: layout.gap},
  status: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: layout.gap},
  toolbar: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between'},
  grid: {flex: 1, borderRadius: 17, overflow: 'hidden', backgroundColor: color.surface, direction: 'ltr', borderColor: color.line, borderWidth: 1},
  row: {flexDirection: 'row', direction: 'ltr', borderBottomWidth: 1, borderColor: color.line},
  header: {backgroundColor: color.peach},
  cell: {minHeight: 44, justifyContent: 'center', padding: 8, borderRightWidth: 1, borderColor: color.line},
  cellText: {color: color.ink, fontVariant: ['tabular-nums']},
  warning: {color: color.orange, fontWeight: '700', fontSize: 13},
  right: {textAlign: 'right', writingDirection: 'rtl'},
  left: {textAlign: 'left', writingDirection: 'ltr'},
  message: {color: color.ink, fontSize: 16},
  editorRow: {paddingVertical: 8, gap: 4},
  identity: {color: color.muted, fontVariant: ['tabular-nums']},
  input: {color: color.ink, backgroundColor:color.surface, minHeight: 46, padding: 10, borderWidth: 1, borderColor: color.line, borderRadius: 8},
}));
