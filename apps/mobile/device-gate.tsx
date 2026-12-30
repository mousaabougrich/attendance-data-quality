import {useEffect,useRef,useState,type ReactNode} from 'react';
import {AppState,Image,Platform,ScrollView,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {requireOptionalNativeModule} from 'expo';
import * as LocalAuth from 'expo-local-authentication';
import {expired,idleLimit,authOptions,authStatus} from './privacy';
import {Action,Brand,LanguageMenu} from './welcome';
import {usePalette} from './theme';
import {translations,type Language} from './localization';

const android=Platform.OS==='android';
const legacy=android&&Number(Platform.Version)<30;
type Lock = {elapsed():number; unlock():Promise<string>};

export function DeviceGate({language,choose,children}:{
  language:Language;choose:(l:Language)=>void;children:(lock:()=>void)=>ReactNode;
}){
  const c=usePalette(), t=translations[language];
  const [unlocked,setUnlocked]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const waiting=useRef(false);
  const native=requireOptionalNativeModule<Lock>('MousaaidLock');
  useEffect(()=>{
    if(!unlocked)return;
    const now=()=>native?.elapsed()??Date.now();
    let since:number|undefined;
    let timer:ReturnType<typeof setTimeout>|undefined;
    function onState(state:string){
      if(state==='active'){
        clearTimeout(timer);
        if(since!==undefined&&expired(since,now()))setUnlocked(false);
        since=undefined;
      }else if(since===undefined){
        since=now();
        timer=setTimeout(()=>setUnlocked(false),idleLimit);
      }
    }
    const listener=AppState.addEventListener('change',onState);
    onState(AppState.currentState??'background');
    return ()=>{listener.remove();clearTimeout(timer)};
  },[native,unlocked]);
  async function enter(credentialOnly=false){
    if(waiting.current)return;
    waiting.current=true;
    setBusy(true);setError('');
    try{
      // Android 10 and earlier cannot combine strong biometrics with a credential prompt.
      const credential=credentialOnly||(legacy&&
        await LocalAuth.getEnrolledLevelAsync()!==LocalAuth.SecurityLevel.BIOMETRIC_STRONG);
      const status=credential?await native?.unlock():
        authStatus(await LocalAuth.authenticateAsync(authOptions(t.unlock,t.cancel,legacy)));
      if(status==='unlocked')setUnlocked(true);
      else if(status!=='cancelled')setError(status==='setup'?t.lockSetup:t.lockFailed);
    }catch{setError(t.lockFailed)}
    finally{waiting.current=false;setBusy(false)}
  }
  if(unlocked)return children(()=>setUnlocked(false));
  return <SafeAreaView style={{flex:1,backgroundColor:c.paper}}>
    <ScrollView contentContainerStyle={{flexGrow:1,gap:22,padding:24,direction:language==='ar'?'rtl':'ltr'}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Brand/><LanguageMenu language={language} onChange={choose}/>
      </View>
      <Image accessible={false} resizeMode="contain" source={require('./desk.png')} style={{height:210,width:'100%'}}/>
      <Text accessibilityRole="header" style={{textAlign:'center',fontSize:30,fontWeight:'800',color:c.ink}}>{t.greeting}</Text>
      <Text style={{textAlign:'center',fontSize:16,lineHeight:23,color:c.muted}}>{t.lockCopy}</Text>
      {!!error&&<Text accessibilityRole="alert" style={{color:c.danger,textAlign:'center'}}>{error}</Text>}
      <Action title={t.unlock} primary icon="lock" disabled={busy} run={()=>void enter()}/>
      {legacy&&<Action title={t.useCredential} disabled={busy} run={()=>void enter(true)}/>}
    </ScrollView>
  </SafeAreaView>;
}
