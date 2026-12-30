'use strict';

// Only this catalogue defines destinations. Project JSON may select a guide,
// but cannot supply executable code, a command address, or a send trigger.
const ProfileGuide = (() => {
  const labels = {
    read:'Lesen', unknown:'Offen', config:'Konfiguration', service:'Service',
    direct:'Schreibbar', command:'Separater Befehl', block:'FC16-Gruppe', floatPair:'FC16 · prüfen',
  };
  const hints = {
    read:'Messung oder Rückmeldung. Für diesen Punkt ist keine Vorgabe hinterlegt.',
    unknown:'Schreibrecht ungeklärt. Registerliste für Modell und Firmware prüfen.',
    config:'Gerätekonfiguration. Auslegung, Grenzen und Sollwertquelle vor Änderungen prüfen.',
    service:'Der Status kann auch Servicefunktionen auslösen. Keinen gelesenen Wert zurückschreiben.',
    floatPair:'Sollwert über FC16, zwei Register ab 33280. Einheit (32788), Wortfolge (32794), Wertebereich und Gerätevariante vor der Eingabe prüfen.',
    direct:'Sollwertquelle und Zwangssteuerung prüfen. Nach dem Rücklesen die tatsächliche Stellung kontrollieren.',
    command:'Vorgabe und Rückmeldung liegen auf unterschiedlichen Adressen. Aktive Betriebsart und lokale Begrenzungen prüfen.',
    block:'Alle acht Wörter gemeinsam senden. Nach Busausfall GLT-Freigaben prüfen. Rückmeldung für Ein/Aus, Betriebsart und Sollwert separat kontrollieren. Die Lüfterrückmeldung zeigt die tatsächliche Stufe.',
  };
  const spNames = {1156:'TAir',1066:'TR',1157:'TChw',1239:'PrSp',1163:'DIn1',1164:'Vlv1',1165:'Vlv2',
    1166:'Fan',1238:'Pwm',1227:'PltCtl',1229:'PltOpMod',1130:'TooCool',1131:'HotStart'};
  function field(name,desc,address,min,max,def,options=null,factor=1,unit='---'){
    return {name,desc,address,min,max,def,options,factor,unit};
  }
  const sp3 = [
    field('Cmd','Anlagenbefehl',1096,0,2,2,['Aus','TOP3','Ein']),
    field('CmdVal','Betriebsart',1097,0,2,0,['Sommer','Winter','Auto']),
    field('CmdFan','Ventilator',1098,0,4,4,['TOP3','Min','Med','Max','Auto']),
    field('SpTR','Raumsollwert',1099,0,65535,200,null,0.1,'°C'),
    field('Cmd1','Reserviert 1',1100,0,0,0),
    field('Cmd2','Reserviert 2',1101,0,0,0),
    field('SpDmd','Sollwertquelle',1102,0,1,1,['TOP3','GLT']),
    field('ExtPrio','GLT-Freigabe',1103,0,1,1,['Aus','Ein']),
  ];
  const fan=field('CmdFan','Ventilator',103,0,3,0,['Auto','Min','Med','Max']);
  const rdq = {
    4:field('CmdOpMod','Betriebsart',101,1,4,4,['Schutz','Komfort','Economy','Keine Vorwahl']),
    6:field('SpTR','Komfortsollwert',104,250,2000,1000,null,0.02,'°C'),
    9:fan,10:fan,
  };
  const vav=field('Sp','Sollwert',0,0,10000,0,null,0.01,'%');
  function point(p, address) {
    const current=p.binding===binding(p,address);
    let access=current && Object.hasOwn(labels,p.access) ? p.access : (['02','04'].includes(p.func)?'read':'unknown');
    let fields=[], shortName='', group='', unit='---';
    if(current && p.guide==='sp3' && p.func==='03' && Object.hasOwn(spNames,address)){
      shortName=spNames[address];
      if([1156,1066,1157,1239].includes(address))unit='°C';
      if([1227,1229,1166,1239].includes(address)){fields=sp3;group='sp3';access='block';}
    }else if(current && p.guide==='rdq' && p.func==='04' && Object.hasOwn(rdq,address)){
      fields=[rdq[address]];access='command';
    }else if(current && p.guide==='vav' && p.func==='03' && [0,4].includes(address)){
      fields=[vav];access=address===0?'direct':'command';
    }
    if(p.guide==='vav' && address===4 && fields.length)
      return {access,label:labels[access],hint:'Nur für die passende MOD-Variante. Vor der Vorgabe Register 0, Regelungsart und Sollwertquelle prüfen. Position an Adresse 4 separat kontrollieren.',fields,shortName:'Pos',unit:'%',group,fc:6,core:false};
    if(!fields.length && ['block','command','direct'].includes(access))access='unknown';
    if(access==='floatPair' && !(p.func==='03' && address===33280 && /^FLOAT32 (ABCD|BADC|CDAB|DCBA)$/.test(p.format)
       && p.scale===1 && p.offset===0))access='unknown';
    const match=String(p.name).match(/\[([^\]]{1,20})\]$/);
    if(match)unit=match[1];
    return {access,label:labels[access],hint:hints[access],fields,shortName,unit,group,
      fc:group || access==='floatPair'?16:6,core:current && p.usage==='core'};
  }
  // Multiple readbacks can refer to the same target. Keep the whole SP3 block
  // together and never combine different unit IDs or different guides.
  function commands(points,addressOf){
    const groups=new Map(), notes=[];
    let unknown=0;
    for(const p of points){
      const address=addressOf(p), guide=point(p,address);
      if(guide.access==='unknown')unknown++;
      if(['config','service'].includes(guide.access))notes.push({p,address,guide});
      const pair=guide.access==='floatPair';
      if(!pair && !guide.fields.length)continue;
      const start=pair?33280:guide.fields[0].address;
      const end=pair?33281:guide.fields.at(-1).address;
      const key=[p.device,pair?'floatPair':p.guide,guide.fc,start,end].join('/');
      if(!groups.has(key))groups.set(key,{p,guide,start,end,sources:[]});
      groups.get(key).sources.push({p,address});
    }
    const items=[...groups.values()].sort((a,b)=>a.p.device-b.p.device || a.start-b.start);
    return {items,notes,unknown};
  }
  function binding(p,address){return [p.func,address,p.format,p.bit||0,p.scale??1,p.offset??0].join('|');}
  function encode(f,text){
    const value=Number(String(text).trim().replace(',','.')),raw=value/f.factor;
    if(!String(text).trim() || !Number.isFinite(raw) || Math.abs(raw-Math.round(raw))>1e-7 || raw<f.min-1e-7 || raw>f.max+1e-7)
      throw Error(f.desc+' prüfen. Bereich '+(f.min*f.factor)+' bis '+(f.max*f.factor)+', Schritt '+f.factor+'.');
    return Math.round(raw);
  }
  return {point,binding,encode,labels,sp3,commands};
})();
if(typeof module!=='undefined') module.exports=ProfileGuide;
