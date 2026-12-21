/* Isaiah & Natalie Trivia: big-screen host + phone players.
   Phones and the big screen talk through a free public MQTT relay (no accounts).
   Open the page normally = big screen (host). Open with ?g=CODE = phone (player). */
{
const app=document.getElementById('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SH=[
 '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.4 5c2 0 3.6 1.1 4.6 2.6l1 1.4 1-1.4C14 6.1 15.6 5 17.6 5 21 5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21z"/></svg>',
 '<svg viewBox="0 0 24 24"><path d="M12 7a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM9 2h6l2 3-5 4-5-4z"/></svg>',
 '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/></svg>',
 '<svg viewBox="0 0 24 24"><path d="M12 2l9 10-9 10-9-10z"/></svg>'];
const COL=['var(--c0)','var(--c1)','var(--c2)','var(--c3)'];
const SHN=['Heart','Ring','Star','Diamond'];
const ALL=['en','de','cs'];
const LN={de:'Deutsch',en:'English',cs:'Čeština'};
const BG={de:'DE',en:'EN',cs:'CZ'};
const PTS=rank=>Math.max(10,100-3*rank); /* 1st right answer 100, then 97, 94 … */

/* free public relays, tried in order; ?bk=ws://… overrides (for testing) */
const PARAMS=new URLSearchParams(location.search);
const BROKERS=PARAMS.get('bk')?[PARAMS.get('bk')]:[
 'wss://broker.emqx.io:8084/mqtt',
 'wss://broker.hivemq.com:8884/mqtt',
 'wss://test.mosquitto.org:8081/mqtt'];
const IS_PLAYER=PARAMS.has('g');
const TOPIC='inata-trivia-v1/';

const UI={
 title:{de:'{A} & {B} Trivia',en:'{A} & {B} Trivia',cs:'{A} & {B} Trivia'},
 sub:{de:'Wer kennt uns am besten?',en:'Who knows us best?',cs:'Kdo nás zná nejlépe?'},
 home:{de:'Start',en:'Start',cs:'Úvod'},
 edit:{de:'Bearbeiten',en:'Edit',cs:'Upravit'},
 full:{de:'Vollbild',en:'Full screen',cs:'Celá obrazovka'},
 info:{de:'{n} Fragen · je {t} Sekunden',en:'{n} questions · {t} seconds each',cs:'Otázky: {n} · {t} sekund na otázku'},
 scan:{de:'Scannen und mitspielen',en:'Scan to play',cs:'Naskenuj a hraj'},
 speed:{de:'Wer schneller richtig antwortet, bekommt mehr Punkte',en:'Answer right and fast for more points',cs:'Kdo odpoví správně a rychle, dostane víc bodů'},
 joined:{de:'Dabei',en:'Joined',cs:'Ve hře'},
 nobody:{de:'Noch niemand – scannt den QR-Code!',en:'Nobody yet – scan the QR code!',cs:'Zatím nikdo – naskenujte QR kód!'},
 manual:{de:'Ohne Handy? Namen hier eintragen',en:'No phone? Add names here',cs:'Bez telefonu? Zapište jméno sem'},
 ph:{de:'Name',en:'Name',cs:'Jméno'},
 add:{de:'Hinzufügen',en:'Add',cs:'Přidat'},
 start:{de:'Quiz starten',en:'Start the quiz',cs:'Spustit kvíz'},
 reset:{de:'Punkte zurücksetzen',en:'Reset scores',cs:'Vynulovat body'},
 qn:{de:'Frage {n}',en:'Question {n}',cs:'Otázka {n}'},
 reveal:{de:'Auflösen',en:'Reveal',cs:'Odhalit'},
 answered:{de:'{n} von {t} haben geantwortet',en:'{n} of {t} answered',cs:'Odpovědělo {n} z {t}'},
 scores:{de:'Punktestand',en:'Show scores',cs:'Výsledky'},
 next:{de:'Nächste Frage',en:'Next question',cs:'Další otázka'},
 finish:{de:'Ende',en:'Finish',cs:'Konec'},
 fastest:{de:'Am schnellsten richtig',en:'Fastest right answers',cs:'Nejrychlejší správné odpovědi'},
 none:{de:'Niemand lag richtig!',en:'Nobody got it right!',cs:'Nikdo neodpověděl správně!'},
 tap:{de:'Ohne Handy: in der Reihenfolge antippen, wer zuerst richtig war',en:'Players without phones: tap in the order they got it right',cs:'Hráči bez telefonu: klepněte v pořadí, kdo měl pravdu první'},
 board:{de:'Zwischenstand',en:'Scoreboard',cs:'Průběžné pořadí'},
 last:{de:'Der Endstand steht fest…',en:'Final scores are in…',cs:'Konečné pořadí je jasné…'},
 winners:{de:'Gewinner zeigen',en:'Show the winners',cs:'Ukázat vítěze'},
 won:{de:'{w} kennt uns am besten!',en:'{w} knows us best!',cs:'{w} nás zná nejlépe!'},
 thanks:{de:'Danke fürs Mitspielen!',en:'Thanks for playing!',cs:'Díky za hru!'},
 again:{de:'Nochmal spielen',en:'Play again',cs:'Hrát znovu'},
 eachBtn:{de:'Wer kennt jeden von uns am besten?',en:'Who knows each of us best?',cs:'Kdo zná nejlépe každého z nás?'},
 knowsA:{de:'Wer kennt {A} am besten?',en:'Who knows {A} best?',cs:'{A}: kdo zná nejlépe?'},
 knowsB:{de:'Wer kennt {B} am besten?',en:'Who knows {B} best?',cs:'{B}: kdo zná nejlépe?'},

 relayOk:{de:'Verbunden',en:'Connected',cs:'Připojeno'},
 relayWait:{de:'Verbinde…',en:'Connecting…',cs:'Připojuji…'},
 relayNo:{de:'Keine Verbindung – Internet prüfen. Tipp-Modus funktioniert trotzdem.',en:'No connection – check the internet. Tapping mode still works.',cs:'Bez připojení – zkontrolujte internet. Režim klepání funguje i tak.'},
 /* phone */
 pname:{de:'Dein Name',en:'Your name',cs:'Tvoje jméno'},
 join:{de:'Mitspielen',en:'Join',cs:'Připojit se'},
 wait:{de:'Du bist dabei! Schau auf den großen Bildschirm.',en:"You're in! Watch the big screen.",cs:'Jsi ve hře! Sleduj velkou obrazovku.'},
 locked:{de:'Antwort gespeichert',en:'Answer locked in',cs:'Odpověď uložena'},
 right:{de:'Richtig!',en:'Correct!',cs:'Správně!'},
 wrong:{de:'Leider falsch',en:'Not quite',cs:'Bohužel špatně'},
 noans:{de:'Zu spät – keine Antwort',en:'Too late – no answer',cs:'Pozdě – bez odpovědi'},
 place:{de:'Platz {n}',en:'Place {n}',cs:'{n}. místo'},
 total:{de:'{n} Punkte',en:'{n} points',cs:'{n} bodů'},
 conn:{de:'Verbinde mit dem Spiel…',en:'Connecting to the game…',cs:'Připojuji se ke hře…'},
 noconn:{de:'Keine Verbindung. Prüfe dein Internet und lade die Seite neu.',en:"Can't connect. Check your internet and reload the page.",cs:'Nelze se připojit. Zkontroluj internet a obnov stránku.'},
 rename:{de:'Name ändern',en:'Change name',cs:'Změnit jméno'}
};

const norm=d=>{
 const tx=v=>typeof v==='string'?{de:'',en:v,cs:''}:Object.assign({de:'',en:'',cs:''},v);
 d.every=d.every||1;
 d.langs=Array.isArray(d.langs)&&d.langs.length?ALL.filter(l=>d.langs.includes(l)):[...ALL];
 d.qs=(d.qs||[]).map(q=>({q:tx(q.q),opts:(q.opts||[]).map(tx),ok:q.ok|0,who:['A','B','AB'].includes(q.who)?q.who:'AB'}));
 return d};
const store={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let data=norm(JSON.parse(document.getElementById('quizdata').textContent));
{const l=store.get('wt-data',null);if(l&&l.stamp>data.stamp&&!IS_PLAYER)data=norm(l)}
const rid=()=>Math.random().toString(36).slice(2,10);
const newCode=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
const fresh=()=>({v:3,phase:'start',players:[],i:0,right:[],left:0,gid:'',r:'',res:{},code:newCode(),bi:0});
let game=Object.assign(fresh(),store.get('wt-game',{}));
if(game.v!==3)game=fresh();
if(game.phase==='q')game.phase='reveal';
let dirty=false,tick=null,client=null,relay='wait',seen={},ans={};

const fill=(s,v={})=>String(s??'').replace(/\{(A|B|n|t|w)\}/g,(m,k)=>k==='A'?(data.a||'Partner 1'):k==='B'?(data.b||'Partner 2'):(v[k]??m));
const texts=(o,v)=>{const any=ALL.map(l=>o[l]).find(x=>String(x||'').trim())||'';const seen=new Set();
 return data.langs.map(l=>fill(String(o[l]||'').trim()||any,v)).filter(t=>t&&!seen.has(t)&&seen.add(t))};
const tl=(o,v)=>{const any=ALL.map(l=>o[l]).find(x=>String(x||'').trim())||'',out=[];
 data.langs.forEach(l=>{const t=fill(String(o[l]||'').trim()||any,v);if(!t)return;const m=out.find(x=>x.t===t);m?m.l.push(l):out.push({t,l:[l]})});return out};
const ml=(o,v,cls='')=>{const L=tl(o,v);return `<span class="ml ${cls}">${L.map(x=>`<span>${cls.includes('flat')||L.length<2?'':x.l.map(l=>`<i class="bg-${l}">${BG[l]}</i>`).join('')}<span>${esc(x.t)}</span></span>`).join('')}</span>`};
const one=(o,v)=>texts(o,v).join(' · ');
const opts=q=>q.opts.map((o,k)=>({o,k})).filter(x=>ALL.some(l=>String(x.o[l]||'').trim()));
const sorted=()=>[...game.players].sort((x,y)=>y.s-x.s);
const $=id=>document.getElementById(id);
const setBtn=(id,k)=>{$(id).textContent=one(UI[k])};
const chrome=()=>{$('brand').textContent=texts(UI.title)[0];setBtn('bHome','home');setBtn('bEdit','edit');setBtn('bFull','full');document.documentElement.lang=data.langs[0]||'de';document.body.classList.toggle('play',IS_PLAYER)};
const filled=o=>Object.fromEntries(ALL.map(l=>[l,fill(o[l]||'')]));

/* ---------- relay connection (shared) ---------- */
function connect(list,onUp,onMsg,subs){
 let i=0,done=false;
 const tryOne=()=>{
  if(i>=list.length){relay='no';onUp(false);return}
  const url=list[i];let up=false;
  const c=mqtt.connect(url,{clientId:'it_'+rid(),connectTimeout:7000,reconnectPeriod:2500,clean:true,keepalive:30});
  const giveUp=setTimeout(()=>{if(!up){c.end(true);i++;tryOne()}},8000);
  c.on('connect',()=>{
   if(!up){up=true;clearTimeout(giveUp);client=c;relay='ok';onUp(true,i)}
   else{relay='ok';onUp(true,i)}
   c.subscribe(subs(),{qos:0});
  });
  c.on('reconnect',()=>{if(up){relay='wait';onUp(null)}});
  c.on('offline',()=>{if(up){relay='wait';onUp(null)}});
  c.on('message',(t,b)=>{let m;try{m=JSON.parse(b.toString())}catch(e){return}if(m&&typeof m==='object')onMsg(t,m)});
 };
 if(!window.mqtt){relay='no';onUp(false);return}
 tryOne();
}

/* ================= HOST (big screen) ================= */
const base=()=>TOPIC+game.code+'/';
const joinUrl=()=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('g',game.code);
 if(PARAMS.get('bk'))u.searchParams.set('bk',PARAMS.get('bk'));else u.searchParams.set('b',String(game.bi||0));return u.toString()};
const STALE=120000; /* a phone silent this long has left: it is taken off the scoreboard */
const prune=()=>{const now=Date.now(),n=game.players.length;game.players=game.players.filter(x=>!x.ph||now-(seen[x.id]||0)<STALE);if(game.players.length!==n){save();if(game.phase==='board'||game.phase==='start')render()}};
const liveIds=()=>{const now=Date.now();return new Set(Object.keys(seen).filter(id=>now-seen[id]<15000))};
const answers=()=>Object.entries(ans[game.r]||{}).map(([id,a])=>({id,k:a.k,ms:a.ms}));
function save(){store.set('wt-game',game)}
function go(phase){game.phase=phase;render()}

function hostMsg(t,m){
 const kind=t.slice(base().length);
 const id=typeof m.id==='string'?'p:'+m.id.slice(0,40):null;if(!id)return;
 if(kind==='join'){
  const n=String(m.n||'').trim().slice(0,30);if(!n)return;
  const was=liveIds().has(id);seen[id]=Date.now();
  const x=game.players.find(y=>y.id===id);
  if(x)x.n=n;else{game.players.push({id,n,s:0,g:0,ph:1});save()}
  if(!was){send();if(game.phase==='start')drawJoined();if(game.phase==='q')drawCount()}
 }else if(kind==='bye'){
  if(seen[id])seen[id]=Date.now()-STALE+10000; /* gone in 10 s unless they come straight back */
 }else if(kind==='ans'){
  if(game.phase!=='q'||m.r!==game.r)return;
  seen[id]=Date.now();
  const a=ans[game.r]||(ans[game.r]={});
  if(!a[id]){a[id]={k:m.k|0,ms:Math.max(0,+m.ms||0)};drawCount()}
 }
}
function drawRelay(){
 const el=$('relay');if(!el)return;
 el.className='relay '+relay;
 el.textContent=one(relay==='ok'?UI.relayOk:relay==='no'?UI.relayNo:UI.relayWait);
}
function drawJoined(){
 const el=$('joinedList');if(!el)return;
 const live=liveIds(),ph=game.players.filter(x=>x.ph&&live.has(x.id));
 $('joinedN').textContent=ph.length;
 el.innerHTML=ph.map(x=>`<span class="chip live">${esc(x.n)}</span>`).join('')||`<span class="muted">${esc(one(UI.nobody))}</span>`;
}
function drawQR(){
 const box=$('qrbox');if(!box)return;
 const url=joinUrl();$('jurl').textContent=url;
 if(!window.qrcode){box.textContent='';return}
 const qr=qrcode(0,'M');qr.addData(url);qr.make();
 box.innerHTML=qr.createSvgTag({cellSize:6,margin:0,scalable:true});
}
function drawCount(){
 const el=$('cnt');if(!el)return;
 const live=liveIds(),n=answers().filter(a=>live.has(a.id)).length,t=live.size;
 el.textContent=t?one(UI.answered,{n,t}):'';
 const manual=game.players.some(x=>!x.ph);
 if(game.phase==='q'&&t&&n>=t&&!manual)reveal();
}

function render(){
 clearInterval(tick);chrome();
 document.body.classList.toggle('fit',!IS_PLAYER&&['q','reveal','board'].includes(game.phase));
 if(IS_PLAYER)return phone();
 save();
 const p=game.phase,q=data.qs[game.i],N=data.qs.length;
 if(p==='start'){
  const man=game.players.filter(x=>!x.ph);
  app.innerHTML=`<section class="hero"><div>
   <h1><b>${esc(data.a)} & ${esc(data.b)}</b> Trivia</h1>
   <div class="sub">${ml(UI.sub)}</div>
   <p class="info">${esc(one(UI.info,{n:N,t:data.time}))}</p>
   <div class="joined"><h2>${esc(one(UI.joined))} <span id="joinedN">0</span></h2><div class="chips" id="joinedList"></div></div>
   <div class="row" style="margin-top:8px"><button class="big" id="bStart">${ml(UI.start,{},'flat')}</button>${game.players.some(x=>x.s)?`<button class="ghost" id="bReset">${esc(one(UI.reset))}</button>`:''}</div>
   <details class="manual" ${man.length?'open':''}><summary>${esc(one(UI.manual))}</summary>
    <form class="add" id="fAdd" style="margin-top:10px"><input id="pName" placeholder="${esc(one(UI.ph))}" autocomplete="off" aria-label="${esc(one(UI.ph))}"><button>${esc(one(UI.add))}</button></form>
    <div class="chips">${man.map(x=>`<span class="chip">${esc(x.n)}<button data-rm="${esc(x.id)}" aria-label="Remove ${esc(x.n)}">×</button></span>`).join('')}</div>
   </details>
  </div>
  <div class="qr">${ml(UI.scan)}<div id="qrbox"></div><p class="code">${esc(game.code)}</p><p class="url" id="jurl"></p><p id="relay" class="relay"></p><div class="lines" style="margin-top:12px">${ml(UI.speed,{},'flat')}</div></div></section>`;
  drawJoined();drawQR();drawRelay();
  $('fAdd').onsubmit=e=>{e.preventDefault();const n=$('pName').value.trim();if(n&&!game.players.some(x=>!x.ph&&x.n===n)){game.players.push({id:'m:'+rid(),n,s:0,g:0});render();$('pName').focus()}};
  app.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{game.players=game.players.filter(x=>x.id!==b.dataset.rm);render()});
  $('bStart').onclick=()=>{if(!N)return go('edit');startGame()};
  const r=$('bReset');if(r)r.onclick=()=>{game.players.forEach(x=>{x.s=0;x.g=0;x.a=0;x.b=0});render()};
 }
 else if(p==='q'||p==='reveal'){
  const os=opts(q),rev=p==='reveal';
  const nextK=board()?'scores':game.i+1<N?'next':'finish';
  const man=game.players.filter(x=>!x.ph);
  const fast=Object.entries(game.res).filter(([,v])=>v.p).sort((a,b)=>b[1].p-a[1].p).map(([id,v])=>({n:(game.players.find(x=>x.id===id)||{}).n||'?',p:v.p}));
  app.innerHTML=`<div class="top"><div><div class="serif" style="font-size:22px">${esc(one(UI.qn,{n:`${game.i+1}/${N}`}))}</div><div class="bar"><i style="width:${(game.i+1)/N*100}%"></i></div></div>
   ${rev?`<button id="bNext">${ml(UI[nextK],{},'flat')}</button>`:`<div class="row"><span class="count" id="cnt"></span><div class="timer"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="5"/><circle id="arc" cx="20" cy="20" r="17" fill="none" stroke="var(--gold)" stroke-width="5" stroke-linecap="round" stroke-dasharray="106.8" stroke-dashoffset="0"/></svg><span id="sec">${game.left}</span></div><button id="bRev">${ml(UI.reveal,{},'flat')}</button></div>`}</div>
   <h2 class="qtext">${ml(q.q)}</h2>
   <div class="grid">${os.map((x,n)=>`<div class="tile ${rev?(x.k===q.ok?'ok':'off'):''}" style="background:${COL[n]}">${SH[n]}${ml(x.o)}${rev&&x.k===q.ok?'<span class="tick">✓</span>':''}</div>`).join('')}</div>
   ${rev&&game.players.some(x=>x.ph)?`<div class="who"><h2>${esc(one(UI.fastest))}</h2><div class="fast">${fast.map(f=>`<span>${esc(f.n)} <b>+${f.p}</b></span>`).join('')||`<span>${esc(one(UI.none))}</span>`}</div></div>`:''}
   ${rev&&man.length?`<div class="who"><div class="lines" style="margin:0 0 12px">${ml(UI.tap)}</div><div class="chips">${man.map(x=>{const j=game.right.indexOf(x.id);return `<button class="pick ${j>=0?'on':''}" data-pk="${esc(x.id)}" aria-pressed="${j>=0}">${j>=0?`${j+1}. `:''}${esc(x.n)}</button>`}).join('')}</div></div>`:''}`;
  if(rev){
   app.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{const k=b.dataset.pk,j=game.right.indexOf(k);j<0?game.right.push(k):game.right.splice(j,1);render()});
   $('bNext').onclick=score;
  }else{
   $('bRev').onclick=reveal;
   const total=data.time,arc=$('arc'),sec=$('sec');
   const draw=()=>{sec.textContent=game.left;arc.setAttribute('stroke-dashoffset',106.8*(1-game.left/total))};draw();drawCount();
   tick=setInterval(()=>{game.left--;if(game.left<=0)return reveal();draw();send()},1000);
  }
 }
 else if(p==='board'){
  const s=sorted(),max=Math.max(1,...s.map(x=>x.s)),last=game.i+1>=N;
  app.innerHTML=`<section class="board"><h1>${esc(one(last?UI.last:UI.board))}</h1><div class="lb">${s.map((x,k)=>`<div><span class="serif" style="font-size:28px">${k+1}</span><span class="fill"><i style="width:${x.s/max*100}%"></i><em>${esc(x.n)}</em></span><span>${x.s}${x.g?` <span class="gain">+${x.g}</span>`:''}</span></div>`).join('')}</div>
  <div class="center"><button class="big" id="bNext">${ml(last?UI.winners:UI.next,{},'flat')}</button></div></section>`;
  $('bNext').onclick=()=>last?go('final'):(game.i++,ask());
 }
 else if(p==='final'){
  const s=sorted(),pl=[s[1],s[0],s[2]],h=[150,210,110],c=['#d9a8b4','#f2b84b','#c98a12'],n=[2,1,3];
  app.innerHTML=`<section class="final"><h1>${s.length?ml(UI.won,{w:s[0].n}):ml(UI.thanks)}</h1>
  ${s.length?`<div class="pod">${pl.map((x,k)=>x?`<div><p>${esc(x.n)}<br><span class="muted">${x.s}</span></p><div class="blk" style="height:${h[k]}px;background:${c[k]}">${n[k]}</div></div>`:'<div></div>').join('')}</div>`:''}
  ${s.length>3?`<p class="center muted">${s.slice(3).map((x,k)=>`${k+4}. ${esc(x.n)} (${x.s})`).join(' · ')}</p>`:''}
  <div class="center row" style="justify-content:center">${s.length?`<button class="big" id="bEach">${ml(UI.eachBtn,{},'flat')}</button>`:''}<button class="ghost" id="bAgain">${esc(one(UI.again))}</button><button class="ghost" id="bBack">${esc(one(UI.home))}</button></div></section>
  <div class="confetti">${Array.from({length:70},(_,k)=>`<i style="left:${Math.random()*100}%;background:${['#f2b84b','#f7c9d4','#fff','#e8505b','#14a39a'][k%5]};animation-duration:${2.5+Math.random()*3}s;animation-delay:${Math.random()*2}s"></i>`).join('')}</div>`;
  $('bAgain').onclick=startGame;
  $('bBack').onclick=()=>go('start');
  const be=$('bEach');if(be)be.onclick=()=>go('final2');
 }
 else if(p==='final2'){
  const col=(k,key)=>{const s=[...game.players].filter(x=>(x[k]||0)>0).sort((x,y)=>(y[k]||0)-(x[k]||0)).slice(0,5);
   return `<div class="each"><h2>${ml(UI[key])}</h2>${s.length?`<ol>${s.map((x,j)=>`<li class="${j?'':'top'}"><span>${j?j+1:'👑'}</span><b>${esc(x.n)}</b><em>${x[k]|0}</em></li>`).join('')}</ol>`:`<p class="muted">–</p>`}</div>`};
  app.innerHTML=`<section class="final"><div class="eachrow">${col('a','knowsA')}${col('b','knowsB')}</div>
  <div class="center row" style="justify-content:center"><button class="ghost" id="bBackF">←</button><button class="ghost" id="bBack">${esc(one(UI.home))}</button></div></section>`;
  $('bBackF').onclick=()=>go('final');$('bBack').onclick=()=>go('start');
 }
 else if(p==='edit') editor();
 send();
 refit();
}


