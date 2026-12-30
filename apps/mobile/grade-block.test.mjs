import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeWindow,gradeBlock,nextGrade,reviewHints} from './grade-block.ts';
import {parseOfflineTable} from './offline-table.ts';

function block(){
  return [['ID',...Array.from({length:13},(_,i)=>'C'+(i+1))],
    ...Array.from({length:5},(_,r)=>['R'+(r+1),'١٢٫٥','',...Array(11).fill('14,5')])];
}

test('five anchored OCR blocks keep visual order and blank cells',()=>{
  const text=block().map(row=>row.map(v=>v?'<fcel>'+v:'<ecel>').join('')+'<nl>').join('');
  const grades=Array.from({length:5},()=>gradeBlock(parseOfflineTable(text))).flat();
  assert.equal(grades.length,25);
  assert.deepEqual(grades[24],['١٢٫٥','',...Array(11).fill('14,5')]);
});

test('reject shifted or incomplete rows and columns',()=>{
  for(const change of [a=>a.pop(),a=>a[1].pop(),a=>a[0][2]='C1',a=>a[2][0]='R1']){
    const a=block(); change(a);
    assert.throws(()=>gradeBlock(a));
  }
});

test('review advances to pending flags before other cells',()=>{
  assert.equal(nextGrade(0,[false,false,true],[true,false,false]),2);
  assert.equal(nextGrade(2,[false,false,true],[true,false,true]),1);
  assert.equal(nextGrade(1,[false,true],[true,true]),-1);
});

test('unfamiliar grades require review without a forced suggestion',()=>{
  const values=['10','12','14','10','12','','0'];
  const hints=reviewHints(['a','b','c','d','','f','g'],['10','12','','','','',''],values,
    ['12','','12','12','','10','?']);
  assert.deepEqual(hints,['','','?','12','?','','?']);
  assert.deepEqual(values,['10','12','14','10','12','','0']);
});
test('discard a partial handwriting response rather than shifting hints',()=>{
  assert.throws(()=>reviewHints(['a','b'],['',''],['9','10'],['9']),/Misaligned/);
});

test('all 325 focus positions share aligned photo and numeric windows',()=>{
  for(let i=0;i<325;i++){
    const rows=gradeWindow(i);
    assert.equal(rows.length,4);
    assert.ok(rows.flat().includes(i));
    assert.equal(new Set(rows.flat()).size,12);
    for(const row of rows){
      assert.ok(row[0]>=0&&row[2]<325);
      assert.equal(Math.floor(row[0]/13),Math.floor(row[2]/13));
      assert.equal(row[2]-row[0],2);
    }
  }
  for(const i of [-1,325,NaN,1.5])assert.throws(()=>gradeWindow(i));
});
