import {DOMParser, XMLSerializer} from '@xmldom/xmldom';
import {strFromU8,strToU8,unzipSync,zipSync} from 'fflate';
import {gradeHeader,gradeValue,studentHeader,hasSplitDigits,findNameHeader} from './table-review';

const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
function requireValid(ok:unknown): asserts ok { if(!ok)throw Error('Unsupported workbook'); }
function xml(bytes:Uint8Array) {
  requireValid(bytes && bytes.length<=1500000);
  const text=strFromU8(bytes);
  requireValid(!/<!DOCTYPE|<!ENTITY/i.test(text));
  return new DOMParser({errorHandler:()=>{throw Error('Invalid XML')}}).parseFromString(text,'application/xml');
}
function nodes(parent:Document|Element,tag:string){
  return Array.from(parent.getElementsByTagNameNS(ns,tag));
}
function textOf(el:Element){
  return nodes(el,'t').map(node=>node.textContent??'').join('');
}
function column(address:string) {
  const letters=/^([A-Z]{1,2})[1-9]\d*$/.exec(address)?.[1];
  requireValid(letters);
  return [...letters].reduce((n,c)=>26*n+c.charCodeAt(0)-64,0)-1;
}
function address(index:number,row:string){
  return (index>=26?String.fromCharCode(64+Math.floor(index/26)):'')+String.fromCharCode(65+index%26)+row;
}

