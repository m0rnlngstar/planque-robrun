// Recense les images ajoutées dans img/ et génère js/images.js (lu par le site).
//   img/items/<nom-de-l-objet>.webp|png|jpg   → icône d'un objet (ex. black-pirate-bottle.webp)
// Lancé automatiquement par serve.mjs et test.mjs. À relancer avant de pousser sur GitHub : node scripts/images.mjs
import { readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const IMG_EXT = ['.webp', '.png', '.jpg', '.jpeg', '.avif'];
export const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function buildImages({ quiet = false } = {}) {
  const items = {};
  const dir = join(ROOT, 'img', 'items');
  if (existsSync(dir)) {
    for (const f of await readdir(dir)) {
      if (IMG_EXT.includes(extname(f).toLowerCase())) items[slug(basename(f, extname(f)))] = `img/items/${f}`;
    }
  }
  const out = `/* Fichier généré par scripts/images.mjs — ne pas modifier à la main */\nwindow.IMAGES = ${JSON.stringify({ items }, null, 1)};\n`;
  await writeFile(join(ROOT, 'js', 'images.js'), out);
  if (!quiet) console.log(`Images : ${Object.keys(items).length} icône(s) d'objet.`);
  return { items };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildImages();
