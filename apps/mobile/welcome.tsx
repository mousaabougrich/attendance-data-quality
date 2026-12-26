import { useRef, useState, type ComponentRef } from 'react';
import { ActionSheetIOS, Alert, Image, Platform, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { usePalette } from './theme';
import { languages, translations, type Language, type Messages } from './localization';
import { Icon, type Glyph } from './icons';
import { Scanner } from './scanner';
import { demoLogin } from './demo-login';

export function Brand() {
  const c=usePalette();
  return <View style={{flexDirection:'row',direction:'ltr',alignItems:'center',gap:9}}>
    <View style={{width:35,height:35,borderRadius:12,alignItems:'center',justifyContent:'center',
      backgroundColor:'#E75517',experimental_backgroundImage:'linear-gradient(155deg, #FF963B, #CC3906)',
      boxShadow:'0 3px 7px #DF53182B'}}>
      <Icon name="scan" tint="#FFFFFF" size={25}/>
    </View>
    <Text style={{fontSize:21,fontWeight:'800',letterSpacing:-.8,color:c.ink}}>Mousaaid</Text>
  </View>;
}

export function Action({title,run,primary=false,disabled=false,compact=false,icon,flip=false}:{
  title:string; run:()=>void; primary?:boolean; disabled?:boolean; compact?:boolean; icon?:Glyph; flip?:boolean;
}) {
  const c=usePalette();
  const tint=primary?c.onButton:compact?c.orange:c.ink;
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={run}
    style={({pressed})=>({flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,
      alignSelf:compact?'center':'stretch',minHeight:compact?44:54,paddingHorizontal:compact?6:18,
      paddingVertical:compact?7:13,borderRadius:18,borderCurve:'continuous',flexShrink:compact?1:0,
      borderWidth:primary||compact?0:1,borderColor:c.line,opacity:disabled ? .46 : pressed ? .77 : 1,
      backgroundColor:primary?c.button:compact?'transparent':c.surface,
      boxShadow:primary?'0 4px 0 '+(c.dark?'#A85023':'#942F09')+', 0 7px 14px '+c.shade:undefined,
      transform:[{translateY:pressed?2:0}]})}>
    {icon && <Icon name={icon} tint={tint} flip={flip} size={compact?18:22}/>}
    <Text style={{color:tint,fontSize:compact?15:17,fontWeight:'700',textAlign:'center',flexShrink:1}}>{title}</Text>
  </Pressable>;
}

export function LanguageMenu({language,onChange}:{language:Language;onChange:(value:Language)=>void}) {
  const c=usePalette(), t=translations[language];
  const options=Object.keys(languages) as Language[];
  function open(){
    if(Platform.OS==='ios'){
      ActionSheetIOS.showActionSheetWithOptions({
        title:t.language,options:[...options.map(value=>languages[value]),t.cancel],cancelButtonIndex:options.length,
      },index=>{if(options[index])onChange(options[index]);});
    } else Alert.alert(t.language,undefined,options.map(value=>({text:languages[value],onPress:()=>onChange(value)})),{cancelable:true});
  }
  return <Pressable accessibilityRole="button" accessibilityLabel={t.language+' · '+languages[language]} onPress={open}
    style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:7,minHeight:44,paddingHorizontal:12,
      borderRadius:22,borderWidth:1,borderColor:c.line,backgroundColor:pressed?c.peach:c.surface})}>
    <Icon name="globe" tint={c.ink} size={17}/>
    <Text style={{fontWeight:'600',color:c.ink}}>{languages[language]}</Text>
    <Icon name="down" tint={c.muted} size={14}/>
  </Pressable>;
}

type Copy = {t:Messages; rtl:boolean};

