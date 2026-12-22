import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { load } from 'cheerio';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, readFile, writeFile, rename, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.resolve(process.env.DATA_DIR||path.join(root,'data'));
const port=Number(process.env.PORT||4180);
const production=process.env.NODE_ENV==='production';
const origin=(process.env.APP_ORIGIN||(production?'https://rosenetworks.net':`http://localhost:${port}`)).replace(/\/$/,'');
const password=process.env.ADMIN_PASSWORD||'';
const enabled=password.length>=16;
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const equal=(a,b)=>crypto.timingSafeEqual(Buffer.from(digest(a),'hex'),Buffer.from(digest(b),'hex'));
const tag=digest(password);
const cookieName=production?'__Host-rose-admin':'rose-admin';
const nonceCookie=production?'__Host-rose-login':'rose-login';
const life=12*60*60*1000;
const pages={'index.html':'Home','3d-prints.html':'3D Prints','junk-removal.html':'Junk Removal','team.html':'Meet the Team','business-card.html':'Business Card'};
const members={luis:'Luis Montes',nicolas:'Nicolas Montes',santi:'Santi Montes',kalyn:'Kalyn Schreter'};
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
await mkdir(path.join(data,'photos'),{recursive:true});
const db=new DatabaseSync(path.join(data,'admin.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, credential_tag TEXT NOT NULL, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS nonces(id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS attempts(bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS content(page TEXT NOT NULL, field TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(page,field));
 CREATE TABLE IF NOT EXISTS photos(member TEXT PRIMARY KEY, version TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS revisions(id INTEGER PRIMARY KEY, created TEXT NOT NULL, changes TEXT NOT NULL);`);
const templates={};
for(const file of Object.keys(pages))templates[file]=await readFile(path.join(root,file),'utf8');
function clean(){const now=Date.now();db.prepare('DELETE FROM sessions WHERE expires < ?').run(now);db.prepare('DELETE FROM nonces WHERE expires < ?').run(now);db.prepare('DELETE FROM attempts WHERE expires < ?').run(now);}
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(part=>{const n=part.indexOf('=');return n<0?['','']:[part.slice(0,n).trim(),part.slice(n+1).trim()];}));}
function setCookie(res,name,value,maxAge){res.cookie(name,value,{httpOnly:true,secure:production,sameSite:'lax',path:'/',maxAge});}
function session(req){if(!enabled)return null;const token=cookies(req)[cookieName];if(!token||!/^[a-f0-9]{64}$/.test(token))return null;return db.prepare('SELECT * FROM sessions WHERE id=? AND credential_tag=? AND expires>?').get(digest(token),tag,Date.now());}
function fieldsFor(file){const $=load(templates[file]);const fields=[];$('main h1, main h2, main h3, main p, main li').each((i,node)=>{if($(node).closest('form').length||$(node).find('input,button,textarea,select').length)return;const id=String(i);const original=$(node).html().replace(/<br\s*\/?>/gi,'\n');const text=load(`<div>${original}</div>`)('div').first().text();fields.push({id,kind:node.tagName,label:$(node).is('h1,h2,h3')?'Heading':$(node).is('li')?'List item':'Text',original:text});});return fields;}
const fields=Object.fromEntries(Object.keys(pages).map(file=>[file,fieldsFor(file)]));
const fieldSets=Object.fromEntries(Object.entries(fields).map(([file,items])=>[file,new Set(items.map(x=>x.id))]));
function render(file){const $=load(templates[file]);const saved=new Map(db.prepare('SELECT field,value FROM content WHERE page=?').all(file).map(x=>[x.field,x.value]));$('main h1, main h2, main h3, main p, main li').each((i,node)=>{const value=saved.get(String(i));if(value!==undefined)$(node).html(escape(value).replace(/\n/g,'<br>'));});
 for(const photo of db.prepare('SELECT member,version FROM photos').all())$(`img[data-portrait][src="images/team/${photo.member}.jpg"]`).attr('src',`/images/team/${photo.member}.jpg?v=${photo.version}`);
 return $.html();}
function login(res,message='',status=200){
 if(!enabled){res.status(503).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin setup · Rose Networks</title><style>body{font:18px/1.7 system-ui;background:#111612;color:#f0f1e6;max-width:560px;margin:12vh auto;padding:25px}a{color:#d9edbd}</style><h1>Admin access is locked</h1><p>The owner must configure ADMIN_PASSWORD with at least 16 characters before anyone can sign in. Demo Admin Mode is off.</p><a href="/">View website</a></html>`);return;}
 clean();const nonce=crypto.randomBytes(32).toString('hex');db.prepare('INSERT INTO nonces VALUES(?,?)').run(digest(nonce),Date.now()+600000);setCookie(res,nonceCookie,nonce,600000);
 res.status(status).type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin sign in · Rose Networks</title><style>body{font:16px/1.6 system-ui;background:#111612;color:#f0f1e6;min-height:100dvh;margin:0;display:grid;place-items:center}main{width:min(390px,85vw);padding:32px;border:1px solid #425044;border-radius:16px;background:#1a231c}small{color:#d9edbd;letter-spacing:.12em}h1{font-size:30px;line-height:1.2}input,button{display:block;width:100%;box-sizing:border-box;border-radius:5px;padding:14px;font:inherit;margin-top:12px}input{background:#111612;border:1px solid #627254;color:white}button{background:#d9edbd;border:0;font-weight:bold;cursor:pointer}a{color:#d9edbd}.error{color:#ffbb9e}.note{font-size:12px;color:#a2afa3}</style></head><body><main><small>ROSE NETWORKS / ADMIN</small><h1>Your website.<br>Your control.</h1><p>Private access for Luis and Kalyn.</p>${message?`<p class="error" role="alert">${message}</p>`:''}<form method="post" action="/admin/login"><input type="hidden" name="nonce" value="${nonce}"><label for="password">Admin password</label><input id="password" name="password" type="password" autocomplete="current-password" maxlength="1024" required autofocus><button>Sign in</button></form><p class="note">Demo Admin Mode is off. Sessions expire after 12 hours.</p><a href="/">View website ↗</a></main></body></html>`);
}
const app=express();app.disable('x-powered-by');app.set('trust proxy',1);
app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');if(production)res.setHeader('Strict-Transport-Security','max-age=31536000');if(req.path.startsWith('/admin')){res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; script-src 'self'; img-src 'self' blob: data:");}next();});
app.get('/health',(_req,res)=>res.json({ok:true}));
app.get(['/admin','/admin/'],(req,res)=>{if(!session(req))return login(res);res.sendFile(path.join(root,'server/admin.html'));});
app.get('/admin/login',(req,res)=>session(req)?res.redirect('/admin'):login(res));
app.post('/admin/login',express.urlencoded({extended:false,limit:'4kb'}),(req,res)=>{
 if(!enabled)return login(res);
 const nonce=typeof req.body?.nonce==='string'?req.body.nonce:'';
 const saved=db.prepare('DELETE FROM nonces WHERE id=? AND expires>? RETURNING id').get(digest(nonce),Date.now());
 if(!saved||!equal(nonce,cookies(req)[nonceCookie]||'')||req.headers.origin!==origin)return res.status(403).send('Sign-in form expired. Reload /admin and try again.');
 clean();const buckets=[`ip:${req.ip}`,'global'];
 if(buckets.some(bucket=>{const row=db.prepare('SELECT count FROM attempts WHERE bucket=? AND expires>?').get(bucket,Date.now());return row&&row.count>=(bucket==='global'?50:8);})){res.setHeader('Retry-After','900');return login(res,'Too many attempts. Try again in 15 minutes.',429);}
 if(typeof req.body.password!=='string'||!equal(req.body.password,password)){for(const bucket of buckets)db.prepare('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1').run(bucket,Date.now()+900000);return login(res,'The password was not accepted.',401);}
 const previous=cookies(req)[cookieName];if(previous)db.prepare('DELETE FROM sessions WHERE id=?').run(digest(previous));
 const token=crypto.randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(token),tag,crypto.randomBytes(32).toString('hex'),Date.now()+life);setCookie(res,cookieName,token,life);setCookie(res,nonceCookie,'',0);res.redirect(303,'/admin');
});
app.use('/admin',(req,res,next)=>{const current=session(req);if(!current){if(req.path.startsWith('/api/'))return res.status(401).json({error:'Sign in to manage the website.'});return res.redirect(303,'/admin/login');}req.adminSession=current;if(!['GET','HEAD'].includes(req.method)&&(!equal(req.headers['x-csrf-token']||'',current.csrf)||(req.headers.origin&&req.headers.origin!==origin)))return res.status(403).json({error:'Please submit changes from the admin page.'});next();});
app.get('/admin/app.js',(_req,res)=>res.type('js').sendFile(path.join(root,'server/admin.js')));
app.get('/admin/style.css',(_req,res)=>res.type('css').sendFile(path.join(root,'server/admin.css')));
app.get('/admin/api/content',(req,res)=>{const saved=db.prepare('SELECT page,field,value FROM content').all();res.json({csrf:req.adminSession.csrf,pages:Object.entries(pages).map(([file,title])=>({file,title,fields:fields[file].map(field=>({...field,value:saved.find(s=>s.page===file&&s.field===field.id)?.value??field.original}))})),members:Object.entries(members).map(([id,name])=>({id,name,url:`/images/team/${id}.jpg?v=${db.prepare('SELECT version FROM photos WHERE member=?').get(id)?.version||'initial'}`}))});});
app.put('/admin/api/content',express.json({limit:'500kb'}),(req,res)=>{const {page,changes}=req.body||{};if(!Object.hasOwn(pages,page)||!Array.isArray(changes)||changes.length>200)return res.status(400).json({error:'Invalid page changes.'});const seen=new Set();for(const item of changes){if(!item||!fieldSets[page].has(item.id)||typeof item.value!=='string'||item.value.length>6000||seen.has(item.id))return res.status(400).json({error:'Invalid or duplicate text field.'});seen.add(item.id);}
 db.exec('BEGIN');try{const before=changes.map(item=>({id:item.id,value:db.prepare('SELECT value FROM content WHERE page=? AND field=?').get(page,item.id)?.value??fields[page].find(f=>f.id===item.id).original}));for(const item of changes)db.prepare('INSERT INTO content VALUES(?,?,?) ON CONFLICT(page,field) DO UPDATE SET value=excluded.value').run(page,item.id,item.value);db.prepare('INSERT INTO revisions(created,changes) VALUES(?,?)').run(new Date().toISOString(),JSON.stringify({page,before}));db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');throw error;}
 res.json({ok:true,message:'Changes published. Refresh the public page to see them.'});});
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:8*1024*1024,files:1,fields:0}}).single('photo');
app.post('/admin/api/photos/:member',(req,res,next)=>{if(!Object.hasOwn(members,req.params.member))return res.status(400).json({error:'Choose a team member.'});upload(req,res,error=>error?next(error):next());},async(req,res,next)=>{try{if(!req.file)return res.status(400).json({error:'Choose a JPEG, PNG or WebP photo.'});const image=sharp(req.file.buffer,{limitInputPixels:40000000,animated:false});const metadata=await image.metadata();if(!['jpeg','png','webp'].includes(metadata.format))return res.status(400).json({error:'Only JPEG, PNG and WebP photos are supported.'});const version=crypto.randomBytes(8).toString('hex');const filename=path.join(data,'photos',`${req.params.member}-${version}.jpg`);await image.rotate().resize(1200,1440,{fit:'cover',position:sharp.strategy.attention,withoutEnlargement:true}).jpeg({quality:88}).toFile(filename);db.prepare('INSERT INTO photos VALUES(?,?) ON CONFLICT(member) DO UPDATE SET version=excluded.version').run(req.params.member,version);res.json({ok:true,url:`/images/team/${req.params.member}.jpg?v=${version}`});}catch(error){next(error);}});
app.post('/admin/api/logout',(req,res)=>{db.prepare('DELETE FROM sessions WHERE id=?').run(req.adminSession.id);setCookie(res,cookieName,'',0);res.json({ok:true});});
app.get('/images/team/:member.jpg',async(req,res,next)=>{if(!Object.hasOwn(members,req.params.member))return next();const row=db.prepare('SELECT version FROM photos WHERE member=?').get(req.params.member);if(!row)return next();res.setHeader('Cache-Control','no-cache');res.type('jpg').sendFile(path.join(data,'photos',`${req.params.member}-${row.version}.jpg`));});
app.use('/assets',express.static(path.join(root,'assets'),{dotfiles:'deny',maxAge:0}));
app.use('/images',express.static(path.join(root,'images'),{dotfiles:'deny',maxAge:0}));
for(const [url,file] of [['/','index.html'],...Object.keys(pages).map(file=>['/'+file,file])])app.get(url,(_req,res)=>{res.setHeader('Cache-Control','no-cache');res.type('html').send(render(file));});
for(const file of ['robots.txt','sitemap.xml'])app.get('/'+file,(_req,res)=>res.sendFile(path.join(root,file)));
app.use((req,res)=>res.status(404).type('html').send('<!doctype html><html lang="en"><meta charset="utf-8"><title>Not found · Rose Networks</title><h1>Page not found</h1><a href="/">Return to Rose Networks</a></html>'));
app.use((error,req,res,next)=>{if(res.headersSent)return next(error);const photo=req.path.startsWith('/admin/api/photos/');res.status(photo?400:500).json({error:photo?'Could not process this photo. Use a JPEG, PNG or WebP under 8 MB.':'The request could not be completed. Please try again.'});});
const server=app.listen(port,'0.0.0.0',()=>console.log(`Rose Networks listening on port ${port}. Admin ${enabled?'password required':'locked: configure ADMIN_PASSWORD (16+ characters)'}.`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{db.close();process.exit(0);}));
