import Svg,{Defs,LinearGradient,Path,Stop} from 'react-native-svg';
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
    <Svg width={40} height={32} viewBox="0 0 44 34">
      <Defs>
        <LinearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FF9429"/><Stop offset="1" stopColor="#F05A00"/>
        </LinearGradient>
      </Defs>
      <Path fill="#D84B00" d="M2 26L9 5 22 15 35 5 42 26Q43 34 37 30L22 20 7 30Q0 34 2 26"/>
      <Path fill="url(#ribbon)" d="M1 25L5 7Q7 0 13 4L22 12 31 4Q37 0 39 7L43 25Q44 30 40 31L32 15 26 22Q22 26 18 22L12 15 4 31Q0 30 1 25"/>
    </Svg>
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
    style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:6,minHeight:44,paddingHorizontal:6,
      borderRadius:12,backgroundColor:pressed?c.peach:undefined})}>
    <Icon name="globe" tint={c.ink} size={17}/>
    <Text style={{fontWeight:'600',color:c.ink}}>{language.toUpperCase()}</Text>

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

export function Account({t,logout,sample}:{t:Messages;logout:()=>void;sample:()=>void}){
  const c=usePalette();
  return <Pressable accessibilityRole="button" accessibilityLabel={t.accountMenu}
    onPress={()=>Alert.alert(t.accountMenu,undefined,[{text:t.trySheet,onPress:sample},{text:t.signOut,onPress:logout},{text:t.cancel,style:'cancel'}])}
    style={({pressed})=>({width:44,height:44,alignItems:'center',justifyContent:'center',opacity:pressed?.55:1})}>
    <View style={{borderRadius:16,borderColor:c.ink,borderWidth:1.6,width:29,height:29,justifyContent:'center',alignItems:'center'}}>
      <Icon name="user" size={21} tint={c.ink}/>
    </View>
  </Pressable>;
}

export function Home({t,rtl,camera,gallery,grade,template,offline}:Copy & {
  camera:()=>void;gallery:()=>void;grade:()=>void;template:()=>void;offline:boolean;
}){
  const c=usePalette(),{width,fontScale}=useWindowDimensions();
  const align=rtl?'right':'left';
  const small=width<350||fontScale>1.25;
  function tool(grid:boolean,title:string,subtitle:string,run:()=>void){
    return <Pressable onPress={run} accessibilityRole="button" style={({pressed})=>({
      flexDirection:'row',alignItems:'center',minHeight:92,paddingVertical:10,gap:14,
      backgroundColor:pressed?c.paper:undefined})}>
      <Image source={grid?require('./grid.png'):require('./book.png')} style={{width:68,height:68}} resizeMode="contain" accessible={false}/>
      <View style={{flex:1,gap:4}}>
        <Text style={{fontSize:18,fontWeight:'700',color:c.ink,textAlign:align}}>{title}</Text>
        <Text style={{fontSize:15,lineHeight:20,color:c.muted,textAlign:align}}>{subtitle}</Text>
      </View>
      <Icon name="next" tint={c.muted} flip={rtl}/>
    </Pressable>;
  }
  return <View style={{gap:20}}>
    <View style={{borderRadius:28,borderCurve:'continuous',backgroundColor:c.peach,padding:16,paddingBottom:9,gap:5,
      experimental_backgroundImage:'linear-gradient(135deg, '+c.peach+', '+c.hero+')'}}>
      <View style={{flexDirection:'row',alignItems:'center',minHeight:small?135:174,marginBottom:6}}>
        <View style={{flex:1,gap:9,paddingVertical:12}}>
          <Text accessibilityRole="header" style={{fontSize:small?23:26,color:c.ink,textAlign:align,fontWeight:'800',letterSpacing:rtl?0:-.9}}>{t.scanTitle}</Text>
          <Text style={{fontSize:17,lineHeight:23,color:c.muted,textAlign:align}}>{t.scanCopy}</Text>
        </View>
        <Image source={require('./desk.png')} accessible={false} resizeMode="contain"
          style={{width:small?'38%':'51%',aspectRatio:1,marginEnd:-10}}/>
      </View>
      <Pressable onPress={camera} accessibilityRole="button" style={({pressed})=>({backgroundColor:c.ink,opacity:pressed?.8:1,
        flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,padding:14,minHeight:56,borderRadius:19})}>
        <Icon name="camera" tint={c.white} size={25}/>
        <Text style={{fontSize:18,color:c.white,fontWeight:'700',flexShrink:1}}>{t.takePhoto}</Text>
      </Pressable>
      <Pressable onPress={gallery} accessibilityRole="button" style={({pressed})=>({opacity:pressed?.6:1,flexDirection:'row',
        alignItems:'center',justifyContent:'center',gap:10,paddingVertical:10,minHeight:49})}>
        <Icon name="gallery" tint={c.ink} size={21}/>
        <Text style={{fontSize:16,fontWeight:'500',color:c.ink,flexShrink:1}}>{t.gallery}</Text>
      </Pressable>
    </View>
    <View>
      <Text accessibilityRole="header" style={{color:c.ink,fontWeight:'700',fontSize:20,textAlign:align,marginBottom:6}}>{t.shortcuts}</Text>
      {offline&&tool(true,t.quickGrid,t.gridSize,grade)}
      {offline&&<View style={{height:1,backgroundColor:c.line}}/>}
      {tool(false,t.quickBook,t.bookCopy,template)}
    </View>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7}}>
      {offline&&<Icon name="lock" tint={c.muted} size={16}/>}
      <Text style={{color:c.muted,textAlign:'center',fontSize:14,flexShrink:1}}>{offline?t.privateScan:t.previewPrivacy}</Text>
    </View>
  </View>;
}
