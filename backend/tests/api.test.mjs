import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
test('local API smoke test',async()=>{
 const port=19387;const base=`http://127.0.0.1:${port}`;
 const child=spawn(process.execPath,[fileURLToPath(new URL('../server.js', import.meta.url))],{env:{...process.env,PORT:String(port)},stdio:'inherit'});
 try {
  let ready=false;for(let i=0;i<50;i++){try{ready=(await fetch(base+'/api/health')).ok;if(ready)break;}catch{}await delay(100);}assert.ok(ready,'server started');
  const call=async(path,body,method='POST')=>{const r=await fetch(base+path,body===undefined?{}:{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.ok(r.ok,`${path}: ${r.status}`);return r.json();};
  const actorId='demo_user_ananya';const data=await call('/api/demo/bootstrap?actorId='+actorId);assert.ok(data.users.some(u=>u.uid===actorId));assert.ok(Array.isArray(data.listings));
  const entry=await call('/api/demo/diary',{actorId,entry:{title:'Smoke test',entryType:'task',date:'2026-12-02',time:'09:00'}});assert.ok(entry.id);
  const updated=await call('/api/demo/bootstrap?actorId='+actorId);assert.ok(updated.diaryEntries.some(e=>e.id===entry.id));
  await call('/api/demo/diary/'+entry.id+'?actorId='+actorId,{},'DELETE');
  const translation=await call('/api/ai/translate',{text:'hello'});assert.match(translation.translatedText,/Demo/);
  await call('/api/demo/reset',{});
 }finally{child.kill();}
});
