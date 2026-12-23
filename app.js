{
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// Deutsche Eingabe: „1.200“ sind tausendzweihundert, „82,4“ und „82.4“ sind Kommazahlen
const num=v=>{if(typeof v==='number')return Number.isFinite(v)?v:NaN;let t=String(v??'').replace(/\s/g,'');if(/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t))t=t.replace(/\./g,'');return /^-?\d*[.,]?\d+[.,]?$|^\d+[.,]$/.test(t)?parseFloat(t.replace(',','.')):NaN};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const f0=n=>Math.round(n).toLocaleString('de-DE'),f1=n=>n.toLocaleString('de-DE',{maximumFractionDigits:1}),fk=n=>n.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const pad=n=>String(n).padStart(2,'0');
const isoOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>isoOf(new Date());
const dn=s=>Date.parse(s+'T00:00:00Z')/864e5;               // Tagesnummer
const shift=(s,n)=>new Date((dn(s)+n)*864e5).toISOString().slice(0,10);
const de=s=>s.split('-').reverse().join('.');
const wd=s=>(new Date(dn(s)*864e5).getUTCDay()+6)%7;          // 0 = Montag
const WD=['Mo','Di','Mi','Do','Fr','Sa','So'];
const KEYS=[['k','kcal',900],['p','Eiweiß g',100],['c','Kohlenh. g',100],['f','Fett g',100],['b','Ballastst. g',100],['z','Zucker g',100],['s','Salz g',100]];
// Übliche Durchschnittswerte pro 100 g: kcal, Eiweiß, Kohlenhydrate, Fett, Ballaststoffe, Zucker, Salz
const FOODS=`Hähnchenbrust, roh|110|23|0|1.5|0|0|0.15
Hähnchenbrust, gebraten|165|31|0|3.6|0|0|0.2
Putenbrust, roh|107|24|0|1|0|0|0.15
Rinderhackfleisch, roh|230|19|0|17|0|0|0.2
Tatar, roh|115|21|0|3|0|0|0.15
Lachs, roh|200|20|0|13|0|0|0.12
Thunfisch, im eigenen Saft|110|25|0|1|0|0|0.9
Ei|140|12.5|0.7|10|0|0.7|0.35
Eiklar|49|11|0.7|0.2|0|0.7|0.4
Magerquark|67|12|4|0.2|0|4|0.1
Skyr, natur|63|11|4|0.2|0|4|0.1
Hüttenkäse|98|12.5|2.7|4.3|0|2.7|0.8
Joghurt, 1,5 %|47|3.6|4.7|1.5|0|4.7|0.1
Milch, 1,5 %|47|3.4|4.9|1.5|0|4.9|0.1
Gouda|356|25|0|28|0|0|1.9
Whey-Eiweißpulver|385|78|7|5.5|1|5|0.6
Reis, trocken|350|7|78|0.7|1.4|0.3|0
Reis, gekocht|130|2.7|28|0.3|0.4|0.1|0
Nudeln, trocken|355|12.5|71|1.5|3|3|0
Nudeln, gekocht|155|5.8|30|0.9|1.8|0.6|0
Kartoffeln, gekocht|75|2|15.5|0.1|1.8|0.8|0
Süßkartoffel, gekocht|80|1.4|18|0.1|3|5.5|0.07
Haferflocken|370|13.5|59|7|10|0.7|0
Vollkornbrot|215|7|39|1.5|8|3|1.1
Brötchen|275|9|55|1.5|3|2|1.3
Banane|93|1.1|20|0.2|2|17|0
Apfel|54|0.3|11.5|0.2|2|10.5|0
Heidelbeeren|46|0.7|7.5|0.6|4.5|7|0
Brokkoli|34|3.5|2.7|0.4|3|2|0.05
Gurke|14|0.6|2|0.2|0.7|1.9|0
Tomate|20|1|2.8|0.2|1.2|2.7|0
Paprika, rot|37|1.1|6.4|0.4|2.4|6|0
Spinat|22|2.8|0.6|0.4|2.4|0.6|0.18
Kidneybohnen, Dose|100|7.5|13|0.6|6.5|1|0.5
Linsen, gekocht|115|9|16|0.5|7|1|0
Avocado|160|2|2|15|6.5|0.5|0
Mandeln|600|21|5|51|12|4.5|0
Erdnussmus|610|26|12|49|7|6|0.05
Olivenöl|884|0|0|100|0|0|0
Butter|740|0.7|0.6|82|0|0.6|0.05
Tofu|125|13|1.5|7.5|1|0.5|0.05
Reiswaffeln|385|8|81|3|3|0.7|0.1
Honig|320|0.4|80|0|0|80|0`.split('\n').map(l=>{const a=l.split('|');return{name:a[0],per:Object.fromEntries(KEYS.map((k,i)=>[k[0],+a[i+1]]))}});

const S={tab:null,day:null,draft:[],editing:null,note:''};
// Läuft die Seite in Claude, liegen die Daten im Claude-Konto. Sonst (GitHub) bleiben sie auf dem Gerät.
const IN_CLAUDE=!!(window.claude&&window.claude.use);
let recipes=[],products=[],checks=[],days={},power=null,pose='vorne';const shots={},pics=new Map();
let profile=null,food=[],weights=[],ready=false,store=null,ai=null,photos=[],ctl=null,restored=false,formTouched=false;
const day=()=>S.day||today();

/* ---------- Prüfen fremder Daten: für Sicherungen, die geladen werden ---------- */
const isDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T00:00:00Z'))&&shift(d,0)===d;
const isId=i=>typeof i==='string'&&/^[\w-]{1,60}$/.test(i);
const POSES=['vorne','seite','hinten'];
const isJpeg=u=>typeof u==='string'&&u.length<250000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u);
const CHECK={
  food:x=>isId(x.id)&&isDate(x.date)&&{...clean(x),id:x.id,date:x.date,meal:String(x.meal||'Snack').slice(0,40),at:+x.at||0,...(isId(x.rid)?{rid:x.rid}:{}),...(validEan(x.ean)?{ean:x.ean}:{})},
  weights:x=>isDate(x.date)&&x.kg>=30&&x.kg<=300&&{date:x.date,kg:+x.kg,src:x.src==='health'?'health':'hand'},
  rec:x=>isId(x.id)&&Array.isArray(x.items)&&x.items.length>0&&x.total>0&&x.portions>=1&&{id:x.id,name:String(x.name||'Rezept').slice(0,60),items:x.items.slice(0,60).map(clean),portions:clamp(Math.round(x.portions),1,50),left:clamp(+x.left||0,0,999),total:+x.total,at:+x.at||0},
  prod:x=>validEan(x.ean)&&{...clean(x),ean:x.ean},
  form:x=>isDate(x.date)&&{date:x.date,waist:x.waist>=40&&x.waist<=200?+x.waist:null,poses:POSES.filter(p=>Array.isArray(x.poses)&&x.poses.includes(p))},
  img:x=>typeof x.id==='string'&&/^\d{4}-\d{2}-\d{2}-(vorne|seite|hinten)$/.test(x.id)&&isJpeg(x.img)&&{id:x.id,img:x.img},
  days:x=>isDate(x.date)&&{date:x.date,train:!!x.train}
};
const KINDS={food:'id',weights:'date',rec:'id',prod:'ean',form:'date',img:'id',days:'date'};
function checkProfile(p){
  if(!p||!(p.age>=12&&p.age<=100)||!(p.cm>=120&&p.cm<=230)||!(p.kg>=30&&p.kg<=300))return null;
  const n=(v,d,a,b)=>clamp(Number.isFinite(+v)&&v!==null&&v!==''?+v:d,a,b);
  return{sex:p.sex==='w'?'w':'m',age:Math.round(+p.age),cm:+p.cm,kg:+p.kg,act:[1.4,1.55,1.7,1.85].includes(+p.act)?+p.act:1.55,date:isDate(p.date)?p.date:'',goal:p.goal>=30&&p.goal<=300?+p.goal:null,phase:['cut','hold','bulk'].includes(p.phase)?p.phase:'hold',rate:[.5,.7,1].includes(+p.rate)?+p.rate:.7,prot:n(p.prot,2.2,1,3.5),fat:n(p.fat,.8,.5,2),tdee:p.tdee>=1000&&p.tdee<=8000?+p.tdee:null,train:Array.isArray(p.train)?WD.map((_,i)=>i).filter(i=>p.train.includes(i)):[],extra:n(p.extra,50,0,200)};
}
function checkPower(k){
  if(!k||typeof k.ex!=='object'||!k.ex)return null;
  const ex=Object.fromEntries(Object.entries(k.ex).slice(0,40).map(([n,l])=>[n.slice(0,60),(Array.isArray(l)?l:[]).filter(x=>x&&isDate(x.d)&&x.v>0&&x.v<3000).map(x=>({d:x.d,v:+x.v})).slice(-150)]).filter(a=>a[1].length));
  return Object.keys(ex).length?{ex,at:+k.at||0}:null;
}

/* ---------- Speicher ---------- */
// Nach jeder Änderung der Daten: Suchhilfen neu aufbauen und den sichtbaren Reiter zeichnen
let byDay=new Map(),trendCache=null;
function changed(){byDay=new Map();for(const e of food){const l=byDay.get(e.date);if(l)l.push(e);else byDay.set(e.date,[e])}trendCache=null;render()}

