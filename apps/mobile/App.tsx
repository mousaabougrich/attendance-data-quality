import React, { useEffect, useState } from 'react';
import { Alert, BackHandler, Image, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { offlineFilesReady } from './offline-scan';
import * as Picker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import {Directory, File, Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {demoWorkbook, sampleId, validMark} from './workbook';
import { themed, usePalette, layout } from './theme';
import { Action, Account, Brand, LanguageMenu, Home, Login } from './welcome';
import { isolate, supportedLanguage, translations, type Language } from './localization';
import { DocumentCamera } from './document-camera';
import { PagePreview } from './page-preview';
import { DeviceGate } from './device-gate';
import { discardCache } from './discard-cache';
import { ScanResult } from './scan-result';

const androidOffline = Platform.OS === 'android' && Constants.expoConfig?.extra?.androidOffline === true;
const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
type Screen = 'welcome' | 'home' | 'scan' | 'review' | 'camera' | 'scan-result';
const previous: Record<Exclude<Screen, 'welcome'>, Screen> = {
  home: 'welcome', scan: 'home', review: 'home', camera: 'scan', 'scan-result': 'scan',
};

function languagePreference() {
  return new File(Paths.document, '.mousaaid-language');
}

function initialLanguage(): Language {
  try {
    const file = languagePreference();
    if (file.exists && file.size === 2) return supportedLanguage(file.textSync());
  } catch { /* The language menu stays usable without file access. */ }
  try {
    return supportedLanguage(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return 'en';
  }
}

function Workspace({lock}:{lock?:()=>void}) {
  const s=useStyles();
  const color=usePalette();
  const [screen, setScreen] = useState<Screen>(lock?'home':'welcome');
  const [language, setLanguage] = useState<Language>(initialLanguage);
  function chooseLanguage(value: Language) {
    setLanguage(value);
    try {
      const preference = languagePreference();
      if (!preference.exists) preference.create();
      // This two-byte preference must stay ordered across rapid language changes.
      preference.writeSync(value);
    } catch { /* Keep the selection for the session if persistence is unavailable. */ }
  }
  const t = translations[language];
  const rtl = language === 'ar';
  const alignment = rtl ? s.right : s.left;

  const [offline, setOffline] = useState(false);
  type Start='table'|'grid'|'template';
  const [start,setStart]=useState<Start>('table');
  function begin(mode:Start,useCamera:boolean){
    setStart(mode);
    void (useCamera?openCamera():pickPhoto(mode)).catch(()=>Alert.alert(t.actionFailed,t.retry));
  }
  function tool(mode:'grid'|'template'){
    Alert.alert(mode==='grid'?t.quickGrid:t.quickBook,mode==='grid'?t.gridStart:t.bookStart,[
      {text:t.takePhoto,onPress:()=>begin(mode,true)},
      {text:t.gallery,onPress:()=>begin(mode,false)},
      {text:t.cancel,style:'cancel'},
    ]);
  }
  const [grades, setGrades] = useState(false);
  const [photo,setPhoto]=useState('');
  const [enhanced,setEnhanced]=useState<File|null>();
  const [original,setOriginal]=useState(false);
  const selected=(!original && enhanced) ? enhanced.uri : photo;
  useEffect(()=>()=>discardCache(enhanced?.uri),[enhanced]);
  useEffect(()=>()=>discardCache(photo),[photo]);
  useEffect(()=>{if(!photo)setEnhanced(null)},[photo]);
  const [marks,setMarks]=useState(['14','16,5','12']);
  const [saved,setSaved]=useState('');
  useEffect(() => {
    if (screen === 'welcome') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home') { logout(); return true; }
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
  async function pickPhoto(mode:Start=start) {
    const result=await Picker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.9});
    if (!result.canceled) selectPhoto(result.assets[0].uri,mode);
  }
  function selectPhoto(uri: string,mode:Start=start) {
    setEnhanced(mode==='grid'?null:undefined);
    setOriginal(false);
    setPhoto(uri);
    setScreen('scan');
  }
  function readPhoto(onDevice: boolean, gradeSheet=false) {
    setGrades(gradeSheet);
    if (onDevice && !androidOffline && !offlineFilesReady()) {
      Alert.alert(t.offlineTest, t.offlineFiles);
      return;
    }
    setOffline(onDevice);
    setScreen('scan-result');
  }
  function logout() {
    if(lock){lock();return}
    setPhoto('');
    setSaved('');
    setMarks(['14','16,5','12']);
    setOffline(false);
    setScreen('welcome');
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
    const bytes=demoWorkbook(marks, language);
    const directory=share?Paths.cache:Platform.OS==='android'?await Directory.pickDirectoryAsync():Paths.document;
    const name='Mousaaid-demo-'+Date.now()+'.xlsx';
    const file=directory.createFile(name,mime);
    await file.write(bytes);
    if(share) await Sharing.shareAsync(file.uri,{mimeType:mime,UTI:'org.openxmlformats.spreadsheetml.sheet'});
    else setSaved(name);
  }
  const attempt=(work:()=>Promise<void>)=>()=>work().catch(()=>Alert.alert(t.actionFailed, t.retry));
  if (screen === 'scan-result') {
    return <SafeAreaView style={s.page}><StatusBar barStyle={color.dark?'light-content':'dark-content'} /><ScanResult templateMode={start==='template'&&!grades} grades={grades} offline={offline} photo={grades ? photo : selected} originalPhoto={photo} messages={t} initialLanguage={language} onBack={() => setScreen('scan')} onRetake={attempt(openCamera)} /></SafeAreaView>;
  }
  if (screen === 'camera') {
    return <DocumentCamera messages={t} rtl={rtl} onClose={() => setScreen(photo ? 'scan' : 'home')}
      onUsePhoto={selectPhoto} />;
  }
  return <SafeAreaView style={s.page}><StatusBar barStyle={color.dark?'light-content':'dark-content'} />
  <ScrollView key={screen} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body, { direction: rtl ? 'rtl' : 'ltr' }]}>
    <View style={s.topBar}>
      <Brand />
      <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
        <LanguageMenu language={language} onChange={chooseLanguage} />
        {screen==='home'&&<>
          <View style={{width:1,height:21,backgroundColor:color.line}}/>
          <Account t={t} logout={logout} sample={()=>setScreen('review')}/>
        </>}
      </View>
    </View>
    {!lock && screen === 'welcome' && <Login t={t} rtl={rtl} onEnter={() => setScreen('home')} />}
    {screen === 'home' && <Home t={t} rtl={rtl} offline={androidOffline} camera={()=>begin('table',true)} gallery={()=>begin('table',false)}
      grade={()=>tool('grid')} template={()=>tool('template')} />}
    {screen === 'review' && <>
      <Text accessibilityRole="header" style={[s.title, alignment]}>{t.review}</Text>
      <Text style={[s.sub, alignment]}>{t.sampleDetails}</Text>
      <View style={s.card}>{marks.map((mark,i)=><View key={i} style={s.row}><Text style={[s.label, alignment]}>{t.student} {isolate(sampleId(i))}</Text>
        <TextInput accessibilityLabel={t.markFor+' '+sampleId(i)} keyboardType="decimal-pad" value={mark} style={s.input}
        onChangeText={v=>{setSaved('');setMarks(values=>values.map((old,j)=>j===i?v:old));}}/></View>)}</View>
      {!marks.every(validMark) && <Text style={[s.sub, alignment]}>{t.invalidMark}</Text>}
      <Action title={t.save} icon="sheet" run={attempt(()=>output(false))} primary/>
      <Action title={t.share} icon="forward" flip={rtl} run={attempt(()=>output(true))}/>
      {!!saved && <Text accessibilityLiveRegion="polite" style={[s.sub, alignment]}>{t.saved(saved)}{Platform.OS === 'ios' ? ' ' + t.savedIOS : ''}</Text>}
      <Action title={t.backWorkspace} compact run={()=>setScreen('home')}/>
    </>}
    {screen === 'scan' && <>
      <Action title={t.backWorkspace} run={() => { setPhoto(''); setScreen('home'); }} compact />
      <Text accessibilityRole="header" style={[s.title,alignment]}>{t.reviewPhoto}</Text>
      <View style={s.frame}><Image accessibilityLabel={t.selectedPhoto} source={{uri:selected}} style={s.photo} resizeMode="contain"/></View>
      {enhanced===undefined && <><PagePreview key={photo} uri={photo} done={setEnhanced}/>
        <Action title={t.skipScan} run={()=>setEnhanced(null)} compact /></>}
      {enhanced && <Action title={original?t.useEnhanced:t.useOriginal} run={()=>setOriginal(!original)} compact />}
      {!androidOffline && <Text style={[s.sub, alignment]}>{t.previewPrivacy}</Text>}
      <Action disabled={enhanced===undefined} title={t.extractPhoto} icon="scan" run={() => readPhoto(androidOffline)} primary={start!=='grid'} />
      {androidOffline && <Action disabled={enhanced===undefined} title={t.gradeSheet} primary={start==='grid'} icon="sheet" run={()=>readPhoto(true,true)} />}
      {Platform.OS === 'ios' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
        <Action disabled={enhanced===undefined} title={t.offlineTest} run={() => readPhoto(true)} />}
      <Action title={t.retakePhoto} icon="camera" run={attempt(openCamera)} compact />
      <Action title={t.gallery} icon="gallery" run={attempt(()=>pickPhoto())} compact />
    </>}
  </ScrollView></SafeAreaView>;
}
function ProtectedWorkspace(){
  const [language,setLanguage]=useState<Language>(initialLanguage);
  function choose(l:Language){
    setLanguage(l);
    try{const file=languagePreference();if(!file.exists)file.create();file.writeSync(l)}catch{/* Session only. */}
  }
  return <DeviceGate language={language} choose={choose}>
    {lock=><Workspace lock={()=>{setLanguage(initialLanguage());lock()}}/>}
  </DeviceGate>;
}

export default function App(){
  const protectedBuild=androidOffline||!__DEV__||
    (Platform.OS==='ios'&&Constants.executionEnvironment!==ExecutionEnvironment.StoreClient);
  return <SafeAreaProvider>{protectedBuild?<ProtectedWorkspace/>:<Workspace/>}</SafeAreaProvider>;
}
const useStyles=themed(color=>StyleSheet.create({
  page:{flex:1,backgroundColor:color.white},
  topBar:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12},
  body:{paddingHorizontal:layout.inset,paddingTop:16,paddingBottom:24,gap:20,width:'100%',maxWidth:560,alignSelf:'center'},
  title:{...layout.title,color:color.ink},
  frame:{borderWidth:1,borderColor:color.line,backgroundColor:color.paper,padding:12,borderRadius:25,boxShadow:'0 5px 15px '+color.shade},
  sub:{fontSize:16,lineHeight:24,color:color.muted},
  card:{gap:12,padding:18,borderRadius:20,borderCurve:'continuous',backgroundColor:color.paper,borderWidth:1,borderColor:color.line},
  label:{fontSize:16,fontWeight:'600',color:color.ink,flexShrink:1},
  right:{textAlign:'right',writingDirection:'rtl',letterSpacing:0},
  left:{textAlign:'left',writingDirection:'ltr'},
  photo:{width:'100%',height:304,borderRadius:14},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  input:{borderWidth:1,borderColor:color.line,borderRadius:10,backgroundColor:color.white,color:color.ink,padding:10,fontSize:18,minWidth:78,maxWidth:'50%',minHeight:48,textAlign:'center',writingDirection:'ltr',fontVariant:['tabular-nums']}
}));
