// Relève le nombre de joueurs Steam de ROB RUN et l'ajoute à data/players.json.
// Lancé par la GitHub Action .github/workflows/players.yml (toutes les 10 min).
import { readFile, writeFile } from 'node:fs/promises';

const APPID = 4262460;
const FILE = new URL('../data/players.json', import.meta.url);
const KEEP_MS = 31 * 86400000;

const r = await fetch(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${APPID}`);
if (!r.ok) { console.error('Steam HTTP', r.status); process.exit(0); }
const count = (await r.json())?.response?.player_count;
if (typeof count !== 'number') { console.error('Réponse Steam inattendue'); process.exit(0); }

let hist = [];
try { hist = JSON.parse(await readFile(FILE, 'utf8')); } catch {}
const now = Date.now();
hist = hist.filter(p => p.ts > now - KEEP_MS);
hist.push({ ts: now, count });
await writeFile(FILE, JSON.stringify(hist));
console.log(`${new Date(now).toISOString()} : ${count} joueurs (${hist.length} relevés)`);
