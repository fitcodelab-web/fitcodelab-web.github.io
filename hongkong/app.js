(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const KEY='hkmo.v1',DEF={hkd:12.2,mop:11.85,a:'Me',b:'Partner'};
/* The trip code rides in the link (?k=...) and is remembered on this device. It opens the shared log. */
const KKEY='hkmo.key',KRE=/^[A-Za-z0-9_-]{16,128}$/,NET=!!(window.TRIPCFG&&typeof window.NETDB==='function');
let TK='',BADKEY=false;
try{const k=new URLSearchParams(location.search).get('k');if(k&&KRE.test(k)){TK=k;try{localStorage.setItem(KKEY,k)}catch(e){}}else TK=localStorage.getItem(KKEY)||''}catch(e){}
if(!KRE.test(TK))TK='';
const CATS=['Food','Coffee and dessert','Shopping','Transport','Tickets and sights','Other'],HOW=['Card','Cash','Octopus','UPI'],CUR={HKD:'HK$',MOP:'MOP ',INR:'₹'};
const Q=String.fromCharCode(34),NL=String.fromCharCode(10);
const esc=s=>String(s==null?'':s).replace(new RegExp(`[&<>${Q}']`,'g'),c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const TODAY=ymd(new Date()),iso=d=>'2026-12-'+pad(d);
const EMB=(()=>{try{return self!==top}catch(e){return true}})();
const uid=p=>p+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36);
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const num=v=>typeof v==='number'?v:typeof v==='string'?parseFloat(v):NaN;
const str=(v,n)=>typeof v==='string'?v.slice(0,n):typeof v==='number'?String(v):'';
const idx=(v,n,d)=>{v=num(v);return Number.isInteger(v)&&v>=0&&v<n?v:d};
const okId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
/* Everything read from storage or the saved log goes through these before it is shown. */
const clean=(id,x)=>{if(!x||typeof x!=='object')return null;const a=Math.round(num(x.a)*100)/100;if(!(a>0)||!isFinite(a))return null;
return {id:String(id),d:typeof x.d==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(x.d)?x.d:TODAY,a,c:typeof x.c==='string'&&has(CUR,x.c)?x.c:'HKD',k:idx(x.k,CATS.length,5),h:idx(x.h,HOW.length,0),w:x.w==='b'?'b':'a',n:str(x.n,80),home:x.home?1:0,t:num(x.t)||0}};
const flags=o=>{const r={};if(o&&typeof o==='object'&&!Array.isArray(o))for(const k of Object.keys(o))if(o[k])r[k]=1;return r};
const setOf=x=>{x=x&&typeof x==='object'?x:{};return {hkd:num(x.hkd)>0?num(x.hkd):DEF.hkd,mop:num(x.mop)>0?num(x.mop):DEF.mop,a:str(x.a,20)||DEF.a,b:str(x.b,20)||DEF.b}};

/* S is this device's copy. With a saved log, S.exp only holds spends that are not saved yet. */
const S={visited:{},todo:{},bought:{},custom:[],exp:[],set:{...DEF},mig:0,q:null};
try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&typeof o==='object')for(const k in S)if(o[k]!=null)S[k]=o[k]}catch(e){}
let STORE=true;try{localStorage.setItem(KEY+'.t','1');localStorage.removeItem(KEY+'.t')}catch(e){STORE=false}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
S.todo=flags(S.todo);S.bought=flags(S.bought);S.visited=flags(S.visited);S.set=setOf(S.set);S.mig=S.mig?1:0;S.q=S.q&&typeof S.q==='object'&&!Array.isArray(S.q)?S.q:null;
S.exp=(Array.isArray(S.exp)?S.exp:[]).map(e=>clean(e&&okId(e.id)?e.id:uid('x'),e)).filter(Boolean);
S.custom=(Array.isArray(S.custom)?S.custom:[]).map((x,i)=>({id:x&&okId(x.id)?x.id:uid('c')+i,t:str(x&&x.t,120),done:!!(x&&x.done),o:num(x&&x.o)||i})).filter(x=>x.t);

const TYPES=['Veg food','Coffee','Dessert','Shopping'],TL=['V','C','D','S'],PR=['','Must','If nearby','Backup','Check first'];
const P=PLACES.map((r,i)=>({i,n:r[0],t:r[1],z:r[2],m:r[3],w:r[4],dl:r[5],ds:r[6],p:r[7],what:r[8],ck:r[9],hr:r[10],ad:r[11],sv:r[12],la:r[13],ln:r[14],id:r[15],key:r[15]||r[0].replace(/[^A-Za-z0-9]+/g,'_')}));
P.forEach(p=>{if(S.visited[p.n]&&p.n!==p.key){S.visited[p.key]=1;delete S.visited[p.n]}});
const onDay=(p,d)=>p.ds.includes(d)||(!p.ds.length&&d>=13&&d<=17&&p.z>2);
const rs=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const src=x=>x.u?` <a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.ul)}</a>`:'';
const R={},TABS=['plan','places','todo','buy','spend'];

