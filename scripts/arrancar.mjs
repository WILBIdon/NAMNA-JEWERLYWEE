#!/usr/bin/env node
/**
 * Arranque en producción (`npm start`).
 *
 * Sirve publico/ desde el primer segundo con las páginas que hay en el
 * repositorio y, aparte, las vuelve a generar al arrancar y cada 15 minutos.
 * Así un precio cambiado en el panel llega solo a las páginas que leen los
 * buscadores. Si Supabase falla, la web sigue sirviendo las últimas.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const CADA_MS = 15 * 60 * 1000;
const LIMITE_MS = 60 * 1000;

const servidor = spawn(process.execPath, [createRequire(import.meta.url).resolve('serve/build/main.js'), 'publico'], { stdio: 'inherit' });
servidor.on('exit', (codigo, senal) => process.exit(codigo ?? (senal ? 0 : 1)));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => servidor.kill(s));

let enMarcha = false;
function regenerar() {
  if (enMarcha) return;
  enMarcha = true;
  const p = spawn(process.execPath, ['scripts/generar-paginas.mjs'], { stdio: 'inherit', timeout: LIMITE_MS });
  p.on('error', e => { enMarcha = false; console.error('No se pudieron regenerar las páginas:', e.message); });
  p.on('exit', c => { enMarcha = false; if (c) console.error('Páginas sin regenerar; se sirven las anteriores.'); });
}
regenerar();
setInterval(regenerar, CADA_MS);