/* shrink text step by step until nothing on the big screen is cut off */
const fitScreen=()=>{
 const b=document.body;b.style.setProperty('--k',1);
 if(!b.classList.contains('fit'))return;
 const m=document.querySelector('main');
 const over=()=>m.scrollHeight>m.clientHeight+1||document.documentElement.scrollHeight>innerHeight+1||[...document.querySelectorAll('.fit .tile,.fit .lb,.fit .qtext')].some(t=>t.scrollHeight>t.clientHeight+1);
 let k=1;while(over()&&k>0.35){k=Math.round((k-0.05)*100)/100;b.style.setProperty('--k',k)}
};
let fitRaf=0;const refit=()=>{cancelAnimationFrame(fitRaf);fitRaf=requestAnimationFrame(fitScreen)};
addEventListener('resize',refit);document.addEventListener('fullscreenchange',refit);document.fonts&&document.fonts.ready.then(refit);
const board=()=>game.players.length>0&&((game.i+1)%(data.every||1)===0||game.i+1>=data.qs.length);
const credit=(x,p)=>{const w=(data.qs[game.i]||{}).who||'AB';x.s+=p;x.g=p;if(w.includes('A'))x.a=(x.a||0)+p;if(w.includes('B'))x.b=(x.b||0)+p};
function startGame(){game.players.forEach(x=>{x.s=0;x.g=0;x.a=0;x.b=0});game.gid=rid();game.i=0;ask()}
function ask(){game.left=data.time;game.right=[];game.res={};game.r=game.gid+'.'+game.i;game.players.forEach(x=>x.g=0);go('q')}
function reveal(){
 clearInterval(tick);game.left=0;
 const q=data.qs[game.i];
 const as=answers(),right=as.filter(a=>a.k===q.ok).sort((a,b)=>a.ms-b.ms);
 game.res={};
 as.forEach(a=>game.res[a.id]={k:a.k,p:0});
 right.forEach((a,j)=>{const x=game.players.find(y=>y.id===a.id);const p=PTS(j);game.res[a.id].p=p;if(x)credit(x,p)});
 go('reveal');
}
function score(){
 game.right.forEach((id,j)=>{const x=game.players.find(y=>y.id===id);if(x)credit(x,PTS(j))});
 game.right=[];
 if(board())go('board');else if(game.i+1<data.qs.length){game.i++;ask()}else go('final');
}