// Auf dem Gerät: IndexedDB, damit auch Fotos Platz haben
async function deviceStore(){
  const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('futterbuch',1);r.onupgradeneeded=()=>{for(const k in KINDS)r.result.createObjectStore(k,{keyPath:KINDS[k]});r.result.createObjectStore('meta',{keyPath:'key'})};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error)});
  let d=await open();
  const once=(k,mode,fn)=>new Promise((ok,no)=>{const t=d.transaction(k,mode),q=fn(t.objectStore(k));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||{})});
  // iPhones trennen die Verbindung manchmal, wenn die App lange im Hintergrund war: einmal neu öffnen
  const run=async(k,mode,fn)=>{try{return await once(k,mode,fn)}catch(e){if(e&&e.name==='QuotaExceededError')throw{code:'quota_exceeded'};try{d.close()}catch(x){}d=await open();return once(k,mode,fn)}};
  const all=k=>run(k,'readonly',s=>s.getAll()),meta=async k=>{const x=await run('meta','readonly',s=>s.get(k));return x?x.value:null};
  const chan=typeof BroadcastChannel==='function'?new BroadcastChannel('futterbuch'):null;
  const load={food:async()=>food=await all('food'),weights:async()=>weights=await all('weights'),rec:async()=>recipes=await all('rec'),prod:async()=>products=await all('prod'),form:async()=>checks=await all('form'),img:async()=>pics.clear(),days:async()=>days=Object.fromEntries((await all('days')).map(x=>[x.date,x.train])),meta:async()=>{profile=await meta('profil');power=await meta('kraft')}};
  const reload=async l=>{for(const k of l)await load[k]();changed()};
  if(chan)chan.onmessage=e=>{if(load[e.data])reload([e.data])};
  const done=async k=>{await reload([k]);if(chan)chan.postMessage(k)};
  const put=k=>async x=>{await run(k,'readwrite',s=>s.put(x));await done(k)},del=k=>async i=>{await run(k,'readwrite',s=>s.delete(i));await done(k)},setMeta=(key,value)=>put('meta')({key,value});
  await reload(Object.keys(load));
  return{setFood:put('food'),delFood:del('food'),setW:put('weights'),delW:del('weights'),setP:p=>setMeta('profil',p),setR:put('rec'),delR:del('rec'),setProd:put('prod'),setForm:put('form'),delForm:del('form'),setImg:put('img'),delImg:del('img'),
    getImg:async i=>{const x=await run('img','readonly',s=>s.get(i));return x&&x.img},setDay:(date,train)=>put('days')({date,train}),setPow:p=>setMeta('kraft',p),meta,setMeta,
    dump:async()=>{const o={};for(const k in KINDS)o[k]=await all(k);return o},
    putMany:async(k,l)=>{await run(k,'readwrite',s=>{for(const x of l)s.put(x)});await done(k)}};
}

// In Claude: privater Bereich der Artefakt-Datenbank
function claudeStore(db,uid){
  const root='data/users/'+uid,C=n=>db.collection(root+'/lists/'+n),P=db.doc(root+'/profil'),K=db.doc(root+'/kraft');
  const col={food:C('essen'),weights:C('gewicht'),rec:C('rezepte'),prod:C('produkte'),form:C('form'),img:C('formbilder'),days:C('tage')};
  const set=k=>x=>col[k].doc(x[KINDS[k]]).set(x),del=k=>i=>col[k].doc(i).delete(),getImg=async i=>{const s=await col.img.doc(i).get();return s.exists?s.data().img:null};
  const got={},need=['food','weights','rec','prod','form','days','profil','kraft'];
  const fail=()=>{clearTimeout(t);say('Deine Daten sind gerade nicht erreichbar. Prüfe die Verbindung und öffne die App noch einmal.')};
  const t=setTimeout(fail,10000);
  const ok=(k,s)=>{if(!s.metadata.fromCache)got[k]=1;if(!ready&&need.every(x=>got[x])){ready=true;clearTimeout(t);say('');first()}changed()};
  const list=(k,q,fn)=>q.onSnapshot(s=>{fn(s.docs.map(d=>d.data()));ok(k,s)},fail);
  list('food',col.food.where('date','>=',shift(today(),-90)),l=>food=l);
  list('weights',col.weights,l=>weights=l);list('rec',col.rec,l=>recipes=l);list('prod',col.prod,l=>products=l);list('form',col.form,l=>checks=l);
  list('days',col.days.where('date','>=',shift(today(),-97)),l=>days=Object.fromEntries(l.map(x=>[x.date,x.train])));
  P.onSnapshot(s=>{profile=s.exists?s.data():null;ok('profil',s)},fail);K.onSnapshot(s=>{power=s.exists?s.data():null;ok('kraft',s)},fail);
  return{setFood:set('food'),delFood:del('food'),setW:set('weights'),delW:del('weights'),setP:p=>P.set(p),setR:set('rec'),delR:del('rec'),setProd:set('prod'),setForm:set('form'),delForm:del('form'),setImg:set('img'),delImg:del('img'),getImg,setDay:(date,train)=>set('days')({date,train}),setPow:p=>K.set(p),
    dump:async()=>{const o={};for(const k in KINDS)if(k!=='img')o[k]=(await col[k].get()).docs.map(d=>d.data());o.img=[];for(const c of o.form)for(const p of c.poses){const img=await getImg(c.date+'-'+p);if(img)o.img.push({id:c.date+'-'+p,img})}return o},
    putMany:async(k,l)=>{for(const x of l)await set(k)(x)}};
}
const say=t=>{$('notice').hidden=!t;$('notice').textContent=t};
async function start(st){
  if(st&&st.v){restored=true;Object.assign(S,st.v);for(const i in st.f||{}){const e=$(i);if(!e||e.type==='file')continue;if(e.type==='checkbox')e.checked=st.f[i];else e.value=st.f[i]}formTouched=!!st.t}
  document.querySelectorAll('[data-only]').forEach(e=>e.hidden=e.dataset.only!==(IN_CLAUDE?'claude':'web'));
  if(S.draft.length)drawDraft();if(S.ean)needLabel(S.ean);
  showTab(S.tab||'tag');aiState();
  if(IN_CLAUDE){
    window.claude.use('sample').then(async s=>{const l=s&&await s.limits().catch(()=>null);if(l&&l.images)ai={web:!!l.webSearch,json:(t,o)=>s.json(t,{signal:o.signal,...(o.images?{images:o.images}:{}),...(o.web?{webSearch:true}:{})})};aiState()}).catch(()=>{});
    window.claude.use('downloads').then(d=>{saver=d;$('b-save').hidden=!d}).catch(()=>{});$('b-save').hidden=true;
    const db=await window.claude.use('db').catch(()=>null),user=db&&await window.claude.use('user').catch(()=>null),uid=user&&await user.id().catch(()=>null);
    if(db&&uid){store=claudeStore(db,uid);return}
  }
  try{store=await deviceStore()}catch(e){say('Dieser Browser erlaubt der App keinen Speicher. Im privaten Modus geht das oft nicht. Öffne sie in einem normalen Fenster.');return}
  ready=true;say(IN_CLAUDE?'Deine Daten bleiben gerade nur in diesem Browser. Melde dich bei Claude an, damit sie in deinem Konto gespeichert werden.':'');
  if(!IN_CLAUDE){
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
    const key=await store.meta('apikey').catch(()=>null);if(key)ai=keyAi(key);aiState();backupInfo();
    const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone;$('install').hidden=!!app;
  }
  first();
}
function first(){if(!profile&&!restored)showTab('plan');else render()}
const canSave=()=>{if(store&&ready)return true;toast('Deine Daten laden noch. Versuch es gleich noch einmal.');return false};
async function guard(fn,okText,undo){try{await fn();if(okText)toast(okText,undo);return true}catch(e){toast(e&&e.code==='quota_exceeded'?'Der Speicher ist voll.':IN_CLAUDE?'Nicht gespeichert. Prüfe deine Verbindung und versuch es noch einmal.':'Nicht gespeichert. Schließ die App ganz und öffne sie noch einmal.');return false}}
let toastT;
function toast(text,undo){const b=$('toast');b.hidden=false;b.firstElementChild.textContent=text;const u=b.lastElementChild;u.hidden=!undo;u.onclick=()=>{b.hidden=true;undo()};clearTimeout(toastT);toastT=setTimeout(()=>b.hidden=true,undo?7000:4000)}

/* ---------- Rechnen ---------- */
const sorted=()=>weights.slice().sort((a,b)=>a.date<b.date?-1:1);
// 7-Tage-Schnitt je Messung, mit mitlaufendem Fenster und bis zur nächsten Änderung gemerkt
function trend(){
  if(trendCache)return trendCache;const w=sorted(),n=w.map(x=>dn(x.date));let a=0,s=0;
  return trendCache=w.map((x,i)=>{s+=x.kg;while(n[i]-n[a]>=7)s-=w[a++].kg;return{date:x.date,kg:x.kg,avg:s/(i-a+1)}});
}
const curKg=()=>{const t=trend();return t.length?t[t.length-1].avg:profile?profile.kg:0};
function plan(p){
  if(!p)return null;
  const kg=curKg()||p.kg,bmr=10*kg+6.25*p.cm-5*p.age+(p.sex==='m'?5:-161),tdee=p.tdee||bmr*p.act,minor=p.age<18;
  const phase=minor&&p.phase==='cut'?'hold':p.phase,goalLow=p.goal&&p.goal/((p.cm/100)**2)<18.5,low=kg/((p.cm/100)**2)<18.5;
  let kcal=tdee;
  if(phase==='cut'&&!low)kcal=tdee-kg*p.rate/100*7700/7;
  if(phase==='bulk')kcal=tdee+250;
  const floor=Math.max(bmr,p.sex==='m'?1500:1200),limited=phase==='cut'&&!low&&kcal<floor;
  if(limited)kcal=Math.min(floor,tdee);
  kcal=Math.round(kcal/10)*10;
  const pr=Math.round(kg*p.prot),fa=Math.round(kg*p.fat);
  return{floor:Math.min(floor,kcal),kg,bmr,tdee,kcal,phase,minor,low,goalLow,limited,p:pr,f:fa,c:Math.max(0,Math.round((kcal-pr*4-fa*9)/4)),loss:Math.max(0,(tdee-kcal)*7/7700)};
}
// Trainingstage bekommen mehr Kohlenhydrate, Ruhetage geben sie ab: Die Wochensumme bleibt gleich.
const isTrain=d=>d in days?days[d]:(profile.train||[]).includes(wd(d));
function target(d,q){
  if(!q||!(profile.train||[]).length)return q;
  const mo=shift(d,-wd(d)),n=WD.filter((_,i)=>isTrain(shift(mo,i))).length,t=isTrain(d);
  if(!n||n===7)return{...q,train:t,delta:0};
  const room=Math.max(0,Math.min(q.kcal-q.floor,q.c*4)),up=Math.min((profile.extra||0)*4,room*(7-n)/n),x=t?up:-up*n/(7-n);
  return{...q,train:t,delta:x/4,kcal:q.kcal+x,c:q.c+x/4};
}
const sum=l=>{const t={k:0,p:0,c:0,f:0,b:0,z:0,s:0};for(const e of l)for(const k in t)t[k]+=(+e.per[k]||0)*e.g/100;return t};
const on=d=>byDay.get(d)||[];
// Echter Verbrauch: gegessene Kalorien minus Energie der Gewichtsänderung, aus den letzten 21 vollen Tagen
function realUse(){
  const T=dn(today()),w=weights.filter(x=>T-dn(x.date)<=21);
  const ds=[];for(let i=1;i<=21;i++){const l=on(shift(today(),-i));if(l.length)ds.push(sum(l).k)}
  if(w.length<6||ds.length<14)return{days:ds.length,w:w.length};
  const xs=w.map(x=>dn(x.date)),mx=xs.reduce((a,b)=>a+b)/xs.length,my=w.reduce((a,b)=>a+b.kg,0)/w.length;
  if(Math.max(...xs)-Math.min(...xs)<12)return{days:ds.length,w:w.length};
  const sl=w.reduce((a,x,i)=>a+(xs[i]-mx)*(x.kg-my),0)/xs.reduce((a,x)=>a+(x-mx)**2,0);
  return{ok:1,days:ds.length,w:w.length,kcal:Math.round((ds.reduce((a,b)=>a+b)/ds.length-sl*7700)/10)*10};
}

