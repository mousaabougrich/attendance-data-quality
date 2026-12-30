import {useEffect,useState} from 'react';
import {Alert,FlatList,Image,Modal,Pressable,ScrollView,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {requireNativeModule} from 'expo';
import {gradeWindow,nextGrade,reviewHints,type GradeEngine,type GradePage} from './grade-block';
import {validMark,normalizeMark} from './workbook';
import type {Messages} from './localization';
import {layout,usePalette} from './theme';
import {Icon} from './icons';
import {Action} from './welcome';

export function GradeReview({back,page,table,t,photo,save,rtl}:{
  back:()=>void;page:GradePage;table:string[][];t:Messages;photo:()=>void;rtl:boolean;
  save:(data:string[][])=>Promise<void>;
}) {
  const color=usePalette();
  const [values,setValues]=useState(()=>table.flat());
  const [checked,setChecked]=useState<boolean[]>(()=>values.map(()=>false));
  const [hints,setHints]=useState<string[]>([]);
  const [failed,setFailed]=useState(false);
  const [comparing,setComparing]=useState(false);
  const [focus,setFocus]=useState(()=>Math.max(0,values.findIndex(v=>!v||!validMark(v))));
  const [overview,setOverview]=useState(false);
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
  function confirm(advance:boolean,index=active,value=draft.trim()){
    if(index<0 || (value&&!validMark(value)))return;
    const done=checked.map((v,i)=>v||i===index);
    setHints([]);
    setFailed(false);
    setComparing(false);
    setChecked(done);
    setValues(values.map((v,i)=>i===index?value:v));
    const next=advance?nextGrade(index,flags,done):-1;
    setFocus(next>=0?next:index);
    setOverview(false);
    edit(-1);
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
  const windowRows=gradeWindow(focus);
  const pending=flags.filter(Boolean).length;
  const value=values[focus];
  const next=nextGrade(focus,flags,checked);
  function select(i:number){
    if(i===focus)edit(i);
    else setFocus(i);
  }
  function cell(i:number,source:boolean){
    const selected=i===focus;
    return <Pressable key={i} accessibilityRole="button" accessibilityState={{selected}}
      accessibilityLabel={label(i)+' · '+(source?t.originalGrade:values[i]||t.blank)} disabled={saving}
      onPress={()=>select(i)} style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',
        borderWidth:selected?2:0.5,borderColor:selected?'#F66B12':source?'#C7C2BD':color.line,
        backgroundColor:source?'#F6F4EE':selected?color.peach:color.surface}}>
      {source?<Image source={{uri:uri(i)}} style={{width:'100%',height:40}} resizeMode="contain"/>:
        <Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:17,fontVariant:['tabular-nums'],
          fontWeight:selected?'800':'500',color:checked[i]?color.green:flags[i]?color.orange:color.ink}}>
          {values[i]||'—'}
        </Text>}
    </Pressable>;
  }
  return <>
    <View style={{flexDirection:'row',gap:4,alignItems:'center'}}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.backToPhoto} onPress={back} disabled={saving}
        style={{width:40,height:46,justifyContent:'center'}}><Icon name="next" flip={!rtl} tint={color.ink} size={26}/></Pressable>
      <Text accessibilityRole="header" style={{flex:1,fontSize:23,fontWeight:'700',color:color.ink,textAlign:align}}>{t.reviewGrades}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t.viewPhoto} onPress={photo}
        style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><Icon name="gallery" tint={color.ink}/></Pressable>
    </View>
    {overview?<><Action title={t.reviewGrades} run={()=>setOverview(false)} compact/>
    <Text style={{color:color.muted,textAlign:align}}>{t.gradeHelp}</Text>
    <View style={{flexDirection:'row',gap:8}}>
      {[t.allGrades+' · 325',t.exportReview+' · '+flags.filter(Boolean).length].map((item,j)=>
        <Pressable key={j} accessibilityRole="button" accessibilityState={{selected:filter===!!j}}
          onPress={()=>setFilter(!!j)} style={{flex:1,minHeight:44,justifyContent:'center',borderRadius:14,backgroundColor:filter===!!j?color.peach:color.paper}}>
          <Text style={{fontWeight:'700',color:filter===!!j?color.orange:color.ink,textAlign:'center'}}>{item}</Text>
        </Pressable>)}
    </View>
    <FlatList data={indices} style={{flex:1,direction:'ltr'}} keyExtractor={String} numColumns={2}
      columnWrapperStyle={{gap:8}} ListEmptyComponent={<Text style={{color:color.ink}}>{t.noFlags}</Text>}
      renderItem={({item:i})=><Pressable onPress={()=>{setFocus(i);setOverview(false)}} accessibilityRole="button" disabled={saving}
        accessibilityLabel={[label(i),values[i]||t.blank,checked[i]?t.checkedGrade:flags[i]?t.exportReview:t.editCell].join(', ')}
        style={{flex:1,borderRadius:15,borderWidth:1,borderColor:flags[i]?color.orange:color.line,padding:10,backgroundColor:color.surface,marginBottom:8}}>
        <Text style={{fontSize:12,color:color.muted,textAlign:align}}>{label(i)}</Text>
        <Image source={{uri:uri(i)}} style={{height:52,width:'100%',marginVertical:5}} resizeMode="contain"/>
        <Text style={{textAlign:'center',fontSize:21,fontWeight:'700',color:checked[i]?color.green:flags[i]?color.orange:color.ink}}>
          {checked[i]?'✓ ':flags[i]?'! ':''}{values[i]||'—'}
        </Text>
      </Pressable>}/>
    </>:<ScrollView contentContainerStyle={{gap:10,paddingBottom:12}} showsVerticalScrollIndicator={false}>
      <View style={{direction:'ltr',borderRadius:18,overflow:'hidden'}}>
        {windowRows.map(row=><View key={row[0]} style={{flexDirection:'row'}}>
          <View style={{width:55,backgroundColor:'#EDE8DF',alignItems:'center',justifyContent:'center'}}>
            <Text style={{color:'#68625A',fontWeight:'600'}}>{Math.floor(row[0]/13)+1}</Text>
          </View>
          {row.map(i=>cell(i,true))}
        </View>)}
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <View style={{flex:1,gap:3}}>
          <Text accessibilityLiveRegion="polite" style={{color:color.ink,fontWeight:'600',textAlign:align}}>{label(focus)}</Text>
          <Text style={{fontSize:13,color:color.muted,textAlign:align}}>{t.exportReview} · {pending}   {t.checkedGrade} · {count}/325</Text>
        </View>
        <Action compact disabled={saving||next<0||next===focus} title={t.checkNext} icon="next" flip={rtl} run={()=>setFocus(next)}/>
      </View>
      <View style={{direction:'ltr',borderRadius:15,borderWidth:1,borderColor:color.line,overflow:'hidden'}}>
        <View style={{flexDirection:'row',backgroundColor:color.paper,alignItems:'center',minHeight:37}}>
          <Text style={{width:55,textAlign:'center',fontWeight:'600',color:color.muted}}>{t.rowLabel}</Text>
          {windowRows[0].map(i=><Text key={i} style={{flex:1,textAlign:'center',color:color.ink,fontWeight:'700'}}>{String.fromCharCode(65+i%13)}</Text>)}
        </View>
        {windowRows.map(row=><View key={row[0]} style={{flexDirection:'row',alignItems:'stretch',backgroundColor:color.paper}}>
          <View style={{width:55,justifyContent:'center'}}><Text style={{color:color.muted,textAlign:'center'}}>{Math.floor(row[0]/13)+1}</Text></View>
          {row.map(i=>cell(i,false))}
        </View>)}
      </View>
      {failed&&<Text style={{color:color.danger,textAlign:align}}>{t.checkUnavailable}</Text>}
      {!!hints[focus]&&<Text style={{color:color.orange,textAlign:align}}>{hints[focus]==='?'?t.exportReview:t.suggestion+' · '+hints[focus]}</Text>}
      <View style={{flexDirection:'row',gap:9,paddingTop:5}}>
        <View style={{flex:1}}><Action title={t.editGrade} icon="pencil" run={()=>edit(focus)} disabled={saving}/></View>
        <View style={{flex:1.2}}><Action primary title={t.confirmValue+' '+(value||t.blank)} disabled={saving||invalid[focus]}
          run={()=>confirm(true,focus,value)}/></View>
      </View>
      <Action title={t.sheetView} run={()=>setOverview(true)} compact/>
    </ScrollView>}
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
