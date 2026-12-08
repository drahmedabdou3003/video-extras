/* Saves a still frame of each extra's Facebook video to src/thumbs/<slug>.jpg.
   Run: node src/fetch-thumbs.mjs   (only fetches missing ones; add --force to refetch all) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'src', 'thumbs');
const force = process.argv.includes('--force');
const extras = JSON.parse(fs.readFileSync(path.join(root, 'data', 'extras.json'), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36';
fs.mkdirSync(outDir, { recursive: true });

for (const extra of extras) {
  if (!extra.video_url) continue;
  const file = path.join(outDir, `${extra.slug}.jpg`);
  if (!force && fs.existsSync(file)) continue;
  const embed = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(extra.video_url)}&show_text=false&width=360&t=0`;
  const html = await (await fetch(embed, { headers: { 'user-agent': UA } })).text();
  const match = html.match(/<img class="[^"]*" src="(https:\/\/scontent[^"]*\/v\/t15\.5256-10\/[^"]+)"/);
  if (!match) { console.log(`${extra.slug}: no frame found`); continue; }
  const image = await fetch(match[1].replace(/&amp;/g, '&'), { headers: { 'user-agent': UA } });
  fs.writeFileSync(file, Buffer.from(await image.arrayBuffer()));
  console.log(`${extra.slug}: saved`);
}
