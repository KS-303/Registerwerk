'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Guide=require('../source/profile-guide.js');
const Tx=require('../source/tx-rules.js');
const shipped=require('../package.json').build.extraResources[0].filter;

test('Nur explizit freigegebene neutrale Vorlagen im Windows-Paket',()=>{
  const directory=path.join(__dirname,'..','vorlagen');
  assert.deepEqual([...shipped].sort(),fs.readdirSync(directory).sort());
  const keys=['name','enabled','device','func','address','format','scale','offset','decimals','bit','access','guide','usage'];
  for(const name of shipped){
    const t=JSON.parse(fs.readFileSync(path.join(directory,name)));
    assert.deepEqual(Object.keys(t).sort(),['format','metadata','points','settings','version']);
    assert.deepEqual(Object.keys(t.metadata).sort(),['deviceName','notes']);
    assert(!('tcpHost' in t.settings));
    for(const p of t.points){
      assert(Object.keys(p).every(k=>keys.includes(k)));
      const address=p.address-(t.settings.addressBase==='one'?1:0);
      p.binding=Guide.binding(p,address);
      const g=Guide.point(p,address);
      assert.equal(g.access,p.access,name);
      if(g.fields.length){
        assert(['vav','rdq','sp3'].includes(p.guide));
        assert.equal(Guide.point(p,address+1).fields.length,0);
        assert.equal(Guide.point({...p,scale:p.scale*2},address).fields.length,0);
      }
    }
  }
});

test('Vorgabe und Rückmeldung bleiben getrennt. Nur gültige Schritte sind zulässig',()=>{
  const p={func:'04',guide:'rdq',access:'command',scale:0.02,format:'UINT16'};
  p.binding=Guide.binding(p,6);
  const [sp]=Guide.point(p,6).fields;
  assert.equal(sp.address,104);
  assert.equal(Guide.encode(sp,'21,5'),1075);
  for(const bad of ['','21.501',41,-1,Infinity])assert.throws(()=>Guide.encode(sp,bad));
  assert.equal(Guide.point({...p,guide:'unexpected'},6).access,'unknown');
  assert.equal(Guide.point({...p,guide:'unexpected'},6).fields.length,0);
});

test('SP3 vollständig, alle acht FC16-Wörter und Reserven',()=>{
  const rows=Guide.sp3.map((f,i)=>({group:'sp3',signal:i?'UINT16 /G':'UINT16 /GN',address:f.address,
    resource:'2',systemType:'93',objectTag:'3',fc:'16',mi3:'0',mi4:'0',low:f.min,high:f.max,def:f.def}));
  assert.deepEqual(rows.map(r=>r.def),[2,0,4,200,0,0,1,1]);
  assert.equal(Guide.encode(Guide.sp3[3],21.5),215);
  assert.throws(()=>Guide.encode(Guide.sp3[4],1));
  assert.doesNotThrow(()=>Tx.validateGroups(rows,Guide.sp3));
  for(let i=0;i<8;i++)assert.throws(()=>Tx.validateGroups(rows.filter((_,j)=>j!==i),Guide.sp3));
  for(const patch of [{signal:'UINT16'},{address:1},{fc:6},{high:1},{mi3:1}]){
    const invalid=structuredClone(rows);Object.assign(invalid[5],patch);
    assert.throws(()=>Tx.validateGroups(invalid,Guide.sp3));
  }
});

test('Buswechsel erhält getrennte Stoppbits. Modulgrenze inklusive Vorbelegung',()=>{
  const cache={},serial=[Tx.serial,'9600,N,8,2,RS485,0,0,RTU'];
  const pair=Tx.pair('RS485T',serial,cache);
  Tx.validateBus('RS485T',pair);
  assert.throws(()=>Tx.validateBus('RS485',pair));
  assert.deepEqual(Tx.pair('IPv4',pair,cache),Tx.tcp);
  assert.deepEqual(Tx.pair('RS485',Tx.tcp,cache),serial);
  Tx.validateBus('IPv4',Tx.tcp);
  assert.throws(()=>Tx.validateBus('IPv4',serial));
  Tx.capacity('40','29',11);
  for(const used of ['30','-1','1.2',''])assert.throws(()=>Tx.capacity('40',used,11));
  assert.equal(Tx.units.get('°C'),'1026.62');
  assert.equal(Tx.units.get('Aus, Ein'),'1110.0');
  assert(Tx.binary.includes('Sommer, Winter'));
});

test('Befehle der 26 Profile nach Schreibziel gruppieren, Konfiguration und Service getrennt halten',()=>{
  const results={};
  for(const name of shipped){
    const t=JSON.parse(fs.readFileSync(path.join(__dirname,'..','vorlagen',name)));
    const addr=p=>p.address-(t.settings.addressBase==='one'?1:0)+t.settings.regOffset;
    for(const p of t.points)p.binding=Guide.binding(p,addr(p));
    const {items,notes}=Guide.commands(t.points,addr);
    assert(items.every(x=>x.sources.every(s=>['direct','command','block','floatPair'].includes(s.p.access))));
    if(items.length||notes.length)results[name.slice('Registerwerkprofil_'.length,-'_V1.0.json'.length)]=[
      items.map(x=>[x.guide.fc,x.start,x.end,x.sources.length]),notes.length];
  }
  assert.deepEqual(results,{
    'Belimo_VAV-Compact':[[[6,0,0,2]],5],
    'Danfoss_NovoCon-S-AB-QM-DN10-32':[[[16,33280,33281,1]],1],
    'Danfoss_NovoCon-S-Basis':[[[16,33280,33281,1]],1],
    'Siemens_RDQ411MB':[[[6,101,101,1],[6,103,103,2],[6,104,104,1]],0],
    'TROX_NMV-D3':[[[6,0,0,1]],0],
    'Thermo-Tec_SP3-BMS-SP3':[[[16,1096,1103,4]],0],
  });
});

test('Geräte separat, gleicher Block nur einmal, geänderte Bindung und falsches FLOAT-Ziel ausblenden',()=>{
  const addr=p=>p.address-1+2;
  const p={device:1,address:1226,guide:'sp3',func:'03',format:'UINT16',access:'block'};
  p.binding=Guide.binding(p,1227);
  const items=Guide.commands([p,{...p,device:3},{...p},{...p,scale:0.1}],addr).items;
  assert.deepEqual(items.map(x=>[x.p.device,x.start,x.sources.length]),[[1,1096,2],[3,1096,1]]);
  assert.equal(Guide.commands([p],x=>x.address).items.length,0);
  for(const patch of [{func:'04'},{format:'INT16'},{address:33281},{scale:10}]){
    const f={device:1,access:'floatPair',address:33280,format:'FLOAT32 ABCD',func:'03',scale:1,offset:0,...patch};
    f.binding=Guide.binding(f,f.address);
    assert.equal(Guide.commands([f],x=>x.address).items.length,0);
  }
});