/* ---------- Anzeige ---------- */
function showTab(t){S.tab=t;for(const x of['tag','gewicht','form','plan'])$('v-'+x).hidden=x!==t;document.querySelectorAll('nav button').forEach(b=>b.dataset.tab===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));render()}
function render(){if(S.tab==='tag'){drawDay();drawRecipes()}else if(S.tab==='gewicht')drawWeight();else if(S.tab==='form')drawForm();else if(S.tab==='plan')drawPlan()}
const perOf=x=>{const t=sum(x.items);return Object.fromEntries(Object.keys(t).map(k=>[k,t[k]/x.total*100]))};
function drawRecipes(){
  $('recipes').innerHTML=recipes.length?recipes.slice().sort((a,b)=>b.at-a.at).map(x=>{const t=sum(x.items),n=x.portions;return`<div class="rec"><div class="row"><b class="grow">${esc(x.name)}</b><span class="muted">${x.left>0?'noch '+f1(x.left)+(x.left===1?' Portion':' Portionen'):'aufgegessen'}</span><button style="border:0" data-rdel="${esc(x.id)}" aria-label="${esc(x.name)} löschen">×</button></div><span class="muted">Pro Portion ${f0(x.total/n)} g: ${f0(t.k/n)} kcal · E ${f0(t.p/n)} · K ${f0(t.c/n)} · F ${f0(t.f/n)} g</span><div class="row"><button class="grow" data-eat="${esc(x.id)}">Portion essen</button><button data-cook="${esc(x.id)}">Neu gekocht</button></div></div>`}).join(''):'<p class="muted">Trag oben alle Zutaten ein und tippe beim Prüfen auf „Als Rezept speichern“. Danach buchst du jede Portion mit einem Tippen ab.</p>';
}
let foodNames='';
function drawDay(){
  const d=day(),l=on(d).slice().sort((a,b)=>a.at-b.at),t=sum(l),base=plan(profile),q=target(d,base);
  $('train').hidden=!(q&&'train'in q);if(q&&'train'in q)$('train').textContent=(q.train?'Trainingstag':'Ruhetag')+(Math.abs(q.delta)>=1?': '+f0(Math.abs(q.delta))+' g Kohlenhydrate '+(q.train?'mehr':'weniger'):'')+' · ändern';
  $('day-name').textContent=d===today()?'Heute':d===shift(today(),-1)?'Gestern':WD[wd(d)]+', '+de(d);
  $('next').disabled=d>=today();$('prev').disabled=IN_CLAUDE&&d<=shift(today(),-89);
  const R=118,U=2*Math.PI*R,part=q?clamp(t.k/q.kcal,0,1):0,rest=q?q.kcal-t.k:0;
  $('plate').setAttribute('aria-label',q?f0(t.k)+' von '+f0(q.kcal)+' Kilokalorien gegessen':f0(t.k)+' Kilokalorien gegessen');
  $('plate').innerHTML=`<circle cx="150" cy="150" r="146" fill="#8f161b"/><circle cx="150" cy="150" r="142" fill="#c9252b"/><circle cx="150" cy="150" r="${R}" fill="none" stroke="#8f161b" stroke-width="20"/>${part?`<circle cx="150" cy="150" r="${R}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="${U*part} ${U}" transform="rotate(-90 150 150)"/>`:''}<circle cx="150" cy="150" r="98" fill="var(--surface)"/>
  <text x="150" y="111" font-size="20" fill="var(--muted)">${q?(rest>=0?'noch übrig':'über dem Ziel'):'gegessen'}</text><text x="150" y="167" font-size="60" fill="var(--fg)">${f0(q?Math.abs(rest):t.k)}</text><text x="150" y="193" font-size="20" fill="var(--fg)">kcal</text>${q?`<text x="150" y="222" font-size="17" fill="var(--muted)">${f0(t.k)} von ${f0(q.kcal)}</text>`:''}`;
  $('macros').innerHTML=[['Eiweiß','p','--blue'],['Kohlenhydrate','c','--yellow'],['Fett','f','--green']].map(([n,k,c])=>`<div><span><span>${n}</span><span>${f0(t[k])}${q?' / '+f0(q[k]):''} g</span></span><span class="track"><i style="width:${q&&q[k]?clamp(t[k]/q[k]*100,0,100):0}%;background:var(${c})"></i></span></div>`).join('');
  $('minor').textContent='Ballaststoffe '+f0(t.b)+' g · Zucker '+f0(t.z)+' g · Salz '+f1(t.s)+' g';
  const meals=[...new Set(l.map(e=>e.meal))];
  $('list').innerHTML=l.length?meals.map(m=>{const x=l.filter(e=>e.meal===m);return`<h3 class="meal"><span>${esc(m)}</span><span>${f0(sum(x).k)} kcal</span></h3>`+x.map(e=>`<div class="entry"><button data-edit="${esc(e.id)}" aria-label="${esc(e.name)} bearbeiten"><b>${esc(e.name)}</b><br><span class="muted">${f1(+e.g)} g · ${f0(sum([e]).p)} g Eiweiß</span></button><span class="kc">${f0(sum([e]).k)}</span><button class="x" data-del="${esc(e.id)}" aria-label="${esc(e.name)} löschen">×</button></div>`).join('')}).join(''):'<p class="muted">Noch nichts eingetragen. Mach ein Foto oder trag es von Hand ein.</p>';
  const mo=shift(d,-wd(d)),ds=WD.map((_,i)=>shift(mo,i)),ks=ds.map(x=>sum(on(x)).k),tot=ks.reduce((a,b)=>a+b,0),goals=ds.map(x=>q?target(x,base).kcal:Math.max(2000,...ks)),top=Math.max(...goals)/.8,wg=base?base.kcal*7:0;
  $('week-title').textContent=ds.includes(today())?'Diese Woche':'Woche ab '+de(mo);
  $('week').innerHTML=ds.map((x,i)=>`<button data-day="${x}" ${x===d?'aria-current="date"':''} ${x>today()?'disabled':''} aria-label="${WD[i]}: ${f0(ks[i])} kcal"><span style="background-size:100% ${goals[i]/top*100}%"><i style="height:${clamp(ks[i]/top*100,0,100)}%"></i></span>${WD[i]}<br>${ks[i]?f0(ks[i]):'–'}</button>`).join('');
  $('week-text').textContent=q?f0(tot)+' von '+f0(wg)+' kcal gegessen, '+(wg>=tot?'noch '+f0(wg-tot)+' übrig.':f0(tot-wg)+' über dem Wochenziel.')+' Die graue Fläche zeigt dein Tagesziel.':'Leg unter „Plan“ dein Ziel fest.';
  const seen=new Map();for(const e of food.slice().sort((a,b)=>b.at-a.at))if(!seen.has(e.name))seen.set(e.name,e);
  const own=[...seen.values()];$('recent-box').hidden=!own.length;
  $('recent').innerHTML=own.slice(0,12).map(e=>`<button data-again="${esc(e.id)}">${esc(e.name)}, ${f1(+e.g)} g</button>`).join('');
  const names=[...new Set(own.map(e=>e.name).concat(products.map(x=>x.name)).concat(FOODS.map(x=>x.name)))].map(n=>`<option value="${esc(n)}">`).join('');if(names!==foodNames)$('foods').innerHTML=foodNames=names;
}
function drawWeight(){
  const t=trend(),q=t[t.length-1],back=t.filter(x=>q&&dn(q.date)-dn(x.date)>=7).pop(),diff=back?(q.avg-back.avg)/(dn(q.date)-dn(back.date))*7:null;
  $('w-stats').innerHTML=[['Zuletzt',q?fk(q.kg)+' kg':'–'],['7-Tage-Schnitt',q?fk(q.avg)+' kg':'–'],['Pro Woche',diff===null?'–':(diff>0?'+':diff<0?'−':'')+f1(Math.abs(Math.round(diff*10)/10))+' kg']].map(a=>`<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('');
  const two=t.filter(x=>q&&dn(q.date)-dn(x.date)>=14).pop(),fast=two&&(two.avg-q.avg)/two.avg/(dn(q.date)-dn(two.date))*700>1.1;
  $('fast').hidden=!fast;$('fast').textContent='Du verlierst seit zwei Wochen mehr als 1 % pro Woche. Dabei geht leicht Muskelmasse verloren. Iss etwas mehr oder wähle ein langsameres Tempo.';
  $('w-list').innerHTML=weights.length?sorted().reverse().slice(0,moreW?1e4:60).map(x=>`<div class="wl"><span>${WD[wd(x.date)]}, ${de(x.date)}${x.src==='health'?' <span class="muted">Health</span>':''}</span><b>${fk(x.kg)} kg</b><button data-wdel="${esc(x.date)}" aria-label="Messung vom ${de(x.date)} löschen">×</button></div>`).join(''):'<p class="muted">Noch keine Messung.</p>';
  $('w-more').hidden=moreW||weights.length<=60;
  drawChart();
}
let lastW=0,moreW=false;
// lines: [{pts:[{date,v}],color,dots}]; goal: {v,text}
function chart(box,lines,o){
  const W=box.clientWidth;if(!W)return;
  const all=lines.flatMap(l=>l.pts),v=all.map(p=>p.v).concat(o.goal?[o.goal.v]:[]),H=250,L=42;
  let lo=Math.floor(Math.min(...v)-.5),hi=Math.ceil(Math.max(...v)+.5);const step=Math.max(1,Math.ceil((hi-lo)/5));if(o.pct)lo=Math.floor(lo/step)*step;hi=lo+Math.ceil((hi-lo)/step)*step;
  const ds=all.map(p=>p.date).sort(),d0=ds[0],d1=ds[ds.length-1],a=dn(d0),b=dn(d1),X=x=>a===b?W/2:L+8+(dn(x)-a)/(b-a)*(W-L-24),Y=k=>12+(hi-k)/(hi-lo)*(H-44);
  let s=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${o.aria}">`;
  for(let k=lo;k<=hi;k+=step)s+=`<line x1="${L}" x2="${W}" y1="${Y(k)}" y2="${Y(k)}" stroke="var(--line)"/><text x="${L-6}" y="${Y(k)+4}" text-anchor="end">${o.pct&&k>0?'+':''}${String(k).replace('-','−')}${o.pct?'%':''}</text>`;
  if(o.goal)s+=`<line x1="${L}" x2="${W}" y1="${Y(o.goal.v)}" y2="${Y(o.goal.v)}" stroke="var(--green)" stroke-width="2" stroke-dasharray="6 5"/><text x="${W-4}" y="${Y(o.goal.v)-6}" text-anchor="end">${o.goal.text}</text>`;
  for(const l of lines){if(l.dots||l.pts.length===1)s+=l.pts.map(p=>`<circle cx="${X(p.date)}" cy="${Y(p.v)}" r="${l.line===false?3:4}" fill="var(${l.color})" opacity="${l.line===false?.55:1}"/>`).join('');if(l.line!==false)s+=`<polyline fill="none" stroke="var(${l.color})" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" points="${l.pts.map(p=>X(p.date)+','+Y(p.v)).join(' ')}"/>`}
  s+=a===b?`<text x="${W/2}" y="${H-6}" text-anchor="middle">${de(d0)}</text>`:`<text x="${L}" y="${H-6}">${de(d0)}</text><text x="${W}" y="${H-6}" text-anchor="end">${de(d1)}</text>`;
  box.innerHTML=s+'</svg>';
}
function drawChart(){
  const box=$('chart');if(!box.clientWidth)return;lastW=box.clientWidth;
  const t=trend().slice(-180),g=profile&&profile.goal;if(!t.length){box.innerHTML='<p class="muted">Nach der ersten Messung erscheint hier deine Kurve.</p>';return}
  chart(box,[{pts:t.map(x=>({date:x.date,v:x.kg})),color:'--muted',dots:1,line:false},{pts:t.map(x=>({date:x.date,v:x.avg})),color:'--red'}],{aria:'Gewichtsverlauf in Kilogramm',goal:g?{v:g,text:'Ziel '+f1(g)+' kg'}:null});
}

