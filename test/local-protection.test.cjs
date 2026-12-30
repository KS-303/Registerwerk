'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {randomBytes}=require('node:crypto');
const {localProtection,userKey}=require('../desktop/local-protection.cjs');
const {SettingsStore}=require('../desktop/settings.cjs');
function folder(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-local-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('Geschützte Daten bleiben an Schlüssel und Verwendungszweck gebunden',()=>{
  const protection=localProtection(randomBytes(32)), text='Testwert ä';
  const sealed=protection.session.seal(text);
  assert.notEqual(sealed,protection.session.seal(text));
  assert.equal(protection.session.open(sealed),text);
  assert.throws(()=>protection.settings.open(sealed));
  assert.throws(()=>localProtection(randomBytes(32)).session.open(sealed));
  assert.throws(()=>localProtection(null).session.seal(text));
  assert.throws(()=>protection.session.open(sealed.slice(0,-4)));
});
test('Betriebssystemschlüssel bleibt bei Neustart erhalten. Fehler überschreibt nichts',async t=>{
  const dir=folder(t),vault=new Map();
  const provider={isAsyncEncryptionAvailable:async()=>true,
    encryptStringAsync:async value=>{const token=randomBytes(16);vault.set(token.toString('hex'),value);return token;},
    decryptStringAsync:async token=>({result:vault.get(token.toString('hex')),shouldReEncrypt:true})};
  const key=await userKey(dir,provider);
  assert.deepEqual(await userKey(dir,provider),key);
  await assert.rejects(userKey(dir,{isAsyncEncryptionAvailable:async()=>false}));
  assert.deepEqual(await userKey(dir,provider),key);
});
test('Klartextmigration einschließlich Backup und vertraulicher Modus',t=>{
  const dir=folder(t),codec=localProtection(randomBytes(32)).settings;
  const previous=new SettingsStore(dir);
  const patch={connection:{tcpHost:'demo.invalid',transport:'tcp'},lastPortName:'TEST-PORT'};
  previous.update(patch);previous.update({theme:'dark'});
  const store=new SettingsStore(dir,codec);
  assert.equal(store.value.connection.tcpHost,patch.connection.tcpHost);
  for(const file of [store.file,store.file+'.bak'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/demo|TEST-PORT/);
  const locked=new SettingsStore(dir,localProtection(randomBytes(32)).settings);
  assert.throws(()=>locked.update({theme:'light'}));
  assert.equal(new SettingsStore(dir,codec).value.lastPortName,patch.lastPortName);
  store.update({confidential:true});store.update(patch);
  for(const file of [store.file,store.file+'.bak'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/protectedConnection|demo|TEST-PORT/);
  assert.deepEqual(new SettingsStore(dir,codec).value.connection,{});
});
