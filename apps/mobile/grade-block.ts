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
