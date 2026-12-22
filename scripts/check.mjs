import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
const files=['index.html','3d-prints.html','junk-removal.html','team.html','business-card.html'];
for(const file of files){
 const html=await readFile(file,'utf8');
 assert.match(html,/<html lang="en">/);assert.match(html,/<meta name="viewport"/);
 for(const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)){
  const url=match[1].split('#')[0];if(/^(https?:|mailto:)/.test(url)||url.startsWith('images/team/'))continue;
  await access(url);
 }
 assert.equal((html.match(/<h1[> ]/g)||[]).length,1,`${file}: one primary heading`);
}
const qr=PNG.sync.read(await readFile('assets/rose-networks-qr.png'));
assert.equal(jsQR(new Uint8ClampedArray(qr.data),qr.width,qr.height)?.data,'https://rosenetworks.net');
assert.equal((await readFile('CNAME','utf8')).trim(),'rosenetworks.net');
const team=await readFile('team.html','utf8');
for(const name of ['Luis Montes','Nicolas Montes','Santi Montes','Kalyn Schreter'])assert.ok(team.includes(name));
assert.equal((team.match(/Reports to Founder/g)||[]).length,3);
const cfg=JSON.parse(await readFile('site.config.json','utf8'));
if(cfg.formspree)assert.match(cfg.formspree,/^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i);
console.log('Passed: local links/assets, mobile metadata, page headings, QR decoding, custom domain, and team hierarchy.');
console.log(cfg.formspree?'Formspree endpoint configured.':'Pending: Formspree endpoint. Form submission remains disabled until configured.');
