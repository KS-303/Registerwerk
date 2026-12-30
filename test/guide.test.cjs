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
