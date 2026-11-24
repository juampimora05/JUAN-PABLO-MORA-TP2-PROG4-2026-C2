#!/usr/bin/env node
'use strict';
// Ejecutar desde client/ con: node scripts/fix-service-worker.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const packagePath = path.join(root, 'package.json');
if (!fs.existsSync(packagePath)) {
  console.error('ERROR: no se encontró client/package.json');
  process.exit(1);
}
let version;
try {
  // Usa exactamente la versión ya instalada para evitar conflictos de peer dependencies.
  const corePkg = require.resolve('@angular/core/package.json', {paths:[root]});
  version = JSON.parse(fs.readFileSync(corePkg,'utf8')).version;
} catch (error) {
  console.error('ERROR: falta instalar Angular Core. Desde client/ ejecutá npm install y repetí el script.');
  process.exit(1);
}
const clientPkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
console.log(`Angular Core instalado: ${version}`);
console.log(`Instalando @angular/service-worker@${version} en dependencies...`);
const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', `@angular/service-worker@${version}`, '--save', '--save-exact'], {cwd:root,stdio:'inherit',shell:process.platform==='win32'});
if (result.error) {console.error(result.error.message);process.exit(1)}
if (result.status !== 0) process.exit(result.status || 1);
const updatedPkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
if(updatedPkg.dependencies?.['@angular/service-worker']!==version) {
  console.error('ERROR: la versión no se registró correctamente en dependencies'); process.exit(1);
}
console.log('\nDependencia instalada y guardada en package.json/package-lock.json.');
console.log('Siguiente: npm run build');
console.log('Subí al repositorio: package.json + package-lock.json y los archivos PWA.');
