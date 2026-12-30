import {useMemo,useState} from 'react';
import {Alert,Modal,ScrollView,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {getDocumentAsync} from 'expo-document-picker';
import {File,Paths} from 'expo-file-system';
import {type Messages,isolate} from './localization';
import {studentHeader,findNameHeader} from './table-review';
import {openTemplate} from './template';
import {Action} from './welcome';
import {usePalette} from './theme';

type Book=ReturnType<typeof openTemplate>;
type Sheet=ReturnType<Book['select']>;
const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function TemplatePicker({primary=false,table,t,rtl,share}:{primary?:boolean;table:string[][];t:Messages;rtl:boolean;share:(file:File)=>Promise<void>}) {
  const color=usePalette();
  const [book,setBook]=useState<Book>();
  const [sheet,setSheet]=useState<Sheet>();
  const [offset,setOffset]=useState(0);
  const [from,setFrom]=useState(-1);
  const [to,setTo]=useState(-1);
  const [mappings,setMappings]=useState<[number,number][]>([]);
  const [busy,setBusy]=useState(false);
  const [name,setName]=useState('');
  const scan=useMemo(()=>{try{return studentHeader(table)}catch{return null}},[table]);
  const preview=useMemo(()=>{
    if(!sheet||from<0||to<0)return null;
    try{return sheet.plan(table,from,to,mappings)}catch{return null}
  },[table,sheet,from,to,mappings]);
  function close(){
    setMappings([]);setBook(undefined);setSheet(undefined);setFrom(-1);setTo(-1);
  }
  async function pick(){
    if(!scan){Alert.alert(t.checkId,t.templateHelp);return}
    setBusy(true);
    try{
      const picked=await getDocumentAsync({type:mime,copyToCacheDirectory:true,multiple:false});
      if(picked.canceled)return;
      const file=new File(picked.assets[0].uri);
      try{
        if(!file.size || file.size>2000000)throw Error();
        setBook(openTemplate(await file.bytes()));
      } finally {if(file.uri.startsWith(Paths.cache.uri.replace(/\/$/,'')+'/') && file.exists)file.delete()}
    }catch{Alert.alert(t.actionFailed,t.templateError)}
    finally{setBusy(false)}
  }
  async function save(){
    if(!preview||busy)return;
    setBusy(true);
    const file=new File(Paths.cache,'Mousaaid-copy-'+Date.now()+'.xlsx');
    try{
      file.create();
      await file.write(preview.build());
      await share(file);
      close();
    }catch{Alert.alert(t.actionFailed,t.excelShareFailed)}
    finally{setBusy(false);if(file.exists)file.delete()}
  }
  function choices(headers:string[],id:number,selected:number,choose:(c:number)=>void){
    return <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
      {headers.map((label,c)=>label.trim() && c!==id && !findNameHeader([[label]])?
        <Action key={c} title={String(c+1)+' · '+isolate(label)} compact disabled={busy}
          primary={selected===c} run={()=>{setOffset(0);choose(c)}}/>:null)}
    </View>
  }
  const font={color:color.ink,fontSize:16,textAlign:rtl?'right' as const:'left' as const};
  return <>
    <Action primary={primary} compact={!primary} title={t.template} run={pick} disabled={busy}/>
    {book && scan && <Modal visible onRequestClose={()=>{if(!busy)close()}}>
      <SafeAreaView style={{flex:1,backgroundColor:color.white,direction:rtl?'rtl':'ltr'}}>
        <Action title={t.cancel} compact run={close} disabled={busy}/>
        <ScrollView contentContainerStyle={{padding:20,gap:12}}>
          <Text style={[font,{fontSize:24,fontWeight:'700'}]}>{t.chooseSheet}</Text>
          <Text style={font}>{t.templateHelp}</Text>
          {book.sheets.map((s,i)=><Action key={i} title={isolate(s.name)} disabled={busy}
            primary={sheet!==undefined && name===s.name} run={()=>{
              setMappings([]);setSheet(undefined);setTo(-1);
              try{setSheet(book.select(i));setName(s.name)}catch{Alert.alert(t.actionFailed,t.templateError)}
            }}/>)}
          {sheet && <>
            {mappings.map(([src,dest])=><Action key={dest} compact disabled={busy}
              title={isolate(table[scan.row][src])+' → '+isolate(sheet.headers[dest])+'  ×'}
              run={()=>{setOffset(0);setMappings(mappings.filter(pair=>pair[1]!==dest))}}/>)}
            <Text style={font}>{t.sourceColumn}</Text>
            {choices(table[scan.row],scan.id,from,c=>{setFrom(c);setTo(-1)})}
            <Text style={font}>{t.targetColumn}</Text>
            {choices(sheet.headers,sheet.header.id,to,setTo)}
            {from>=0 && to>=0 && !preview && <Text accessibilityRole="alert" style={[font,{color:color.orange}]}>{t.conflict}</Text>}
            {preview && <>
              <Text style={[font,{fontWeight:'700'}]}>{isolate(table[scan.row][from])} → {isolate(sheet.headers[to])} · {preview.changes.length}</Text>
              {mappings.length<11 && <Action compact title={t.mapMore} disabled={busy}
                run={()=>{setMappings([...mappings,[from,to]]);setFrom(-1);setTo(-1)}}/>}
              {preview.changes.slice(offset,offset+100).map(c=><Text key={c.ref} style={font}>
                {[c.id,c.sourceName,c.name,c.ref+' = '+c.mark].filter((v):v is string=>!!v).map(isolate).join(' · ')}
              </Text>)}
              {preview.changes.length>100 && <Action compact title={t.nextRows} disabled={busy}
                run={()=>setOffset((offset+100)% (Math.ceil(preview.changes.length/100)*100))}/>}
              <Action title={t.copy} primary run={save} disabled={busy}/>
            </>}
          </>}
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}
