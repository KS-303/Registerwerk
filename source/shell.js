/* Desktop shell. Each existing view is mounted exactly once. Navigation does not own transport state. */
(() => {
  'use strict';
  const bridge=window.registerwerkDesktop, core=window.registerwerkUI;
  if(!bridge||!core)return;
  const $=s=>document.querySelector(s);
  let prefs=bridge.preferences, page='points', previous='points';
  if(!prefs)return;
  const labels={connection:['Verbindung','Schnittstelle einrichten. Verbindung bewusst starten.'],points:['Datenpunkte','Register verwalten und Messwerte live prüfen.'],scan:['Bus-Scan','Antwortende Geräte an der gewählten Schnittstelle suchen.'],registers:['Registerabfrage','Zusammenhängende Register lesen.'],writes:['Schreibbefehle','Vorlage prüfen, Einzelbefehl vorbereiten oder eine Folge zusammenstellen.'],diagnostics:['Statistik und Trend','Antwortzeiten, Fehler und Werteverläufe beurteilen.'],monitor:['Telegramme','TX, RX und Kommunikationsfehler im zeitlichen Verlauf.'],projects:['Projekte und Vorlagen','Registerlisten sichern, Geräteprofile laden und TX-Vorlagen erstellen.'],settings:['Einstellungen','Persönliche Arbeitsumgebung – unabhängig von Projektdateien.'],help:['Hilfe','Offline-Anleitung für Inbetriebnahme und Fehlerdiagnose.']};
  const paths={connection:'M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0V8m6 9v4',points:'M4 5h16v15H4V5m0 5h16M9 5v15M4 15h16',scan:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10m-5-5v10',registers:'M4 4h16v16H4V4m4 4h8m-8 4h8m-8 4h4',writes:'M4 4h16v16H4V4m4 5h10m-10 5h10m-10 5h6',diagnostics:'M3 3v18h18M6 15l4-5 4 3 6-8',monitor:'M3 4h18v14H3V4m5 17h8m-9-11 3 2-3 2m6 0h4',projects:'M3 6h7l2 2h9v12H3V6m0 0V4h7l2 2',settings:'M9 4l3-2 3 2v3l3 1 2 4-2 4-3 1v3l-3 2-3-2v-3l-3-1-2-4 2-4 3-1V4m0 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0',help:'M9 8a3 3 0 1 1 4 3c-1 1-1 1-1 3m0 3v.1M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20'};
  const icon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
  const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
  document.body.classList.add('desktop-shell');
  const frame=$('.frame');
  const sidebar=make('nav','shell-nav');sidebar.setAttribute('aria-label','Arbeitsbereiche');
  sidebar.innerHTML='<button type="button" class="btn nav-collapse" aria-label="Seitenleiste verkleinern" title="Seitenleiste verkleinern">☰</button><div class="nav-caption">ARBEITSPLATZ</div>';sidebar.querySelector('.nav-collapse').addEventListener('click',()=>save({sidebarCompact:!prefs.sidebarCompact}));
  const groups=[['communication','Kommunikation',['connection','scan','registers']],['data','Geräte und Daten',['points','writes','diagnostics','monitor','projects']],['application','Anwendung',['settings','help']]];
  for(const [key,title,ids] of groups){
    const group=make('details','nav-group');group.dataset.group=key;group.open=!prefs.collapsedGroups.includes(key);
    const summary=make('summary','',title);group.append(summary);
    for(const id of ids){const button=make('button','nav-item');button.type='button';button.dataset.page=id;button.title=labels[id][0];button.setAttribute('aria-label',labels[id][0]);button.innerHTML=icon(id)+`<span>${labels[id][0]}</span>`;button.addEventListener('click',()=>navigate(id));group.append(button);}
    group.addEventListener('toggle',()=>{const collapsed=[...sidebar.querySelectorAll('details:not([open])')].map(x=>x.dataset.group);if(JSON.stringify(collapsed)!==JSON.stringify(prefs.collapsedGroups))save({collapsedGroups:collapsed});});sidebar.append(group);
  }
  const navFoot=make('div','nav-foot');navFoot.innerHTML='<span class="local-dot"></span> Lokal auf diesem Rechner<span>Keine Telemetrie</span><small class="app-copyright">© 2026 Kevin Schmidt</small>';sidebar.append(navFoot);document.body.append(sidebar);
  const heading=make('div','shell-heading');heading.innerHTML='<div><div class="eyebrow">REGISTERWERK / ARBEITSBEREICH</div><h2 id="pageTitle" tabindex="-1"></h2><p id="pageSubtitle"></p></div><button type="button" id="pageHelp" class="btn subtle">Hilfe zu dieser Seite</button>';
  const oldIntro=$('.intro');oldIntro.hidden=true;frame.prepend(heading);
  const saveState=$('#localSaveState');
  const notices=make('div','shell-notices');heading.after(notices);notices.append($('#browserNotice'),$('#topError'));
  const pages={};for(const id of Object.keys(labels)){const el=make('section','shell-page');el.id='page-'+id;el.hidden=true;el.setAttribute('aria-label',labels[id][0]);frame.append(el);pages[id]=el;}
  const connectionCard=$('#connect').closest('.card'), measurementCard=$('#pollDelay').closest('.card'), pointCard=$('#pointRows').closest('.card');
  pages.connection.append(connectionCard);
  const explain=make('div','shell-info-grid');explain.innerHTML='<article class="info-card"><h3>RTU · USB-RS485</h3><p>COM-Port selbst auswählen. Baudrate, Parität und Stoppbits müssen zum Gerät passen.</p></article><article class="info-card"><h3>Modbus TCP</h3><p>Direkt zum Modbus-TCP-Gerät, meist Port 502. Die Geräteadresse ist die Unit-ID.</p></article><article class="info-card"><h3>Ethernet-RTU</h3><p>Für transparente Brücken wie Waveshare. IP des Gateways und dessen lokalen TCP-Serverport eintragen. „Remote Server Addr“ ist nicht die eigene Gateway-IP.</p></article>';pages.connection.append(explain);
  const defaultsCard=make('article','info-card');defaultsCard.innerHTML='<h3>Meine Verbindungseinstellungen</h3><p>Beim Start ohne wiederhergestelltes Projekt gelten die zuletzt bewusst verwendeten Parameter. Ein geladenes Projekt hat Vorrang. Es wird niemals automatisch verbunden.</p><button class="btn" id="saveConnectionDefaults" type="button">Aktuelle Parameter als Standard speichern</button><p class="hint" id="lastPortHint"></p>';pages.connection.append(defaultsCard);
  pages.points.append($('.stats'),pointCard);
  $('#addPoint').textContent='+ Datenpunkt hinzufügen';
  const detailsToggle=make('label','details-toggle');detailsToggle.innerHTML='<input id="prefDetails" type="checkbox"> Registerdetails anzeigen';detailsToggle.title='Zusätzlich Funktion, Datentyp, Bit, Faktor, Offset und Stellen bearbeiten. In der Messansicht stehen die Werte im Vordergrund.';$('.point-toolbar').append(detailsToggle);
  const measure=make('details','measurement-settings');measure.innerHTML='<summary>Messparameter und Adressierung</summary>';measure.append(measurementCard);pages.points.append(measure);
  for(const [id,selector]of [['scan','#scanPanel'],['registers','#blockPanel'],['diagnostics','#diagnosticsPanel'],['monitor','#log']]){const el=id==='monitor'?$(selector).closest('.card'):$(selector);pages[id].append(el);if(id!=='diagnostics')el.classList.remove('hidden');}
  for(const id of ['closeScan','closeBlock','closeDiagnostics']){const b=$('#'+id);b.textContent='Zur Datenpunktliste';b.addEventListener('click',()=>navigate('points'));}
  const templates=make('article','info-card command-catalog');
  templates.innerHTML='<header><div><h3>Schreibbefehle aus Gerätevorlage</h3><span id="commandSource"></span></div><button class="btn" type="button" title="Profil unter Projekte und Vorlagen auswählen">Vorlage öffnen …</button></header><div id="profileCommands"></div>';
  templates.querySelector('button').onclick=()=>navigate('projects');
  pages.writes.append(templates);
  const writeBox=make('article','info-card write-card');writeBox.innerHTML='<div><h3>Manueller Schreibbefehl</h3><p>FC 05 / 06 / 15 / 16. Ziel, Adresse und Werte werden vor dem einmaligen Senden bestätigt. Keine automatische Wiederholung.</p><p id="writeAvailability" class="hint"></p></div>';writeBox.append($('#openWrite'));pages.writes.append(writeBox,$("#writeSequence"));
  $('#openWrite').textContent='Manuell eingeben …';
  $('#writeSequence').open=core.snapshot().writeCommands>0;
  pages.writes.append($("#writeOverview"));
  const startHint=make('p','availability');startHint.id='pageAvailability';heading.after(startHint);
  pages.projects.innerHTML='<div class="project-summary info-card"><span class="eyebrow">AKTUELLE ARBEITSLISTE</span><h3 id="shellProjectName">Ohne Projektname</h3><p id="shellProjectCount"></p><div class="shell-actions"><button class="btn primary" type="button" data-action="loadProject" title="Beliebige Registerwerk-JSON-Datei vom Rechner öffnen. Ersetzt die Arbeitsliste.">Projekt öffnen …</button><button class="btn" type="button" data-action="saveProject" title="Aktuelle Datenpunkte und Projekteinstellungen als JSON speichern.">Projekt speichern / exportieren …</button><button class="btn danger" type="button" data-action="unloadProject" title="Geladenes Projekt aus der Arbeitsliste entfernen. Die Datei bleibt erhalten.">Projekt entladen</button></div></div><article class="info-card"><h3>Siemens TXI2.OPEN</h3><p>Datenpunkte als IOOPT-Vorlage aufbereiten oder eine vorhandene Vorlage weiterbearbeiten. Namen, Einheiten, Zusätze und Wertebereiche vor dem Export prüfen.</p><div class="shell-actions"><button class="btn" type="button" data-action="txOpenExport" title="Datenpunkte für Siemens TXI2.OPEN als IOOPT-Vorlage aufbereiten.">Vorlage exportieren …</button><button class="btn" type="button" data-action="txLoadFile" title="Bestehende IOOPT-Vorlage zur Bearbeitung öffnen.">Vorlage öffnen …</button></div></article>';
  const catalogPanel=$("#catalogPanel");
  if(bridge.projectsList){
    catalogPanel.classList.remove("dialog","catalog-dialog");
    catalogPanel.classList.add("info-card","catalog-inline");
    catalogPanel.removeAttribute("role");catalogPanel.removeAttribute("aria-modal");
    $("#catalogClose").hidden=true;
    const txCard=pages.projects.lastElementChild;
    const projectGrid=make("div","shell-info-grid two-cards project-card-grid");
    pages.projects.append(projectGrid);
    projectGrid.append(catalogPanel,txCard);
  }
  pages.projects.append($('#projectInfoPanel'));
  const backup=make('article','info-card');backup.innerHTML='<h3>Lokale Sitzungssicherung</h3><p>Bis zu fünf Sitzungen werden lokal gesichert. Die letzte gültige Sitzung wird beim Start wiederhergestellt, wenn diese Option aktiviert ist. Projektdateien separat exportieren, um sie auf einen anderen Rechner zu übertragen.</p>';backup.append(saveState);pages.projects.append(backup);
  pages.settings.innerHTML=`<section class="settings-group" aria-labelledby="settingsAppearance"><h3 id="settingsAppearance" class="section-label">Darstellung</h3><div class="settings-rows">
    <div class="setting-row"><div><strong>Design</strong><p>Helle, dunkle oder von Windows vorgegebene Darstellung.</p></div><select id="prefTheme" aria-label="Design"><option value="system">Windows-Einstellung</option><option value="light">Hell</option><option value="dark">Dunkel</option></select></div>
    <div class="setting-row"><div><strong>Akzentfarbe</strong><p>Aktive Navigation und primäre Aktionen.</p></div><select id="prefAccent" aria-label="Akzentfarbe"><option value="teal">Petrol</option><option value="blue">Blau</option><option value="purple">Violett</option><option value="green">Grün</option><option value="orange">Orange</option><option value="rose">Beere</option></select></div>
    <div class="setting-row"><div><strong>Tabellendichte</strong><p>Mehr Platz oder mehr Datenpunkte auf einen Blick.</p></div><select id="prefDensity" aria-label="Tabellendichte"><option value="comfortable">Normal</option><option value="compact">Kompakt</option></select></div>
    <div class="setting-row"><div><strong>Breite der Datenpunktbezeichnung</strong><p>Die Tabelle bleibt horizontal scrollbar.</p></div><select id="prefWidth" aria-label="Namensspaltenbreite"><option value="180">180 px</option><option value="260">260 px</option><option value="360">360 px</option></select></div>
    <div class="setting-row"><div><strong>Rohwerte anzeigen</strong><p>Zusätzlich zum ausgewerteten Messwert.</p></div><input id="prefRaw" type="checkbox" aria-label="Rohwerte anzeigen"></div>
    </div></section><section class="settings-group" aria-labelledby="settingsWorkspace"><h3 id="settingsWorkspace" class="section-label">Arbeitsumgebung</h3><div class="settings-rows">
    <div class="setting-row"><div><strong>Vertraulicher Modus</strong><p>Keine neuen Sitzungen speichern. Gespeicherte Verbindungsparameter verwerfen. Vorhandene Sitzungen und exportierte Dateien bleiben bestehen.</p></div><input id="prefConfidential" type="checkbox" aria-label="Vertraulicher Modus"></div>
    <div class="setting-row"><div><strong>Beim Start</strong><p>Lokale Sitzungen enthalten Datenpunkte und Verbindungsparameter. Es wird nicht automatisch verbunden.</p></div><select id="prefStartup" aria-label="Startverhalten"><option value="ask">Sitzung auswählen</option><option value="last">Letzte Sitzung laden</option><option value="new">Neue Sitzung starten</option></select></div>
    <div class="setting-row"><div><strong>Nur-Lesen</strong><p>Befehle und Vorschau bleiben sichtbar. Nur zum Senden ausschalten. Jede Ausführung muss bestätigt werden.</p><p id="writeGateHint" role="status"></p></div><input id="prefReadOnly" type="checkbox" aria-label="Nur-Lesen aktiv"></div>
    <div class="setting-row"><div><strong>Beim Start nach Updates suchen</strong><p>Prüft GitHub Releases. Kein automatischer Download oder Neustart.</p></div><input id="prefUpdates" type="checkbox" aria-label="Updateprüfung beim Start"></div>
    <div class="setting-row"><div><strong>Version und Updates</strong><p id="settingsVersion">Versionsinformationen werden geladen.</p></div><button class="btn" type="button" data-action="openUpdates">Updates öffnen</button></div>
    <div class="setting-row"><div><strong>Darstellung zurücksetzen</strong><p>Setzt Design, Navigation und Tabellenansicht zurück. Projekte und Kommunikationsparameter bleiben erhalten.</p></div><button id="resetAppearance" class="btn" type="button">Zurücksetzen</button></div>
    </div></section><p class="hint" id="settingsSaveStatus" role="status">Einstellungen werden lokal im Windows-Benutzerprofil gespeichert.</p>`;
  const sessionBox=make('article','info-card session-manager');sessionBox.innerHTML='<h3>Lokale Sitzungen</h3><p>Bis zu fünf Arbeitsstände auf diesem Rechner. Beim Laden wird keine Verbindung aufgebaut.</p><div class="shell-actions"><button type="button" class="btn" id="sessionSave">Aktuelle Sitzung sichern …</button><button type="button" class="btn" id="sessionManage">Gespeicherte Sitzungen verwalten …</button></div><p id="activeSession" class="hint"></p>';pages.projects.append(sessionBox);
  function sessionLabel(entry){const s=entry.settings||{}, mode=s.transport==='tcp'?'Modbus TCP':s.transport==='ethRtu'?'Ethernet-RTU':'Modbus RTU';const endpoint=s.transport==='rtu'?(entry.portName?' · '+entry.portName:''):s.tcpHost?' · '+s.tcpHost+':'+s.tcpPort:'';return (entry.name?entry.name+' · ':'')+new Date(entry.time).toLocaleString('de-DE')+' · '+mode+endpoint;}
  function sessionDialog(startup){
    const dialog=make('dialog','session-dialog');dialog.setAttribute('aria-label',startup?'Sitzung auswählen':'Sitzungen verwalten');
    dialog.innerHTML='<h2>'+(startup?'Welche Sitzung möchtest du öffnen?':'Lokale Sitzungen verwalten')+'</h2><p>Eine Sitzung enthält Datenpunkte und Einstellungen. Geräte werden nicht automatisch verbunden.</p><div class="session-list"></div><p class="session-error" role="alert"></p>'+(startup?'<label class="session-ask"><input type="checkbox" id="sessionAsk" checked> Beim nächsten Start wieder fragen</label><div class="shell-actions"><button type="button" class="btn primary" id="sessionContinue">Sitzung öffnen</button></div>':'<div class="shell-actions"><button type="button" class="btn" id="sessionClose">Schließen</button></div>');
    document.body.append(dialog);const list=dialog.querySelector('.session-list');let chosen='';
    function redraw(){list.replaceChildren();for(const entry of core.sessions()){const row=make('div','session-row'), label=make('label','session-choice'),radio=document.createElement('input');radio.type='radio';radio.name='session-choice';radio.value=entry.key;radio.checked=chosen===entry.key;radio.addEventListener('change',()=>{chosen=entry.key;});label.append(radio,document.createTextNode(sessionLabel(entry)));row.append(label);for(const [labelText,action] of [['Umbenennen',async()=>{const name=await window.registerwerkAskText({title:'Sitzung umbenennen · leer für Datum und Uhrzeit',value:entry.name});if(name!==null)core.renameSession(entry.key,name);}],['Löschen',()=>{if(confirm('Diese lokale Sitzung löschen?')){core.deleteSession(entry.key);if(chosen===entry.key)chosen='';}}]]){const b=make('button','btn',labelText);b.type='button';b.addEventListener('click',async()=>{try{await action();redraw();update();}catch(e){dialog.querySelector('.session-error').textContent=e.message;}});row.append(b);}list.append(row);}if(startup){const row=make('label','session-choice session-new'),r=document.createElement('input');r.type='radio';r.name='session-choice';r.value='';r.checked=!chosen;r.addEventListener('change',()=>{chosen='';});row.append(r,document.createTextNode('Neue Sitzung'));list.append(row);}}
    redraw();dialog.addEventListener('cancel',e=>{if(startup)e.preventDefault();else dialog.close();});dialog.addEventListener('close',()=>dialog.remove());
    if(startup)dialog.querySelector('#sessionContinue').addEventListener('click',async()=>{try{const mode=dialog.querySelector('#sessionAsk').checked?'ask':(chosen?'last':'new');if(!(await save({startupMode:mode,restoreSession:true})))return;core.selectSession(chosen);dialog.close();update();if(!prefs.introSeen)showIntro();}catch(e){dialog.querySelector('.session-error').textContent=e.message;}});
    else dialog.querySelector('#sessionClose').addEventListener('click',()=>dialog.close());dialog.showModal();
  }
  $('#sessionSave').addEventListener('click',async()=>{const name=await window.registerwerkAskText({title:'Sitzung speichern · Name optional',value:core.activeSession()});if(name!==null){if(core.saveSession(name))update();else alert('Sitzung konnte nicht gespeichert werden. Bitte Eingaben prüfen.');}});
  $('#sessionManage').addEventListener('click',()=>sessionDialog(false));
  function showIntro(){const d=make('dialog','session-dialog');d.setAttribute('aria-label','Einführung in Registerwerk');d.innerHTML='<h2>Willkommen bei Registerwerk</h2><p>Die wichtigsten Schritte:</p><ol><li>Unter <strong>Verbindung</strong> die passende Schnittstelle einstellen und bewusst verbinden.</li><li>Unter <strong>Datenpunkte</strong> ein Projekt laden oder Register hinzufügen. Suche und Filter helfen bei langen Listen.</li><li><strong>Einmal abfragen</strong> oder den Messlauf starten. Stoppen und Trennen sind unten erreichbar.</li><li>Unter <strong>Statistik und Trend</strong> Werte und Kommunikation ansehen. Analoge und digitale Signale werden getrennt dargestellt.</li><li>Unter <strong>Projekte</strong> Arbeitsstände und Vorlagen verwalten. Die Hilfe erklärt die Funktionen ausführlich.</li></ol><div class="shell-actions"><button class="btn primary" type="button">Verstanden</button><button class="btn" type="button">Hilfe öffnen</button></div>';document.body.append(d);const finish=async(openHelp)=>{await save({introSeen:true});d.close();if(openHelp)navigate('help');};const b=d.querySelectorAll('button');b[0].onclick=()=>finish(false);b[1].onclick=()=>finish(true);d.addEventListener('cancel',e=>{e.preventDefault();finish(false);});d.addEventListener('close',()=>d.remove());d.showModal();}
  const introButton=make('button','btn','Einführung erneut anzeigen');introButton.type='button';introButton.addEventListener('click',showIntro);pages.help.prepend(introButton);

  const helpBody=$('.help-body');pages.help.append(helpBody);helpBody.classList.add('inline-help');
  $('#closeHelpBottom').addEventListener('click',()=>navigate(previous==='help'?'points':previous));
  const navHelp=$('.help-nav');
  $('.help-keys').innerHTML='<kbd>F1</kbd> Hilfe öffnen<br><kbd>Esc</kbd> Dialog schließen<br><kbd>Tab</kbd> Nächstes Element';
  const extra=make('section','help-section');extra.id='help-desktop';extra.tabIndex=-1;
  extra.innerHTML='<p class="help-copyright"><strong>Registerwerk</strong> · © 2026 Kevin Schmidt</p><h3>Windows-App und sicherer Betrieb</h3><h4>Seitenwechsel und Status</h4><p>Links den Arbeitsbereich wählen. Verbindungen, Messläufe und Scans laufen beim Seitenwechsel weiter. Unten stehen Schnittstelle, Zustand, TX/RX-Aktivität sowie Stoppen und Trennen. Eine Stoppanforderung wartet die aktuelle Anfrage ab; „Verbindung trennen“ schließt die Verbindung.</p><h4>Was gehört wohin?</h4><p>Projekte speichern Register und projektbezogene Kommunikationsparameter. Persönliche Darstellung und Startoptionen werden getrennt in AppData/ Registerwerk / settings.json gespeichert. Statistik, Trend und Kommunikationsprotokoll sind begrenzte Laufzeitdaten und werden beim Beenden verworfen.</p><h4>Keine Aktion möglich?</h4><p>Ohne Verbindung sind Abfragen gesperrt. Während Messlauf, Scan oder Schreiben darf kein zweiter Vorgang den Bus belegen. Stoppen, die letzte Anfrage abwarten und dann wechseln. Schreibbefehle zusätzlich unter Einstellungen → Nur-Lesen freigeben. Ein Hinweis über der Arbeitsseite erklärt die aktuelle Sperre.</p><h4>Netzwerk und Anlagen</h4><p>Klassisches Modbus TCP ist nicht authentifiziert und nicht verschlüsselt. Nur in freigegebenen, segmentierten Automationsnetzen verwenden; Zugriffe durch Firewall und Geräteberechtigungen begrenzen. Kein direktes Freigeben ins Internet. Registerwerk scannt keine IP-Netze. Ein Bus-Scan erzeugt echte Anfragen und kann laufende Geräte belasten; Bereich und Wartezeit passend zur Anlage wählen.</p><h4>Waveshare</h4><p>Für die transparente Ethernet-RTU-Brücke am Gateway TCP Server verwenden. In Registerwerk dessen eigene IP und „Local Port Number“ eintragen. „Remote Server Addr“ bezeichnet im Client-Betrieb das Gegenüber und belegt nicht die Gateway-IP. Erst TCP-Verbindung prüfen, dann RS485-Parameter und Geräteadresse.</p><h4>Installation und Updates</h4><p>Die Setup-Datei installiert Registerwerk für den aktuellen Windows-Benutzer. Updates werden nur nach bewusster Aktion installiert und sind bei aktiver Verbindung oder ungesicherten TX-Änderungen gesperrt. Ein manuelles Offline-Update erfolgt mit einem geprüften Setup des Herausgebers. Einstellungen und eigene Projektdateien bleiben bei Updates erhalten.</p><p>Das Update wird nach deiner Auswahl von GitHub heruntergeladen und anhand der SHA512-Prüfsumme aus den Update-Metadaten auf Übertragungsfehler geprüft. Diese Prüfung bestätigt keine Herausgeberidentität. Der Installer ist derzeit nicht signiert.</p><h4>Sitzungen und Datenpunkte</h4><p>Beim Start kann eine von bis zu fünf lokalen Sitzungen oder eine neue Sitzung ausgewählt werden. Sitzungen lassen sich unter Projekte sichern, umbenennen und löschen. Einstellungen legen das Startverhalten fest. Es wird nie automatisch verbunden. Filter ändern nur die Ansicht. Für Mehrfachaktionen die Zeilen rechts auswählen; Geräteadresse und Funktion werden erst nach Bestätigung geändert.</p><h4>Trend und Messwerte</h4><p>Ein Tooltip am Wert nennt den Zeitpunkt des letzten gültigen Messwerts. Nach einem Lesefehler bleibt dieser sichtbar und wird als veraltet markiert. Analoge Kurven haben eine gemeinsame Skala; digitale Signale erhalten eigene Zeilen. Über die Auswahl und den Zeitraum können Kurven eingegrenzt werden.</p><h4>Datenschutz</h4><p>Keine Telemetrie und kein Hochladen von Projekten. Bei aktivierter Updateprüfung wird GitHub kontaktiert. Gerätekommunikation geht ausschließlich an die gewählte Schnittstelle. Protokolle können Geräteadressen und Werte enthalten: nur bewusst weitergeben.</p>';
  $('#helpContent').prepend(extra);const link=make('a','','Windows-App und Sicherheit');link.href='#help-desktop';navHelp.prepend(link);
  const footer=make('footer','shell-status');footer.innerHTML='<div class="status-connection"><span id="shellState">Nicht verbunden</span><span id="shellEndpoint">RTU · kein Port ausgewählt</span></div><span id="shellActivity">Bereit</span><span id="shellTxRx" aria-label="Letzte Telegrammaktivität">TX — / RX —</span><span id="shellReadMode">Nur-Lesen</span><div class="status-actions"><button type="button" class="btn stop" id="globalStop" hidden>Vorgang stoppen</button><button type="button" class="btn" id="globalDisconnect" disabled>Verbindung trennen</button></div>';document.body.append(footer);
  const legacyLayout=$('.layout');legacyLayout.hidden=true;
  $('.page-footer')?.remove();
  $('#openHelp').removeAttribute('aria-haspopup');$('#openHelp').setAttribute('aria-controls','page-help');
  const controls={prefConfidential:'confidential',prefDetails:'tableDetails',prefTheme:'theme',prefAccent:'accent',prefDensity:'density',prefWidth:'nameWidth',prefRaw:'showRaw',prefStartup:'startupMode',prefReadOnly:'readOnly',prefUpdates:'autoCheck'};
  function apply(){
    const dark=prefs.theme==='dark'||(prefs.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.sidebarCompact=String(prefs.sidebarCompact);for(const g of sidebar.querySelectorAll('details'))if(prefs.sidebarCompact)g.open=true;sidebar.querySelector('.nav-collapse').setAttribute('aria-label',prefs.sidebarCompact?'Seitenleiste erweitern':'Seitenleiste verkleinern');document.documentElement.dataset.theme=dark?'dark':'light';document.documentElement.dataset.accent=prefs.accent;document.documentElement.dataset.density=prefs.density;document.documentElement.dataset.raw=String(prefs.showRaw);document.documentElement.dataset.details=String(prefs.tableDetails);
    document.documentElement.style.setProperty('--name-width',prefs.nameWidth+'px');
    for(const [id,key]of Object.entries(controls)){const el=$('#'+id);if(el.type==='checkbox')el.checked=prefs[key];else el.value=String(prefs[key]);}
    core.setReadOnly(prefs.readOnly);
    core.setConfidential(!!prefs.confidential);
    $('#saveConnectionDefaults').disabled=!!prefs.confidential;
    $('#sessionSave').disabled=!!prefs.confidential;
    $('#sessionSave').title=prefs.confidential?'Vertraulicher Modus aktiv. Für eine Kopie Projekt bewusst exportieren.':'Sitzung im lokalen Benutzerprofil sichern';
    $('#lastPortHint').textContent=prefs.lastPortName?'Zuletzt gewählter Port: '+prefs.lastPortName+' · vor dem Verbinden erneut auswählen.':'Noch kein COM-Port ausgewählt.';
    if(page==='diagnostics')core.diagnostics();
  }
  async function save(patch){
    try{prefs=await bridge.savePreferences(patch);apply();$('#settingsSaveStatus').textContent='Einstellungen gespeichert.';return true;}
    catch(error){$('#settingsSaveStatus').textContent='Speichern fehlgeschlagen: '+error.message;$('#topError').textContent='Persönliche Einstellungen konnten nicht gespeichert werden. '+error.message;$('#topError').hidden=false;apply();return false;}
  }
  for(const [id,key]of Object.entries(controls))$('#'+id).addEventListener('change',e=>{const el=e.target;save({[key]:el.type==='checkbox'?el.checked:key==='nameWidth'?Number(el.value):el.value});});
  $('#resetAppearance').addEventListener('click',async()=>{if(await save('appearance-reset')){for(const group of sidebar.querySelectorAll('details'))group.open=true;navigate('points');}});
  $('#saveConnectionDefaults').addEventListener('click',()=>save({connection:core.connectionSettings()}));
  $('#connect').addEventListener('click',()=>save({connection:core.connectionSettings()}));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',apply);
  const helpSections={connection:'help-connection',points:'help-points',scan:'help-scan',registers:'help-scan',writes:'help-write',diagnostics:'help-trend',monitor:'help-errors',projects:'help-projects',settings:'help-desktop',help:'help-start'};
  $('#pageHelp').addEventListener('click',()=>{const target=helpSections[page];navigate('help');if($('#'+target).tagName==='DETAILS')$('#'+target).open=true;$('#'+target).scrollIntoView({block:'start'});$('#'+target).focus({preventScroll:true});});
  function navigate(id,initial=false){
    if(!Object.hasOwn(pages,id))return;
    if(id==='writes')core.renderCommands();
    if(page!=='help')previous=page;page=id;
    for(const [key,el]of Object.entries(pages))el.hidden=key!==id;
    for(const el of sidebar.querySelectorAll('[data-page]')){const selected=el.dataset.page===id;el.classList.toggle('selected',selected);if(selected)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
    $('#pageTitle').textContent=labels[id][0];$('#pageSubtitle').textContent=labels[id][1];
    $('#diagnosticsPanel').classList.toggle('hidden',id!=='diagnostics');
    if(id==='projects'&&bridge.projectsList)$('#catalogRefresh').click();
    if(id==='diagnostics')core.diagnostics();if(id==='scan')$('#scanPanel').classList.remove('hidden');if(id==='registers')$('#blockPanel').classList.remove('hidden');
    frame.scrollTop=0;update();if(!initial){$('#pageTitle').focus({preventScroll:true});save({lastPage:id});}
  }
  window.registerwerkNavigate=navigate;
  window.registerwerkRevealField=field=>{
    const owner=field.closest('.shell-page');if(owner)navigate(owner.id.slice(5));
    if(field.closest('#pointRows')){document.documentElement.dataset.details='true';$('#prefDetails').checked=true;save({tableDetails:true});}
    for(let el=field.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
  };
  for(const [id,dest]of [['openScan','scan'],['openBlock','registers'],['scanOpenBlock','registers'],['openWrite','writes'],['openDiagnostics','diagnostics']])$('#'+id).addEventListener('click',()=>navigate(dest));
  document.addEventListener('click',e=>{const action=e.target.closest('[data-action]');if(action)$('#'+action.dataset.action)?.click();});
  $('#globalDisconnect').addEventListener('click',()=>$('#disconnect').click());
  $('#globalStop').addEventListener('click',()=>{const s=core.snapshot();if(s.scanning)$('#stopScan').click();else if(s.running)$('#stop').click();else if(s.sequenceRunning)$('#sequenceStop').click();else if(s.blockReading)$('#stopBlock').click();else if(s.resyncing)$('#cancelReleaseBus').click();});
  let tx='—',rx='—';
  window.addEventListener('registerwerk:activity',e=>{if(e.detail.direction==='TX')tx=new Date().toLocaleTimeString('de-DE');if(e.detail.direction==='RX')rx=new Date().toLocaleTimeString('de-DE');$('#shellTxRx').textContent=`TX ${tx} / RX ${rx}`;});
  let wasConnected=false;
  function update(){
    const s=core.snapshot();$('#shellState').textContent=$('#headStatus').textContent;$('#shellState').classList.toggle('connected',s.connected);
    sidebar.querySelector('[data-page="writes"]').title=s.readOnly?'Vorlagen und Vorschau verfügbar. Nur-Lesen sperrt das Senden.':'Vorlagen, Einzelbefehle und Schreibfolgen';
    $('#writeGateHint').textContent=s.readOnly?'Senden gesperrt.':'Schreiben nach Bestätigung möglich.';
    $('#shellEndpoint').textContent=$('#portSummary').textContent;$('#shellActivity').textContent=s.scanning?'Scan läuft':s.running?'Messlauf aktiv':s.writing?(s.sequenceRunning?'Schreibfolge läuft':'Schreibbefehl läuft'):s.blockReading?'Registerabfrage läuft':s.resyncing?'Warte auf Busruhe':s.connecting?'Verbindungsaufbau …':'Bereit';
    $('#shellReadMode').textContent=s.readOnly?'Nur-Lesen':'Schreiben freigegeben';$('#globalDisconnect').disabled=!s.connected;
    $('#globalStop').hidden=!(s.running||s.scanning||s.resyncing||s.sequenceRunning||s.blockReading);$('#globalStop').textContent=s.scanning?'Scan stoppen':s.resyncing?'Warten abbrechen':s.sequenceRunning?'Schreibfolge stoppen':s.blockReading?'Registerprüfung stoppen':'Messlauf stoppen';
    $('#prefReadOnly').disabled=s.busy;$('#saveConnectionDefaults').disabled=s.busy;
    const reason=!s.connected?'Zuerst unter „Verbindung“ eine Schnittstelle verbinden.':s.busy?'Ein Vorgang ist aktiv. Für eine neue Abfrage zuerst stoppen und die laufende Anfrage abwarten.':!s.active&&page==='points'?'Mindestens einen Datenpunkt aktivieren.':'';
    $('#pageAvailability').textContent=reason;$('#pageAvailability').hidden=!['points','scan','registers'].includes(page)||!reason;
    if(page==='writes'){
      $('#commandSource').textContent=(s.deviceName||'Arbeitsliste')+' · '+(s.readOnly?'Nur-Lesen · Vorschau möglich':s.connected?'Verbunden':'Offline · Vorschau möglich');
    }
    $('#writeAvailability').textContent=s.readOnly?'Zum Senden unter Einstellungen „Nur-Lesen“ ausschalten und das Gerät verbinden.':s.busy?reason:!s.connected?'Vorbereitung offline möglich. Zum Senden zuerst verbinden.':'Senden erst nach Bestätigung.';
    for(const id of ['start','readOnce','startScan','readBlock'])$('#'+id).title=$('#'+id).disabled?reason:'Bewusst starten';
    $('#openWrite').title=$('#writeAvailability').textContent;
    $('#activeSession').textContent='Aktuelle Sitzung: '+(core.activeSession()||'ohne Namen');$('#shellProjectName').textContent=s.deviceName||'Ohne Projektname';$('#shellProjectCount').textContent=`${s.points} Datenpunkte · ${s.devices.length} Geräteadresse(n) · ${s.projectLoaded?'Projekt geladen':'Lokale Arbeitsliste'}`;
    $('[data-action="unloadProject"]').disabled=!s.projectLoaded||s.connected||s.busy;
    for(const el of document.querySelectorAll('[data-action="loadProject"]'))el.disabled=s.connected||s.busy;
    if(s.connected&&!wasConnected)save({connection:core.connectionSettings()});wasConnected=s.connected;
  }
  bridge.onUpdate(s=>{if(s?.version)$('#settingsVersion').textContent='Installiert: '+s.version+(s.availableVersion?' · Update verfügbar: '+s.availableVersion:'');});
  bridge.update('state').then(s=>{if(s?.version)$('#settingsVersion').textContent='Installiert: '+s.version;}).catch(()=>{});
  window.addEventListener('registerwerk:state',update);
  new MutationObserver(update).observe($('#headStatus'),{childList:true,characterData:true,subtree:true});
  if(bridge.preferencesWarning){$('#topError').textContent=bridge.preferencesWarning;$('#topError').hidden=false;}
  apply();navigate(prefs.lastPage,true);if(core.sessionPending())sessionDialog(true);else if(!prefs.introSeen)showIntro();
})();
