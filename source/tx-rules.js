'use strict';

const TxRules = (() => {
  const binary='Aus, Ein|Auto, Aus|Auto, Ein|Auto, Manuell|Auto, Parallel|Einzel, Doppelt|ERG-Sollwertauswahl|Erreicht, Nicht erreicht|Falsch, Wahr|Fest, Verschoben|Geräte-Instanznummer Funktionsauswahl|Geschlossen, Geöffnet|Gesperrt, Freigegeben|Gleichläufig, Gegenläufig|Grün, Rot|Gültig, Ungültig|Heizen, Kühlen|Inaktiv, Aktiv|Inaktiv, Comfort2|Inaktiv, Geöffnet|Inaktiv, Geschlossen|Inaktiv, Vollhalten|Intern, Extern|InVal, HldVal|Isotherm, Adiabat|Lastspitzenbegr.freigegeben, Lastspitzenbegr.deaktiviert|Leer, Voll|Lokal, Fern|Manuell, Auto|Nacht, Tag|Nein, Ja|Nicht bestätigt, Bestätigt|Nicht geöffnet, Geöffnet|Nicht geschlossen, Geschlossen|Normal, Alarm|Normal, Ausgelöst|Normal, Brand|Normal, Fehler|Normal, Fehlgeschlagen|Normal, Störung|Normal, Wartung|Notbetrieb, Normalbetrieb|Notification function selection|Okay, Gestoppt|Permanent, Auto|Rechts, Links|Rückkühlung, Freie Kühlung|Run, Stop|Schliessen, Öffnen|Schutzbetrieb, Ein|Sommer, Winter|Sperren, Freigeben|Stetig, 2-Punkt|Trocken, Nass|Undef., Aus|Undef., Ein|Unwirksam, Wirksam|Zentriert, Fixierter Start|Zu, Auf'.split('|');
  const analog='°C|K|%|% r.F.|ppm|ppb|g/kg|g/m3|mg/m3|µg/m3|Pa|hPa|kPa|mbar|bar|m3/h|m3/s|l/s|l/min|m/s|m3|l|kg/h|kg|mm|cm|m|m2|W|kW|MW|Wh|kWh|MWh|V|mV|A|mA|Ω|Hz|1/min|s|min|h|d|lx|dB|°'.split('|');
  const units=new Map(Object.entries({
    '---':'1026.95','°C':'1026.62','%':'1026.98','m3/h':'1026.135',
    'h':'1026.71','bar':'1026.55','mA':'1026.2','A':'1026.3','l/s':'1026.87','kW':'1026.48',
    'Aus, Ein':'1110.0','Auto, Aus':'26352.0','Normal, Störung':'33803.0','Inaktiv, Aktiv':'1042.0',
    'Normal, Wartung':'3193.0','Normal, Alarm':'3170.0','Manuell, Auto':'26152.0','Lokal, Fern':'26351.0',
  }));
  const tcp=[',,,,IPv4,,,TCP',',,,,IPv4,,,TCP/SD=1000'];
  const serial='9600,N,8,1,RS485,0,0,RTU';
  const medium=v=>v.split(',')[4]?.trim();
  function pair(mode,fields,cache){
    if(mode==='IPv4'){
      if(fields.every(v=>/^RS485T?$/.test(medium(v))))cache.serial=fields;
      return fields.every(v=>medium(v)==='IPv4')?fields:cache.tcp||tcp;
    }
    if(fields.every(v=>medium(v)==='IPv4'))cache.tcp=fields;
    return fields.map((v,i)=>{
      const parts=(/^RS485T?$/.test(medium(v))?v:cache.serial?.[i]||serial).split(',');
      parts[4]=mode;
      return parts.join(',');
    });
  }
  function validateBus(mode,fields){
    fields.forEach((value,i)=>{
      const [baud,parity,bits,stops,bus,a,b,protocol,...rest]=value.split(',');
      if(mode==='IPv4' ? !/^,,,,IPv4,,,TCP(?:\/SD=\d+)?$/.test(value) :
        (!/^\d+$/.test(baud)||+baud===0||!/^[NEO]$/.test(parity)||!/^[78]$/.test(bits)||!/^[12]$/.test(stops)||
        !/^RS485T?$/.test(bus)||bus!==mode||!/^\d+$/.test(a)||!/^\d+$/.test(b)||! /^(RTU|ASCII)$/.test(protocol)||rest.length))
        throw Error((i?'Geräte':'Bus')+'-Kommunikation passt nicht zu '+mode+'. Bustyp neu wählen oder Parameter korrigieren.');
    });
  }
  function capacity(limit,used,count){
    if(!['40','160'].includes(limit)||!/^\d+$/.test(used)||Number(used)+count>Number(limit))
      throw Error('Modulbelegung prüfen. '+count+' ausgewählt, '+used+' belegt, maximal '+limit+'. Optionale Punkte abwählen oder Modul wechseln.');
  }
  function validateGroups(rows,sp3){
    let next=null;
    for(const [i,row] of rows.entries()){
      const start=/\/GN(?=\s|\/|$)/i.test(row.signal), member=/\/G(?=\s|\/|$)/i.test(row.signal);
      if(member && (next===null||+row.address!==next))throw Error('Gruppe bei '+row.name+' unvollständig. Gruppenstart /GN und fortlaufende Adressen prüfen.');
      if((start||member)&&+row.fc!==16)throw Error('Registergruppe bei '+row.name+' benötigt FC16.');
      if(start&&!/\/G(?=\s|\/|$)/i.test(rows[i+1]?.signal||''))throw Error('Nach /GN fehlt das nächste Gruppenwort mit /G.');
      const base=row.signal.trim().split(/[\s/]/)[0];
      next=start||member?+row.address+(/64|DOUBLE/.test(base)?4:/48/.test(base)?3:/32|^FLOAT$/.test(base)?2:1):null;
    }
    const group=rows.filter(r=>r.group==='sp3');
    if(group.length && (group.length!==8 || group.some((r,i)=>
      rows.indexOf(r)!==rows.indexOf(group[0])+i || +r.fc!==16 || +r.address!==1096+i ||
      r.resource!=='2'||r.systemType!=='93'||r.objectTag!=='3'||+r.mi3!==0||+r.mi4!==0||
      !/^UINT16\s*\/G[N]?$/i.test(r.signal.trim()) || /\/GN$/i.test(r.signal.trim())!==(i===0) ||
      +r.low<sp3[i].min || +r.high>sp3[i].max || ![r.def,r.low,r.high].every(v=>/^\d+$/.test(v)))))
      throw Error('SP3 benötigt alle acht AO-Wörter 1096–1103 in Reihenfolge, /GN am Anfang, danach /G. Reserven auf 0 lassen. Steuerung neu aus dem Projekt übernehmen.');
  }
  return {units,binary,analog,tcp,serial,medium,pair,validateBus,capacity,validateGroups};
})();
if(typeof module!=='undefined')module.exports=TxRules;
