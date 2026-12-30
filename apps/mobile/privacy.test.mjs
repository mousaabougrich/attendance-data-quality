import assert from 'node:assert/strict';
import test from 'node:test';
import {expired,idleLimit,ownedCacheFile,authOptions,authStatus} from './privacy.ts';

test('only an explicit OS success grants access',()=>{
  assert.equal(authStatus({success:true}),'unlocked');
  for (const error of ['user_cancel','system_cancel','app_cancel','not_enrolled','passcode_not_set','lockout','unknown',undefined]){
    assert.notEqual(authStatus({success:false,error}),'unlocked');
  }
  assert.equal(authStatus({success:'true'}),'unavailable');
});

test('strong biometrics with separate credential prompt on older Android',()=>{
  for(const legacy of [false,true]){
    const options=authOptions('Unlock','Cancel',legacy);
    assert.equal(options.biometricsSecurityLevel,'strong');
    assert.equal(options.disableDeviceFallback,legacy);
    assert.equal(options.requireConfirmation,true);
  }
});

test('expire at the background limit and reject an invalid clock',()=>{
  assert.equal(expired(200,200+idleLimit-1),false);
  for(const time of [200+idleLimit,200+idleLimit+1,199,NaN])assert.ok(expired(200,time));
});

test('cache disposal stays inside the app and rejects traversal',()=>{
  const cache='file:///data/user/0/app/cache/';
  for (const name of ['Camera/photo.jpg','ImagePicker/id.jpeg','Mousaaid-1.xlsx','Print/id.pdf'])
    assert.ok(ownedCacheFile(cache+name,cache));
  for (const uri of ['content://gallery/42',cache+'../files/report.xlsx',cache+'%2e%2e/file',cache+'sub/../other',cache+'a?b',cache+'x%2fy',cache+'x\\y',cache,cache.slice(0,-1)+'2/report'])
    assert.equal(ownedCacheFile(uri,cache),false);
});
