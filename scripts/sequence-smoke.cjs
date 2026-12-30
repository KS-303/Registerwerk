'use strict';
const assert=require('node:assert/strict');
module.exports=async({window,mode,countWrites})=>{
 const run=code=>window.webContents.executeJavaScript(code,true);
 const wait=async expression=>{const end=Date.now()+15000;while(Date.now()<end){if(await run(expression))return;await new Promise(r=>setTimeout(r,20));}throw Error('Schreibfolge: '+expression);};
 const set=async(index,key,value)=>run(`{const x=document.querySelectorAll('#sequenceRows tr')[${index}].querySelector('[data-field="${key}"]');if(x.type==='checkbox')x.checked=${JSON.stringify(value)};else x.value=${JSON.stringify(String(value))};x.dispatchEvent(new Event('change'));}`);
 const start=async()=>{await run("document.querySelector('#sequenceArmed').checked=true;document.querySelector('#sequenceStart').click()");assert.equal(await run("document.querySelector('#sequenceConfirm').classList.contains('show')"),true);await run("document.querySelector('#sequenceExecute').click()");await wait('!window.registerwerkUI.snapshot().sequenceRunning');};
 await run("window.registerwerkNavigate('writes');document.querySelector('#writeSequence').open=true;document.querySelector('#sequenceDevice').value='1'");
 await run("while(document.querySelector('#sequenceRows tr'))document.querySelector('#sequenceRows tr button[title=\"Befehl entfernen\"]').click()");
 assert.equal(await run("document.querySelector('#sequenceEmpty').hidden"),false);
 const before=await countWrites();
 for(const [i,fc,values] of [[0,5,'1'],[1,6,'1234'],[2,15,'1; 0; 1'],[3,16,'12; 34']]){
  await run("document.querySelector('#sequenceAdd').click()");await set(i,'fc',fc);await set(i,'address',700+i*5);await set(i,'values',values);
 }
 assert.equal(await run("document.querySelector('#sequenceEmpty').hidden"),true);
 await run("document.querySelector('#sequenceCheck').click()");assert.equal(await countWrites(),before,'preparing/checking must not write');
 await run("document.querySelector('#sequenceStart').click()");assert.match(await run("document.querySelector('#sequenceMessage').textContent"),/freigabe/i);
 await run("document.querySelector('#readOnce').click()");await wait('!window.registerwerkUI.snapshot().running');assert.equal(await countWrites(),before,'measurement must never execute write templates');
 if(mode==='tcp' && process.env.REGISTERWERK_QA_SCREENSHOTS){
  window.setSize(1440,1000);
  await run("window.registerwerkNavigate('writes');document.querySelector('#writeSequence').scrollIntoView({behavior:'instant'});new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
  require('node:fs').writeFileSync('/tmp/registerwerk-sequence.png',(await window.webContents.capturePage()).toPNG());
 }
 await start();assert.equal(await countWrites(),before+4,'exactly four writes');
 assert.deepEqual(await run("[...document.querySelectorAll('#sequenceHistoryRows tr')].map(r=>[r.cells[4].textContent,r.cells[5].textContent])"),[['1','1'],['1234','1234'],['1; 0; 1','1; 0; 1'],['12; 34','12; 34']]);
 assert.equal(await run("[...document.querySelectorAll('#sequenceRows .sequence-result')].every(x=>x.textContent==='Durch Rücklesen bestätigt')"),true);
 assert.equal(await run("document.querySelector('#sequenceArmed').checked"),false);
 assert.match(await run("document.querySelector('#sequenceOverviewRows').textContent"),/1234/);
 if(mode!=='rtu'){
  await run("document.querySelector('#sequenceRangeEnabled').click();document.querySelector('#sequenceFrom').value='1';document.querySelector('#sequenceTo').value='2';document.querySelector('#sequenceTo').dispatchEvent(new Event('input'))");
  assert.equal(await run("document.querySelector('#sequenceRangeFields').hidden"),false);
  const rangeBefore=await countWrites();await start();assert.equal(await countWrites(),rangeBefore+8,'each of four commands must be sent to each device once');
  assert.deepEqual(await run("[...new Set([...document.querySelectorAll('#sequenceHistoryRows tr')].slice(-8).map(x=>Number(x.cells[0].textContent)))]"),[1,2]);
  assert.match(await run("document.querySelector('#sequenceMessage').textContent"),/2 von 2 Geräten/);
  await run("document.querySelector('#sequenceTargetMode').value='list';document.querySelector('#sequenceTargetMode').dispatchEvent(new Event('change'));document.querySelector('#sequenceList').value='1;3;20;64';document.querySelector('#sequenceList').dispatchEvent(new Event('input'))");
  const listBefore=await countWrites();await start();assert.equal(await countWrites(),listBefore+16,'each listed device receives four commands');
  assert.deepEqual(await run("[...new Set([...document.querySelectorAll('#sequenceHistoryRows tr')].slice(-16).map(x=>Number(x.cells[0].textContent)))]"),[1,3,20,64]);
  await run("document.querySelector('#sequenceList').value='1;3;3';document.querySelector('#sequenceCheck').click()");
  assert.equal(await run("document.querySelector('#sequenceList').getAttribute('aria-invalid')"),'true');
  await run("document.querySelector('#sequenceRangeEnabled').click()");
  assert.equal(await run("document.querySelector('#sequenceRangeFields').hidden"),true);
 }
 const afterRange=await countWrites();
 // Editing after preview invalidates confirmation; double-click cannot execute twice.
 await run("document.querySelector('#sequenceArmed').checked=true;document.querySelector('#sequenceStart').click()");await set(0,'values','0');await run("document.querySelector('#sequenceExecute').click()");assert.equal(await countWrites(),afterRange);
 await set(1,'values','999999');await run("document.querySelector('#sequenceCheck').click()");assert.equal(await run("document.querySelectorAll('#sequenceRows tr')[1].querySelector('[data-field=values]').getAttribute('aria-invalid')"),'true');await set(1,'values','1234');
 if(mode!=='rtu'){
  await set(1,'address',62000);const count=await countWrites();await start();assert.equal(await countWrites(),count+2,'timeout stops after one write attempt');
  assert.match(await run("document.querySelectorAll('#sequenceRows .sequence-result')[2].textContent"),/Nicht gesendet/);
  await set(1,'address',705);
 }
 // Persist only template, never armed state / target / results. Actual round-trip through file import.
 await run("window.registerwerkUI.saveSession('Sequence QA')");
 const saved=await run("(()=>{const e=window.registerwerkUI.sessions().find(x=>x.name==='Sequence QA');const text=localStorage.getItem(e.key);if(!text.startsWith('rw1:')||text.includes('Sequence QA'))throw Error('Sitzung nicht geschützt');return JSON.parse(window.registerwerkDesktop.restoreSession(text)).project})()");
 assert.equal(saved.version,4);assert.equal(saved.writeCommands.length,4);assert(!('result' in saved.writeCommands[0]));assert(!('sequenceDevice' in saved));
 const count=await countWrites();
 await run("document.querySelector('#disconnect').click()");await wait('!window.registerwerkUI.snapshot().connected');
 await run(`{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(JSON.stringify(saved))}],'sequence.json'));const f=document.querySelector('#projectFile');f.files=d.files;f.dispatchEvent(new Event('change'));}`);
 await wait("document.querySelector('#sequenceDevice').value==='' && document.querySelectorAll('#sequenceRows tr').length===4");
 assert.equal(await countWrites(),count);assert.equal(await run("document.querySelector('#sequenceArmed').checked"),false);
 console.log('PASS '+mode+': Schreibfolge FC05/06/15/16, Freigabe, Vorschau, Rücklesen, Validierung, kein Retry und Vorlagen-Roundtrip ohne Schreibzugriff');
};
