// Loads every Shot Scope shot from the private data repo with the key already saved on this phone; keeps a copy for no signal.
const StatData=(()=>{const ld=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},U='shots-v1',C='cy-stats';let mem=null;
const key=()=>ld('cy_ghkey')||ld('cp_tok'),repo=()=>ld('cp_repo')||'uscscott32-ai/crow-practice-data';
async function saved(){try{const r=await(await caches.open(C)).match(U);return r?{d:await r.json(),t:+r.headers.get('x-t')}:null}catch(e){return null}}
async function get(){if(mem&&Date.now()-mem.t<6e5)return mem.d;const c=await saved();if(c&&Date.now()-c.t<6e5){mem=c;return c.d}
 if(!key()){if(c)return c.d;throw new Error('nokey')}
 try{const r=await fetch(`https://api.github.com/repos/${repo()}/contents/data/shots.json?t=${Date.now()}`,{headers:{Authorization:'Bearer '+key(),Accept:'application/vnd.github.raw'},signal:AbortSignal.timeout?AbortSignal.timeout(c?8000:30000):undefined});if(!r.ok)throw new Error(r.status===404?'nofile':'GitHub '+r.status);
  const s=await r.text(),d=JSON.parse(s);if(!d.rounds||!d.rounds.length)throw new Error('nofile');mem={d,t:Date.now()};try{await(await caches.open(C)).put(U,new Response(s,{headers:{'x-t':String(mem.t)}}))}catch(e){}return d}
 catch(e){if(c){mem={d:c.d,t:Date.now()-5.4e5};return c.d}throw e}}
const why=e=>e.message==='nokey'?'Your stats need the data key: tap Settings and paste the same key you use in Chasing 9.9.':e.message==='nofile'?'The full shot file is not there yet.':`Your shots could not load (${e.message}). Check your signal and try again.`;
return{get,why}})();
