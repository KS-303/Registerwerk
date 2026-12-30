'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {randomBytes, createCipheriv, createDecipheriv} = require('node:crypto');

// The OS protects one random application key. Never send that key to the renderer.
async function userKey(directory,provider) {
  if(!await provider.isAsyncEncryptionAvailable()) throw Error('Benutzerspeicher gesperrt.');
  const file=path.join(directory,'local-protection.bin');
  let wrapped;
  try { wrapped=await fs.readFile(file); }
  catch(e) {
    if(e.code!=='ENOENT')throw e;
    const key=randomBytes(32);
    wrapped=await provider.encryptStringAsync(key.toString('base64'));
    await fs.mkdir(directory,{recursive:true});
    await fs.writeFile(file,wrapped,{flag:'wx',mode:0o600,flush:true});
    return key;
  }
  const {result,shouldReEncrypt}=await provider.decryptStringAsync(wrapped);
  const key=Buffer.from(result,'base64');
  if(key.length!==32)throw Error('Ungültiger Benutzerschlüssel.');
  if(shouldReEncrypt){
    const fresh=await provider.encryptStringAsync(result);
    await fs.writeFile(file+'.tmp',fresh,{mode:0o600,flush:true});
    await fs.rename(file+'.tmp',file);
  }
  return key;
}

function localProtection(key) {
  function codec(purpose,limit) {
    const aad=Buffer.from('Registerwerk/1/'+purpose);
    function check(text,max) {
      if(!key || typeof text!=='string' || !text.length || text.length>max)
        throw Error('Geschützter Speicher nicht verfügbar oder Eintrag zu groß.');
    }
    return {
      seal(text) {
        check(text,limit);
        const iv=randomBytes(12);
        const cipher=createCipheriv('aes-256-gcm',key,iv);
        cipher.setAAD(aad);
        const body=Buffer.concat([cipher.update(text,'utf8'),cipher.final()]);
        return 'rw1:'+Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64');
      },
      open(value) {
        check(value,6*limit);
        if(!value.startsWith('rw1:'))throw Error('Unbekanntes Speicherformat.');
        const bytes=Buffer.from(value.slice(4),'base64');
        if(bytes.length<=28)throw Error('Unvollständiger Speichereintrag.');
        const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12),{authTagLength:16});
        decipher.setAAD(aad);
        decipher.setAuthTag(bytes.subarray(12,28));
        return Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString('utf8');
      },
    };
  }
  return {settings:codec('settings',8192),session:codec('session',3000000)};
}
module.exports={localProtection,userKey};