export function openTemplate(bytes:Uint8Array) {
  requireValid(bytes.length>=22 && bytes.length<=2000000 && bytes[0]===80 && bytes[1]===75);
  let size=0;
  const names=new Set<string>();
  const files=unzipSync(bytes,{filter(entry){
    const {name,originalSize}=entry;
    size+=originalSize;
    requireValid(size<=6000000 && names.size<128 && !names.has(name) &&
      !name.includes('..') && !name.includes('\\') && !name.startsWith('/') &&
      !/\.bin$|externalLinks|^__proto__$|^constructor$/i.test(name) &&
      (entry.compression!==0 || originalSize===entry.size));
    names.add(name);
    return true;
  }});
  requireValid(files['[Content_Types].xml'] && files['_rels/.rels']);
  const book=xml(files['xl/workbook.xml']);
  const rels=xml(files['xl/_rels/workbook.xml.rels']);
  const relationships=Array.from(rels.getElementsByTagNameNS('*','Relationship'));
  const sheets=nodes(book,'sheet').filter(s=>!s.getAttribute('state')||s.getAttribute('state')==='visible').map(s=>{
    const id=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    const target=relationships.find(r=>r.getAttribute('Id')===id)?.getAttribute('Target')??'';
    const path=target.startsWith('/xl/')?target.slice(1):'xl/'+target;
    requireValid(/^xl\/worksheets\/sheet\d+\.xml$/.test(path) && files[path]);
    return {path,name:s.getAttribute('name')??''};
  });
  requireValid(sheets.length);
  const shared=files['xl/sharedStrings.xml']?nodes(xml(files['xl/sharedStrings.xml']),'si').map(textOf):[];
  function select(index:number){
    const path=sheets[index].path;
    const doc=xml(files[path]);
    requireValid(!nodes(doc,'mergeCell').length && !nodes(doc,'sheetProtection').length);
    const rows=nodes(doc,'row');
    requireValid(rows.length<=650 && nodes(doc,'c').length<=12000);
    const seen=new Set<string>();
    const table=rows.map(row=>{
      const cells:string[]=Array(60).fill('');
      const r=row.getAttribute('r')??'';
      requireValid(/^[1-9]\d{0,6}$/.test(r) && !seen.has(r));
      seen.add(r);
      for(const cell of nodes(row,'c')){
        const ref=cell.getAttribute('r')??'',c=column(ref);
        requireValid(c<60 && ref===address(c,r) && !seen.has(ref));
        seen.add(ref);
        const v=nodes(cell,'v')[0]?.textContent??'';
        const type=cell.getAttribute('t');
        if(type==='s')requireValid(/^\d+$/.test(v));
        cells[c]=type==='inlineStr'?textOf(cell):type==='s'?shared[Number(v)]:v;
        requireValid(typeof cells[c]==='string');
      }
      return cells;
    });
    const header=studentHeader(table);
    const targets=new Map<string,number>();
    table.forEach((cells,i)=>{
      if(i<=header.row)return;
      const id=cells[header.id].trim();
      if(!id)return;
      const key=nodes(rows[i],'c').find(c=>column(c.getAttribute('r')!)===header.id);
      requireValid(key && !nodes(key,'f').length && !targets.has(id));
      targets.set(id,i);
    });
    function match(source:string[][],from:number,to:number){
      const scan=studentHeader(source);
      const label=table[header.row][to],input=source[scan.row][from];
      requireValid(label?.trim() && input?.trim() && to!==header.id && from!==scan.id &&
        !findNameHeader([[label]]) && !findNameHeader([[input]]));
      const used=new Set<string>();
      const changes:{id:string;mark:string|number;i:number;sourceName?:string;name?:string;ref:string}[]=[];
      for(const row of source.slice(scan.row+1)){
        if(!row.some(v=>v.trim()))continue;
        const id=row[scan.id].trim(),value=row[from].trim(),i=targets.get(id);
        requireValid(id && !/[?؟�]/.test(id) && !used.has(id) && i!==undefined);
        used.add(id);
        if(!value)continue;
        const target=rows[i];
        const cell=nodes(target,'c').find(c=>column(c.getAttribute('r')!)===to);
        requireValid(!table[i][to] && (!cell || (!nodes(cell,'f').length && !nodes(cell,'v').length && !nodes(cell,'is').length)) &&
          !hasSplitDigits(value) && !/[?؟�\x00-\x1f]/.test(value) && value.length<=256);
        const numeric=gradeHeader(label)||gradeHeader(input);
        const mark=numeric ? gradeValue(value) : value;
        requireValid(mark!==null);
        changes.push({id,mark,i,sourceName:row[scan.name],name:table[i][header.name],ref:address(to,target.getAttribute('r')!)});
      }
      requireValid(changes.length);
      return changes;
    }
    function plan(source:string[][],from:number,to:number,previous:[number,number][]=[]){
      const pairs:[number,number][]=[...previous,[from,to]];
      requireValid(pairs.length<=12 && new Set(pairs.map(pair=>pair[1])).size===pairs.length &&
        new Set(pairs.map(pair=>pair[0])).size===pairs.length);
      const changes=pairs.flatMap(([src,dest])=>match(source,src,dest));
      function build(){
        const copy=xml(files[path]);
        const list=nodes(copy,'row');
        for(const {i,mark,ref} of changes){
          const row=list[i],cells=nodes(row,'c');
          let cell=cells.find(c=>c.getAttribute('r')===ref);
          if(!cell){
            cell=copy.createElementNS(ns,'c');
            cell.setAttribute('r',ref);
            row.insertBefore(cell,cells.find(c=>column(c.getAttribute('r')!)>column(ref))??nodes(row,'extLst')[0]??null);
          }
          while(cell.firstChild)cell.removeChild(cell.firstChild);
          const number=typeof mark==='number';
          cell.setAttribute('t',number?'n':'inlineStr');
          const content=copy.createElementNS(ns,number?'v':'is');
          const text=number?content:content.appendChild(copy.createElementNS(ns,'t'));
          text.appendChild(copy.createTextNode(String(mark)));
          cell.appendChild(content);
        }
        return zipSync({...files,[path]:strToU8(new XMLSerializer().serializeToString(copy))},{level:1});
      }
      return {changes,build};
    }
    return {headers:table[header.row],header,plan};
  }
  return {sheets,select};
}
