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
 // The compact dropdown must never load a project just by selecting an option.
 await run("document.querySelector('[data-page=projects]').click()");
 await wait("document.querySelectorAll('#catalogBundled option[data-filename]').length===26 && !document.querySelector('#catalogRefresh').disabled");
 assert.equal(await run("!!document.querySelector('#page-projects #catalogPanel').getClientRects().length"),true);
 assert.equal(await run("document.querySelectorAll('#page-projects [data-action=loadProject]').length"),1);
 assert.equal(await run("document.querySelector('#catalogOpen').disabled"),true);
 const choose=async value=>run(`{const e=document.querySelector('#catalogSelect');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change'));}`);
 const initialPoints=await run('window.registerwerkUI.snapshot().points');
 const bundledKey='bundled:Registerwerkprofil_EplusE_EE072_V1.0.json';
 await choose(bundledKey);
 assert.equal(await run('window.registerwerkUI.snapshot().points'),initialPoints);
 assert.equal(await run("document.querySelector('#catalogOpen').disabled"),false);
 assert.match(await run("document.querySelector('#catalogOpen').title"),/Ersetzt die aktuelle Arbeitsliste/);
 const profile=JSON.parse(await fs.readFile(path.join(__dirname,'..','vorlagen','Registerwerkprofil_EplusE_EE072_V1.0.json'),'utf8'));
 await run("document.querySelector('#catalogOpen').click()");
 await wait("document.querySelector('#catalogStatus').textContent.startsWith('Geöffnet:')");
 assert.equal(await run('window.registerwerkUI.snapshot().points'),profile.points.length);
 assert.equal(await run('window.registerwerkUI.snapshot().connected'),false);
 const personal=path.join(app.getPath('userData'),'Projekte','Smoke-Eigen.json');
 try {
   await fs.writeFile(personal,JSON.stringify({...profile,metadata:{deviceName:'Smoke Eigen'},points:[{...profile.points[0],name:'Smoke Eigen'}]}));
   await run("document.querySelector('#catalogRefresh').click()");
   await wait("document.querySelectorAll('#catalogPersonal option[data-filename]').length===1 && !document.querySelector('#catalogRefresh').disabled");
   assert.equal(await run("document.querySelector('#catalogSelect').value"),bundledKey);
   await choose('personal:Smoke-Eigen.json');
   await run("document.querySelector('#catalogOpen').click()");
   await wait("document.querySelector('#catalogStatus').textContent.startsWith('Geöffnet: Smoke-Eigen')");
   assert.equal(await run("document.querySelector('.name-input').value"),'Smoke Eigen');
   assert.equal(await run('window.registerwerkUI.snapshot().connected'),false);
 } finally {await fs.rm(personal,{force:true});}
 await run("document.querySelector('#catalogRefresh').click()");
 await wait("document.querySelectorAll('#catalogPersonal option[data-filename]').length===0 && !document.querySelector('#catalogRefresh').disabled");
 assert.equal(await run("document.querySelector('#catalogSelect').value"),'');
 assert.equal(await run("document.querySelector('#catalogOpen').disabled"),true);
 console.log('PASS Vorlagen-Dropdown: 26 Profile, Auswahl ohne Laden, eigene Projekte, Aktualisieren, keine automatische Verbindung');
 const originalSize=window.getContentSize();
 try {
   for(const [theme,width] of [['light',1500],['dark',1024],['dark',1500],['light',1024]]){
     window.setContentSize(width,850);
     await wait(`Math.abs(innerWidth-${width})<2`);
     console.log(`Layout-Prüfung: ${theme}, ${width} px`);
     await run(`window.registerwerkNavigate('settings');{const e=document.querySelector('#prefTheme');e.value='${theme}';e.dispatchEvent(new Event('change'));}`);
     await wait(`document.documentElement.dataset.theme==='${theme}'`);
     // Check the disconnected layout with write access enabled. Never send a command.
     await run("{const e=document.querySelector('#prefReadOnly');e.checked=false;e.dispatchEvent(new Event('change'));}");
     await wait("!window.registerwerkUI.snapshot().readOnly");
     for(const name of ['connection','points','scan','registers','writes','diagnostics','monitor','projects','settings','help']){
       await run(`window.registerwerkNavigate('${name}')`);
       await wait(`!document.querySelector('#page-${name}').hidden`);
       // getBoundingClientRect forces layout even when the smoke window is hidden.
       const spacing=await run(`(()=>{const page=document.querySelector('#page-${name}'),r=e=>e.getBoundingClientRect(),visible=es=>[...es].filter(e=>e.getClientRects().length),cards=visible(page.children),gaps=cards.slice(1).map((e,i)=>r(e).top-r(cards[i]).bottom);
         const nested=visible(page.querySelectorAll('.shell-info-grid,.stats,.sequence-steps,.settings-rows,.help-pair')).map(grid=>{const children=visible(grid.children),pairs=[];for(let i=0;i<children.length;i++){for(let j=i+1;j<children.length;j++){const a=r(children[i]),b=r(children[j]);if(Math.abs(a.top-b.top)<1&&b.left>=a.right-1&&j===i+1)pairs.push(b.left-a.right);if(Math.abs(a.left-b.left)<1&&b.top>=a.bottom-1&&!children.slice(i+1,j).some(e=>Math.abs(r(e).left-a.left)<1))pairs.push(b.top-a.bottom);}}return {selector:grid.className,gap:getComputedStyle(grid).gap,pairs};});
         return {gaps,nested,overflow:cards.filter(e=>r(e).right>r(page).right+1).map(e=>e.id||e.className)};})()`);
       assert(spacing.gaps.every(g=>Math.abs(g-18)<1),name+': '+JSON.stringify(spacing));
       assert.deepEqual(spacing.overflow,[],name+': Karten überschreiten Seitenbreite');
       for(const grid of spacing.nested){assert.equal(grid.gap,'18px',name+' '+grid.selector);assert(grid.pairs.every(g=>Math.abs(g-18)<1),name+': '+JSON.stringify(grid));}
     }
     await run("window.registerwerkNavigate('projects')");
     await wait("!document.querySelector('#catalogRefresh').disabled");
     const layout=await run(`(()=>{const page=document.querySelector('#page-projects'),grid=page.querySelector('.project-card-grid'),catalog=grid.firstElementChild,tx=grid.lastElementChild,select=document.querySelector('#catalogSelect'),rect=e=>e.getBoundingClientRect(),cards=[...page.children].filter(e=>e.getClientRects().length),gaps=cards.slice(1).map((e,i)=>rect(e).top-rect(cards[i]).bottom);
       return {gaps,between:innerWidth>1150?rect(tx).left-rect(catalog).right:rect(tx).top-rect(catalog).bottom,background:getComputedStyle(catalog).backgroundColor,other:getComputedStyle(tx).backgroundColor,selectFits:rect(select).right<=rect(catalog).right&&rect(select).left>=rect(catalog).left,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,wide:innerWidth>1150};})()`);
     assert(layout.gaps.every(g=>Math.abs(g-18)<1),JSON.stringify(layout));
     assert(Math.abs(layout.between-18)<1,JSON.stringify(layout));
     assert.equal(layout.columns,layout.wide?2:1);
     assert.equal(layout.background,layout.other);assert(layout.selectFits);
     await run("document.querySelector('[data-action=txOpenExport]').click()");
     await wait("document.querySelector('#txEditor').classList.contains('show')");
     const txGaps=await run(`(()=>{const cards=[...document.querySelector('.tx-dialog').children].filter(e=>e.getClientRects().length),r=e=>e.getBoundingClientRect();return cards.slice(1).map((e,i)=>r(e).top-r(cards[i]).bottom);})()`);
     assert(txGaps.every(g=>Math.abs(g-18)<1),'TX-Dialog: '+JSON.stringify(txGaps));
     assert.equal(await run("window.registerwerkTxUnsaved()"),false);
     assert.match(await run("window.registerwerkUpdateBlockReason()"),/Vorlagenansicht schließen/);
     await run("document.querySelector('#txClose').click()");
     assert.equal(await run("window.registerwerkUpdateIdle()"),true);
   }
 } finally {
   window.setContentSize(...originalSize);
   await run("window.registerwerkNavigate('settings');{const e=document.querySelector('#prefReadOnly');e.checked=true;e.dispatchEvent(new Event('change'));}");
   await wait("window.registerwerkUI.snapshot().readOnly");
 }
 console.log('PASS Alle 10 Arbeitsbereiche und TX-Dialog: 18 px Abstand, Kartenbreite, responsive Spalten und beide Designs');
 await run("window.registerwerkNavigate('settings');{const e=document.querySelector('#prefStartup');e.value='last';e.dispatchEvent(new Event('change'));}");
 await wait("document.querySelector('#prefStartup').value==='last'");
 if(process.env.REGISTERWERK_CAPTURE_DIR){
   await fs.mkdir(process.env.REGISTERWERK_CAPTURE_DIR,{recursive:true});window.show();
   for(const [p,theme,width,height]of [['points','light',1500,1000],['connection','light',1500,1000],['settings','dark',1500,1000],['points','dark',1024,768],['help','dark',1024,768],['projects','light',1500,1000],['projects','dark',1024,768]]){
     window.setSize(width,height);await run(`window.registerwerkNavigate('settings');{const e=document.querySelector('#prefTheme');e.value='${theme}';e.dispatchEvent(new Event('change'));}`);await wait(`document.documentElement.dataset.theme==='${theme}'`);await run(`window.registerwerkNavigate('${p}')`);
     await wait(`document.querySelector('#page-${p}').hidden===false`);await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await new Promise(r=>setTimeout(r,250));
     await fs.writeFile(path.join(process.env.REGISTERWERK_CAPTURE_DIR,`${p}-${theme}-${width}.png`),(await window.webContents.capturePage()).toPNG());
   }
 }
 await run("window.registerwerkNavigate('points')");
 // Actual edits still block the update even after closing the editor.
 await run("document.querySelector('#txOpenExport').click(); {const el=document.querySelector('#txFunction');el.value='Teständerung';el.dispatchEvent(new Event('input',{bubbles:true}));} document.querySelector('#txClose').click()");
 assert.equal(await run("window.registerwerkUpdateIdle()"),false);
 assert.match(await run("window.registerwerkUpdateBlockReason()"),/ungespeicherte Änderungen/);
 const pointsBeforeDiscard=await run("window.registerwerkUI.snapshot().points");
 await run("document.querySelector('#txOpenExport').click(); {const original=window.confirm;window.confirm=()=>false;try{document.querySelector('#txDiscard').click();}finally{window.confirm=original;}}");
 assert.equal(await run("window.registerwerkTxUnsaved()"),true);
 assert.equal(await run("document.querySelector('#txFunction').value"),'Teständerung');
 await run("{const original=window.confirm;window.confirm=()=>true;try{document.querySelector('#txDiscard').click();}finally{window.confirm=original;}}");
 assert.equal(await run("window.registerwerkTxUnsaved()"),false);
 assert.equal(await run("window.registerwerkUpdateIdle()"),true);
 assert.equal(await run("window.registerwerkUI.snapshot().points"),pointsBeforeDiscard);
 console.log('PASS Update-Freigabe: TX-Vorschau ohne Änderung, echter Entwurf gesperrt, Verwerfen mit Bestätigung');
 await window.loadURL(appUrl);
 await wait('!!window.registerwerkNavigate');
};
