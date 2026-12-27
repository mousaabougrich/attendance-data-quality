import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demoLogin} from './demo-login.ts';
import {scannerMesh} from './scanner-model.ts';
import {translations} from './localization.ts';
import {readFileSync} from 'node:fs';

test('offline release keeps the reflective GL constructor and JNI callback',()=>{
  const rules=readFileSync(new URL('./mousaaid-rules.pro',import.meta.url),'utf8');
  assert.match(rules,/-keep class expo\.modules\.gl\.GLView\s*\{\s*public <init>\(android\.content\.Context, expo\.modules\.kotlin\.AppContext\);/);
  assert.match(rules,/-keep class expo\.modules\.gl\.GLContext\s*\{\s*public void flush\(\);/);
});

test('demo accepts only the intended credentials',()=>{
  assert.equal(demoLogin('admin','admin'),true);
  for(const pair of [['',''],['Admin','admin'],['admin','bad'],['admin ','admin']])
    assert.equal(demoLogin(...pair),false);
});

test('all three translations cover the login and new workflow',()=>{
  for (const messages of Object.values(translations)) {
    assert.deepEqual(Object.keys(messages).sort(),Object.keys(translations.en).sort());
    for(const key of ['signIn','signOut','scanTitle','username','password','loginError','demoLogin'])
      assert.ok(messages[key].length);
  }
});

for (const kind of ['scanner','camera','grades','gallery']) {
  test(kind+' geometry has finite positions, unit normals and valid triangle indices',()=>{
    const {vertices,indices}=scannerMesh(kind);
    assert.ok(vertices.length>0 && vertices.length%9===0 && vertices.length/9<65536);
    assert.ok(indices.length>0 && indices.length%3===0 && indices.every(v=>v<vertices.length/9));
    assert.ok(vertices.every(Number.isFinite));
    for(let i=0;i<vertices.length;i+=9)
      assert.ok(Math.abs(Math.hypot(vertices[i+3],vertices[i+4],vertices[i+5])-1)<.0001);
  });
}
