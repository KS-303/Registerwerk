'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../source/Registerwerk.html'),'utf8');
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert(a>=0&&b>a);return source.slice(a,b);}
const ctx=vm.createContext({fail:message=>Error(message),validDevice:d=>Number.isInteger(d)&&d>=1&&d<=247,deviceError:()=> 'Geräteadresse ungültig',DataView,ArrayBuffer,Uint8Array,$:id=>({value:id==='#addressBase'?'zero':'0'})});
vm.runInContext(section('  function commandSpec(','  function resetSequence(')+section('  function parseWriteSpec(','  async function verifyWrite(')+section('  const crc16 =','  function fail('),ctx);
const cmd=(patch={})=>({name:'Test',fc:6,address:100,format:'UINT16',values:'42',enabled:true,readback:true,connectionChange:false,...patch});
test('Schreibvorlage: nur erlaubte Felder, keine Freigabe und keine Ergebnisse aus Import',()=>{
 const clean=ctx.validateWriteCommands([cmd({armed:true,result:'OK',actual:'42',lastDevice:7})],{});
 assert.deepEqual(Object.keys(clean[0]).sort(),Object.keys(cmd()).sort());
});
test('Schreibvorlage: alte Projekte ohne Befehle und maximal 100 Befehle',()=>{
 assert.equal(ctx.validateWriteCommands([],{}).length,0);assert.equal(ctx.validateWriteCommands(Array.from({length:100},()=>cmd()),{}).length,100);
 assert.throws(()=>ctx.validateWriteCommands(Array.from({length:101},()=>cmd()),{}));
});
test('Schreibvorlage: Wertebereiche, Pflichtfelder, Typen und Adressüberlauf abweisen',()=>{
 for(const patch of [{values:''},{values:'65536'},{address:65536},{fc:3},{enabled:'true'},{readback:undefined},{name:''},{values:'NaN'},{address:'10'},{fc:16,address:65535,values:'1;2'}])assert.throws(()=>ctx.validateWriteCommands([cmd(patch)],{}),JSON.stringify(patch));
});
test('Schreibvorlage: Basis / Offset und FC05 Beispiel-CRC',()=>{
 const spec=ctx.commandSpec(cmd({fc:5,address:1,format:'BOOL',values:'1'}),1,{addressBase:'one',regOffset:0});
 assert.deepEqual([...ctx.buildWrite(spec)],[1,5,0,0,255,0,140,58]);
 assert.equal(ctx.commandSpec(cmd(),1,{addressBase:'one',regOffset:10}).address,109);
});
test('Schreibvorlage: INT16, FLOAT32 Bytefolge und FC15 Bitpackung',()=>{
 assert.deepEqual([...ctx.commandSpec(cmd({format:'INT16',values:'-1'}),1).values],[65535]);
 assert.deepEqual([...ctx.commandSpec(cmd({fc:16,format:'FLOAT32 CDAB',values:'1,0'}),1).values],[0,16256]);
 const bytes=ctx.buildWrite(ctx.commandSpec(cmd({fc:15,format:'BOOL',values:'1;0;1'}),1));assert.equal(bytes[7],5);
 assert.throws(()=>ctx.commandSpec(cmd({fc:6,format:'FLOAT32 ABCD',values:'1'}),1));
});
function runner({failure=false,mismatch=false,stop=false,readback=true,connectionChange=false,transport='tcp',targets=[1]}={}) {
 const commands=[cmd({readback,connectionChange}),cmd()],app={connected:true,readOnly:false,writeCommands:commands,transportMode:transport,sequenceResults:[]};
 const nodes=new Map();const $=id=>{if(!nodes.has(id))nodes.set(id,{checked:true,classList:{remove(){}},textContent:''});return nodes.get(id);};
 const writes=[],reads=[],devices=[];
 const plan={fingerprint:'same',port:undefined,targets,selected:commands.map((command,index)=>({index,command,spec:{device:1,fc:6,values:[42],address:100+index}}))};app.sequencePlan=plan;
 const context=vm.createContext({app,$,sequenceFingerprint:()=> 'same',sequenceBlockReason:()=>'',configureControls(){},renderSequence(){},renderSequenceResults(){},log(){},buildWrite:s=>s,validateWriteAck(){},exchange:async s=>{writes.push(s.address);devices.push(s.device);if(stop)app.sequenceStop=true;if(failure)throw Error('TIMEOUT');return [];},verifyWrite:async s=>{reads.push(s.address);if(mismatch)throw Error('Abweichender Wert');return s.values;}});
 vm.runInContext(section('  async function executeSequence()','  function initSequence()'),context);
 return {context,app,writes,reads,devices};
}
test('Schreibfolge: jeder Befehl einmal, echte Istwerte je Befehl und Freigabe zurücksetzen',async()=>{const h=runner();await h.context.executeSequence();assert.deepEqual(h.writes,[100,101]);assert.deepEqual(h.reads,[100,101]);assert.deepEqual(Array.from(h.app.sequenceResults[0].commands,x=>[x.expected,x.actual]),[['42','42'],['42','42']]);assert.equal(h.app.writing,false);assert.equal(h.app.sequencePlan,null);await h.context.executeSequence();assert.equal(h.writes.length,2);});
test('Schreibfolge: Timeout oder abweichender Readback stoppt ohne zweiten Schreibversuch',async()=>{for(const opts of [{failure:true},{mismatch:true}]){const h=runner(opts);await h.context.executeSequence();assert.deepEqual(h.writes,[100]);assert.match(h.app.writeCommands[1].result,/Nicht gesendet/);}});
test('Schreibfolge: manueller Stopp beendet laufendes Rücklesen und sendet nichts Weiteres',async()=>{const h=runner({stop:true});await h.context.executeSequence();assert.deepEqual(h.writes,[100]);assert.deepEqual(h.reads,[100]);assert.match(h.app.writeCommands[1].result,/Nicht gesendet/);});
test('Schreibfolge: Verbindungsänderung und unprüfbares RTU-Echo stoppen',async()=>{for(const opts of [{connectionChange:true},{readback:false,transport:'ethRtu'}]){const h=runner(opts);await h.context.executeSequence();assert.deepEqual(h.writes,[100]);assert.deepEqual(h.reads,[]);assert.match(h.app.writeCommands[1].result,/Nicht gesendet/);}});
test('Range: alle Befehle je Gerät in aufsteigender Reihenfolge mit Rücklesen',async()=>{const h=runner({targets:[1,2,3]});await h.context.executeSequence();assert.deepEqual(h.writes,[100,101,100,101,100,101]);assert.deepEqual(h.devices,[1,1,2,2,3,3]);assert.equal(h.reads.length,6);assert.deepEqual(h.app.sequenceResults.map(r=>r.device),[1,2,3]);});
test('Range: Timeout beim ersten Gerät verhindert jeden folgenden Schreibversuch',async()=>{const h=runner({targets:[1,2,3],failure:true});await h.context.executeSequence();assert.deepEqual(h.devices,[1]);assert.equal(h.app.sequenceResults.length,1);assert.match(h.app.sequenceResults[0].status,/gestoppt/);});
test('Adressliste: Reihenfolge, Duplikate, Lücken und Grenze vor der Freigabe prüfen',()=>{
 const values=new Map([['#sequenceRangeEnabled',{checked:true}],['#sequenceTargetMode',{value:'list'}],['#sequenceList',{value:'1;3;20;64',setAttribute(k,v){this.invalid=v;}}]]);
 const context=vm.createContext({$:id=>values.get(id),deviceLimits:()=>[1,247],validDevice:()=>true,fail:message=>Error(message),Number,Set,Array});
 vm.runInContext(section('  function sequenceTargets()','  function checkSequence()'),context);
 assert.deepEqual([...context.sequenceTargets()],[1,3,20,64]);
 for(const bad of ['1;;3','1;3;3','0;1','1;248','1;','']){values.get('#sequenceList').value=bad;assert.throws(()=>context.sequenceTargets());assert.equal(values.get('#sequenceList').invalid,'true');}
 values.get('#sequenceList').value=Array.from({length:101},(_,i)=>i+1).join(';');assert.throws(()=>context.sequenceTargets());
});