/* ---------- Form-Check und Kraft ---------- */
const byDate=()=>checks.slice().sort((a,b)=>a.date<b.date?-1:1);
function drawForm(){
  const c=byDate(),last=c[c.length-1],due=last&&shift(last.date,14);
  $('f-due').textContent=!last?'Mach alle zwei Wochen Fotos und miss deinen Bauch. So siehst du Fortschritt, den die Waage nicht zeigt.':due<=today()?'Dein letzter Form-Check war am '+de(last.date)+'. Zeit für den nächsten.':'Nächster Form-Check: '+de(due);
  $('f-list').innerHTML=c.length?c.slice().reverse().map(x=>`<div class="wl"><span>${de(x.date)} <span class="muted">${x.poses.length?x.poses.length+(x.poses.length===1?' Foto':' Fotos'):'ohne Foto'}</span></span><b>${x.waist?f1(x.waist)+' cm':'–'}</b><button data-fdel="${esc(x.date)}" aria-label="Form-Check vom ${de(x.date)} löschen">×</button></div>`).join(''):'<p class="muted">Noch kein Form-Check.</p>';
  const w=c.filter(x=>x.waist);if(w.length)chart($('waist'),[{pts:w.map(x=>({date:x.date,v:x.waist})),color:'--red',dots:1}],{aria:'Bauchumfang in Zentimetern'});else $('waist').innerHTML='<p class="muted">Nach der ersten Messung erscheint hier deine Kurve.</p>';
  drawCompare();drawPower();
}
function drawCompare(){
  const c=byDate().filter(x=>x.poses.includes(pose)),any=checks.some(x=>x.poses.length);$('cmp').hidden=!any;if(!any)return;
  document.querySelectorAll('#pose button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===pose));
  const pick=(id,def)=>{const e=$(id),old=e.value,o=c.map(x=>`<option value="${x.date}">${de(x.date)}</option>`).join('');if(e.dataset.o!==o){e.innerHTML=o;e.dataset.o=o;e.value=c.some(x=>x.date===old)&&e.dataset.u?old:def||''}return e.value};
  const a=pick('c-a',c.length?c[0].date:''),b=pick('c-b',c.length?c[c.length-1].date:'');
  showPic('pic-a',a);showPic('pic-b',b);
  const k=d=>{const t=trend().filter(x=>Math.abs(dn(x.date)-dn(d))<=4).sort((x,y)=>Math.abs(dn(x.date)-dn(d))-Math.abs(dn(y.date)-dn(d)))[0];return t&&t.avg},A=c.find(x=>x.date===a),B=c.find(x=>x.date===b),sg=(n,u)=>(n>0?'+':n<0?'−':'±')+f1(Math.abs(Math.round(n*10)/10))+' '+u,o=[];
  if(A&&B&&a!==b){if(k(a)&&k(b))o.push('Gewicht '+sg(k(b)-k(a),'kg'));if(A.waist&&B.waist)o.push('Bauch '+sg(B.waist-A.waist,'cm'))}
  $('c-text').textContent=o.join(', ')||(c.length<2?'Ab dem zweiten Form-Check siehst du hier den Unterschied.':'');
}
async function showPic(id,date){
  const box=$(id),key=date?date+'-'+pose:'';if(box.dataset.k===key)return;box.dataset.k=key;
  if(!key){box.textContent='Kein Foto';return}
  box.textContent='Lädt …';
  try{if(!pics.has(key))pics.set(key,await store.getImg(key));if(box.dataset.k!==key)return;const u=pics.get(key);if(!isJpeg(u))throw 0;const i=new Image;i.src=u;i.alt='Form-Check '+pose+' vom '+de(date);box.replaceChildren(i)}
  catch(e){pics.delete(key);if(box.dataset.k===key){box.textContent='Foto nicht geladen';box.dataset.k='?'}}
}
// Kraftwert wie im Hantelbuch: geschätztes Maximalgewicht nach Epley
function drawPower(){
  const ex=power&&power.ex||{},names=Object.keys(ex).sort((a,b)=>ex[b].length-ex[a].length);$('k-box').hidden=!names.length;
  if(!names.length){$('k-text').textContent='Lade deine Hantelbuch-Sicherung. Dann siehst du, ob du beim Abnehmen deine Kraft hältst.';return}
  const sel=$('k-ex'),old=sel.value,o=names.map(n=>`<option>${esc(n)}</option>`).join('');if(sel.dataset.o!==o){sel.innerHTML=o;sel.dataset.o=o;if(names.includes(old))sel.value=old}
  const p=ex[sel.value]||ex[names[0]],w=trend();let from=p[0].d;if(w.length&&w[0].date>from&&p.some(x=>x.d>=w[0].date))from=w[0].date;
  const pp=p.filter(x=>x.d>=from),ww=w.filter(x=>x.date>=from),rel=(l,g)=>l.map(x=>({date:x.date||x.d,v:(g(x)/g(l[0])-1)*100})),lines=[];
  if(ww.length)lines.push({pts:rel(ww,x=>x.avg),color:'--red'});lines.push({pts:rel(pp,x=>x.v),color:'--blue',dots:1});
  chart($('power'),lines,{aria:'Kraftwert und Gewicht, Veränderung in Prozent',pct:1});
  // Vergleich über alle Übungen: Bestwert der letzten 3 Wochen gegen die 3 Wochen davor
  const end=dn(Object.values(ex).flat().map(x=>x.d).sort().pop()),ch=[];
  for(const n of names){const m=(a,b)=>Math.max(...ex[n].filter(x=>end-dn(x.d)>=a&&end-dn(x.d)<b).map(x=>x.v)),x=m(0,21),y=m(21,42);if(x>0&&y>0)ch.push((x/y-1)*100)}
  const avg=ch.length?ch.reduce((a,b)=>a+b)/ch.length:null,old2=dn(today())-end>21;
  $('k-text').className=avg!==null&&avg<=-5?'warn':'';
  $('k-text').textContent=(avg===null?'Für ein Urteil brauchst du Einträge aus mindestens drei bis sechs Wochen.':avg<=-5?'Deine Kraft ist in drei Wochen im Schnitt um '+f1(-Math.round(avg*10)/10)+' % gefallen. Das kann Muskelverlust sein, aber auch Müdigkeit, wenig Schlaf oder Pause. Prüfe Tempo und Eiweiß.':avg<-2?'Deine Kraft ist leicht gesunken, um '+f1(-Math.round(avg*10)/10)+' % in drei Wochen. Behalte sie im Blick.':'Deine Kraft hält sich: '+(avg>=0?'+':'−')+f1(Math.abs(Math.round(avg*10)/10))+' % in drei Wochen. Das spricht dafür, dass deine Muskeln bleiben.')+(old2?' Die Daten sind älter als drei Wochen, lade eine neue Sicherung.':'');
}
// Im Formular steht das letzte gemessene Gewicht, nicht das vom ersten Tag
let formKg=null;const lastKg=()=>{const t=trend();return t.length?t[t.length-1].kg:profile.kg};
function drawPlan(){
  $('welcome').hidden=!ready||!!profile;const q=plan(profile);$('result').hidden=!q;$('adapt').hidden=!q;
  if(!q)return;const p=profile;
  if(!formTouched)for(const[k,v]of Object.entries({sex:p.sex,age:p.age,cm:p.cm,kg:f1(formKg=lastKg()),act:p.act,date:p.date||'',goal:p.goal?f1(p.goal):'',phase:p.phase,rate:p.rate,prot:f1(p.prot),fat:f1(p.fat),extra:p.extra??50}))$('p-'+k).value=v;
  if(!formTouched)WD.forEach((_,i)=>$('t-'+i).checked=(p.train||[]).includes(i));
  $('rate-l').hidden=$('p-phase').value!=='cut';
  const left=p.date?dn(p.date)-dn(today()):null;
  $('r-title').textContent=left===null?'Dein Plan':left>0?'Noch '+(left>=14?Math.floor(left/7)+' Wochen':left+(left===1?' Tag':' Tage'))+' bis zum Wettkampf':left===0?'Heute ist Wettkampf':'Der Wettkampf ist vorbei';
  $('r-big').innerHTML=[['Pro Tag',f0(q.kcal)+' kcal'],['Pro Woche',f0(q.kcal*7)+' kcal'],['Eiweiß',f0(q.p)+' g']].map(a=>`<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('');
  let x='Dein Verbrauch liegt bei etwa '+f0(q.tdee)+' kcal am Tag'+(p.tdee?' (aus deinen eigenen Daten)':' (geschätzt)')+'. ';
  if(q.phase==='cut'&&q.loss)x+='Mit diesem Ziel nimmst du rund '+f1(Math.round(q.loss*10)/10)+' kg pro Woche ab. ';
  const need=p.goal?q.kg-p.goal:0;
  if(p.goal&&need<=0.2&&q.phase==='cut'&&!q.goalLow)x+='Du hast dein Zielgewicht erreicht. Stell die Phase auf „Gewicht halten“, damit du nicht weiter abnimmst. ';
  if(need>0.2&&!q.minor&&!q.goalLow){
    const r=q.phase==='cut'&&q.loss?q.loss:q.kg*p.rate/100,wk=Math.ceil(need/r);
    x+='Für '+f1(Math.round(need*10)/10)+' kg bis zum Zielgewicht brauchst du etwa '+wk+' Wochen Diät. ';
    if(left>0){const st=dn(p.date)-wk*7-14;x+=st>dn(today())?'Es reicht, die Diät um den '+de(shift(today(),st-dn(today())))+' zu starten. Darin sind zwei Wochen Reserve. Bis dahin kannst du halten oder aufbauen.':wk*7>left?'Das wird bis zum Wettkampf zu knapp. Wähle lieber ein höheres Zielgewicht oder einen späteren Termin, statt schneller abzunehmen.':'Du liegst im Zeitplan, wenn du jetzt in der Diät bist.'}
  }
  $('r-text').textContent=x;
  const w=[];if(q.minor)w.push('Unter 18 berechnet die App keine Diät, sondern nur, was du zum Halten brauchst. Besprich eine Wettkampfvorbereitung mit Arzt und Trainer.');
  if(q.low)w.push('Dein Gewicht liegt schon im Untergewicht. Die App berechnet deshalb kein Kaloriendefizit.');
  if(q.goalLow)w.push('Dein Zielgewicht läge im Untergewicht. Wähle ein höheres Ziel und sprich mit einem Arzt oder Coach.');
  if(q.limited)w.push('Das gewählte Tempo hätte zu wenig Kalorien ergeben. Die App bleibt bei der Untergrenze, etwa deinem Grundumsatz. Du nimmst dadurch etwas langsamer ab.');
  $('r-warn').hidden=!w.length;$('r-warn').textContent=w.join(' ');
  const u=realUse();
  $('a-text').textContent=u.ok?'Aus den letzten drei Wochen ergibt sich ein Verbrauch von etwa '+f0(u.kcal)+' kcal am Tag. '+(u.kcal>q.bmr*1.05&&u.kcal<q.bmr*2.6?'Das ist genauer als die Schätzung, wenn du alles eingetragen hast.':'Das passt nicht zu deinem Körper. Wahrscheinlich fehlen Einträge.'):'Nach etwa zwei bis drei Wochen berechnet die App aus deinem Essen und deinem Gewicht, was du wirklich verbrauchst. Bisher: '+Math.min(14,u.days)+' von 14 Tagen mit Essen, '+Math.min(6,u.w)+' von 6 Messungen.';
  $('a-use').hidden=!(u.ok&&u.kcal>q.bmr*1.05&&u.kcal<q.bmr*2.6&&(!p.tdee||Math.abs(u.kcal-p.tdee)>=50));$('a-use').onclick=()=>{if(canSave())guard(()=>store.setP({...profile,tdee:u.kcal}),'Ziel angepasst.')};
  $('a-reset').hidden=!p.tdee;
}

/* ---------- Entwurf: erst prüfen, dann speichern ---------- */
const mealNow=()=>{const h=new Date().getHours();return h<11?'Frühstück':h<15?'Mittagessen':h<18?'Snack':'Abendessen'};
const clean=(x)=>{const per={};for(const[k,,m]of KEYS)per[k]=Math.round(clamp(num(x.per&&x.per[k])||0,0,m)*10)/10;return{name:String(x.name||'Essen').slice(0,80),g:clamp(num(x.g)||0,0,5000),per}};
// Passen Kalorien und Nährstoffe zusammen? Alkohol und Zuckeraustauschstoffe dürfen abweichen.
const odd=x=>{const k=x.p*4+x.c*4+x.f*9+x.b*2;return x.k>=0&&Math.abs(k-x.k)>Math.max(60,x.k*.35)};
const keep=x=>({...clean(x),...(x.rid?{rid:x.rid}:{}),...(x.ean?{ean:x.ean}:{})});
async function take(id,g){const x=recipes.find(q=>q.id===id);if(x&&g)await guard(()=>store.setR({...x,left:Math.round(clamp(x.left-g/(x.total/x.portions),0,999)*100)/100}))}
function addDraft(items,note){if(S.editing){S.editing=null;S.draft=[]}if(!S.draft.length)$('meal').value=mealNow();S.draft.push(...items);S.note=note||'';drawDraft();$('draft').scrollIntoView({block:'start'})}
function drawDraft(){
  $('draft').hidden=!S.draft.length;$('draft-title').textContent=S.editing?'Eintrag ändern':'Prüfen und speichern';$('draft-note').textContent=S.note;$('draft-note').hidden=!S.note;
  $('items').innerHTML=S.draft.map((e,i)=>`<div class="item" data-i="${i}"><div class="top"><input id="d-n-${i}" data-k="name" aria-label="Lebensmittel" value="${esc(e.name)}"><input id="d-g-${i}" data-k="g" inputmode="decimal" aria-label="Gramm" value="${esc(f1(e.g).replace(/\./g,''))}"><button data-rm="${i}" aria-label="Entfernen">×</button></div><span class="muted" data-s></span><details ${e.open?'open':''}><summary>Nährwerte pro 100 g</summary><div>${KEYS.map(([k,n])=>`<label>${n}<input id="d-${k}-${i}" data-k="${k}" inputmode="decimal" value="${esc(f1(e.per[k]).replace(/\./g,''))}"></label>`).join('')}</div></details></div>`).join('');
  sums();
}
function sums(){document.querySelectorAll('#items .item').forEach((el,i)=>{const t=sum([S.draft[i]]);el.querySelector('[data-s]').textContent=f1(S.draft[i].g)+' g: '+f0(t.k)+' kcal · E '+f0(t.p)+' · K '+f0(t.c)+' · F '+f0(t.f)+' g'+(S.draft[i].per.k&&odd(S.draft[i].per)?'. Kalorien und Nährstoffe passen nicht gut zusammen, prüfe die Werte.':'')});const t=sum(S.draft);$('draft-sum').textContent='Zusammen '+f0(t.k)+' kcal, '+f0(t.p)+' g Eiweiß'}
$('items').addEventListener('toggle',e=>{const el=e.target.closest('.item');if(el&&S.draft[+el.dataset.i])S.draft[+el.dataset.i].open=e.target.open},true);
$('items').addEventListener('input',e=>{const el=e.target.closest('.item'),k=e.target.dataset.k;if(!el||!k)return;const d=S.draft[+el.dataset.i];if(k==='name')d.name=e.target.value.slice(0,80);else{const m=k==='g'?5000:KEYS.find(x=>x[0]===k)[2],v=clamp(num(e.target.value)||0,0,m);if(k==='g')d.g=v;else d.per[k]=v}sums()});
$('items').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(b){S.draft.splice(+b.dataset.rm,1);if(!S.draft.length)S.editing=null;drawDraft()}});
$('draft-cancel').onclick=()=>{S.draft=[];S.editing=null;drawDraft()};
$('draft-save').onclick=async()=>{
  if(!canSave())return;
  if(S.draft.some(d=>!(d.g>0)||!d.name.trim())){toast('Gib bei jedem Lebensmittel Namen und Gramm an.');return}
  if(S.draft.some(d=>d.todo&&!d.per.k)){toast('Trag noch die Kalorien pro 100 g ein.');return}
  const old=S.editing&&food.find(x=>x.id===S.editing),btn=$('draft-save');btn.disabled=true;
  const n=S.draft.length;let ok=true;
  while(S.draft.length&&ok){const d=S.draft[0],e={...clean(d),...(d.rid?{rid:d.rid}:{}),...(d.ean?{ean:d.ean}:{}),id:old?old.id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),date:old?old.date:day(),meal:$('meal').value,at:old?old.at:Date.now()};ok=await guard(()=>store.setFood(e));if(ok){S.draft.shift();if(e.ean)await guard(()=>store.setProd({ean:e.ean,name:e.name,per:e.per,g:e.g}));if(e.rid)await take(e.rid,e.g-(old?old.g:0))}}
  btn.disabled=false;if(ok){S.editing=null;toast(n>1?n+' Einträge gespeichert.':'Gespeichert.')}drawDraft();
};

/* ---------- Von Hand ---------- */
$('manual').onsubmit=async e=>{
  e.preventDefault();const name=$('m-name').value.trim(),g=num($('m-g').value);
  if(!name||!(g>0)){toast('Gib an, was und wie viel Gramm du gegessen hast.');return}
  const low=name.toLowerCase(),hit=food.slice().sort((a,b)=>b.at-a.at).find(x=>x.name.toLowerCase()===low)||products.find(x=>x.name.toLowerCase()===low)||FOODS.find(x=>x.name.toLowerCase()===low);
  const done=(it,note)=>{addDraft(it,note);$('manual').reset()};
  if(hit){done([clean({name:hit.name,g,per:hit.per})]);return}
  if(ai){const r=await ask('Schätze die Nährwerte für: '+JSON.stringify(name)+', '+g+' g. Gib genau ein Lebensmittel mit gramm='+g+' zurück.');
    if(r&&r.items.length){done(r.items.slice(0,1).map(x=>({...x,g})),'Nährwerte geschätzt. Steht eine Tabelle auf der Packung, übernimm die Werte von dort.');return}}
  done([{...clean({name,g}),open:true,todo:true}],'Das Lebensmittel ist noch nicht bekannt. Trag die Werte von der Packung ein, dann merkt sie sich die App.');
};

/* ---------- Foto ---------- */
let saver=null;
function aiState(){$('photo-label').hidden=$('label-photo').hidden=!ai;$('photo-off').hidden=!!ai;$('ean-label').hidden=IN_CLAUDE&&!ai;$('k-state').textContent=ai?'Die Foto-Analyse ist eingerichtet.':'Noch kein Schlüssel gespeichert.';$('key-del').hidden=!ai}
function drawPhotos(){$('thumbs').querySelectorAll('img').forEach(i=>URL.revokeObjectURL(i.src));$('thumbs').replaceChildren(...photos.map(p=>{const i=new Image;i.src=URL.createObjectURL(p);i.alt='Dein Foto';return i}));$('photo-box').hidden=!photos.length}
$('photo-file').onchange=e=>{photos=[...photos,...e.target.files].slice(0,4);e.target.value='';drawPhotos()};
$('photo-cancel').onclick=()=>{if(ctl)ctl.abort();photos=[];$('photo-note').value='';drawPhotos()};
const FORMAT=`Antworte nur mit einem JSON-Objekt in genau dieser Form:
{"items":[{"name":"Reis, gekocht","gramm":180,"pro100":{"k":130,"p":2.7,"c":28,"f":0.3,"b":0.4,"z":0.1,"s":0}}],"hinweis":"kurzer Satz"}
pro100 sind Werte pro 100 g: k=kcal, p=Eiweiß, c=Kohlenhydrate ohne Ballaststoffe, f=Fett, b=Ballaststoffe, z=Zucker, s=Salz (alles in g). Namen auf Deutsch. Der Zustand (roh, gekocht) muss zu Gramm und Werten passen.`;
$('busy-stop').onclick=()=>{if(ctl)ctl.abort()};
// Bild verkleinern: spart Datenmenge und Kosten
async function resize(file,max,q){
  const u=URL.createObjectURL(file);try{const i=new Image;i.src=u;await i.decode();const f=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*f));c.height=Math.max(1,Math.round(i.height*f));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}finally{URL.revokeObjectURL(u)}
}
// Außerhalb von Claude: Anfrage mit dem eigenen API-Schlüssel, direkt vom Gerät an Anthropic
const MODEL='claude-sonnet-5-6';
function keyAi(key){return{web:false,json:async(text,{images,signal})=>{
  const content=[];
  for(const f of images||[]){let u;try{u=await resize(f,1500,.85)}catch(e){throw{code:'image_rejected'}}content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:u.split(',')[1]}})}
  content.push({type:'text',text});let r,d;
  try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:MODEL,max_tokens:8000,output_config:{effort:'low'},messages:[{role:'user',content}]})});d=await r.json().catch(()=>null)}
  catch(e){throw{code:signal.aborted?'cancelled':'offline'}}
  if(signal.aborted)throw{code:'cancelled'};
  if(!r.ok){const m=String(d&&d.error&&d.error.message||'');throw{code:/credit|billing/i.test(m)?'no_credit':r.status===401||r.status===403?'bad_key':r.status===429||r.status>=500?'busy':'other'}}
  const t=(d&&Array.isArray(d.content)?d.content:[]).filter(b=>b.type==='text').map(b=>b.text).join('');
  try{return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}catch(e){throw{code:'invalid_json'}}
}}}
$('key-form').onsubmit=async e=>{e.preventDefault();const k=$('key').value.trim();if(!/^sk-ant-[\w-]{20,}$/.test(k)){toast('Das sieht nicht nach einem Claude-API-Schlüssel aus. Er beginnt mit „sk-ant-“.');return}if(!canSave())return;if(await guard(()=>store.setMeta('apikey',k),'Schlüssel auf diesem Gerät gespeichert.')){$('key').value='';ai=keyAi(k);aiState()}};
$('key-del').onclick=async()=>{if(canSave()&&await guard(()=>store.setMeta('apikey',null),'Schlüssel gelöscht.')){ai=null;aiState()}};
$('to-key').onclick=()=>{showTab('plan');$('key-card').scrollIntoView({block:'start'})};
async function ask(text,images,opt={}){
  if(ctl){toast('Es läuft schon eine Auswertung.');return null}
  ctl=new AbortController();$('analyze').disabled=true;$('busy-stop').hidden=false;$('busy').hidden=false;$('busy-text').textContent=opt.busy||(images?'Dein Foto wird ausgewertet. Das dauert meist unter einer Minute.':'Nährwerte werden geschätzt …');
  try{
    const r=await ai.json(text+'\n\n'+(opt.raw?'':FORMAT),{signal:ctl.signal,images,web:opt.web});
    const items=(Array.isArray(r&&r.items)?r.items:[]).slice(0,20).map(x=>clean({name:x&&x.name,g:x&&x.gramm,per:x&&x.pro100}));
    if(opt.raw)return r;
    return{items,hint:typeof(r&&r.hinweis)==='string'?r.hinweis.slice(0,300):''};
  }catch(e){
    const c=e&&e.code,m={rate_limited:'Dein Claude-Limit ist gerade erreicht. Versuch es später noch einmal.',not_granted:'Ohne deine Erlaubnis kann Claude nichts auswerten. Lade die App neu, um sie zu geben.',image_rejected:'Dieses Foto lässt sich nicht lesen. Nimm bitte ein anderes.',session_expired:'Melde dich neu bei Claude an.',bad_key:'Der API-Schlüssel wurde abgelehnt. Prüfe ihn unter „Plan“.',no_credit:'Dein API-Guthaben ist aufgebraucht. Lade es in der Claude Console auf.',busy:'Claude ist gerade überlastet. Versuch es in einer Minute noch einmal.',offline:'Keine Verbindung. Die Auswertung braucht Internet.'};
    if(c!=='cancelled')toast(m[c]||'Die Auswertung hat nicht geklappt. Versuch es noch einmal.');
    return null;
  }finally{ctl=null;$('analyze').disabled=false;$('busy').hidden=true}
}
$('analyze').onclick=async()=>{
  if(!photos.length)return;const n=$('photo-note').value.trim();
  const r=await ask('Auf den Fotos ist eine Mahlzeit, die jemand in sein Ernährungstagebuch einträgt. Mehrere Fotos zeigen dieselbe Mahlzeit. Erkenne jede Zutat einzeln und schätze das Gewicht in Gramm anhand von Teller, Besteck und Verpackung. Denke an Öl, Butter und Soßen. Ist eine Nährwerttabelle oder eine Waage zu sehen, nimm diese Zahlen. Ist kein Essen zu sehen, gib eine leere Liste zurück. Nenne im Hinweis, was am unsichersten ist.'+(n?'\nAngabe der Person (hat Vorrang bei Mengen): '+JSON.stringify(n):''),photos);
  if(!r)return;
  if(!r.items.length){toast('Auf dem Foto wurde kein Essen erkannt. Versuch es näher und mit mehr Licht.');return}
  photos=[];$('photo-note').value='';drawPhotos();
  addDraft(r.items,'Das ist eine Schätzung. Am genauesten wird es, wenn du die Gramm wiegst und hier korrigierst. '+r.hint);
};

/* ---------- Barcode ---------- */
const validEan=c=>typeof c==='string'&&/^(\d{8}|\d{12,13})$/.test(c)&&[...c].reverse().reduce((a,x,i)=>a+x*(i%2?3:1),0)%10===0;
const ean13=c=>c.length===12?'0'+c:c;
let zx;const loadZx=()=>zx=zx||new Promise((ok,no)=>{const e=document.createElement('script');e.src=IN_CLAUDE?'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js':'lib/zxing.min.js';e.onload=()=>ok(window.ZXing);e.onerror=()=>{zx=null;no()};document.head.append(e)});
let reader=null;
async function getReader(){
  const Z=await loadZx();if(!reader){reader=new Z.MultiFormatReader;reader.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]],[Z.DecodeHintType.TRY_HARDER,true]]))}
  return c=>{try{const t=reader.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText();return validEan(t)?ean13(t):null}catch(e){return null}};
}
async function readEan(file){
  const url=URL.createObjectURL(file);
  try{const read=await getReader(),img=new Image;img.src=url;await img.decode();
    for(const[size,turn]of[[1000,0],[1600,0],[600,0],[1000,1]]){
      const f=Math.min(1,size/Math.max(img.width,img.height)),w=Math.round(img.width*f),h=Math.round(img.height*f),c=document.createElement('canvas');c.width=turn?h:w;c.height=turn?w:h;
      const x=c.getContext('2d');if(turn){x.translate(h,0);x.rotate(Math.PI/2)}x.drawImage(img,0,0,w,h);const t=read(c);if(t)return t;
    }
  }catch(e){}finally{URL.revokeObjectURL(url)}
  return null;
}
// Live-Kamera: nur auf der eigenen Webseite, in Claude ist sie auf dem Handy gesperrt
let stream=null;
function stopScan(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('cam').srcObject=null;if($('scan').open)$('scan').close()}
$('scan-go').onclick=async()=>{
  if(!canSave()||stream)return;let s;
  try{s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})}catch(e){toast('Die Kamera ist nicht verfügbar. Nimm stattdessen „Barcode vom Foto“.');return}
  stream=s;$('scan').showModal();const v=$('cam'),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});v.srcObject=s;
  let read,n=0;try{await v.play();read=await getReader()}catch(e){if(stream===s){stopScan();toast('Der Scanner konnte nicht starten.')}return}
  while(stream===s){
    if(v.videoWidth){const f=Math.min(1,1000/Math.max(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*f),h=Math.round(v.videoHeight*f),turn=n++%3===2;c.width=turn?h:w;c.height=turn?w:h;x.setTransform(1,0,0,1,0,0);if(turn){x.translate(h,0);x.rotate(Math.PI/2)}x.drawImage(v,0,0,w,h);const t=read(c);if(t){stopScan();foundEan(t);return}}
    await new Promise(r=>setTimeout(r,150));
  }
};
$('scan-stop').onclick=stopScan;$('scan').addEventListener('close',stopScan);
// Produktdaten von Open Food Facts, der freien Lebensmittel-Datenbank
async function openFoodFacts(code){
  const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,product_name_de,brands,nutriments');
  if(r.status===404)return null;if(!r.ok)throw 0;const d=await r.json(),p=d&&d.product,n=p&&p.nutriments;if(!n)return null;
  const v=k=>{const x=parseFloat(n[k+'_100g']);return Number.isFinite(x)?x:null},kj=v('energy-kj')??v('energy'),k=v('energy-kcal')??(kj===null?null:kj/4.184);
  if(k===null||v('proteins')===null||v('carbohydrates')===null||v('fat')===null)return null;
  const name=[String(p.brands||'').split(',')[0].trim(),String(p.product_name_de||p.product_name||'').trim()].filter(Boolean).join(' ')||'Produkt '+code;
  return clean({name,g:100,per:{k,p:v('proteins'),c:v('carbohydrates'),f:v('fat'),b:v('fiber'),z:v('sugars'),s:v('salt')}});
}
function needLabel(code){S.ean=code;$('label-box').hidden=!code;$('label-text').textContent='Zu Barcode '+code+' habe ich keine sicheren Werte gefunden. Fotografiere die Nährwerttabelle, dann kennt die App das Produkt ab jetzt.';if(code&&!ai)$('label-text').textContent='Zu Barcode '+code+' habe ich keine Werte gefunden. Trag sie einmal von der Packung ein, dann kennt die App das Produkt ab jetzt.'}
$('label-hand').onclick=()=>{const code=S.ean;needLabel(null);addDraft([{...clean({g:100}),name:'',ean:code,open:true,todo:true}],'Trag Namen und Werte von der Packung ein.')};
$('label-cancel').onclick=()=>needLabel(null);
$('ean-file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!canSave())return;if(ctl){toast('Es läuft schon eine Auswertung.');return}
  $('busy').hidden=false;$('busy-stop').hidden=true;$('busy-text').textContent='Barcode wird gelesen …';let code=await readEan(f);$('busy').hidden=true;
  if(!code&&ai){const r=await ask('Auf dem Foto ist ein Strichcode einer Lebensmittelpackung. Lies die Ziffern darunter ab. Antworte nur mit {"ean":"Ziffern ohne Leerzeichen"} oder {"ean":""}, wenn sie nicht lesbar sind.',[f],{raw:1,busy:'Die Ziffern unter dem Barcode werden gelesen …'});if(!r)return;code=String(r.ean||'').replace(/\D/g,'')}
  if(!validEan(code)){toast('Der Barcode war nicht lesbar. Halte ihn gerade und füll das Bild damit aus.');return}
  foundEan(ean13(code));
};
async function foundEan(code){
  const p=products.find(x=>x.ean===code);if(p){addDraft([{...clean(p),ean:code}],'Produkt erkannt. Pass nur noch die Gramm an.');return}
  if(!IN_CLAUDE){
    $('busy').hidden=false;$('busy-stop').hidden=true;$('busy-text').textContent='Produkt wird gesucht …';let x=null,err=false;
    try{x=await openFoodFacts(code)}catch(e){err=true}$('busy').hidden=true;
    if(x){addDraft([{...x,ean:code}],'Gefunden bei Open Food Facts. Die Werte tragen Freiwillige ein, vergleiche sie kurz mit der Packung. Dann trag deine Gramm ein.');return}
    if(err)toast('Die Produktsuche ist gerade nicht erreichbar.');
  }
  if(ai&&ai.web){const r=await ask('Suche im Internet das Lebensmittel mit dem Barcode (EAN) '+code+' und seine Nährwerte pro 100 g. Gib nur dann genau ein Lebensmittel zurück, wenn eine Quelle genau diesen Barcode oder eindeutig dieses Produkt nennt. Sonst gib eine leere Liste zurück und rate nicht. Name mit Marke, gramm=100. Nenne im Hinweis die Quelle.',null,{web:1,busy:'Produkt wird gesucht. Das kann eine Minute dauern.'});
    if(r&&r.items.length&&r.items[0].per.k>0){addDraft([{...r.items[0],g:100,ean:code}],'Im Internet gefunden. Vergleiche kurz mit der Packung und trag deine Gramm ein. '+r.hint);return}}
  needLabel(code);
}
$('label-file').onchange=async e=>{
  const f=e.target.files[0],code=S.ean;e.target.value='';if(!f||!code)return;
  const r=await ask('Das Foto zeigt die Nährwerttabelle einer Packung. Übernimm die Werte pro 100 g (oder 100 ml) genau so, wie sie dort stehen. Gib genau ein Lebensmittel mit gramm=100 zurück. Ist keine Tabelle lesbar, gib eine leere Liste zurück.',[f],{busy:'Nährwerttabelle wird gelesen …'});
  if(!r)return;if(!r.items.length){toast('Die Tabelle war nicht lesbar. Versuch es mit mehr Licht.');return}
  needLabel(null);addDraft([{...r.items[0],g:100,ean:code}],'Prüfe Namen und Werte und trag deine Gramm ein. Danach erkennt die App den Barcode sofort.');
};

/* ---------- Rezepte ---------- */
$('rec-save').onclick=async()=>{
  if(!canSave())return;const name=$('rec-name').value.trim(),n=num($('rec-n').value),raw=S.draft.reduce((a,d)=>a+d.g,0),total=num($('rec-g').value)||raw;
  if(S.editing){toast('Ein gespeicherter Eintrag kann nicht zum Rezept werden. Trag die Zutaten neu ein.');return}
  if(!name||!(n>=1&&n<=50)){toast('Gib dem Rezept einen Namen und die Zahl der Portionen.');return}
  if(!(total>0)||S.draft.some(d=>!(d.g>0))){toast('Gib bei jeder Zutat die Gramm an.');return}
  if(S.draft.some(d=>d.todo&&!d.per.k)){toast('Trag noch die Kalorien pro 100 g ein.');return}
  if(sum(S.draft).k/total*100>900){toast('Das gekochte Gewicht ist zu klein für diese Zutaten.');return}
  if(await guard(()=>store.setR({id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),name,items:S.draft.map(clean),portions:Math.round(n),left:Math.round(n),total,at:Date.now()}),'Rezept gespeichert. Tippe auf „Portion essen“, wenn du davon isst.')){S.draft=[];for(const i of['rec-name','rec-n','rec-g'])$(i).value='';$('rec-form').open=false;drawDraft();$('recipes').scrollIntoView({block:'center'})}
};
$('recipes').onclick=e=>{
  const b=e.target.closest('button');if(!b||!canSave())return;const x=recipes.find(q=>q.id===(b.dataset.eat||b.dataset.cook||b.dataset.rdel));if(!x)return;
  if(b.dataset.eat)addDraft([{...clean({name:x.name,g:Math.round(x.total/x.portions),per:perOf(x)}),rid:x.id}],'Eine Portion. Hast du mehr oder weniger gegessen, ändere die Gramm.');
  else if(b.dataset.cook)guard(()=>store.setR({...x,left:x.portions,at:Date.now()}),'Wieder '+x.portions+' Portionen da.');
  else guard(()=>store.delR(x.id),'Rezept gelöscht.',()=>guard(()=>store.setR({...x})));
};
$('train').onclick=()=>{if(canSave())guard(()=>store.setDay(day(),!isTrain(day())))};
$('wdays').insertAdjacentHTML('beforeend',WD.map((n,i)=>`<label><input type="checkbox" id="t-${i}">${n}</label>`).join(''));

/* ---------- Form-Check ---------- */
async function shrink(file){for(const[m,q]of[[1000,.8],[900,.7],[760,.62],[600,.55]]){const d=await resize(file,m,q);if(d.length<190000)return d}throw 0}
function drawShot(p){const l=$('s-'+p).parentElement,o=l.querySelector('img');if(o)o.remove();if(shots[p]){const i=new Image;i.src=shots[p];i.alt='Neues Foto '+p;l.append(i)}}
for(const p of POSES)$('s-'+p).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{shots[p]=await shrink(f)}catch(x){toast('Dieses Foto lässt sich nicht lesen. Nimm bitte ein anderes.');return}drawShot(p)};
$('f-form').onsubmit=async e=>{
  e.preventDefault();const date=$('f-date').value||today(),t=$('f-waist').value.trim(),w=t?num(t):null,neu=POSES.filter(p=>shots[p]);
  if(t&&!(w>=40&&w<=200)){toast('Gib einen Umfang zwischen 40 und 200 cm ein.');return}
  if(!neu.length&&!w){toast('Mach ein Foto oder gib deinen Bauchumfang ein.');return}
  if(date>today()){toast('Das Datum liegt in der Zukunft.');return}if(!canSave())return;
  $('f-save').disabled=true;const old=checks.find(x=>x.date===date),have=old?old.poses.slice():[];let ok=true;
  for(const p of neu){ok=await guard(()=>store.setImg({id:date+'-'+p,img:shots[p]}));if(!ok)break;pics.set(date+'-'+p,shots[p]);for(const b of['pic-a','pic-b'])if($(b).dataset.k===date+'-'+p)$(b).dataset.k='?';if(!have.includes(p))have.push(p)}
  if(ok)ok=await guard(()=>store.setForm({date,waist:w||old&&old.waist||null,poses:have}),'Form-Check gespeichert.');
  $('f-save').disabled=false;if(ok){$('f-form').reset();for(const p of POSES){delete shots[p];drawShot(p)}}
};
$('pose').onclick=e=>{const b=e.target.closest('button');if(b){pose=b.dataset.p;drawCompare()}};
for(const i of['c-a','c-b'])$(i).onchange=e=>{e.target.dataset.u=1;drawCompare()};
$('f-list').onclick=async e=>{
  const b=e.target.closest('[data-fdel]');if(!b||!canSave())return;
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Sicher?';b.style.fontSize='14px';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='×';b.style.fontSize=''}},4000);return}
  const x=checks.find(q=>q.date===b.dataset.fdel);if(!x)return;
  for(const p of x.poses){if(!await guard(()=>store.delImg(x.date+'-'+p)))return;pics.delete(x.date+'-'+p)}
  guard(()=>store.delForm(x.date),'Form-Check mit Fotos gelöscht.');
};

/* ---------- Kraft aus dem Hantelbuch ---------- */
$('k-ex').onchange=()=>drawPower();
async function loadPower(l){
  const best=new Map,min=shift(today(),-500);
  for(const x of l){
    if(!x||typeof x.exercise!=='string'||!isDate(x.date)||x.date<min||x.date>today())continue;
    const n=x.exercise.trim().slice(0,60),v=Math.max(0,...(Array.isArray(x.sets)?x.sets:[x]).map(q=>{const k=+(q&&q.kg),w=+(q&&q.reps);return k>0&&w>0?(w>1?k*(1+w/30):k):0}));
    if(!n||!(v>0&&v<3000))continue;if(!best.has(n))best.set(n,new Map);const m=best.get(n);m.set(x.date,Math.max(m.get(x.date)||0,Math.round(v*10)/10));
  }
  if(!best.size){$('k-msg').textContent='Darin waren keine Einträge mit Gewicht.';return}
  const ex=Object.fromEntries([...best].sort((a,b)=>b[1].size-a[1].size).slice(0,40).map(([n,m])=>[n,[...m].map(([d,v])=>({d,v})).sort((a,b)=>a.d<b.d?-1:1).slice(-150)])),c=Object.keys(ex).length;
  if(await guard(()=>store.setPow({ex,at:Date.now()})))$('k-msg').textContent=c+(c===1?' Übung':' Übungen')+' geladen.';
}
$('k-file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!canSave())return;let l;
  try{const d=JSON.parse(await f.text());if(d&&d.app==='futterbuch')throw 0;l=Array.isArray(d)?d:d.entries;if(!Array.isArray(l))throw 0}catch(x){$('k-msg').textContent='Diese Datei ist keine Hantelbuch-Sicherung.';return}
  loadPower(l);
};
// Auf GitHub liegen beide Apps auf derselben Adresse. Wo der Browser den Speicher teilt, geht es ohne Datei.
function gymBook(){if(IN_CLAUDE)return null;try{const id=localStorage.getItem('hantelbuch.active'),keys=Object.keys(localStorage).filter(k=>k.startsWith('hantelbuch.entries.')),k=keys.find(x=>id&&x==='hantelbuch.entries.'+id)||(keys.length===1?keys[0]:null),l=k&&JSON.parse(localStorage.getItem(k));return Array.isArray(l)&&l.length?l:null}catch(e){return null}}
$('k-direct').hidden=!gymBook();$('k-direct').onclick=()=>{const l=gymBook();if(l&&canSave())loadPower(l)};

/* ---------- Sicherung ---------- */
async function backupInfo(){const t=store.meta?await store.meta('backup').catch(()=>null):null;$('b-info').textContent=t?'Letzte Sicherung: '+de(isoOf(new Date(t)))+'.'+(Date.now()-t>30*864e5?' Mach wieder eine neue.':''):''}
$('b-save').onclick=async()=>{
  if(!canSave())return;$('b-save').disabled=true;$('b-msg').textContent='Sicherung wird erstellt …';
  try{
    const data={app:'futterbuch',version:1,exportedAt:new Date().toISOString(),...await store.dump(),profil:profile,kraft:power},name='futterbuch-'+today()+'.json',blob=new Blob([JSON.stringify(data)],{type:'application/json'});
    if(IN_CLAUDE)await saver.save({filename:name,data:blob});
    else{
      const file=new File([blob],name,{type:'application/json'});let sent=false;
      if(matchMedia('(pointer: coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]}))try{await navigator.share({files:[file]});sent=true}catch(e){if(e&&e.name==='AbortError')throw{code:'declined'}}
      if(!sent){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
      await store.setMeta('backup',Date.now());backupInfo();
    }
    $('b-msg').textContent='Sicherung erstellt: '+name;
  }catch(e){$('b-msg').textContent=e&&e.code==='declined'?'':'Die Sicherung hat nicht geklappt. Versuch es noch einmal.'}
  $('b-save').disabled=false;
};
$('b-file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!canSave())return;let d;
  try{d=JSON.parse(await f.text());if(!d||d.app!=='futterbuch')throw 0}catch(x){$('b-msg').textContent='Diese Datei ist keine Futterbuch-Sicherung.';return}
  $('b-msg').textContent='Sicherung wird geladen …';let n=0,bad=0;
  const ok=await guard(async()=>{
    for(const k in KINDS){const src=Array.isArray(d[k])?d[k]:[],l=[];for(const x of src){let y=null;try{y=x&&typeof x==='object'&&CHECK[k](x)}catch(err){}if(y)l.push(y);else bad++}if(l.length)await store.putMany(k,l);if(k!=='img')n+=l.length}
    const p=checkProfile(d.profil),w=checkPower(d.kraft);if(p){await store.setP(p);formTouched=false}if(w)await store.setPow(w);pics.clear();
  });
  $('b-msg').textContent=ok?n+(n===1?' Eintrag':' Einträge')+' geladen.'+(bad?' '+bad+' fehlerhafte übersprungen.':''):'Die Sicherung wurde nicht vollständig geladen. Versuch es noch einmal.';render();
};

/* ---------- Gewicht ---------- */
const MON={jan:1,feb:2,'mär':3,mrz:3,mar:3,apr:4,mai:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dez:12,dec:12};
function parseHealth(text){
  const out={},lines=text.split(/\n+/).filter(x=>x.trim()).length;let bad=0;
  for(const raw of text.split(/\n+/)){
    let l=raw.trim(),d=null,m;if(!l)continue;
    if(m=l.match(/(\d{4})-(\d{2})-(\d{2})/))d=[m[1],m[2],m[3]];
    else if(m=l.match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4}|\d{2})(?!\d)/))d=[m[3].length===2?'20'+m[3]:m[3],m[2],m[1]];
    else if((m=l.match(/(\d{1,2})\.?\s*([A-Za-zä]{3})[a-zä]*\.?\s*(\d{4})/))){const i=MON[m[2].toLowerCase()];if(i)d=[m[3],i,m[1]]}
    else if(m=l.match(/([A-Za-zä]{3})[a-zä]*\.?\s*(\d{1,2}),?\s*(\d{4})/)){const i=MON[m[1].toLowerCase()];if(i)d=[m[3],i,m[2]]}
    if(m&&d)l=l.replace(m[0],' ');
    const tm=l.match(/(\d{1,2}):(\d{2})(:\d{2})?/),mins=tm?+tm[1]*60+ +tm[2]:null;if(tm)l=l.replace(/T?\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?/,' ');
    // Genau eine Zahl darf übrig sein, sonst ist die Zeile nicht eindeutig
    const n=l.match(/\d+(?:[.,]\d+)?/g);let kg=n&&n.length===1?parseFloat(n[0].replace(',','.')):NaN;if(!d&&lines>1)kg=NaN;if(/\blbs?\b/i.test(l))kg*=.45359237;
    const date=d?d[0]+'-'+pad(+d[1])+'-'+pad(+d[2]):today(),real=!isNaN(Date.parse(date+'T00:00:00Z'))&&shift(date,0)===date;
    if(!(kg>=30&&kg<=300)||!real||date>today()){bad++;continue}
    // Mehrere Messungen am Tag: die früheste zählt, also morgens nüchtern
    if(!out[date]||(mins!==null&&mins<out[date].mins))out[date]={date,kg:Math.round(kg*100)/100,src:'health',mins};
  }
  return{list:Object.values(out).map(({mins,...x})=>x),bad};
}
$('h-go').onclick=async()=>{
  const t=$('h-text').value;if(!t.trim()){$('h-msg').textContent='Füge zuerst die kopierten Gewichte ein.';return}if(!canSave())return;
  const r=parseHealth(t),neu=r.list.filter(x=>{const o=weights.find(w=>w.date===x.date);return!o||o.kg!==x.kg});$('h-go').disabled=true;let ok=true;
  for(const w of neu){ok=await guard(()=>store.setW(w));if(!ok)break}
  $('h-go').disabled=false;if(!ok)return;
  $('h-msg').textContent=r.list.length?(neu.length?neu.length+(neu.length===1?' Tag':' Tage')+' übernommen.':'Alles war schon da.')+(r.bad?' '+r.bad+' Zeilen konnte ich nicht lesen.':''):'Darin war kein Gewicht zu finden. Jede Zeile braucht Datum und Gewicht, zum Beispiel 23.12.2026; 82,4';
  if(r.list.length&&!r.bad)$('h-text').value='';
};
$('w-more').onclick=()=>{moreW=true;drawWeight()};
$('clip').onclick=async()=>{try{const t=await navigator.clipboard.readText();if(!t.trim()){$('h-msg').textContent='Die Zwischenablage ist leer. Starte zuerst den Kurzbefehl.';return}$('h-text').value=t;$('h-go').click()}catch(e){$('h-msg').textContent='Tippe in das Feld und wähle „Einsetzen“.'}};
$('w-form').onsubmit=e=>{e.preventDefault();const kg=num($('w-kg').value),date=$('w-date').value||today();if(!(kg>=30&&kg<=300)){toast('Gib ein Gewicht zwischen 30 und 300 kg ein.');return}if(date>today()){toast('Das Datum liegt in der Zukunft.');return}if(!canSave())return;guard(()=>store.setW({date,kg,src:'hand'}),'Gewicht gespeichert.').then(ok=>{if(ok)$('w-form').reset()})};

/* ---------- Plan ---------- */
$('p-form').addEventListener('input',()=>{formTouched=true;$('rate-l').hidden=$('p-phase').value!=='cut'});
$('p-form').onsubmit=async e=>{
  e.preventDefault();const v=k=>num($('p-'+k).value);
  const p=checkProfile({sex:$('p-sex').value,age:v('age'),cm:v('cm'),kg:v('kg'),act:v('act'),date:$('p-date').value,goal:v('goal'),phase:$('p-phase').value,rate:v('rate'),prot:v('prot'),fat:v('fat'),tdee:profile&&profile.tdee,train:WD.map((_,i)=>i).filter(i=>$('t-'+i).checked),extra:v('extra')});
  if(!p){toast('Prüfe Alter, Größe (cm) und Gewicht (kg).');return}
  if(!canSave())return;
  const fresh=!profile||Math.abs(p.kg-(formKg??0))>.049;
  if(!await guard(()=>store.setP(p),'Plan gespeichert.'))return;
  if(fresh)await guard(()=>store.setW({date:today(),kg:p.kg,src:'hand'}));
  formTouched=false;render();$('result').scrollIntoView({block:'center'});
};
$('a-reset').onclick=()=>{if(canSave())guard(()=>store.setP({...profile,tdee:null}),'Es gilt wieder die Schätzung.')};

/* ---------- Klicks ---------- */
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b){showTab(b.dataset.tab);scrollTo(0,0)}};
const go=d=>{S.day=d>=today()?null:d;drawDay()};
$('prev').onclick=()=>go(shift(day(),-1));$('next').onclick=()=>go(shift(day(),1));
$('week').onclick=e=>{const b=e.target.closest('[data-day]');if(b)go(b.dataset.day)};
$('recent').onclick=e=>{const b=e.target.closest('[data-again]'),x=b&&food.find(f=>f.id===b.dataset.again);if(x)addDraft([keep(x)])};
$('list').onclick=e=>{
  const d=e.target.closest('[data-del]'),c=e.target.closest('[data-edit]');
  if(d&&canSave()){const x=food.find(f=>f.id===d.dataset.del);if(x&&S.editing===x.id){S.editing=null;S.draft=[];drawDraft()}if(x)guard(()=>store.delFood(x.id),'Gelöscht.',async()=>{if(await guard(()=>store.setFood({...x}))&&x.rid)take(x.rid,x.g)}).then(ok=>{if(ok&&x.rid)take(x.rid,-x.g)})}
  if(c){const x=food.find(f=>f.id===c.dataset.edit);if(x){S.editing=x.id;S.note='';S.draft=[keep(x)];$('meal').value=x.meal;drawDraft();$('draft').scrollIntoView({block:'start'})}}
};
$('w-list').onclick=e=>{const b=e.target.closest('[data-wdel]');if(b&&canSave()){const x=weights.find(w=>w.date===b.dataset.wdel);guard(()=>store.delW(x.date),'Gelöscht.',()=>guard(()=>store.setW({...x})))}};
const ro=new ResizeObserver(()=>{if($('chart').clientWidth&&$('chart').clientWidth!==lastW)drawChart()});ro.observe($('chart'));
let formW=0;const ro2=new ResizeObserver(()=>{const w=S.tab==='form'&&$('waist').clientWidth;if(w&&w!==formW){formW=w;drawForm()}});ro2.observe($('waist'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopScan();else render()});

addEventListener('pagehide',stopScan);
$('tip-x').onclick=()=>{$('install').hidden=true};
if(!IN_CLAUDE&&'serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)toast('Neue Version geladen. Sie gilt ab dem nächsten Öffnen.')});
}

const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({v:S,t:formTouched,f:Object.fromEntries(['photo-note','m-name','m-g','meal','w-kg','w-date','h-text','rec-name','rec-n','rec-g','f-waist','f-date'].concat(formTouched?[...document.querySelectorAll('#p-form input,#p-form select')].map(e=>e.id):[]).map(i=>[i,$(i).type==='checkbox'?$(i).checked:$(i).value]))}));
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data||{});
}