/* Where things are kept: 'wait' while the page asks, 'log' with the page's saved log, 'own' on this device only. */
let MODE='wait',BOOTING=true,DB=null,REM=[],IDS=[],READY=false,SREADY=false,SEXISTS=false,SURE=false,SLOW=false,LIVE=false,NOTE='',SQ=null,SBUSY=false,UP=false,TRIES=0,U=[],TM=0,LOCAL0=null,SF=null;
const HARD=['invalid_argument','not_granted','revoked','capability_disabled','capability_removed','transform_error'];
const EXP=()=>{if(MODE!=='log')return S.exp;if(!S.exp.length)return REM;const ids=new Set(REM.map(r=>r.id));return REM.concat(S.exp.filter(e=>!ids.has(e.id)))};
const where=()=>MODE==='log'?(!READY&&SLOW?'Still reaching your trip log. What you see here may be out of date.':'Saved to your shared trip log. Every phone that opens your trip link sees the same ticks and spends.')
:MODE==='wait'?'Checking where your ticks and spends are saved.'
:BADKEY?'This trip link was not accepted, so changes stay on this phone only. Open the full link you were sent.'
:NET&&!TK?'Saved on this phone only. Open your full trip link to share one log between phones.'
:STORE?'Saved on this device only.':'This browser is blocking storage, so nothing is kept after you close the page.';
const merge=(t,s)=>{for(const k of Object.keys(s)){const v=s[k];t[k]=v&&typeof v==='object'&&!Array.isArray(v)?merge(t[k]&&typeof t[k]==='object'?t[k]:{},v):v}return t};
const copyOf=x=>JSON.parse(JSON.stringify(x||{}));
const applyState=x=>{S.todo=flags(x.todo);S.bought=flags(x.bought);S.visited=flags(x.visited);S.set=setOf(x.set);
const c=x.custom&&typeof x.custom==='object'&&!Array.isArray(x.custom)?x.custom:{};
S.custom=Object.keys(c).map(id=>{const v=c[id]&&typeof c[id]==='object'?c[id]:{};return {id,t:str(v.t,120),done:!!v.done,o:num(v.o)||0,x:!!v.x}}).filter(v=>v.t&&!v.x).sort((a,b)=>a.o-b.o)};
const goLocal=()=>{U.forEach(f=>{try{f()}catch(e){}});U=[];clearTimeout(TM);S.exp=EXP();MODE='own';DB=null;NOTE='';LIVE=false;save();draw()};
const hard=c=>{BADKEY=c==='not_granted';if(BADKEY)try{localStorage.removeItem(KKEY)}catch(e){}goLocal()};
const fail=(e,again)=>{const c=e&&e.code;if(HARD.includes(c))return hard(c);
if(c==='quota_exceeded'){NOTE='The saved log is full, so the last change was not saved.';return draw()}
if(again&&TRIES++<1)return void setTimeout(again,900+Math.random()*1200);
NOTE='Could not reach your saved log. The last changes are waiting on this device.';draw()};
/* Ticks, names and rates live in one document: one write at a time, later edits wait and go together. */
const writeState=d=>{const ref=DB.doc('trip/state');return SEXISTS?ref.update(d).catch(e=>e&&e.code==='invalid_argument'?ref.get().then(s=>!s.exists&&!s.metadata.fromCache?ref.set(d):Promise.reject(e)):Promise.reject(e)):ref.set(d)};
const keepQ=()=>{const w=merge(copyOf(SF),SQ||{});S.q=Object.keys(w).length?w:null;save()};
const pump=()=>{if(MODE!=='log'||SBUSY||!SQ||!SREADY)return;const d=SQ;SQ=null;SF=d;SBUSY=true;
writeState(d).then(()=>{SBUSY=false;SF=null;keepQ();SEXISTS=true;SURE=true;TRIES=0;if(NOTE){NOTE='';draw()}pump()},e=>{SBUSY=false;SF=null;SQ=merge(d,SQ||{});keepQ();fail(e,pump)})};
const push=d=>{SQ=merge(SQ||{},d);keepQ();pump()};
/* Each spend is its own document, sent one at a time and dropped from this device once it is saved. */
const body=e=>({d:e.d,a:e.a,c:e.c,k:e.k,h:e.h,w:e.w,n:e.n,home:e.home,t:e.t});
const flush=()=>{if(MODE!=='log'||UP||!S.exp.length)return;UP=true;const e=S.exp[0];
DB.collection('spends').doc(e.id).set(body(e)).then(()=>{UP=false;if(MODE!=='log')return;SURE=true;TRIES=0;NOTE='';if(S.exp.some(x=>x.id===e.id)){if(!REM.some(r=>r.id===e.id))REM=REM.concat([e]);S.exp=S.exp.filter(x=>x.id!==e.id)}else DB.collection('spends').doc(e.id).delete();save();draw();flush()},err=>{UP=false;fail(err,flush)})};
const del=id=>{S.exp=S.exp.filter(x=>x.id!==id);save();if(MODE==='log'&&REM.some(r=>r.id===id)){REM=REM.filter(r=>r.id!==id);DB.collection('spends').doc(id).delete().then(()=>{SURE=true},e=>fail(e))}draw()};
const wipe=()=>{const ids=MODE==='log'?IDS.slice():[];S.exp=[];REM=[];save();draw();(function next(){const id=ids.shift();if(!id||MODE!=='log')return;DB.collection('spends').doc(id).delete().then(next,e=>fail(e))})()};
const onSpends=s=>{IDS=s.docs.map(d=>d.id);REM=s.docs.map(d=>{try{return clean(d.id,d.data())}catch(e){return null}}).filter(Boolean);if(!s.metadata.fromCache&&!READY){READY=true;SLOW=false;clearTimeout(TM)}draw();flush()};
const onState=s=>{const def=!s.metadata.fromCache,data=s.exists?s.data():null;
if(def){SEXISTS=s.exists;if(!SREADY){SREADY=true;if(!S.mig&&LOCAL0){const d={};['todo','bought','visited'].forEach(k=>{if(Object.keys(LOCAL0[k]).length)d[k]=LOCAL0[k]});
if(LOCAL0.custom.length){d.custom={};LOCAL0.custom.forEach(c=>{d.custom[c.id]={t:c.t,done:c.done,o:c.o}})}
if(!(data&&data.set)&&JSON.stringify(LOCAL0.set)!==JSON.stringify(DEF))d.set=LOCAL0.set;
if(Object.keys(d).length)SQ=merge(d,SQ||{})}S.mig=1;keepQ()}}
if(data||def){try{applyState(merge(merge(copyOf(data),SF||{}),SQ||{}))}catch(e){}save();refresh()}
pump()};
const listen=()=>{U.forEach(f=>{try{f()}catch(e){}});U=[];READY=false;SLOW=false;LIVE=true;clearTimeout(TM);TM=setTimeout(()=>{if(!READY){SLOW=true;draw()}},10000);
const dead=e=>{clearTimeout(TM);if(HARD.includes(e&&e.code))return hard(e.code);LIVE=false;NOTE='Your saved log stopped answering.';draw()};
U.push(DB.collection('spends').onSnapshot(onSpends,dead));U.push(DB.doc('trip/state').onSnapshot(onState,dead))};
const wake=()=>{if(MODE!=='log')return;TRIES=0;pump();flush()};
const boot=async()=>{BOOTING=false;if(!NET||!TK){MODE='own';return draw()}
DB=window.NETDB(window.TRIPCFG,TK);SURE=true;LOCAL0=copyOf({todo:S.todo,bought:S.bought,visited:S.visited,custom:S.custom,set:S.set});
if(S.q)SQ=merge(copyOf(S.q),SQ||{});
MODE='log';DB.onBack=wake;addEventListener('online',wake);document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
listen();draw();flush()};

