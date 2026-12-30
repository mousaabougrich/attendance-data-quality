import {useEffect,useState} from 'react';
import {Alert,FlatList,Image,Modal,Pressable,ScrollView,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {requireNativeModule} from 'expo';
import {nextGrade,reviewHints,type GradeEngine,type GradePage} from './grade-block';
import {validMark,normalizeMark} from './workbook';
import type {Messages} from './localization';
import {layout,usePalette} from './theme';
import {Action} from './welcome';

export function GradeReview({page,table,t,photo,save,rtl}:{
  page:GradePage;table:string[][];t:Messages;photo:()=>void;rtl:boolean;
  save:(data:string[][])=>Promise<void>;
}) {
  const color=usePalette();
  const [values,setValues]=useState(()=>table.flat());
  const [checked,setChecked]=useState<boolean[]>(()=>values.map(()=>false));
  const [hints,setHints]=useState<string[]>([]);
  const [failed,setFailed]=useState(false);
  const [comparing,setComparing]=useState(false);
  const [filter,setFilter]=useState(false);
  const [active,setActive]=useState(-1);
  const [draft,setDraft]=useState('');
  const [saving,setSaving]=useState(false);
  const count=checked.filter(Boolean).length;
  const invalid=values.map(v=>!!v&&!validMark(v));
  const flags=values.map((v,i)=>!checked[i]&&(!v||invalid[i]||!!hints[i]));
  const indices=values.map((_,i)=>i).filter(i=>!filter||flags[i]);
  const label=(i:number)=>t.location(Math.floor(i/13)+1,i%13+1);
  const uri=(i:number)=>'data:image/jpeg;base64,'+page.cells[i];
  const align=rtl?'right':'left';
  useEffect(()=>{
    const inputs=values.map(v=>validMark(v)?String(Number(normalizeMark(v))):'');
    const verified=inputs.map((v,i)=>checked[i]?v:'');
    const usable=verified.filter((v,i)=>v&&page.features[i]);
    if(usable.length<8||new Set(usable).size<2)return;
    setComparing(true);
    let live=true;
    const timer=setTimeout(async()=>{
      try {
        const engine=requireNativeModule<GradeEngine>('MousaaidGrid');
        const result=await engine.suggest(page.features,verified,inputs);
        if(live)setHints(reviewHints(page.features,verified,inputs,result));
      }catch{if(live)setFailed(true)}
      finally{if(live)setComparing(false)}
    },350);
    return ()=>{live=false;clearTimeout(timer)};
  },[page,checked,values,count]);

  function edit(i:number){
    setActive(i);
    setDraft(values[i]??'');
  }
  function confirm(advance:boolean){
    const value=draft.trim();
    if(active<0 || (value&&!validMark(value)))return;
    const done=checked.map((v,i)=>v||i===active);
    setHints([]);
    setFailed(false);
    setComparing(false);
    setChecked(done);
    setValues(values.map((v,i)=>i===active?value:v));
    edit(advance?nextGrade(active,flags,done):-1);
  }
  async function write(){
    setSaving(true);
    try{await save(table.map((_,r)=>values.slice(13*r,13*r+13)))}
    catch{Alert.alert(t.actionFailed,t.excelSaveFailed)}
    finally{setSaving(false)}
  }
  function exportSheet(){
    if(comparing)return;
    const bad=invalid.findIndex((v,i)=>v||(!checked[i]&&!!hints[i]));
    if(bad>=0){edit(bad);return}
    if(count===values.length){void write();return}
    Alert.alert(t.exportReview,t.gradeWarning,[{text:t.cancel,style:'cancel'},{text:t.saveExcel,onPress:()=>void write()}]);
  }
  const hint=hints[active];
  const valid=!draft.trim()||validMark(draft.trim());
  return <>
    <Text style={{...layout.title,color:color.ink,textAlign:align}}>{t.exportReview}</Text>
    <Text style={{color:color.muted,textAlign:align}}>{t.gradeHelp}</Text>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <Text accessibilityLiveRegion="polite" style={{color:color.green,fontWeight:'700'}}>{t.checkedGrade} · {count}/325</Text>
      <Action compact title={t.viewPhoto} icon="gallery" run={photo}/>
    </View>
    <View style={{backgroundColor:color.line,height:5,borderRadius:4}}>
      <View style={{backgroundColor:color.green,height:5,borderRadius:4,width:`${100*count/325}%`}}/>
    </View>
    {failed&&<Text style={{color:color.danger}}>{t.checkUnavailable}</Text>}
    <View style={{flexDirection:'row',gap:8}}>
      {[t.allGrades+' · 325',t.exportReview+' · '+flags.filter(Boolean).length].map((item,j)=>
        <Pressable key={j} accessibilityRole="button" accessibilityState={{selected:filter===!!j}}
          onPress={()=>setFilter(!!j)} style={{flex:1,minHeight:44,justifyContent:'center',borderRadius:14,backgroundColor:filter===!!j?color.peach:color.paper}}>
          <Text style={{fontWeight:'700',color:filter===!!j?color.orange:color.ink,textAlign:'center'}}>{item}</Text>
        </Pressable>)}
    </View>
    <FlatList data={indices} style={{flex:1,direction:'ltr'}} keyExtractor={String} numColumns={2}
      columnWrapperStyle={{gap:8}} ListEmptyComponent={<Text style={{color:color.ink}}>{t.noFlags}</Text>}
      renderItem={({item:i})=><Pressable onPress={()=>edit(i)} accessibilityRole="button" disabled={saving}
        accessibilityLabel={[label(i),values[i]||t.blank,checked[i]?t.checkedGrade:flags[i]?t.exportReview:t.editCell].join(', ')}
        style={{flex:1,borderRadius:15,borderWidth:1,borderColor:flags[i]?color.orange:color.line,padding:10,backgroundColor:color.surface,marginBottom:8}}>
        <Text style={{fontSize:12,color:color.muted,textAlign:align}}>{label(i)}</Text>
        <Image source={{uri:uri(i)}} style={{height:52,width:'100%',marginVertical:5}} resizeMode="contain"/>
        <Text style={{textAlign:'center',fontSize:21,fontWeight:'700',color:checked[i]?color.green:flags[i]?color.orange:color.ink}}>
          {checked[i]?'✓ ':flags[i]?'! ':''}{values[i]||'—'}
        </Text>
      </Pressable>}/>
    <Action title={comparing?t.comparingGrades:t.saveExcel} primary icon="sheet" run={exportSheet} disabled={saving||comparing}/>
    {active>=0&&<Modal visible onRequestClose={()=>edit(-1)} animationType="slide">
      <SafeAreaView style={{flex:1,backgroundColor:color.white,direction:rtl?'rtl':'ltr'}}>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{padding:20,gap:14}}>
          <Text style={{...layout.title,color:color.ink,textAlign:align}}>{label(active)}</Text>
          <Image accessibilityLabel={t.originalGrade} source={{uri:uri(active)}} style={{width:'100%',height:135}} resizeMode="contain"/>
          <Text selectable style={{color:color.muted,textAlign:align}}>{t.originalGrade} · {table[Math.floor(active/13)][active%13]||t.blank}</Text>
          {!!hint&&<Text style={{color:color.orange,textAlign:align}}>{hint==='?'?t.exportReview:t.suggestion+' · '+hint}</Text>}
          <TextInput value={draft} accessibilityLabel={t.editCell} onChangeText={setDraft} keyboardType="decimal-pad"
            selectTextOnFocus placeholder={t.blank} placeholderTextColor={color.muted}
            style={{borderWidth:1,borderColor:valid?color.line:color.danger,borderRadius:16,padding:14,color:color.ink,fontSize:28,textAlign:'center'}}/>
          <Text style={{color:valid?color.muted:color.danger,textAlign:align}}>{t.gradeRange}</Text>
          <Action primary title={t.saveNext} disabled={!valid} run={()=>confirm(true)}/>
          <Action title={t.confirmGrade} disabled={!valid} run={()=>confirm(false)}/>
          <Action compact title={t.cancel} run={()=>edit(-1)}/>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}
