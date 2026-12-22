import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const data=await mkdtemp(path.join(os.tmpdir(),'rose-admin-check-'));
const port=31857,origin=`http://localhost:${port}`,password='Only-an-ephemeral-test-password';
let child,output='';
async function start(value=password){output='';child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,ADMIN_PASSWORD:value,DATA_DIR:data,PORT:String(port),APP_ORIGIN:origin,NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);for(let i=0;i<100;i++){try{if((await request('/health')).ok)return;}catch{}if(child.exitCode!==null)throw Error(output);await new Promise(r=>setTimeout(r,100));}throw Error('Server not ready: '+output);}
async function stop(){if(!child||child.exitCode!==null)return;const done=once(child,'exit');child.kill();await done;}
function request(route,options={}){return fetch(origin+route,{redirect:'manual',...options});}
async function login(value=password,suppliedOrigin=origin){const page=await request('/admin');const html=await page.text();const nonce=html.match(/name="nonce" value="([a-f0-9]+)"/)[1];const cookie=page.headers.getSetCookie()[0].split(';')[0];return request('/admin/login',{method:'POST',headers:{Origin:suppliedOrigin,Cookie:cookie,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({nonce,password:value})});}
try{
 await start('');assert.equal((await request('/admin')).status,503);assert.match(await (await request('/admin')).text(),/Demo Admin Mode is off/);assert.equal((await request('/admin/api/content')).status,401);assert.equal((await request('/')).status,200);await stop();
 await start();assert.equal((await request('/admin')).status,200);assert.equal((await request('/admin/api/content')).status,401);assert.equal((await request('/.env')).status,404);assert.equal((await request('/server/index.mjs')).status,404);
 assert.equal((await login('wrong')).status,401);assert.equal((await login(password,'https://elsewhere.example')).status,403);
 const signedIn=await login();assert.equal(signedIn.status,303);const header=signedIn.headers.getSetCookie().find(s=>s.startsWith('__Host-rose-admin='));assert.match(header,/Secure/);assert.match(header,/HttpOnly/);assert.match(header,/SameSite=Lax/);const cookie=header.split(';')[0];
 const content=await (await request('/admin/api/content',{headers:{Cookie:cookie}})).json();assert.equal(content.pages.length,5);assert.equal(content.members.length,4);assert.ok(content.csrf);assert.equal((await request('/admin',{headers:{Cookie:cookie}})).headers.get('cache-control'),'no-store');
 const first=content.pages.find(p=>p.file==='index.html').fields.find(f=>f.kind==='h1');const value='A published test\n<img src=x onerror=alert(1)>';
 const options={method:'PUT',headers:{Cookie:cookie,Origin:origin,'X-CSRF-Token':content.csrf,'Content-Type':'application/json'},body:JSON.stringify({page:'index.html',changes:[{id:first.id,value}]})};
 assert.equal((await request('/admin/api/content',{...options,headers:{...options.headers,'X-CSRF-Token':''}})).status,403);assert.equal((await request('/admin/api/content',{...options,headers:{...options.headers,Origin:'https://elsewhere.example'}})).status,403);
 assert.equal((await request('/admin/api/content',options)).status,200);const published=await (await request('/')).text();assert.ok(published.includes('&lt;img'));assert.ok(!published.includes('<img src=x'));assert.equal((await request('/admin/api/content',{...options,body:JSON.stringify({page:'../.env',changes:[]})})).status,400);
 const picture=await sharp({create:{width:300,height:400,channels:3,background:'#b3c397'}}).withMetadata({exif:{IFD0:{Artist:'Test metadata'}}}).png().toBuffer();const form=new FormData();form.append('photo',new Blob([picture],{type:'image/png'}),'portrait.png');const upload=await request('/admin/api/photos/luis',{method:'POST',headers:{Cookie:cookie,Origin:origin,'X-CSRF-Token':content.csrf},body:form});assert.equal(upload.status,200);const saved=await upload.json();const photo=await request(saved.url);assert.equal(photo.status,200);const info=await sharp(Buffer.from(await photo.arrayBuffer())).metadata();assert.equal(info.format,'jpeg');assert.equal(info.exif,undefined);assert.ok((await (await request('/team.html')).text()).includes(saved.url));
 const bad=new FormData();bad.append('photo',new Blob(['not a photo'],{type:'image/png'}),'bad.png');assert.equal((await request('/admin/api/photos/kalyn',{method:'POST',headers:{Cookie:cookie,Origin:origin,'X-CSRF-Token':content.csrf},body:bad})).status,400);
 await stop();await start();assert.equal((await request('/admin/api/content',{headers:{Cookie:cookie}})).status,200);assert.ok((await (await request('/')).text()).includes('&lt;img'));assert.equal((await request(saved.url)).status,200);
 assert.equal((await request('/admin/api/logout',{method:'POST',headers:{Cookie:cookie,Origin:origin,'X-CSRF-Token':content.csrf}})).status,200);assert.equal((await request('/admin/api/content',{headers:{Cookie:cookie}})).status,401);
 const again=await login();const oldCookie=again.headers.getSetCookie().find(s=>s.startsWith('__Host-rose-admin=')).split(';')[0];await stop();await start('A-different-ephemeral-password');assert.equal((await request('/admin/api/content',{headers:{Cookie:oldCookie}})).status,401);
 for(let i=0;i<7;i++)assert.equal((await login('wrong')).status,401);assert.equal((await login('wrong')).status,429);
 console.log('Passed: no-demo access, login, secure cookies, CSRF, escaped publishing, photo validation/metadata stripping, persistent edits/photos/sessions, logout, password rotation and rate limits.');
}finally{await stop();await rm(data,{recursive:true,force:true});}