/* the state every phone needs; kept on the relay ("retained") so late joiners get it too */
function send(){
 if(IS_PLAYER||!client||relay!=='ok')return;
 const p=game.phase,ph=p==='final2'?'final':['q','reveal','board','final'].includes(p)?p:'lobby',q=data.qs[game.i];
 const st={r:game.r,ph,i:game.i,n:data.qs.length,left:game.left,L:data.langs,a:data.a,b:data.b,
  q:ph==='lobby'||!q?null:{q:filled(q.q),o:opts(q).map(x=>[x.k,filled(x.o)])},
  ok:p==='q'||!q?null:q.ok,
  res:p==='q'?{}:Object.fromEntries(Object.entries(game.res).map(([k,v])=>[k.slice(2),v])),
  sc:sorted().slice(0,80).map(x=>[x.ph?x.id.slice(2):'',x.s])};
 client.publish(base()+'state',JSON.stringify(st),{retain:true,qos:1});
}

const tri=(o,id,aria)=>`<div class="tri">${ALL.map(l=>`<label><b>${BG[l]}</b><input id="${id}_${l}" data-f="${id}" data-l="${l}" value="${esc(o[l]||'')}" aria-label="${esc(aria)} (${LN[l]})" lang="${l}"></label>`).join('')}</div>`;