const status=()=>{const D=864e5,a=new Date(TRIP.start+'T00:00'),b=new Date(TRIP.end+'T00:00'),n=new Date(TODAY+'T00:00');let t;
if(n<a){const k=Math.round((a-n)/D);t=k===1?'Starts tomorrow.':'Starts in '+k+' days.'}else if(n>b)t='Trip done.';else t='Day '+(Math.round((n-a)/D)+1)+' of '+DAYS.length+'.';
$('#status').textContent='11 to 18 December 2026. '+t};

const go=(t,keep)=>{if(!TABS.includes(t))t='plan';
TABS.forEach(x=>{$('#v-'+x).hidden=x!==t;const b=$('[data-tab='+x+']');x===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
R[t]();if(!keep)scrollTo(0,0);try{history.replaceState(null,'','#'+t)}catch(e){}};
const shown=()=>TABS.find(x=>!$('#v-'+x).hidden);

/* Plan */
const LN={m:'Macau',x:'Macau to Hong Kong',h:'Hong Kong'};
R.plan=()=>{$('#v-plan').innerHTML='<ol class="strip" aria-label="Trip days">'+DAYS.map(d=>`<li class="l-${d.line}${iso(d.d)===TODAY?' now':''}"><button data-day="${d.d}" aria-label="${d.wd} ${d.d} December, ${esc(d.title)}"><i></i><b>${d.wd}</b><span>${d.d}</span></button></li>`).join('')+'</ol><ol class="days">'+
DAYS.map(d=>{const all=P.filter(p=>onDay(p,d.d)),must=all.filter(p=>p.p===1),now=iso(d.d)===TODAY;
return `<li class="day l-${d.line}${now?' now':''}" id="d${d.d}"><span class="dot"></span><p class="when"><b>${d.wd} ${d.d} Dec</b><span>${LN[d.line]}</span>${now?'<span class="today">Today</span>':''}</p><h2>${esc(d.title)}</h2>`+
[['Morning',d.am],['Afternoon',d.pm],['Evening',d.eve]].filter(x=>x[1]).map(x=>`<p class="slot"><b>${x[0]}</b>${esc(x[1])}</p>`).join('')+
(must.length?'<div class="chips">'+must.map(p=>`<button class="chip" data-place="${p.i}">${esc(p.n)}</button>`).join('')+'</div>':'')+
(all.length?`<button class="link" data-dayf="${d.d}">See all ${all.length} places for this day</button>`:'')+'</li>'}).join('')+
'</ol><section class="notes"><h2>Good to know</h2><ul>'+NOTES.map(n=>'<li>'+esc(n)+'</li>').join('')+`<li id="svn">${esc(where())}</li></ul></section>`};

/* Places */
const F0={q:'',t:-1,z:-1,d:0,must:0,near:0,saved:0,left:0};let F={...F0},GEO=null,OPEN={},shell=0;
const km=(a,b,c,d)=>{const r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const trav=p=>p.w?p.m+' min walk from base':'about '+p.m+' min from base';
const murl=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.n+', '+p.ad)+(p.id?'&query_place_id='+p.id:'');
const row=p=>{const o=OPEN[p.i],v=S.visited[p.key];
return `<li class="pl${v?' done':''}" id="p${p.i}"><button class="pl-h" data-open="${p.i}" aria-expanded="${!!o}"><span class="ty" aria-hidden="true">${TL[p.t]}</span><span class="pl-t"><b>${esc(p.n)}</b><span class="meta">${TYPES[p.t]}, ${esc(ZONES[p.z])}, ${GEO?p.km.toFixed(1)+' km from you':trav(p)}</span><span class="tags">${p.p===1?'<i class="tg must">Must</i>':p.p===4?'<i class="tg warn">Check first</i>':''}${p.sv?'<i class="tg">Saved</i>':''}${v?'<i class="tg ok">Visited</i>':''}</span></span></button>`+
(o?`<div class="pl-b"><p>${esc(p.what)}</p>${p.ck?`<p class="ck"><b>Check</b> ${esc(p.ck)}</p>`:''}<dl><dt>Hours</dt><dd>${esc(p.hr||'Not listed')}</dd><dt>Where</dt><dd>${esc(p.ad)}</dd><dt>Best on</dt><dd>${esc(p.dl)}</dd><dt>Priority</dt><dd>${PR[p.p]}</dd></dl><div class="acts"><a class="btn" href="${murl(p)}" target="_blank" rel="noopener">Open in Maps</a><button class="btn ghost" data-vis="${p.i}">${v?'Undo visited':'Mark visited'}</button></div></div>`:'')+'</li>'};
const list=()=>{if(!shell)return;const q=F.q.trim().toLowerCase();
let a=P.filter(p=>(F.t<0||p.t===F.t)&&(F.z<0||p.z===F.z)&&(!F.d||onDay(p,F.d))&&(!F.must||p.p===1)&&(!F.near||p.m<=20)&&(!F.saved||p.sv)&&(!F.left||!S.visited[p.key])&&(!q||(p.n+' '+ZONES[p.z]+' '+p.what+' '+TYPES[p.t]).toLowerCase().includes(q)));
if(GEO)a=a.map(p=>(p.km=km(GEO.la,GEO.ln,p.la,p.ln),p)).sort((x,y)=>x.km-y.km);
$('#pc').textContent=a.length+(a.length===1?' place':' places')+(GEO?', nearest first':'');
$('#pl').innerHTML=a.length?a.map(row).join(''):'<li class="empty">Nothing matches. Clear a filter or try a shorter word.</li>'};
const sync=()=>{$('#q').value=F.q;$$('#ft .chip').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.t===F.t));$('#fz').value=F.z;$('#fd').value=F.d;$$('#fx .chip').forEach(b=>b.setAttribute('aria-pressed',!!F[b.dataset.x]))};
R.places=()=>{if(!shell){shell=1;$('#v-places').innerHTML=`<div class="filters"><label class="sr" for="q">Search places</label><input id="q" type="search" placeholder="Search a name, area or dish" autocomplete="off"><div class="chips" id="ft">${['All',...TYPES].map((t,i)=>`<button class="chip" data-t="${i-1}">${t}</button>`).join('')}</div><div class="two"><div><label class="sr" for="fz">Area</label><select id="fz"><option value="-1">All areas</option>${ZONES.map((z,i)=>`<option value="${i}">${esc(z)}</option>`).join('')}</select></div><div><label class="sr" for="fd">Day</label><select id="fd"><option value="0">Any day</option>${DAYS.map(d=>`<option value="${d.d}">${d.wd} ${d.d} Dec</option>`).join('')}</select></div></div><div class="chips" id="fx">${[['must','Must-visit'],['near','Near base'],['saved','From our saved list'],['left','Not visited yet']].map(x=>`<button class="chip" data-x="${x[0]}">${x[1]}</button>`).join('')}</div>${EMB||!navigator.geolocation?'':'<button class="link" id="geo">Sort by distance from me</button>'}</div><p class="count" id="pc" aria-live="polite"></p><ul class="list" id="pl"></ul><p class="foot">V is vegetarian food, C coffee, D dessert, S shopping. Travel times are estimates from base.</p>`}
sync();list()};
const openPlace=i=>{F={...F0};OPEN={[i]:1};go('places',1);const el=$('#p'+i);if(el)el.scrollIntoView({block:'start'})};

