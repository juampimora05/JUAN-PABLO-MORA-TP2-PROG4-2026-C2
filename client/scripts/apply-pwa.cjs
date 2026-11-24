#!/usr/bin/env node
'use strict';
// Instalador conservador: modifica solamente la configuración PWA.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const angularPath = path.join(root, 'angular.json');
const configPath = path.join(root, 'src', 'app', 'app.config.ts');
const indexPath = path.join(root, 'src', 'index.html');
function check(cond, message) { if (!cond) throw new Error(message); }
function read(file) { check(fs.existsSync(file), `No existe: ${file}`); return fs.readFileSync(file, 'utf8'); }
function writeBackup(file, data) {
 const old = fs.readFileSync(file, 'utf8');
 if (old === data) { console.log(`Sin cambios: ${path.relative(root,file)}`); return; }
 const backup = file + '.antes-pwa.bak';
 if (!fs.existsSync(backup)) fs.writeFileSync(backup, old);
 fs.writeFileSync(file, data);
 console.log(`Actualizado: ${path.relative(root,file)} (backup creado)`);
}
try {
 check(fs.existsSync(path.join(root, 'package.json')), 'Ejecutá este script dentro de client/');
 check(fs.existsSync(path.join(root,'public','manifest.webmanifest')), 'Falta public/manifest.webmanifest. Copiá primero los archivos del ZIP.');
 let angularRaw=read(angularPath);
 const angular=JSON.parse(angularRaw);
 const project=angular.projects?.picala || Object.values(angular.projects||{})[0];
 check(project?.architect?.build?.configurations?.production, 'No encontré la configuración production del build Angular.');
 project.architect.build.configurations.production.serviceWorker='ngsw-config.json';
 writeBackup(angularPath, JSON.stringify(angular,null,2)+'\n');
 let config=read(configPath);
 if (!config.includes('provideServiceWorker')) {
   const importStatement="import { provideServiceWorker } from '@angular/service-worker';\nimport { isDevMode } from '@angular/core';\n";
   config=importStatement+config;
   check(/providers\s*:\s*\[/.test(config), 'No se pudo ubicar providers: [ en app.config.ts');
   config=config.replace(/providers\s*:\s*\[/, `providers: [\n    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:30000' }),`);
   writeBackup(configPath,config);
 } else console.log('app.config.ts: ya tiene provideServiceWorker; revisar manualmente si coincide.');
 let html=read(indexPath);
 check(/<\/head\s*>/i.test(html), 'No encontré </head> en index.html');
 const additions=[];
 if (!/rel=["']manifest["']/i.test(html)) additions.push('  <link rel="manifest" href="/manifest.webmanifest">');
 if (!/name=["']theme-color["']/i.test(html)) additions.push('  <meta name="theme-color" content="#0a754f">');
 if (!/name=["']apple-mobile-web-app-capable["']/i.test(html)) additions.push('  <meta name="apple-mobile-web-app-capable" content="yes">');
 if (!/name=["']apple-mobile-web-app-status-bar-style["']/i.test(html)) additions.push('  <meta name="apple-mobile-web-app-status-bar-style" content="default">');
 if (additions.length) html=html.replace(/<\/head\s*>/i,additions.join('\n')+'\n</head>');
 writeBackup(indexPath,html);
 console.log('\nConfiguración PWA lista. Ahora instalá @angular/service-worker para tu misma versión de Angular, actualizá package-lock y ejecutá npm run build.');
} catch(error) { console.error('ERROR:',error.message); process.exitCode=1; }