function editor(){
 app.innerHTML=`<section class="ed"><h1>Edit the quiz</h1>
 <p class="muted">Each question and answer has a English (EN), German (DE) and Czech (CZ) box. Write {A} or {B} anywhere to show your names. Tick the coloured square next to the right answer. Leave an answer empty to use fewer than four. Changes are saved in this browser, so edit on the computer you'll use for the big screen.</p>
 <div class="three"><div><label class="l" for="eA">Name for {A}</label><input id="eA" value="${esc(data.a)}"></div><div><label class="l" for="eB">Name for {B}</label><input id="eB" value="${esc(data.b)}"></div><div><label class="l" for="eT">Seconds per question</label><select id="eT">${[10,12,15,20,30,45,60].map(t=>`<option ${t==data.time?'selected':''}>${t}</option>`).join('')}</select></div><div><label class="l" for="eV">Scoreboard after every</label><select id="eV">${[1,3,5,10].map(t=>`<option value="${t}" ${t==data.every?'selected':''}>${t===1?'question':t+' questions'}</option>`).join('')}</select></div></div>
 <div class="langs" role="group" aria-label="Languages shown in the game"><span class="l" style="align-self:center">Show in the game:</span>${ALL.map(l=>`<label><input type="checkbox" id="lg_${l}" data-lg="${l}" ${data.langs.includes(l)?'checked':''}>${LN[l]}</label>`).join('')}</div>
 <div id="qlist">${data.qs.map((q,i)=>`<div class="card"><div class="head"><strong>Question ${i+1}</strong>
  <button class="ghost" data-up="${i}" aria-label="Move question ${i+1} up" ${i?'':'disabled'}>↑</button><button class="ghost" data-dn="${i}" aria-label="Move question ${i+1} down" ${i<data.qs.length-1?'':'disabled'}>↓</button><select data-who="${i}" aria-label="Question ${i+1} counts toward" style="width:auto;min-height:40px;padding:4px 8px"><option value="A" ${q.who==='A'?'selected':''}>About ${esc(data.a)}</option><option value="B" ${q.who==='B'?'selected':''}>About ${esc(data.b)}</option><option value="AB" ${q.who==='AB'?'selected':''}>About both</option></select><button class="ghost" data-ab="${i}">{A} or {B}</button><button class="ghost" data-del="${i}" aria-label="Delete question ${i+1}">Delete</button></div>
  ${tri(q.q,`q${i}`,`Question ${i+1}`)}
  ${[0,1,2,3].map(k=>`<div class="opt"><label style="background:${COL[k]}" title="Mark as right answer"><input type="radio" name="ok${i}" data-ok="${i}" value="${k}" ${q.ok===k?'checked':''} aria-label="${SHN[k]} is the right answer"></label>${tri(q.opts[k]||{},`o${i}_${k}`,`Question ${i+1}, ${SHN[k]} answer`)}</div>`).join('')}</div>`).join('')}</div>
 <button class="ghost" id="bAdd">+ Add question</button>
 <div class="save row"><button id="bSave">Save quiz</button><button class="ghost" id="bPlay">Back to the game</button><button class="ghost" id="bOrig">Undo all my edits</button><span class="note" id="msg">${dirty?'Unsaved changes':''}</span></div></section>`;
 const touch=()=>{dirty=true;$('msg').textContent='Unsaved changes'};
 $('eA').oninput=e=>{data.a=e.target.value;chrome();touch()};
 $('eB').oninput=e=>{data.b=e.target.value;chrome();touch()};
 $('eT').onchange=e=>{data.time=+e.target.value;touch()};
 $('eV').onchange=e=>{data.every=+e.target.value;touch()};
 app.querySelectorAll('[data-lg]').forEach(el=>el.onchange=()=>{const on=ALL.filter(l=>$('lg_'+l).checked);if(!on.length){el.checked=true;return}data.langs=on;chrome();touch()});
 app.querySelectorAll('[data-f]').forEach(el=>el.oninput=()=>{
  const f=el.dataset.f,l=el.dataset.l;let m;
  if(m=f.match(/^q(\d+)$/))data.qs[+m[1]].q[l]=el.value;
  else if(m=f.match(/^o(\d+)_(\d)$/)){const q=data.qs[+m[1]],k=+m[2];while(q.opts.length<=k)q.opts.push({de:'',en:'',cs:''});q.opts[k][l]=el.value}
  touch()});
 app.querySelectorAll('[data-who]').forEach(el=>el.onchange=()=>{data.qs[+el.dataset.who].who=el.value;touch()});
 app.querySelectorAll('[data-ok]').forEach(el=>el.onchange=()=>{data.qs[+el.dataset.ok].ok=+el.value;touch()});
 const mv=(i,j)=>{const a=data.qs;[a[i],a[j]]=[a[j],a[i]];dirty=true;editor()};
 app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>mv(+b.dataset.up,+b.dataset.up-1));
 app.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>mv(+b.dataset.dn,+b.dataset.dn+1));
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{data.qs.splice(+b.dataset.del,1);dirty=true;editor()});
 app.querySelectorAll('[data-ab]').forEach(b=>b.onclick=()=>{const q=data.qs[+b.dataset.ab];q.opts=[{de:'{A}',en:'{A}',cs:'{A}'},{de:'{B}',en:'{B}',cs:'{B}'}];if(q.ok>1)q.ok=0;dirty=true;editor()});
 $('bAdd').onclick=()=>{data.qs.push({q:{de:'',en:'',cs:''},opts:[0,1,2,3].map(()=>({de:'',en:'',cs:''})),ok:0,who:'AB'});dirty=true;editor();$(`q${data.qs.length-1}_de`).focus()};
 $('bPlay').onclick=()=>{game.i=Math.min(game.i,Math.max(0,data.qs.length-1));go('start')};
 $('bSave').onclick=()=>{
  const has=o=>ALL.some(l=>String(o[l]||'').trim());
  data.qs=data.qs.filter(q=>has(q.q)&&opts(q).length>=2);
  data.qs.forEach(q=>{if(!q.opts[q.ok]||!has(q.opts[q.ok]))q.ok=opts(q)[0].k});
  data.stamp=Date.now();store.set('wt-data',data);dirty=false;editor();$('msg').textContent='Saved in this browser'};
 $('bOrig').onclick=()=>{try{localStorage.removeItem('wt-data')}catch(e){}location.reload()};
}

