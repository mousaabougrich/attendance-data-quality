export type GradePage = {cells:string[]; features:string[]};
export type GradeAssets = GradePage & {blocks:string[]};
export type GradeEngine = {
  prepare(uri:string):Promise<GradeAssets>;
  suggest(features:string[], verified:string[], values:string[]):Promise<string[]>;
};

export function gradeBlock(rows:string[][]) {
  if(rows.length!==6 || rows.some(r=>r.length!==14) ||
     rows[0].slice(1).some((s,i)=>s.trim()!=='C'+(i+1)) ||
     rows.slice(1).some((r,i)=>r[0].trim()!=='R'+(i+1))) {
    throw Error('Unverified grade positions');
  }
  return rows.slice(1).map(r=>r.slice(1).map(v=>v.trim()));
}

export function nextGrade(current:number, flags:boolean[], checked:boolean[]) {
  const order=flags.map((_,i)=>(current+1+i)%flags.length);
  return order.find(i=>flags[i]&&!checked[i]) ?? order.find(i=>!checked[i]) ?? -1;
}

// A classifier trained on a few confirmed grades cannot propose an unseen grade.
// Preserve the disagreement but hide a forced choice outside its vocabulary.
export function reviewHints(features:string[],verified:string[],inputs:string[],result:string[]) {
  if ([features,verified,result].some(a=>a.length!==inputs.length)) throw Error('Misaligned handwriting results');
  const known=new Set(verified.filter((v,i)=>v&&features[i]));
  return inputs.map((v,i)=>{
    if (!v||verified[i]) return '';
    const hint=result[i];
    if (!features[i]) return '?';
    if (!hint||hint===v) return '';
    return known.has(v)&&known.has(hint)?hint:'?';
  });
}

// Anchor a 3-column, 4-row excerpt inside the physical grid, including at the edges.
export function gradeWindow(index:number) {
  if(!Number.isInteger(index)||index<0||index>=325)throw Error('Grade position out of range');
  const row=Math.min(21,Math.max(0,Math.floor(index/13)-1));
  const column=Math.min(10,Math.max(0,index%13-1));
  return Array.from({length:4},(_,r)=>Array.from({length:3},(_,c)=>(row+r)*13+column+c));
}
