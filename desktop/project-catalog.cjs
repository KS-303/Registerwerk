'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');

const MAX_PROJECT_BYTES = 2_000_000;
const MAX_CATALOG_FILES = 200;
const FILE_NAME = /^[^\\/\x00-\x1f]{1,180}\.json$/i;

function catalogPaths(userData, resources, packaged) {
  return {
    bundled: packaged ? path.join(resources, 'vorlagen') : path.join(__dirname, '..', 'vorlagen'),
    personal: path.join(userData, 'Projekte'),
  };
}

function projectName(name) {
  if (typeof name !== 'string' || !FILE_NAME.test(name) || name === '.' || name === '..')
    throw new Error('Ungültiger Vorlagenname.');
  return name;
}

async function safeFile(folder, name) {
  const file = path.join(folder, projectName(name));
  const stat = await fs.lstat(file);
  if (!stat.isFile() || stat.size > MAX_PROJECT_BYTES) throw new Error('Vorlage ist keine gültige JSON-Datei unter 2 MB.');
  return file;
}

async function listFolder(folder, source) {
  let names;
  try { names = await fs.readdir(folder); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  return (await Promise.all(names.filter(name => FILE_NAME.test(name)).slice(0, MAX_CATALOG_FILES).map(async name => {
    try { await safeFile(folder, name); return { source, name }; }
    catch { return null; }
  }))).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

async function listCatalog(paths) {
  await fs.mkdir(paths.personal, { recursive: true });
  const [bundled, personal] = await Promise.all([
    listFolder(paths.bundled, 'bundled'), listFolder(paths.personal, 'personal'),
  ]);
  return { bundled, personal };
}

async function readCatalog(paths, source, name) {
  if (!['bundled', 'personal'].includes(source)) throw new Error('Unbekannter Vorlagenordner.');
  const file = await safeFile(paths[source], name);
  const content = await fs.readFile(file);
  if (content.length > MAX_PROJECT_BYTES) throw new Error('Vorlage überschreitet 2 MB.');
  return content.toString('utf8');
}

module.exports = { catalogPaths, listCatalog, readCatalog, MAX_PROJECT_BYTES };