/* ================= PLAYER (phone) ================= */
/* a player's id lives only as long as this browser tab: reloading keeps your points,
   closing the game and scanning again starts you fresh at 0 */
const tab={get:(k,d)=>{try{const v=sessionStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let me={id:tab.get('wt-pid',''),n:store.get('wt-name','')},hs=null,curR='',t0=0,myAns=null,joined=!!me.n;
if(!me.id){me.id=rid()+rid();tab.set('wt-pid',me.id)}
const pbase=()=>TOPIC+String(PARAMS.get('g')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8)+'/';
const hello=()=>{if(client&&relay==='ok'&&joined)client.publish(pbase()+'join',JSON.stringify({id:me.id,n:me.n}),{qos:0})};

function playerMsg(t,st){
 if(t!==pbase()+'state')return;
 if(Array.isArray(st.L))data.langs=ALL.filter(l=>st.L.includes(l));
 if(st.a)data.a=String(st.a);if(st.b)data.b=String(st.b);
 const r=String(st.r||'');
 if(st.ph==='q'&&r!==curR){curR=r;t0=Date.now();myAns=tab.get('wt-ans',{})[r]||null}
 const changed=!hs||hs.ph!==st.ph||hs.r!==st.r;
 hs=st;
 if(changed)phone();else{const l=$('pleft');if(l)l.textContent=st.left>0?`⏱ ${st.left}`:''}
}
function myRank(){const sc=Array.isArray(hs&&hs.sc)?hs.sc:[];const j=sc.findIndex(x=>x[0]===me.id);return j<0?null:{place:j+1,s:sc[j][1]}}

function phone(){
 const head=`<h1><b>${esc(data.a)} & ${esc(data.b)}</b> Trivia</h1>`;
 if(!joined){
  app.innerHTML=`<section class="ph">${head}<div class="lines">${ml(UI.speed)}</div>
   <form id="fJoin"><input id="jName" maxlength="30" placeholder="${esc(one(UI.pname))}" aria-label="${esc(one(UI.pname))}" value="${esc(me.n)}" autocomplete="nickname"><button class="big">${ml(UI.join,{},'flat')}</button></form></section>`;
  $('fJoin').onsubmit=e=>{e.preventDefault();const n=$('jName').value.trim().slice(0,30);if(!n)return;me.n=n;store.set('wt-name',n);joined=true;hello();phone()};
  return;
 }
 if(relay==='no'){app.innerHTML=`<section class="ph">${head}<div class="status"><div class="icon">⚠</div>${ml(UI.noconn)}</div></section>`;return}
 const rk=myRank(),rankLine=rk?`<div class="pill">${esc(one(UI.place,{n:rk.place}))}</div><br><div class="pill">★ ${rk.s|0}</div>`:'';
 const ph=hs&&hs.ph,q=hs&&hs.q;
 if(!hs||ph==='lobby'||!q){
  app.innerHTML=`<section class="ph">${head}<div class="status"><div class="icon">💍</div><p class="serif" style="font-size:28px;margin:8px 0">${esc(me.n)}</p>${relay==='ok'&&hs?ml(UI.wait):ml(UI.conn)}${rankLine}<p><button class="ghost" id="bRen" style="margin-top:14px">${esc(one(UI.rename))}</button></p></div></section>`;
  $('bRen').onclick=()=>{joined=false;phone()};
  return;
 }
 const os=(Array.isArray(q.o)?q.o:[]).map(([k,o])=>({k,o})).slice(0,4);
 const top=`<p class="left">${esc(one(UI.qn,{n:`${(hs.i|0)+1}/${hs.n|0}`}))} <span id="pleft">${ph==='q'&&hs.left>0?`⏱ ${hs.left}`:''}</span></p><div class="qsmall serif">${ml(q.q||{})}</div>`;
 if(ph==='q'&&!myAns){
  app.innerHTML=`<section class="ph">${top}<div class="grid">${os.map((x,n)=>`<button class="tile" data-k="${x.k|0}" style="background:${COL[n]}">${SH[n]}${ml(x.o||{})}</button>`).join('')}</div></section>`;
  app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{
   if(myAns)return;myAns={k:+b.dataset.k,ms:Date.now()-t0};
   const saved=tab.get('wt-ans',{});saved[curR]=myAns;tab.set('wt-ans',Object.fromEntries(Object.entries(saved).slice(-5)));
   if(client)client.publish(pbase()+'ans',JSON.stringify({id:me.id,r:curR,k:myAns.k,ms:myAns.ms}),{qos:1});
   phone()});
  return;
 }
 const pick=myAns?os.findIndex(x=>x.k===myAns.k):-1;
 if(ph==='q'){
  app.innerHTML=`<section class="ph">${top}<div class="status">${pick>=0?`<div class="tile" style="background:${COL[pick]};margin-bottom:12px">${SH[pick]}${ml(os[pick].o||{})}</div>`:''}${ml(UI.locked)}</div></section>`;
  return;
 }
 const res=(hs.res||{})[me.id],okI=os.findIndex(x=>x.k===hs.ok);
 const msg=res&&res.p?`<div class="icon">✓</div>${ml(UI.right)}<div class="pts">+${res.p|0}</div>`:res?`<div class="icon">✗</div>${ml(UI.wrong)}`:`<div class="icon">⏱</div>${ml(UI.noans)}`;
 const fin=ph==='final'&&rk?`<h1 style="margin-top:16px">${esc(one(UI.place,{n:rk.place}))}</h1>`:'';
 app.innerHTML=`<section class="ph">${top}<div class="status">${ph==='reveal'?msg:''}${fin}${rankLine}</div>
  ${okI>=0?`<div class="tile" style="background:${COL[okI]};margin-top:14px;outline:4px solid #fff">${SH[okI]}${ml(os[okI].o||{})}<span class="tick">✓</span></div>`:''}</section>`;
}

/* ================= wiring ================= */
$('bHome').onclick=()=>go('start');
$('bEdit').onclick=()=>go('edit');
$('bFull').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
addEventListener('keydown',e=>{
 if(IS_PLAYER||e.target.closest('input,select,textarea,button'))return;
 if(e.key===' '||e.key==='Enter'){const b=$('bRev')||$('bNext');if(b){e.preventDefault();b.click()}}
});
render();

if(IS_PLAYER){
 const bi=Math.min(BROKERS.length-1,Math.max(0,parseInt(PARAMS.get('b')||'0',10)||0));
 const list=[...BROKERS.slice(bi),...BROKERS.slice(0,bi)];
 connect(list,ok=>{if(ok)hello();phone()},playerMsg,()=>pbase()+'state');
 setInterval(hello,5000);
 addEventListener('pagehide',()=>{if(client&&joined)try{client.publish(pbase()+'bye',JSON.stringify({id:me.id}),{qos:0})}catch(e){}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')hello()});
}else{
 connect(BROKERS,(ok,i)=>{
  if(ok&&typeof i==='number'&&!PARAMS.get('bk')&&game.bi!==i){game.bi=i;save()}
  if(game.phase==='start'){drawRelay();drawQR()}
  if(ok)send();
 },hostMsg,()=>[base()+'join',base()+'ans',base()+'bye']);
 game.players.forEach(x=>{if(x.ph)seen[x.id]=Date.now()-15000});
 setInterval(()=>{prune();if(game.phase!=='q')send();if(game.phase==='start')drawJoined();if(game.phase==='q')drawCount()},3000);
}
}
