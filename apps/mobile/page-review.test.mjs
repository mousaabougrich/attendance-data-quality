import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {pageFilter} from './page-filter.ts';
import {reviewCells} from './table-review.ts';

const {corners,rectify,liftShadows}=vm.runInNewContext(pageFilter+';({corners,rectify,liftShadows})');

test('isolates a trapezoidal sheet and straightens both vertical margins',()=>{
  const w=320,h=240,p=new Uint8ClampedArray(w*h*4);
  for(let y=20;y<=220;y++)for(let x=0;x<w;x++){
    const left=60-(y-20)/10;
    if(x>=left && x<=w-left)p.fill(225,4*(y*w+x),4*(y*w+x)+4);
  }
  const q=corners(p,w,h);
  assert.deepEqual(JSON.parse(JSON.stringify(q)),[[60,20],[260,20],[280,220],[40,220]]);
  const page=rectify(p,w,h,q);
  assert.equal(page.width,240);
  for(let y=0;y<page.height;y++)for(const x of [2,237])
    assert.equal(page.data[4*(y*240+x)],225);
  p.fill(240);
  assert.equal(corners(p,w,h),null);
  p.fill(0);
  assert.equal(corners(p,w,h),null);
});

test('shadow reduction brightens paper and preserves dark ink',()=>{
  const p=new Uint8ClampedArray(120*120*4).fill(145);
  p.fill(0,100,103);
  assert.ok(liftShadows(p,120,120));
  assert.equal(p[100],0);
  assert.equal(p[240],232);
});

test('warns on ambiguous cells without assigning meanings to attendance marks',()=>{
  const table=[['ID','الاسم الكامل','Note','12/02'],['001','علي','١٢٫٥','غ'],['002','Zoé','16,5','X'],
    ['003','A3','23','?'],['003','','1 4',''],['004','Sara','12','B']];
  const issues=reviewCells(table);
  assert.deepEqual([...issues.values()],['checkId','checkName','checkGrade','checkSymbol','checkId','checkName','splitDigits']);
  assert.equal(table[4][2],'1 4');
  assert.equal(reviewCells([]).size,0);
});
