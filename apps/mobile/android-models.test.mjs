import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

// Exercise the real loader against tiny, in-memory stand-ins for Android files.
function fixture() {
  const files = new Map();
  const calls = [];
  const weights = [{name:'a', bytes:10}, {name:'b', bytes:20}];
  const Paths = {availableDiskSpace: 100_000_000};
  class Directory { create() {} }
  class File {
    constructor(root, name) { this.uri = name; }
    get exists() { return files.has(this.uri); }
    get size() { return files.get(this.uri) ?? 0; }
    delete() { files.delete(this.uri); }
    async move(target) {
      await new Promise(resolve => setImmediate(resolve));
      if (Paths.failMove) throw Error('Move failed');
      files.set(target.uri, this.size);
      this.delete();
      this.uri = target.uri;
    }
  }
  const modules = {
    'expo-file-system': {Directory, File, Paths},
    './offline-scan': {
      offlineWeights: weights, modelRoot: new Directory(),
      offlineFilesReady: () => weights.every(w => files.get(w.name) === w.bytes),
    },
    'expo-file-system/legacy': {async copyAsync({from,to}) {
      calls.push(from);
      const weight = weights.find(w => from === 'asset:///ocr/' + w.name);
      files.set(to, weight.bytes - (Paths.truncate === weight.name ? 1 : 0));
    }},
  };
  const code = readFileSync(new URL('./android-models.ts', import.meta.url),'utf8');
  const js = ts.transpile(code,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022});
  const exports = {};
  new Function('require','exports',js)(id=>modules[id],exports);
  return {prepare:exports.prepareAndroidModels, files, calls, Paths};
}

test('parallel scans share setup and later scans reuse both files', async()=>{
  const {prepare, calls} = fixture();
  await Promise.all([prepare(), prepare()]);
  await prepare();
  assert.deepEqual(calls,['asset:///ocr/a','asset:///ocr/b']);
});

test('interrupted or truncated copies resume without replacing the first file', async()=>{
  const {prepare, files, calls, Paths} = fixture();
  files.set('a.part',3);
  Paths.truncate = 'b';
  await assert.rejects(prepare(), /Incomplete model/);
  assert.deepEqual([...files], [['a',10]]);
  Paths.truncate = null;
  await prepare();
  assert.deepEqual(calls,['asset:///ocr/a','asset:///ocr/b','asset:///ocr/b']);
});

test('failed model moves are awaited and cleaned up before retry', async()=>{
  const {prepare, files, Paths} = fixture();
  Paths.failMove = true;
  await assert.rejects(prepare(), /Move failed/);
  assert.equal(files.size, 0);
  Paths.failMove = false;
  await prepare();
  assert.deepEqual([...files], [['a',10],['b',20]]);
});

test('low storage can be retried', async()=>{
  const {prepare, calls, Paths} = fixture();
  Paths.availableDiskSpace = 0;
  await assert.rejects(prepare(), /Storage full/);
  assert.equal(calls.length,0);
  Paths.availableDiskSpace = 100_000_000;
  await prepare();
  assert.equal(calls.length,2);
});