/* To-do */
let CSIG='';const csig=()=>S.custom.map(x=>x.id+':'+x.t).join('|');
const tdCount=()=>{const it=TODO.flatMap(g=>g.items);return [it.filter(x=>S.todo[x.id]).length+S.custom.filter(x=>x.done).length,it.length+S.custom.length]};
const prog=()=>{const b=$('#tdbar');if(!b)return;const [d,t]=tdCount();$('#tdn').textContent=d+' of '+t+' done';b.setAttribute('aria-label',d+' of '+t+' done');b.firstChild.style.width=(t?d/t*100:0)+'%'};
R.todo=()=>{$('#v-todo').innerHTML=`<div class="prog"><p id="tdn"></p><div class="bar" id="tdbar" role="img"><i></i></div><p class="sv" id="svt">${esc(where())}</p></div>`+
TODO.map(g=>`<section class="grp"><h2>${esc(g.g)}</h2><ul class="checks">${g.items.map(x=>`<li><label><input type="checkbox" data-td="${x.id}"${S.todo[x.id]?' checked':''}><span><b>${esc(x.t)}</b>${x.n?`<small>${esc(x.n)}${src(x)}</small>`:''}</span></label></li>`).join('')}</ul></section>`).join('')+
`<section class="grp"><h2>Your own</h2>${S.custom.length?`<ul class="checks">${S.custom.map(x=>`<li><label><input type="checkbox" data-cu="${esc(x.id)}"${x.done?' checked':''}><span><b>${esc(x.t)}</b></span></label><button class="x" data-cx="${esc(x.id)}" aria-label="Remove ${esc(x.t)}">Remove</button></li>`).join('')}</ul>`:''}<form id="addtd" class="inline"><label class="sr" for="tdt">New to-do</label><input id="tdt" maxlength="120" placeholder="Add your own to-do" autocomplete="off"><button class="btn">Add</button></form></section>`+
`<section class="grp" id="card"><h2>Show this before you order</h2><div class="card"><p class="zh" lang="zh-Hant">${CARD.zh.map(esc).join('<br>')}</p><p class="en">${esc(CARD.en)}</p>${CARD.ph.map(x=>`<p class="ph"><b lang="zh-Hant">${esc(x[0])}</b>${esc(x[1])}</p>`).join('')}</div></section>`+
'<section class="watch"><h2>Looks vegetarian, often is not</h2><ul>'+WATCH.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></section>';CSIG=csig();prog()};

/* Buy */
let BV='buy';
R.buy=()=>{$('#v-buy').innerHTML=`<div class="seg" role="group" aria-label="List"><button data-bv="buy" aria-pressed="${BV==='buy'}">Worth buying</button><button data-bv="skip" aria-pressed="${BV==='skip'}">Skip or be careful</button></div>`+
(BV==='buy'?`<p class="lead">Tick things off as you buy them. Prices are only worth it against the India price on the day.</p><ul class="items">${BUY.map(x=>`<li class="it"><label><input type="checkbox" data-bu="${x.id}"${S.bought[x.id]?' checked':''}><span><h3>${esc(x.t)}</h3><p>${esc(x.w)}</p><small><b class="k">Check</b> ${esc(x.c)}${src(x)}</small></span></label></li>`).join('')}</ul>`:
`<p class="lead">Each of these either gets taken at customs, costs more than it saves, or is a known tourist trap.</p><ul class="items">${SKIP.map(x=>`<li class="it"><h3>${esc(x.t)}</h3><p>${esc(x.y)}</p>${x.a?`<p><b class="k">Instead</b> ${esc(x.a)}</p>`:''}${x.u?`<small>Source:${src(x)}</small>`:''}</li>`).join('')}</ul>`)+
'<p class="foot">India customs: ₹75,000 duty-free per adult, one new laptop each on top. Track what you are carrying home in the Spend tab.</p>'};

/* Spend */
const toInr=e=>e.a*(e.c==='INR'?1:e.c==='MOP'?S.set.mop:S.set.hkd),who=k=>k==='b'?S.set.b:S.set.a;
const sumBy=f=>EXP().reduce((s,e)=>s+(f(e)?toInr(e):0),0);
const dlab=d=>{const x=new Date(d+'T00:00');return isNaN(x)?d:x.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})};
let sp=0,ARM='';
const sum=()=>{const E=EXP(),tot=sumBy(()=>1),nd=new Set(E.map(e=>e.d)).size,wait=MODE==='log'&&!READY&&!E.length;
$('#na').textContent=S.set.a;$('#nb').textContent=S.set.b;$('#join').hidden=!(NET&&MODE==='own');
$('#sp-hero').innerHTML=`<p class="lab">Spent so far</p><p class="hero">${rs(tot)}</p><p class="sub">${E.length?`About HK$${Math.round(tot/S.set.hkd).toLocaleString('en-IN')} at ₹${S.set.hkd} to the dollar. ${E.length} ${E.length===1?'entry':'entries'} over ${nd} ${nd===1?'day':'days'}.`:wait?'Opening your saved log.':'Nothing logged yet. Add the first spend below and the totals build themselves.'}</p>`+
`<p class="sv" id="sv">${esc(where())}</p>${NOTE?`<p class="err">${esc(NOTE)} <button class="link" id="again">Try again</button></p>`:''}`+
(E.length?`<div class="tiles"><div class="tile"><span>Today</span><b>${rs(sumBy(e=>e.d===TODAY))}</b></div><div class="tile"><span>Average per day</span><b>${rs(tot/nd)}</b></div></div>`:'');
if(!E.length){$('#sp-sum').innerHTML='';return}
const cat=CATS.map((c,i)=>[c,sumBy(e=>e.k===i)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),mx=cat[0][1];
const how=HOW.map((h,i)=>[h,sumBy(e=>e.h===i)]).filter(x=>x[1]>0);
const meter=k=>{const v=sumBy(e=>e.w===k&&e.home),L=TRIP.limit,r=v/L,c=r>1?'b':r>=.7?'w':'g';
return `<div class="mt"><div class="cat"><div><span>${esc(who(k))}</span><b>${rs(v)} of ${rs(L)}</b></div></div><div class="bar" role="img" aria-label="${esc(who(k))}: ${rs(v)} of ${rs(L)}"><i class="${c}" style="width:${Math.min(100,r*100)}%"></i></div><small class="${c}">${r>1?'Over by '+rs(v-L)+'. Declare at the red channel.':r>=.7?'Close to the limit. '+rs(L-v)+' left.':'Within the limit. '+rs(L-v)+' left.'}</small></div>`};
const days=[...new Set(E.map(e=>e.d))].sort().reverse(),un=new Set(MODE==='log'?S.exp.map(e=>e.id):[]);
$('#sp-sum').innerHTML=`<section class="blk"><h2>By category</h2>${cat.map(x=>`<div class="cat"><div><span>${x[0]}</span><b>${rs(x[1])}</b></div><div class="bar" title="${x[0]}: ${rs(x[1])}"><i style="width:${Math.max(2,x[1]/mx*100)}%"></i></div></div>`).join('')}</section>`+
`<section class="blk"><h2>Who and how</h2><div class="rows"><span>${esc(S.set.a)}</span><b>${rs(sumBy(e=>e.w==='a'))}</b><span>${esc(S.set.b)}</span><b>${rs(sumBy(e=>e.w==='b'))}</b>${how.map(x=>`<span>${x[0]}</span><b>${rs(x[1])}</b>`).join('')}</div></section>`+
`<section class="blk"><h2>Carrying home, against customs</h2>${meter('a')}${meter('b')}<p class="foot">Counts spends marked "Bringing it home". One new laptop each sits outside the limit, and the two limits cannot be pooled.</p></section>`+
`<section class="blk"><h2>Entries</h2>${days.map(d=>`<p class="dayh"><span>${dlab(d)}</span><span>${rs(sumBy(e=>e.d===d))}</span></p><ul class="items">${E.filter(e=>e.d===d).map((e,i)=>[e,i]).sort((x,y)=>y[0].t-x[0].t||y[1]-x[1]).map(x=>x[0]).map(e=>`<li class="ent"><div><b>${esc(e.n||CATS[e.k])}</b><small>${CATS[e.k]}, ${HOW[e.h]}, ${esc(who(e.w))}${e.home?', going home':''}${un.has(e.id)?', not saved yet':''}</small></div><span class="amt"><b>${CUR[e.c]}${e.a.toLocaleString('en-IN')}</b>${e.c==='INR'?'':`<small>${rs(toInr(e))}</small>`}</span><button data-del="${esc(e.id)}">${ARM===e.id?'Tap again':'Delete'}</button></li>`).join('')}</ul>`).join('')}</section>`};
R.spend=()=>{if(!sp){sp=1;const opt=a=>a.map((x,i)=>`<option value="${i}">${x}</option>`).join('');
$('#v-spend').innerHTML=`<div id="sp-hero"></div><form id="join" class="form" novalidate hidden><h2>Connect this phone</h2><p class="foot">Paste the trip link you were sent. This phone then saves to the shared log, and what you added here goes with it.</p><label class="sr" for="jk">Trip link</label><input id="jk" placeholder="Paste your trip link" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="err" id="je" role="alert" hidden>That does not look like a trip link.</p><button class="btn wide">Connect</button></form><form id="addx" class="form" novalidate><h2>Add a spend</h2><div class="two"><div><label for="xa">Amount</label><input id="xa" inputmode="decimal" autocomplete="off" placeholder="0"></div><div><label for="xc">Currency</label><select id="xc"><option>HKD</option><option>MOP</option><option>INR</option></select></div></div><div class="two"><div><label for="xk">Category</label><select id="xk">${opt(CATS)}</select></div><div><label for="xh">Paid with</label><select id="xh">${opt(HOW)}</select></div></div><fieldset><legend>Whose</legend><div class="pick"><label><input type="radio" name="xw" value="a" checked><span id="na"></span></label><label><input type="radio" name="xw" value="b"><span id="nb"></span></label></div></fieldset><div class="two"><div><label for="xn">Note</label><input id="xn" maxlength="80" placeholder="What was it?" autocomplete="off"></div><div><label for="xd">Date</label><input id="xd" type="date"></div></div><label class="chk"><input type="checkbox" id="xm"><span>Bringing it home (counts toward the customs limit)</span></label><p class="err" id="xe" role="alert" hidden>Enter an amount above zero.</p><button class="btn wide">Add spend</button></form><div id="sp-sum"></div><details><summary>Rates, names and export</summary><div class="two"><div><label for="sh">₹ per HK$</label><input id="sh" inputmode="decimal"></div><div><label for="sm">₹ per MOP</label><input id="sm" inputmode="decimal"></div></div><div class="two"><div><label for="sa">First name</label><input id="sa" maxlength="20"></div><div><label for="sb">Second name</label><input id="sb" maxlength="20"></div></div><div class="acts"><button class="btn ghost" id="csv">${EMB?'Copy as CSV':'Download CSV'}</button><button class="btn ghost" id="copy">Copy summary</button>${NET&&TK?'<button class="btn ghost" id="link">Copy trip link</button>':''}<button class="btn ghost" id="wipe">Clear all spends</button></div><p class="foot" id="msg" aria-live="polite">Rates are estimates, so set them to what your card charged.</p></details>`;
$('#xd').value=TODAY;$('#sh').value=S.set.hkd;$('#sm').value=S.set.mop;$('#sa').value=S.set.a;$('#sb').value=S.set.b}
sum()};
const csvCell=v=>{v=String(v==null?'':v);if(/^[=+@-]/.test(v))v=`'`+v;return Q+v.split(Q).join(Q+Q)+Q};
const csv=()=>'Date,Amount,Currency,INR,Category,Whose,Paid with,Bringing home,Note'+NL+EXP().map(e=>[e.d,e.a,e.c,Math.round(toInr(e)),CATS[e.k],who(e.w),HOW[e.h],e.home?'yes':'no',e.n].map(csvCell).join(',')).join(NL);
const summary=()=>{const tot=sumBy(()=>1);return ['Hong Kong + Macau spend','Total '+rs(tot)+' (about HK$'+Math.round(tot/S.set.hkd).toLocaleString('en-IN')+')',...CATS.map((c,i)=>[c,sumBy(e=>e.k===i)]).filter(x=>x[1]>0).map(x=>x[0]+': '+rs(x[1])),S.set.a+': '+rs(sumBy(e=>e.w==='a'))+', '+S.set.b+': '+rs(sumBy(e=>e.w==='b')),'Carrying home: '+S.set.a+' '+rs(sumBy(e=>e.w==='a'&&e.home))+', '+S.set.b+' '+rs(sumBy(e=>e.w==='b'&&e.home))+' (limit '+rs(TRIP.limit)+' each)'].join(NL)};
const say=t=>{const m=$('#msg');if(m)m.textContent=t};
const copy=(x,ok)=>{(navigator.clipboard?navigator.clipboard.writeText(x):Promise.reject()).then(()=>say(ok),()=>{const ta=document.createElement('textarea');ta.value=x;document.body.appendChild(ta);ta.select();let k=false;try{k=document.execCommand('copy')}catch(_){}ta.remove();say(k?ok:'Copy is blocked in this browser.')})};

/* Redraw after the saved log answers or changes, without disturbing what is being typed. */
const draw=()=>{status();if(sp)sum();const w=where();['#svn','#svt'].forEach(s=>{const el=$(s);if(el)el.textContent=w})};
const refresh=()=>{const t=shown(),el=$('#tdt');
if(t==='todo'){if(el&&(el.value||document.activeElement===el||CSIG===csig())){$$('[data-td]').forEach(c=>{c.checked=!!S.todo[c.dataset.td]});$$('[data-cu]').forEach(c=>{const x=S.custom.find(v=>v.id===c.dataset.cu);if(x)c.checked=x.done});prog()}else R.todo()}
else if(t==='buy'){$$('[data-bu]').forEach(c=>{c.checked=!!S.bought[c.dataset.bu]})}
else if(t==='places')list();
if(sp)[['sh','hkd'],['sm','mop'],['sa','a'],['sb','b']].forEach(x=>{const i=$('#'+x[0]);if(i&&document.activeElement!==i)i.value=S.set[x[1]]});
draw()};

/* Events */
document.addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
if(d.tab)return go(d.tab);
if(d.day){const el=$('#d'+d.day);if(el)el.scrollIntoView({block:'start'});return}
if(d.place)return openPlace(+d.place);
if(d.dayf){F={...F0,d:+d.dayf};OPEN={};return go('places')}
if(d.open){const i=+d.open;OPEN[i]?delete OPEN[i]:OPEN[i]=1;return list()}
if(d.vis){const p=P[+d.vis],v=!S.visited[p.key];v?S.visited[p.key]=1:delete S.visited[p.key];push({visited:{[p.key]:v?1:0}});return list()}
if(d.t!=null&&t.closest('#ft')){F.t=+d.t;sync();return list()}
if(d.x&&t.closest('#fx')){F[d.x]=F[d.x]?0:1;sync();return list()}
if(t.id==='geo'){if(GEO){GEO=null;t.textContent='Sort by distance from me';return list()}
t.textContent='Finding you...';navigator.geolocation.getCurrentPosition(p=>{GEO={la:p.coords.latitude,ln:p.coords.longitude};t.textContent='Back to plan order';list()},()=>{t.textContent='Could not get your location. Tap to retry.'},{timeout:10000,maximumAge:60000});return}
if(d.cx){S.custom=S.custom.filter(x=>x.id!==d.cx);push({custom:{[d.cx]:{x:1}}});return R.todo()}
if(d.bv){BV=d.bv;return R.buy()}
if(d.del){if(ARM===d.del){ARM='';return del(d.del)}ARM=d.del;setTimeout(()=>{if(ARM===d.del){ARM='';if(sp)sum()}},3000);return sum()}
if(t.id==='again'){NOTE='';TRIES=0;if(MODE==='log'){if(!LIVE)listen();DB.poke();pump();flush()}return draw()}
if(t.id==='csv'){e.preventDefault();if(!EXP().length)return say('Nothing to export yet.');if(EMB)return copy(csv(),'CSV copied. Paste it into a note or a sheet.');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv()],{type:'text/csv'}));a.download='hk-macau-spend.csv';document.body.appendChild(a);a.click();a.remove();return say('CSV downloaded.')}
if(t.id==='copy'){e.preventDefault();return copy(summary(),'Summary copied. Paste it into a chat.')}
if(t.id==='link'){e.preventDefault();return BADKEY?say('This trip link was not accepted.'):copy(location.origin+location.pathname+'?k='+TK,'Trip link copied. Anyone who has it can see and change this log.')}
if(t.id==='wipe'){e.preventDefault();if(t.dataset.arm){delete t.dataset.arm;t.textContent='Clear all spends';wipe();return say('All spends cleared.')}t.dataset.arm=1;t.textContent='Tap again to clear everything';setTimeout(()=>{delete t.dataset.arm;t.textContent='Clear all spends'},3000)}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='q'){F.q=t.value;list()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
if(t.id==='fz'){F.z=+t.value;return list()}
if(t.id==='fd'){F.d=+t.value;return list()}
if(d.td){t.checked?S.todo[d.td]=1:delete S.todo[d.td];push({todo:{[d.td]:t.checked?1:0}});return prog()}
if(d.cu){const c=S.custom.find(x=>x.id===d.cu);if(c){c.done=t.checked;push({custom:{[d.cu]:{done:t.checked}}})}return prog()}
if(d.bu){t.checked?S.bought[d.bu]=1:delete S.bought[d.bu];return push({bought:{[d.bu]:t.checked?1:0}})}
if(t.id==='xk'){$('#xm').checked=+t.value===2;return}
if(t.id==='sh'||t.id==='sm'){const k=t.id==='sh'?'hkd':'mop',v=parseFloat(t.value);if(v>0){S.set[k]=v;push({set:{[k]:v}});sum()}else t.value=S.set[k];return}
if(t.id==='sa'||t.id==='sb'){const k=t.id==='sa'?'a':'b';S.set[k]=(t.value.trim()||DEF[k]).slice(0,20);t.value=S.set[k];push({set:{[k]:S.set[k]}});sum()}
});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
if(f.id==='join'){const v=$('#jk').value.trim(),m=v.match(/[?&]k=([A-Za-z0-9_-]{16,128})(?![A-Za-z0-9_-])/)||v.match(/^([A-Za-z0-9_-]{16,128})$/);if(!m){$('#je').hidden=false;return}
try{localStorage.setItem(KKEY,m[1])}catch(_){}location.href=location.pathname+'?k='+m[1]+'#spend';return}
if(f.id==='addtd'){const v=$('#tdt').value.trim().slice(0,120);if(v){const id=uid('c'),o=Date.now();S.custom.push({id,t:v,done:false,o});push({custom:{[id]:{t:v,done:false,o}}});R.todo();$('#tdt').focus()}return}
if(f.id==='addx'){const x=clean(uid('s'),{d:$('#xd').value,a:parseFloat($('#xa').value.replace(/,/g,'')),c:$('#xc').value,k:$('#xk').value,h:$('#xh').value,w:$('input[name=xw]:checked').value,n:$('#xn').value.trim(),home:$('#xm').checked,t:Date.now()});
if(!x){$('#xe').hidden=false;$('#xa').focus();return}
$('#xe').hidden=true;S.exp.push(x);save();$('#xa').value='';$('#xn').value='';sum();say('Added.');flush()}
});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h)&&h!==shown())go(h,1)});

if(NET&&TK&&!/[?&]k=/.test(location.search))try{history.replaceState(null,'',location.pathname+'?k='+TK+location.hash)}catch(e){}
status();go((location.hash||'').slice(1),1);boot().catch(()=>{BOOTING=false;MODE='own';draw()});
if(!EMB&&'serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
