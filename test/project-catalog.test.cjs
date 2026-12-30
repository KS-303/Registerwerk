'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { catalogPaths, listCatalog, readCatalog, MAX_PROJECT_BYTES } = require('../desktop/project-catalog.cjs');

test('Mitgelieferte und eigene Vorlagen bleiben getrennt; eigene Dateien werden nie überschrieben', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-catalog-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const paths = { bundled: path.join(root, 'bundled'), personal: path.join(root, 'user', 'Projekte') };
  await fs.mkdir(paths.bundled);
  await fs.writeFile(path.join(paths.bundled, 'SP3.json'), '{"source":"built-in"}');
  assert.deepEqual((await listCatalog(paths)).bundled.map(x => x.name), ['SP3.json']);
  await fs.writeFile(path.join(paths.personal, 'SP3.json'), '{"source":"user"}');
  const listed = await listCatalog(paths);
  assert.deepEqual(listed.personal, [{ source: 'personal', name: 'SP3.json' }]);
  assert.equal(await readCatalog(paths, 'bundled', 'SP3.json'), '{"source":"built-in"}');
  assert.equal(await readCatalog(paths, 'personal', 'SP3.json'), '{"source":"user"}');
  await listCatalog(paths);
  assert.equal(await readCatalog(paths, 'personal', 'SP3.json'), '{"source":"user"}');
});

test('Katalog sperrt Pfadwechsel, Symlinks und zu große Dateien auch beim Öffnen', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-catalog-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const paths = { bundled: path.join(root, 'bundled'), personal: path.join(root, 'own') };
  await fs.mkdir(paths.bundled);
  await fs.writeFile(path.join(paths.bundled, 'ok.json'), '{}');
  await fs.writeFile(path.join(paths.bundled, 'large.json'), 'x'.repeat(MAX_PROJECT_BYTES + 1));
  await fs.symlink(path.join(paths.bundled, 'ok.json'), path.join(paths.bundled, 'link.json'));
  assert.deepEqual((await listCatalog(paths)).bundled.map(x => x.name), ['ok.json']);
  for (const [source, name] of [['bundled', '../secret.json'], ['other', 'ok.json'], ['bundled', 'link.json'], ['bundled', 'large.json']]) {
    await assert.rejects(readCatalog(paths, source, name));
  }
});

test('Ausgelieferte Vorlagen enthalten nur passive Profile ohne private Konfiguration', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rw-catalog-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const paths = catalogPaths(root, root, false);
  const entries = (await listCatalog(paths)).bundled;
  assert.equal(entries.length, require('../package.json').build.extraResources[0].filter.length);
  assert(entries.every(entry => !/Quantum/i.test(entry.name)));
  for (const entry of entries) {
    assert.match(entry.name, /^Registerwerkprofil_[A-Za-z0-9+.-]+_[A-Za-z0-9+.-]+(?:_[A-Za-z0-9+.-]+)*_V1\.0\.json$/);
    const raw = await readCatalog(paths, 'bundled', entry.name);
    const project = JSON.parse(raw);
    assert.equal(project.format, 'registerwerk-modbus-rtu');
    assert.equal(project.version, 3);
    assert(!project.writeCommands?.length);
    assert(project.points.length > 0);
    assert(project.points.every(p => p.device === 1 && ['01','02','03','04'].includes(p.func)));
    const atlas=entry.name.includes('_AtlasCopco_');
    const vaisala=entry.name.includes('_Vaisala_');
    assert.equal(project.settings.transport,atlas?'tcp':'rtu');
    assert.equal(project.settings.baud,vaisala?19200:9600);
    assert.equal(project.settings.stopBits,/DMP7|BMS-SP3/.test(entry.name)?2:1);
    assert.equal(project.settings.dataBits,8);
    assert.equal(project.settings.parity,'none');
    assert(project.points.every(p=>Object.hasOwn(require('../source/profile-guide.js').labels,p.access)));
    assert(project.points.every(p=>['core','optional'].includes(p.usage)));
    if(atlas)assert(project.points.every(p=>p.enabled===true && p.func==='02' && p.access==='read'));
    assert(!project.settings.tcpHost);
    assert.equal(project.settings.pollDelay,250);
    assert.equal(project.settings.sameDeviceAddress,true);
    assert.equal(project.settings.scanAddress,project.points[0].address-(project.settings.addressBase==='one'?1:0));
    assert(project.metadata.notes.includes('Startwerte'));
    assert(!/\b(?:\d{1,3}\.){3}\d{1,3}\b|@|https?:\/\/|localhost|[A-Z]:\\/i.test(raw));
    assert(!/Library-Datei|HTSJ-Modbus-Inbetriebnahmetool|\bKM[1-5]\b/i.test(raw));
  }
});
