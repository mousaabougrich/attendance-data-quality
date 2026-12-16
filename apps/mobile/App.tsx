import React, { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, BackHandler, Image, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { importAndroidModels } from './android-models';
import { offlineFilesReady } from './offline-scan';
import * as Picker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import {Directory, File, Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {demoWorkbook, sampleId, validMark} from './workbook';
import { color, layout } from './theme';
import { Action, Brand, LanguageMenu, Welcome } from './welcome';
import { isolate, translations, type Language } from './localization';
import { DocumentCamera } from './document-camera';
import { ScanResult } from './scan-result';

const androidOffline = Platform.OS === 'android' && Constants.expoConfig?.extra?.androidOffline === true;
const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
type Screen = 'welcome' | 'home' | 'scan' | 'review' | 'camera' | 'scan-result';
const previous: Record<Exclude<Screen, 'welcome'>, Screen> = {
  home: 'welcome', scan: 'home', review: 'home', camera: 'scan', 'scan-result': 'scan',
};

function Workspace() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [language, setLanguage] = useState<Language>('en');
  const t = translations[language];
  const rtl = language === 'ar';
  const alignment = rtl ? s.right : s.left;
  const [importingModels, setImportingModels] = useState(false);
  const [offline, setOffline] = useState(false);
  const [photo,setPhoto]=useState('');
  const [marks,setMarks]=useState(['14','16,5','12']);
  const [saved,setSaved]=useState('');
  useEffect(() => {
    if (screen === 'welcome') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'scan') setPhoto('');
      setScreen(screen === 'camera' && !photo ? 'home' : previous[screen]);
      return true;
    });
    return () => subscription.remove();
  }, [screen, photo]);
  async function openCamera() {
    if (!(await Camera.requestCameraPermissionsAsync()).granted) {
      Alert.alert(t.cameraTitle, t.cameraMessage); return;
    }
    setScreen('camera');
  }
  async function pickPhoto() {
    const result=await Picker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.9});
    if (!result.canceled) selectPhoto(result.assets[0].uri);
  }
  function selectPhoto(uri: string) {
    setPhoto(uri);
    setScreen('scan');
  }
  async function setupModels() {
    if (importingModels) return;
    setImportingModels(true);
    try {
      if (await importAndroidModels()) Alert.alert(t.offlineModelsReady);
    } catch {
      Alert.alert(t.actionFailed, t.offlineImportFailed);
    } finally {
      setImportingModels(false);
    }
  }
  function readPhoto(onDevice: boolean) {
    if (onDevice && !offlineFilesReady()) {
      if (androidOffline) {
        Alert.alert(t.offlineSetup, t.offlinePick, [
          {text: t.cancel, style: 'cancel'},
          {text: t.offlineSetup, onPress: () => { void setupModels(); }},
        ]);
      } else {
        Alert.alert(t.offlineTest, t.offlineFiles);
      }
      return;
    }
    setOffline(onDevice);
    setScreen('scan-result');
  }
  function more() {
    const openSample = () => setScreen('review');
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({
        options: [t.openSample, t.cancel], cancelButtonIndex: 1,
      }, index => { if (index === 0) openSample(); });
    } else {
      Alert.alert(t.more, undefined, [{text: t.openSample, onPress: openSample}, {text: t.cancel}], {cancelable: true});
    }
  }
  async function output(share:boolean) {
    if (!marks.every(validMark)) {
      Alert.alert(t.actionFailed, t.invalidMark);
      return;
    }
    if (share && !(await Sharing.isAvailableAsync())) {
      Alert.alert(t.actionFailed, t.sharingUnavailable);
      return;
    }
    const bytes=demoWorkbook(marks);
    const directory=share?Paths.cache:Platform.OS==='android'?await Directory.pickDirectoryAsync():Paths.document;
    const name='Mousaaid-demo-'+Date.now()+'.xlsx';
    const file=directory.createFile(name,mime);
    file.write(bytes);
    if(share) await Sharing.shareAsync(file.uri,{mimeType:mime,UTI:'org.openxmlformats.spreadsheetml.sheet'});
    else setSaved(name);
  }
  const attempt=(work:()=>Promise<void>)=>()=>work().catch(()=>Alert.alert(t.actionFailed, t.retry));
  if (screen === 'scan-result') {
    return <SafeAreaView style={s.page}><ScanResult offline={offline} photo={photo} messages={t} initialLanguage={language} onBack={() => setScreen('scan')} onRetake={attempt(openCamera)} /></SafeAreaView>;
  }
  if (screen === 'camera') {
    return <DocumentCamera messages={t} rtl={rtl} onClose={() => setScreen(photo ? 'scan' : 'home')}
      onUsePhoto={selectPhoto} />;
  }
  return <SafeAreaView style={s.page}><StatusBar barStyle="dark-content" />
  <ScrollView key={screen} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body, { direction: rtl ? 'rtl' : 'ltr' }]}>
    <View style={s.topBar}>
      <Brand />
      <LanguageMenu language={language} onChange={setLanguage} />
    </View>
    {screen === 'welcome' && <Welcome messages={t} rtl={rtl} onStart={() => setScreen('home')} />}
    {screen === 'home' && <>
      <Text accessibilityRole="header" style={[s.title, alignment]}>{t.scan}</Text>
      <Action title={t.takePhoto} run={attempt(openCamera)} primary />
      <Action title={t.gallery} run={attempt(pickPhoto)} />
      <Action title={t.more} run={more} compact />
    </>}
    {screen === 'review' && <>
      <Text accessibilityRole="header" style={[s.title, alignment]}>{t.review}</Text>
      <Text style={[s.sub, alignment]}>{t.sampleDetails}</Text>
      <View style={s.card}>{marks.map((mark,i)=><View key={i} style={s.row}><Text style={[s.label, alignment]}>{t.student} {isolate(sampleId(i))}</Text>
        <TextInput accessibilityLabel={t.markFor+' '+sampleId(i)} keyboardType="decimal-pad" value={mark} style={s.input}
        onChangeText={v=>{setSaved('');setMarks(values=>values.map((old,j)=>j===i?v:old));}}/></View>)}</View>
      {!marks.every(validMark) && <Text style={[s.sub, alignment]}>{t.invalidMark}</Text>}
      <Action title={t.save} run={attempt(()=>output(false))} primary/>
      <Action title={t.share} run={attempt(()=>output(true))}/>
      {!!saved && <Text accessibilityLiveRegion="polite" style={[s.sub, alignment]}>{t.saved(saved)}{Platform.OS === 'ios' ? ' ' + t.savedIOS : ''}</Text>}
      <Action title={t.backWorkspace} compact run={()=>setScreen('home')}/>
    </>}
    {screen === 'scan' && <>
      <Action title={t.backWorkspace} run={() => { setPhoto(''); setScreen('home'); }} compact />
      <Image accessibilityLabel={t.selectedPhoto} source={{uri:photo}} style={s.photo} resizeMode="contain"/>
      <Action title={t.extractPhoto} run={() => readPhoto(androidOffline)} disabled={importingModels} primary />
      {Platform.OS === 'ios' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
        <Action title={t.offlineTest} run={() => readPhoto(true)} />}
      <Action title={t.retakePhoto} run={attempt(openCamera)} compact />
      <Action title={t.gallery} run={attempt(pickPhoto)} compact />
    </>}
  </ScrollView></SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><Workspace/></SafeAreaProvider>;}
const s=StyleSheet.create({
  page:{flex:1,backgroundColor:color.white},
  topBar:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12},
  body:{paddingHorizontal:layout.inset,paddingTop:16,paddingBottom:24,gap:20,width:'100%',maxWidth:560,alignSelf:'center'},
  title:layout.title,
  sub:{fontSize:16,lineHeight:24,color:color.muted},
  card:{gap:12,padding:18,borderRadius:20,borderCurve:'continuous',backgroundColor:color.paper,borderWidth:1,borderColor:color.line},
  label:{fontSize:16,fontWeight:'600',color:color.ink},
  right:{textAlign:'right',writingDirection:'rtl',letterSpacing:0},
  left:{textAlign:'left',writingDirection:'ltr'},
  photo:{width:'100%',height:340},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  input:{borderWidth:1,borderColor:color.line,borderRadius:10,backgroundColor:color.white,color:color.ink,padding:10,fontSize:18,minWidth:78,minHeight:48,textAlign:'center',fontVariant:['tabular-nums']}
});
