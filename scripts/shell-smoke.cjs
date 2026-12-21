'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
module.exports=async({window,appUrl,app})=>{
 const run=c=>window.webContents.executeJavaScript(c,true);
 const wait=async c=>{const end=Date.now()+8000;while(Date.now()<end){if(await run(c))return;await new Promise(r=>setTimeout(r,20));}throw Error('Shell: '+c);};
 await wait('!!window.registerwerkNavigate');
 const before=await run("window.registerwerkUI.snapshot()");
 await run("window.__pointNode=document.querySelector('#pointRows tr');window.__inputNode=document.querySelector('.name-input');");
 for(const p of ['connection','scan','registers','diagnostics','monitor','projects','settings','help','points']){
   await run(`window.registerwerkNavigate('${p}')`);
   assert.equal(await run(`document.querySelector('#page-${p}').hidden`),false);
   assert.equal(await run("document.querySelectorAll('.shell-page:not([hidden])').length"),1);
   assert.equal(await run("document.querySelector('#pointRows tr')===window.__pointNode && document.querySelector('.name-input')===window.__inputNode"),true);
 }
 assert.equal((await run('window.registerwerkUI.snapshot()')).points,before.points);
 console.log('PASS Navigation: genau eine Seite, dieselben Datenpunktknoten, keine neue Kommunikationsinstanz');
 await run("window.registerwerkNavigate('settings');const el=document.querySelector('#prefTheme');el.value='dark';el.dispatchEvent(new Event('change'));");
 await wait("document.documentElement.dataset.theme==='dark'");
 await run("{const e=document.querySelector('#prefStartup');e.value='new';e.dispatchEvent(new Event('change'));}");await wait("document.querySelector('#settingsSaveStatus').textContent==='Einstellungen gespeichert.'");
 await wait("window.registerwerkDesktop.preferences!==null");
 const saved=JSON.parse(await fs.readFile(path.join(app.getPath('userData'),'settings.json'),'utf8'));
 assert.equal(saved.theme,'dark');assert.equal(saved.startupMode,'new');assert(!('points'in saved));
 await window.loadURL(appUrl);await wait('!!window.registerwerkNavigate');
 assert.equal(await run('window.registerwerkUI.snapshot().points'),1);
 assert.equal(await run('window.registerwerkUI.snapshot().connected'),false);
 assert.equal(await run('document.documentElement.dataset.theme'),'dark');
 assert.equal(await run('window.registerwerkUI.snapshot().readOnly'),true);
 console.log('PASS Einstellungen: Neustart, Dunkelmodus, Sitzung optional, keine automatische Verbindung, Nur-Lesen');
 // malformed import must preserve current state and not render HTML
 for(const data of [[],{format:'registerwerk-modbus-rtu',version:3,settings:[],points:[]},{format:'registerwerk-modbus-rtu',version:3,points:[{name:'x',device:true,func:'03',address:0,format:'UINT16'}]}]){
   await run(`{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(JSON.stringify(data))}],'bad.json'));const f=document.querySelector('#projectFile');f.files=d.files;f.dispatchEvent(new Event('change'));}`);
   await wait("!document.querySelector('#topError').hidden");assert.equal(await run('window.registerwerkUI.snapshot().points'),1);
   await run("document.querySelector('#topError').hidden=true");
 }
 assert.equal(await run("window.registerwerkDesktop.savePreferences({filePath:'outside.json'}).then(()=>false,()=>true)"),true);
 assert.equal(await run("typeof require"),'undefined');
 console.log('PASS Manipulierte Projekte bleiben ohne Zustandsänderung; IPC erlaubt keine Dateipfade');
 // The shell must expose the actual catalog, not a second file picker.
 await run("document.querySelector('[data-page=projects]').click()");
 await wait("document.querySelectorAll('#catalogBundled [data-catalog-open]').length===19 && !document.querySelector('#catalogRefresh').disabled");
 assert.equal(await run("!!document.querySelector('#page-projects #catalogPanel').getClientRects().length"),true);
 assert.equal(await run("document.querySelectorAll('#page-projects [data-action=loadProject]').length"),1);
 const search=async term=>run(`{const e=document.querySelector('#catalogSearch');e.value=${JSON.stringify(term)};e.dispatchEvent(new Event('input'));}`);
 await search('EE072');assert.equal(await run("document.querySelectorAll('#catalogBundled [data-catalog-open]').length"),1);
 await search('nicht-vorhanden-123');assert.equal(await run("document.querySelectorAll('#catalogBundled [data-catalog-open]').length"),0);
 await search('EE072');
 const profile=JSON.parse(await fs.readFile(path.join(__dirname,'..','vorlagen','Registerwerkprofil_EplusE_EE072_V1.0.json'),'utf8'));
 await run("document.querySelector('#catalogBundled [data-catalog-open]').click()");
 await wait("document.querySelector('#catalogStatus').textContent.startsWith('Geöffnet:')");
 assert.equal(await run('window.registerwerkUI.snapshot().points'),profile.points.length);
 assert.equal(await run('window.registerwerkUI.snapshot().connected'),false);
 const personal=path.join(app.getPath('userData'),'Projekte','Smoke-Eigen.json');
 try {
   await fs.writeFile(personal,JSON.stringify({...profile,metadata:{deviceName:'Smoke Eigen'},points:[{...profile.points[0],name:'Smoke Eigen'}]}));
   await search('');await run("document.querySelector('#catalogRefresh').click()");
   await wait("document.querySelectorAll('#catalogPersonal [data-catalog-open]').length===1 && !document.querySelector('#catalogRefresh').disabled");
   await run("document.querySelector('#catalogPersonal [data-catalog-open]').click()");
   await wait("document.querySelector('#catalogStatus').textContent.startsWith('Geöffnet: Smoke-Eigen')");
   assert.equal(await run("document.querySelector('.name-input').value"),'Smoke Eigen');
   assert.equal(await run('window.registerwerkUI.snapshot().connected'),false);
 } finally {await fs.rm(personal,{force:true});}
 console.log('PASS Vorlagenkatalog: sichtbar, nur ein Dateidialog, Suche, mitgelieferte und eigene Profile, keine automatische Verbindung');
 await run("window.registerwerkNavigate('settings');{const e=document.querySelector('#prefStartup');e.value='last';e.dispatchEvent(new Event('change'));}");
 await wait("document.querySelector('#prefStartup').value==='last'");
 if(process.env.REGISTERWERK_CAPTURE_DIR){
   await fs.mkdir(process.env.REGISTERWERK_CAPTURE_DIR,{recursive:true});window.show();
   for(const [p,theme,width,height]of [['points','light',1500,1000],['connection','light',1500,1000],['settings','dark',1500,1000],['points','dark',1024,768],['help','dark',1024,768]]){
     window.setSize(width,height);await run(`window.registerwerkNavigate('settings');{const e=document.querySelector('#prefTheme');e.value='${theme}';e.dispatchEvent(new Event('change'));}`);await wait(`document.documentElement.dataset.theme==='${theme}'`);await run(`window.registerwerkNavigate('${p}')`);
     await wait(`document.querySelector('#page-${p}').hidden===false`);await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await new Promise(r=>setTimeout(r,250));
     await fs.writeFile(path.join(process.env.REGISTERWERK_CAPTURE_DIR,`${p}-${theme}-${width}.png`),(await window.webContents.capturePage()).toPNG());
   }
 }
 await run("window.registerwerkNavigate('points')");
};
