/* Shared trip log. Gives the page the small saved-log interface it expects, on top of four HTTPS calls.
   Reads: one cheap check every 20 seconds while the page is open, the full list only when something changed.
   Writes: one at a time, in order. Deletes wait on this device until they have gone through. */
(()=>{'use strict';
const CK='hkmo.net',POLL=20000;
window.NETDB=(cfg,key)=>{
const hdr={'Content-Type':'application/json',apikey:cfg.anon,Authorization:'Bearer '+cfg.anon};
const soft=()=>({code:'unavailable'});
const call=(fn,args)=>{let ctl=null,t=0;try{ctl=new AbortController();t=setTimeout(()=>ctl.abort(),15000)}catch(e){}
return fetch(cfg.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:hdr,body:JSON.stringify(Object.assign({p_key:key},args)),cache:'no-store',signal:ctl?ctl.signal:void 0})
.then(r=>r.ok?r.json():Promise.reject(soft()))
.then(j=>{clearTimeout(t);if(j&&j.ok===true)return j;const c=j&&j.code;return Promise.reject({code:c==='no_access'?'not_granted':c==='full'?'quota_exceeded':'unavailable'})},
e=>{clearTimeout(t);return Promise.reject(e&&typeof e.code==='string'?e:soft())})};

/* M mirrors the log as of version ver. D holds ids whose delete has not gone through yet. Both survive a restart. */
let M={},ver=-1,have=false,fresh=false,stale=false,D=[];
try{const o=JSON.parse(localStorage.getItem(CK)||'null');if(o&&o.k===key){
if(o.m&&typeof o.m==='object'&&!Array.isArray(o.m)&&Number.isFinite(+o.v)){M=o.m;ver=+o.v;have=true}
if(Array.isArray(o.d))D=o.d.filter(x=>typeof x==='string')}}catch(e){}
const keep=()=>{try{localStorage.setItem(CK,JSON.stringify({k:key,v:ver,m:M,d:D}))}catch(e){}};

const subs={spends:[],state:[]},NAMES=['spends','state'];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const snap=(n,c)=>{if(n==='state'){const b=obj(M.state)?M.state:null;return {exists:!!b,data:()=>b,metadata:{fromCache:c}}}
return {docs:Object.keys(M).filter(id=>id.slice(0,2)==='s_'&&D.indexOf(id)<0&&obj(M[id])).map(id=>{const b=M[id];return {id:id.slice(2),data:()=>b}}),metadata:{fromCache:c}}};
const emit=c=>{NAMES.forEach(n=>subs[n].slice().forEach(s=>{try{s.ok(snap(n,c))}catch(e){}}))};
const kill=e=>{NAMES.forEach(n=>subs[n].slice().forEach(s=>{try{if(s.bad)s.bad(e)}catch(_){}}))};
const live=()=>subs.spends.length+subs.state.length>0;

let busy=false,again=false,gen=0,timer=0,fails=0,stopped=false,back=null,dbusy=false;
const plan=ms=>{clearTimeout(timer);if(stopped||!live()||document.hidden)return;timer=setTimeout(pull,ms)};
const pull=()=>{if(stopped||!live())return;if(busy){again=true;return}clearTimeout(timer);busy=true;again=false;const g=gen;
call('trip_pull',{p_ver:have&&!stale?ver:-1}).then(j=>{busy=false;
if(g!==gen)return pull();/* a write finished while this was in the air, so the answer may be older than it */
const was=fails,first=!fresh;fails=0;fresh=true;let ch=false;
if(!j.same){const m={};(Array.isArray(j.rows)?j.rows:[]).forEach(r=>{if(r&&typeof r.id==='string'&&obj(r.body))m[r.id]=r.body});M=m;ver=+j.ver;have=true;stale=false;ch=true;keep()}
if(ch||first)emit(false);
if(was&&back){try{back()}catch(e){}}
drain();
if(again)return pull();
plan(POLL)},
e=>{busy=false;if(e.code==='not_granted'){stopped=true;return kill(e)}fails++;plan(Math.min(60000,3000*Math.pow(2,Math.min(fails,5)-1)))})};

/* Writes go one after another, so the version numbers come back in order. */
let chain=Promise.resolve();
const q=f=>{const p=chain.then(f,f);chain=p.then(()=>{},()=>{});return p};
const wrote=j=>{gen++;const v=+j.ver;if(v===ver+1&&!stale)ver=v;else if(v!==ver)stale=true;keep();if(stale)pull()};
const put=(id,body)=>q(()=>call('trip_put',{p_id:id,p_body:body})).then(j=>{if(j.gone){gen++;stale=true;pull();return}M[id]=body;wrote(j)});
const patch=(id,d)=>q(()=>call('trip_merge',{p_id:id,p_patch:d})).then(j=>{if(obj(j.body))M[id]=j.body;wrote(j)});
const drain=()=>{if(dbusy||stopped||!D.length)return;dbusy=true;const id=D[0];
q(()=>call('trip_del',{p_id:id})).then(j=>{dbusy=false;D=D.filter(x=>x!==id);delete M[id];wrote(j);drain()},e=>{dbusy=false;if(e.code==='not_granted'){stopped=true;kill(e)}})};
const del=id=>{if(D.indexOf(id)<0){D.push(id);keep()}drain();return Promise.resolve()};

const sub=(n,ok,bad)=>{const s={ok,bad};subs[n].push(s);
Promise.resolve().then(()=>{if(subs[n].indexOf(s)>=0&&have){try{ok(snap(n,!fresh))}catch(e){}}});
clearTimeout(timer);timer=setTimeout(pull,0);
return ()=>{subs[n]=subs[n].filter(x=>x!==s)}};

const api={
collection:()=>({doc:id=>({set:b=>put('s_'+id,b),delete:()=>del('s_'+id)}),onSnapshot:(ok,bad)=>sub('spends',ok,bad)}),
doc:()=>({get:()=>call('trip_pull',{p_ver:-1}).then(j=>{const r=(Array.isArray(j.rows)?j.rows:[]).find(x=>x&&x.id==='state'),b=r&&obj(r.body)?r.body:null;return {exists:!!b,data:()=>b,metadata:{fromCache:false}}}),
set:d=>patch('state',d),update:d=>patch('state',d),onSnapshot:(ok,bad)=>sub('state',ok,bad)}),
poke:()=>{if(stopped)return;fails=0;pull();drain()},
waiting:()=>D.length,
set onBack(f){back=f}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)api.poke()});
addEventListener('online',()=>api.poke());
return api};
})();
