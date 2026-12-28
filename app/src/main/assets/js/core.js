'use strict';
/* الحسابات، الحفظ، الصوت، الجسر مع أندرويد */
const Store={
  mem:{},
  get(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return this.mem[k]||null}},
  set(k,v){this.mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
  del(k){delete this.mem[k];try{localStorage.removeItem(k)}catch(e){}}
};
const fresh=()=>({v:2,lv:1,xp:0,gold:40,gems:20,pts:0,cls:'none',tree:{},
  own:['dagger'],wl:{dagger:1},eq:['dagger'],w:0,up:{},potions:2,mats:{},
  stats:{kills:0,elites:0,pots:0,combos:0,slides:0,chests:0,deaths:0,sage:0},mini:{},boss:{},relics:[],runes:[],chests:[],ach:{},
  q:0,tower:0,arena:0,pets:{},pet:null,charms:[],charmEq:[],zone:'town',cp:120,side:0,daily:null,gift:''});

let META=Store.get('noor.meta')||{list:[],cur:null,tokens:[],golden:0,opt:{vol:1,music:1,shake:1,vib:1,size:1,easy:0}};
let S=fresh();
const saveMeta=()=>Store.set('noor.meta',META);
const profile=()=>META.list.find(p=>p.id===META.cur);
function save(){if(META.cur){Store.set('noor.save.'+META.cur,S);const p=profile();if(p){p.lv=S.lv;p.gems=S.gems}saveMeta()}}
function hydrate(d){const b=fresh(),s={...b,...d};for(const k of['stats','mini','boss','wl','up','mats','tree','ach','pets'])s[k]={...b[k],...(d&&d[k])};return s}
function newProfile(name){
  const id='p'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  META.list.push({id,name:(name||'').trim().slice(0,16)||'لاعب '+(META.list.length+1),lv:1,gems:20,google:null});
  META.cur=id;S=fresh();save();return id;
}
function useProfile(id){if(!META.list.some(p=>p.id===id))return;META.cur=id;S=hydrate(Store.get('noor.save.'+id));saveMeta()}
function deleteProfile(id){META.list=META.list.filter(p=>p.id!==id);Store.del('noor.save.'+id);if(META.cur===id){META.cur=null;S=fresh()}saveMeta()}
/* نقل حفظ النسخة القديمة من اللعبة إن وُجد */
function migrateOld(){
  const o=Store.get('arin');if(!o||META.list.length)return;
  newProfile('بطلي القديم');
  const map=['dagger','sword','axe','bow','staff','scythe','dawn'];
  S=hydrate({lv:o.lv,xp:o.xp,gold:o.gold,pts:o.pts,cls:o.cls,tree:o.tree,mini:o.mini,boss:o.boss,relics:o.relics,potions:o.pot});
  S.own=(o.own||[0]).map(i=>map[i]).filter(Boolean);S.own.forEach(i=>S.wl[i]=1);
  S.eq=[map[o.w]||'dagger'];S.stats.kills=o.kills||0;save();
}

/* ===== الصوت ===== */
let AC=null,beat=0,musicTimer=0;
function tone(f,d=.1,type='square',v=.05,to,delay=0){
  if(!AC||!META.opt.vol)return;const o=AC.createOscillator(),a=AC.createGain(),s=AC.currentTime+delay;
  o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);
  a.gain.setValueAtTime(v*META.opt.vol,s);a.gain.exponentialRampToValueAtTime(.001,s+d);
  o.connect(a).connect(AC.destination);o.start(s);o.stop(s+d);
}
const jingle=n=>n.forEach((f,i)=>tone(f,.18,'triangle',.09,0,i*.09));
const SONG={town:[262,[0,4,7,9,7,4,5,2]],forest:[220,[0,3,7,10,12,10,7,3]],cave:[147,[0,1,7,0,6,7,1,0]],castle:[165,[0,3,7,8,7,3,2,-1]],tower:[196,[0,5,7,12,10,7,5,3]],temple:[175,[0,2,7,9,14,9,7,2]],desert:[208,[0,1,4,5,7,8,4,1]],ice:[247,[0,7,3,10,12,10,3,7]],arena:[165,[0,0,7,0,8,7,5,3]]};
function music(){
  clearTimeout(musicTimer);let boss=false;
  if(META.opt.music&&!document.hidden){
    const [b,n]=SONG[S.zone]||SONG.town,f=b*2**(n[beat%8]/12);
    boss=typeof bossNear==='function'&&bossNear();
    tone(f*(beat%32>15?2:1),.3,'triangle',.035);
    if(beat%4==0)tone(b/2*(beat%16>7?1.335:1),.9,'sine',.06);
    if(boss){tone(b/2,.1,'sawtooth',.035);tone(90,.1,'sine',.1,40)}
    beat++;
  }
  musicTimer=setTimeout(music,boss?170:300);
}
function wake(){if(AC){if(AC.state!=='running')AC.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(A){AC=new A;music()}}
const buzz=ms=>{if(META.opt.vib&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};

/* ===== الجسر مع أندرويد (الشراء وحساب جوجل) ===== */
const Native=window.NoorNative||null;
const Shop={prices:{},status:Native?'connecting':'web'};
window.onPrices=json=>{Shop.prices=typeof json==='string'?JSON.parse(json):json;Shop.status=Object.keys(Shop.prices).length?'ready':'empty';if(window.refreshShop)refreshShop()};
window.onShopError=m=>{Shop.status='error';Shop.error=m;if(window.toast)toast(m)};
/* يُستدعى فقط بعد أن يؤكد Google Play عملية دفع مكتملة */
window.onPurchase=(productId,token,profileId)=>{
  const pr=PRODUCTS.find(p=>p.id===productId);if(!pr||!token)return;
  if(pr.keep){META.golden=1;saveMeta()}
  if(!META.tokens.includes(token)){
    if(!pr.keep){
      const id=META.list.some(p=>p.id===profileId)?profileId:META.cur;
      if(!id)return; /* لا يوجد حساب بعد: تبقى العملية معلقة وتُمنح لاحقاً */
      if(id===META.cur){for(const k in pr.give)S[k]+=pr.give[k];save()}
      else{const d=hydrate(Store.get('noor.save.'+id));for(const k in pr.give)d[k]+=pr.give[k];Store.set('noor.save.'+id,d)}
    }
    META.tokens.push(token);saveMeta();
    if(window.refreshShop)refreshShop();
    if(window.toast)toast('تم استلام: '+pr.n);jingle([523,659,784,1047]);
  }
  setTimeout(()=>Native&&Native.finishPurchase(token,!pr.keep),1500);
};
window.onGoogleLinked=(email,name)=>{const p=profile();if(!p)return;p.google={email,name};saveMeta();if(window.toast)toast('تم ربط الحساب: '+email);if(window.showAccounts)showAccounts()};
window.onGoogleError=m=>{if(window.toast)toast(m)};