export function Login({t,rtl,onEnter}:Copy & {onEnter:()=>void}) {
  const c=usePalette(), {height}=useWindowDimensions();
  const [name,setName]=useState(''), [password,setPassword]=useState('');
  const [revealed,reveal]=useState(false), [error,setError]=useState(false);
  const [focus,setFocus]=useState('');
  const pass=useRef<ComponentRef<typeof TextInput>>(null);
  function submit() {
    if (!demoLogin(name,password)) {setError(true); return;}
    onEnter();
  }
  function field(secret:boolean){
    const label=secret?t.password:t.username;
    return <View style={{gap:7}}>
      <Text style={{color:c.ink,fontWeight:'600',fontSize:15,textAlign:rtl?'right':'left'}}>{label}</Text>
      <View style={{flexDirection:'row',alignItems:'center',borderRadius:17,minHeight:54,backgroundColor:c.surface,
        paddingHorizontal:14,gap:12,borderWidth:1.3,borderColor:error?c.danger:focus===label?c.orange:c.line}}>
        <Icon name={secret?'lock':'user'} tint={focus===label?c.orange:c.muted}/>
        <TextInput accessibilityLabel={label} ref={secret?pass:undefined} value={secret?password:name}
          onChangeText={value=>{setError(false);(secret?setPassword:setName)(value);}}
          autoCapitalize="none" autoCorrect={false} autoComplete="off" textContentType="none"
          importantForAutofill="no" secureTextEntry={secret&&!revealed} maxLength={64}
          onFocus={()=>setFocus(label)} onBlur={()=>setFocus('')} returnKeyType={secret?'go':'next'}
          onSubmitEditing={()=>secret?submit():pass.current?.focus()}
          style={{color:c.ink,flex:1,paddingVertical:13,fontSize:17,textAlign:rtl?'right':'left',writingDirection:'ltr'}}/>
        {secret && <Pressable accessibilityRole="button" accessibilityLabel={revealed?t.conceal:t.reveal}
          onPress={()=>reveal(!revealed)} style={{height:46,width:44,marginHorizontal:-8,alignItems:'center',justifyContent:'center'}}>
          <Icon name={revealed?'hide':'eye'} tint={c.muted}/></Pressable>}
      </View>
    </View>;
  }
  return <View style={{gap:16}}>
    <Scanner height={Math.max(130,Math.min(228,height*.24))}/>
    <View style={{alignItems:'center',gap:6,marginBottom:5}}>
      <Text accessibilityRole="header" style={{fontSize:32,fontWeight:'800',letterSpacing:rtl?0:-1,color:c.ink,textAlign:'center'}}>{t.greeting}</Text>
      <Text style={{color:c.muted,fontSize:16,textAlign:'center',lineHeight:23}}>{t.loginCopy}</Text>
    </View>
    {field(false)}
    {field(true)}
    {error && <Text selectable accessibilityRole="alert" style={{color:c.danger,textAlign:rtl?'right':'left'}}>{t.loginError}</Text>}
    <View style={{marginTop:6}}><Action title={t.signIn} run={submit} primary icon="forward" flip={rtl}/></View>
    <View style={{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:9,flexWrap:'wrap',marginTop:6}}>
      <Text style={{color:c.muted,fontSize:14}}>{t.demoLogin}</Text>
      <Text selectable style={{color:c.orange,fontWeight:'700',backgroundColor:c.peach,paddingVertical:5,paddingHorizontal:10,
        borderRadius:8,overflow:'hidden',writingDirection:'ltr'}}>admin / admin</Text>
    </View>
  </View>;
}

export function Home({t,rtl,camera,gallery,sample,logout}:Copy & Record<'camera'|'gallery'|'sample'|'logout',()=>void>) {
  const c=usePalette();
  const align=rtl?'right':'left';
  function link(kind:'gallery'|'sheet', title:string, subtitle:string, run:()=>void){
    return <Pressable onPress={run} accessibilityRole="button" style={({pressed})=>({
      flexDirection:'row',alignItems:'center',padding:16,gap:14,borderWidth:1,borderColor:c.line,
      borderRadius:23,borderCurve:'continuous',backgroundColor:pressed?c.paper:c.surface,boxShadow:'0 3px 9px '+c.shade})}>
      <Image source={kind==='gallery'?require('./gallery.png'):require('./grades.png')} style={{width:58,height:58}} resizeMode="contain" accessible={false}/>
      <View style={{flex:1,gap:4}}>
        <Text style={{color:c.ink,fontSize:17,fontWeight:'700',textAlign:align}}>{title}</Text>
        <Text style={{color:c.muted,fontSize:14,lineHeight:20,textAlign:align}}>{subtitle}</Text>
      </View>
      <Icon name="next" tint={c.muted} flip={rtl}/>
    </Pressable>;
  }
  return <View style={{gap:16}}>
    <View style={{borderRadius:32,borderCurve:'continuous',backgroundColor:c.peach,padding:20,gap:9,
      experimental_backgroundImage:'linear-gradient(155deg, '+c.peach+', '+c.hero+')'}}>
      <Text accessibilityRole="header" style={{fontSize:29,color:c.ink,textAlign:align,fontWeight:'800',letterSpacing:rtl?0:-1}}>{t.scanTitle}</Text>
      <Text style={{fontSize:16,lineHeight:22,color:c.deep,textAlign:align}}>{t.scanCopy}</Text>
      <Scanner height={183} camera/>
      <View style={{marginBottom:5}}><Action title={t.takePhoto} run={camera} primary icon="camera"/></View>
    </View>
    <Text accessibilityRole="header" style={{color:c.ink,fontWeight:'700',fontSize:19,textAlign:align,marginTop:6}}>{t.shortcuts}</Text>
    {link('gallery',t.gallery,t.importCopy,gallery)}
    {link('sheet',t.trySheet,t.demoHint,sample)}
    <Action title={t.signOut} run={logout} compact icon="exit" flip={rtl}/>
  </View>;
}
