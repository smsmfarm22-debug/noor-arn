'use strict';
/* القوائم والنوافذ واللمس */
const $=id=>document.getElementById(id);
const P=$('panel'),PB=$('pbox'),HUD=$('hud'),PAD=$('pad');
let locked=false,onClose=null,shopOpen=false;
function releaseInput(){Input.x=Input.y=0;Input.keys={};Input.atkHeld=0;Input.up=0;if(h)h.charge=0;$('knob').style.transform=''}
function toast(m){const d=$('toast');d.textContent=m;d.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>d.classList.remove('on'),2600)}

/* items: [النص, الدالة, معطل, نوع] */
function panel(title,text,items=[],lock=false){
  paused=true;locked=lock;shopOpen=false;releaseInput();
  const keep=P.dataset.title===title?PB.scrollTop:0;
  P.dataset.title=title;P.hidden=false;PB.innerHTML='';
  const hd=document.createElement('h2');hd.textContent=title;PB.append(hd);
  if(text){const p=document.createElement('p');p.textContent=text;PB.append(p)}
  const box=document.createElement('div');box.className='list';PB.append(box);
  for(const[l,f,off,cls]of items){const b=document.createElement('button');b.textContent=l;b.disabled=!!off;if(cls)b.className=cls;b.onclick=()=>{tone(600,.05,'triangle',.05);f()};box.append(b)}
  PB.scrollTop=keep;return box;
}
function closePanel(){if(!L)return;P.hidden=true;paused=false;locked=false;shopOpen=false;const f=onClose;onClose=null;f&&f()}
function talk(lines,end){let i=0;const n=()=>{if(i>=lines.length){closePanel();end&&end();return}const[a,b]=lines[i++];panel(a,b,[['التالي',n]],true)};n()}
const back=['إغلاق',closePanel,false,'ghost'];
const wallet=()=>`ذهبك: ${S.gold}   •   جواهرك: ${S.gems} 💎`;

/* ---------- شخصيات المدينة ---------- */
function elder(){
  S.stats.sage=1;save();checkQuest();
  const n=['forest','cave','castle'].filter(z=>S.boss[z]).length;
  const main=['أيها الغريب، بلا اسم ولا فئة... لكن الشظايا تناديك. ابدأ بغابة الهمس.','أضاءت الشظية الأولى. الكهوف تحت الجبل تنتظرك.','بقي الملك نفسه في قلعة الرماد. استعد جيداً.','انتهى حكم الرماد. لكن البرج استيقظ، وما زال في المملكة سرّ.'][n];
  const hint=S.boss.temple?'سمعتُ صمت المعبد. أنت حقاً حارس الفجر.':S.runes.length===3?'النقوش معك. افتح بوابة السفر وتذكّر ترتيب ما قالته.':S.runes.length?`معك ${S.runes.length} من النقوش. ابحث تحت الصخر المنخفض.`:'يقال إن أقدم النقوش خلف صخور لا يعبرها إلا من ينزلق.';
  talk([['سلمى',main],['سلمى',hint]]);
}
function smith(){
  const items=[];
  for(const w of WP){
    if(w.secret&&!S.own.includes(w.id))continue;
    const own=S.own.includes(w.id),wrong=!canUse(w),l=S.wl[w.id]||1;
    if(!own){items.push([`اشترِ ${w.n} (ضرر ${w.d}) بـ ${w.gold} ذهب${wrong?' • للفئة: '+(CL[w.cls].hide?'؟؟؟':CL[w.cls].n):''}`,()=>{S.gold-=w.gold;S.own.push(w.id);S.wl[w.id]=1;if(S.eq.length<3)S.eq.push(w.id);save();smith()},wrong||S.gold<w.gold]);continue}
    const gc=l*60,gm=l*4;
    items.push([l>=10?`${w.n} ★10 (أقصى مستوى)`:`طوّر ${w.n} ★${l}←★${l+1} • ضرر ${wdmg(w)} • ${gc} ذهب + ${gm} 💎`,()=>{S.gold-=gc;S.gems-=gm;S.wl[w.id]=l+1;jingle([330,440,660]);save();checkQuest();smith()},l>=10||S.gold<gc||S.gems<gm]);
  }
  panel('الحداد برهان',wallet(),[...items,['رتّب أسلحتك',loadout],back]);
}
function loadout(){
  fixLoadout();
  panel('أسلحتي',`اختر حتى 3 أسلحة تتنقل بينها بزر التبديل (${S.eq.length}/3).`,[...WP.filter(w=>S.own.includes(w.id)).map(w=>{const on=S.eq.includes(w.id);
    return[`${on?'✓ ':''}${w.n} ★${S.wl[w.id]||1} • ضرر ${wdmg(w)}`,()=>{if(on)S.eq=S.eq.filter(i=>i!==w.id);else if(S.eq.length<3)S.eq.push(w.id);S.w=0;fixLoadout();save();loadout()},!canUse(w),on?'sel':'']}),back]);
}
function shop(){
  const v=Object.entries({'ناب':6,'بلورة':12,'ختم':22,'جعران':34,'ماسة':48}).reduce((a,[n,p])=>a+(S.mats[n]||0)*p,0);
  const lines=Object.entries(S.mats).filter(m=>m[1]).map(m=>`${m[0]}: ${m[1]}`).join('، ')||'لا غنائم';
  panel('التاجرة ليلى',`${wallet()}\nغنائمك: ${lines}\nجرعاتك: ${S.potions}`,[
    [`بع كل الغنائم (+${v} ذهب)`,()=>{S.gold+=v;S.mats={};save();shop()},!v],
    ['اشترِ جرعة (30 ذهب)',()=>{S.gold-=30;S.potions++;save();shop()},S.gold<30],
    ['بدّل 10 💎 بـ 200 ذهب',()=>{S.gems-=10;S.gold+=200;save();shop()},S.gems<10],
    ['متجر الحزم',store],back]);
}
function trainer(){
  const items=Object.entries(CL).slice(1).map(([k,c])=>{
    if(c.hide&&!c.ok(S))return['؟؟؟ فئة مخفية',()=>{},true];
    return[S.cls===k?`✓ أنت ${c.n}`:c.ok(S)?`صِر ${c.n}`:`${c.n}: ${c.req}`,()=>{S.cls=k;const own={war:'axe',mage:'staff',shadow:'scythe',arc:'bow'}[k];
      if(k==='arc'&&!S.own.includes('bow')){S.own.push('bow');S.wl.bow=1;toast('هدية المدرب: قوس طويل')}
      if(S.own.includes(own)&&!S.eq.includes(own))S.eq=[own,...S.eq].slice(0,3);S.w=0;fixLoadout();h.hp=maxHp();save();checkQuest();skills()},!c.ok(S)||S.cls===k]});
  panel('المدرب فارس','لكل فئة أسلوب ومهارة خاصة.',[...items,['شجرة مهاراتي',skills],back]);
}
function skills(){
  const c=CL[S.cls];
  panel('المهارات',`${c.n} • المستوى ${S.lv} • نقاط المهارة: ${S.pts}\nامتلاء شريط الطاقة + الضغط المطوّل على «هجوم» = المهارة.`,[
    ...c.sk.map(([n,d],i)=>[`${S.tree[S.cls+i]?'✓ ':''}${n}: ${d}`,()=>{S.pts--;S.tree[S.cls+i]=1;save();skills()},S.tree[S.cls+i]||!S.pts||(i>0&&!S.tree[S.cls+(i-1)]),S.tree[S.cls+i]?'sel':'']),back]);
}
function inn(){h.hp=maxHp();save();panel('النزل','استرحت وحُفظ تقدمك.',[['الحسابات',showAccounts],back])}
function shrine(){
  panel('معبد الجواهر',`${wallet()}\nطوّر قدراتك الدائمة.`,[...UP.map(u=>{const l=S.up[u.id]||0,cost=15+l*15;
    return[l>=u.max?`${u.n} (${l}/${u.max}) مكتمل`:`${u.n} (${l}/${u.max}): ${u.desc} • ${cost} 💎`,()=>{S.gems-=cost;S.up[u.id]=l+1;h.hp=maxHp();jingle([660,880,1100]);save();shrine()},l>=u.max||S.gems<cost]}),['التمائم',charms],['متجر الحزم',store],back]);
}
function quests(){
  daily();
  const q=QUESTS[S.q];
  const head=q?`المهمة ${S.q+1}/${QUESTS.length}: ${q.n}\n${q.d} (${Math.min(q.get(S),q.need)}/${q.need})`:'أنهيت كل المهمات الرئيسية. أنت أسطورة أرن!';
  const secrets=`أسرار: الآثار ${S.relics.length}/3 • النقوش ${S.runes.length}/3 • البرج: الطابق ${S.tower}`;
  const day=DAILY.map(d=>{const n=S.daily.n[d.id]||0,got=S.daily.got.includes(d.id);
    return[got?`✓ ${d.n}`:`يومية: ${d.n} (${Math.min(n,d.need)}/${d.need}) • ${d.gems} 💎`,()=>{S.daily.got.push(d.id);S.gems+=d.gems;save();quests()},got||n<d.need,n>=d.need&&!got?'sel':'']});
  panel('سجل المهام',`${head}\n\n${secrets}`,[...day,back]);
}
function gate(){
  const go=(z,intro)=>()=>{closePanel();load(z);if(intro&&ZONES[z].intro)talk([['الراوي',ZONES[z].intro]])};
  const items=[['غابة الهمس',go('forest',1),false],['كهوف الصدى',go('cave',1),!S.boss.forest],['قلعة الرماد',go('castle',1),!S.boss.cave],
    [`برج الشظايا (الطابق ${S.tower+1})`,go('tower'),!S.boss.castle]];
  items.splice(3,0,['صحراء السراب',go('desert',1),!S.boss.castle],['قمم الجليد',go('ice',1),!S.boss.desert]);
  items.push(['ساحة التحدي (موجات وبركات)',go('arena'),!S.boss.forest]);
  if(S.runes.length===3)items.push(['✦ معبد الأصداء',go('temple',1),false,'sel']);
  panel('بوابة السفر','المنطقة التالية تُفتح بهزيمة زعيم التي قبلها.',[...items,back]);
}

/* ---------- متجر الحزم ---------- */
function store(){
  const note={web:'الشراء يعمل داخل تطبيق أندرويد المنشور على Google Play فقط.',connecting:'جارٍ الاتصال بـ Google Play...',empty:'لم تُنشأ المنتجات في Google Play Console بعد.',error:Shop.error||'تعذّر الاتصال بالمتجر.',ready:'الدفع آمن عبر Google Play.'}[Shop.status];
  panel('متجر الحزم',`${wallet()}\n${note}`,[...PRODUCTS.map(p=>{const price=Shop.prices[p.id],owned=p.keep&&META.golden;
    return[owned?`✓ ${p.n} (مملوك)`:`${p.n}: ${p.d} — ${price||'غير متاح'}`,()=>Native.buy(p.id,META.cur),owned||!price]}),
    ['استعادة المشتريات',()=>Native&&Native.restorePurchases(),!Native],back]);
  shopOpen=true;
}
window.refreshShop=()=>{if(shopOpen)store()};

/* ---------- الحسابات ---------- */
function showAccounts(){
  const cur=profile();
  const items=META.list.map(p=>[`${p.id===META.cur?'✓ ':''}${p.name} • مستوى ${p.lv}${p.google?' • '+p.google.email:''}`,()=>{save();useProfile(p.id);enter()},false,p.id===META.cur?'sel':'']);
  items.push(['＋ حساب جديد',createAccount,META.list.length>=10]);
  if(cur){
    items.push([cur.google?'فك ربط حساب جوجل':'ربط بحساب Google',()=>{if(cur.google){cur.google=null;saveMeta();Native&&Native.signOut();showAccounts()}else if(Native)Native.signIn();else toast('ربط جوجل يعمل داخل تطبيق أندرويد فقط')}]);
    items.push([`حذف «${cur.name}»`,()=>panel('تأكيد الحذف',`سيُحذف «${cur.name}» وتقدمه نهائياً.`,[['احذف',()=>{deleteProfile(cur.id);L=null;h=null;showMenu()},false,'danger'],['تراجع',showAccounts]],true),false,'danger']);
  }
  items.push(['رجوع',showMenu,false,'ghost']);
  panel('الحسابات','لكل حساب تقدمه وجواهره الخاصة. التقدم محفوظ على هذا الجهاز.',items,true);
}
function createAccount(){
  panel('حساب جديد','اكتب اسم بطلك:',[],true);
  const i=document.createElement('input');i.maxLength=16;i.placeholder='اسم البطل';
  const list=PB.querySelector('.list');list.append(i);
  for(const[l,f]of[['ابدأ',()=>{save();newProfile(i.value);enter(true);Native&&Native.restorePurchases()}],['رجوع',showMenu]]){const b=document.createElement('button');b.textContent=l;b.onclick=f;list.append(b)}
}
function enter(isNew){
  fixLoadout();const z=['tower','temple','arena'].includes(S.zone)?'town':S.zone;load(z,z==='town'?0:S.cp);
  P.hidden=true;paused=false;HUD.hidden=PAD.hidden=false;gift();
  if(isNew)talk([['الراوي','في مملكة أرن، كان نور البلورة يحفظ التوازن. لكن ليلة واحدة كانت كافية؛ انكسرت البلورة وتبعثرت شظاياها.'],['الراوي','وصلتَ إلى المدينة بلا اسم ولا راية. تحدث إلى الحكيمة سلمى.'],['كيف تلعب','المقبض (يسار): تحرّك، وادفعه للأعلى للتفاعل.\nهجوم: ثلاث ضربات متتالية، الثالثة أقوى.\nقفز: ومن المستوى 3 قفزة مزدوجة.\nانزلاق: تفادٍ ومرور تحت الصخر.\nتبديل: غيّر سلاحك.']]);
}
function gift(){
  const day=new Date().toLocaleDateString('en-CA');if(S.gift===day)return;
  S.gift=day;S.gems+=5;S.potions++;save();toast('هدية اليوم: 5 جواهر وجرعة');
}

/* ---------- القائمة والإعدادات ---------- */
function showMenu(){
  HUD.hidden=PAD.hidden=true;
  const cur=profile();
  panel('نور أرن',cur?`أهلاً ${cur.name}`:'شظايا الفجر تنتظر من يجمعها.',[
    cur?['متابعة المغامرة',()=>{useProfile(cur.id);enter()},false,'sel']:['ابدأ المغامرة',createAccount,false,'sel'],
    ['الحسابات',showAccounts],['الإعدادات',()=>settings(showMenu)]],true);
}
function pauseMenu(){
  if(!L||!P.hidden)return;
  panel('استراحة',wallet(),[['متابعة',closePanel,false,'sel'],['سجل المهام',quests],['أسلحتي',loadout],['المهارات',skills],['التمائم',charms],['الإنجازات ولوحة الأبطال',feats],['متجر الحزم',store],['الإعدادات',()=>settings(()=>{closePanel();pauseMenu()})],
    ['العودة إلى المدينة',()=>{closePanel();load('town')},S.zone==='town'],['القائمة الرئيسية',()=>{save();showMenu()}]]);
}
function settings(ret){
  const o=META.opt,flip=(k,v)=>()=>{o[k]=v;saveMeta();applySize();settings(ret)};
  panel('الإعدادات','',[
    [`المؤثرات الصوتية: ${o.vol?'تعمل':'متوقفة'}`,flip('vol',o.vol?0:1)],[`الموسيقى: ${o.music?'تعمل':'متوقفة'}`,flip('music',o.music?0:1)],
    [`اهتزاز الشاشة: ${o.shake?'يعمل':'متوقف'}`,flip('shake',o.shake?0:1)],[`اهتزاز الهاتف: ${o.vib?'يعمل':'متوقف'}`,flip('vib',o.vib?0:1)],
    [`حجم الأزرار: ${['صغير','متوسط','كبير'][o.size]}`,flip('size',(o.size+1)%3)],[`الصعوبة: ${o.easy?'سهلة':'عادية'}`,flip('easy',o.easy?0:1)],
    ['رجوع',ret,false,'ghost']],true);
}
const applySize=()=>document.documentElement.style.setProperty('--k',[.85,1,1.18][META.opt.size]);

/* ---------- اللمس ولوحة المفاتيح ---------- */
(()=>{
  const zone=$('joyzone'),base=$('joy'),knob=$('knob');let id=null,cx=0,cy=0;
  const move=e=>{const r=base.offsetWidth/2,dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy),m=Math.min(d,r)/(d||1);
    knob.style.transform=`translate(${dx*m}px,${dy*m}px)`;Input.x=clamp(dx/(r*.7),-1,1);Input.y=clamp(dy/(r*.8),-1,1)};
  zone.addEventListener('pointerdown',e=>{if(id!==null)return;e.preventDefault();id=e.pointerId;const b=base.getBoundingClientRect();cx=b.left+b.width/2;cy=b.top+b.height/2;try{zone.setPointerCapture(id)}catch(x){}move(e)});
  zone.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e)});
  const end=e=>{if(e.pointerId!==id)return;id=null;Input.x=Input.y=0;knob.style.transform=''};
  for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,end);

  const bind=(el,down,upf)=>{
    el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add('on');down()});
    for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>{el.classList.remove('on');upf&&upf()});
  };
  bind($('bAtk'),attackDown,attackUp);bind($('bJump'),actJump);bind($('bSlide'),actSlide);bind($('bSwap'),actSwitch);
  $('bPotion').onclick=drink;$('bPause').onclick=pauseMenu;$('prompt').onclick=interact;
  const KEYS={Space:actJump,KeyW:actJump,KeyL:actSlide,ShiftLeft:actSlide,KeyK:actSwitch,KeyE:interact,KeyH:drink};
  addEventListener('keydown',e=>{
    if(e.target.tagName==='INPUT')return;
    if(e.code==='Escape'){P.hidden?pauseMenu():(!locked&&closePanel());return}
    if(paused)return;if(e.code==='Space')e.preventDefault();
    Input.keys[e.code]=1;if(e.repeat)return;
    if(e.code==='KeyJ')attackDown();else KEYS[e.code]&&KEYS[e.code]();
  });
  addEventListener('keyup',e=>{Input.keys[e.code]=0;if(e.code==='KeyJ')attackUp()});
  addEventListener('pointerdown',wake);addEventListener('keydown',wake);
  document.addEventListener('contextmenu',e=>e.preventDefault());
})();
window.onAndroidBack=()=>{if(!L)return false;if(P.hidden){pauseMenu();return true}if(!locked){closePanel();return true}return false};
window.onAppPause=()=>{save();releaseInput();if(AC)AC.suspend();if(L&&P.hidden)pauseMenu()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.onAppPause()});

/* ---------- الواجهة العلوية والحلقة ---------- */
const set=(el,v)=>{if(el._v!==v){el._v=v;el.textContent=v}};
function hud(){
  if(!L||!h)return;
  $('hp').style.width=clamp(h.hp/maxHp()*100,0,100)+'%';
  $('xp').style.width=clamp(S.xp/(S.lv*60)*100,0,100)+'%';
  $('en').style.width=(sk(0)?h.energy:0)+'%';
  set($('info'),`${profile()?.name||''} • مستوى ${S.lv} • ${ZONES[S.zone].n}`);
  set($('gold'),'🪙 '+S.gold);set($('gem'),'💎 '+S.gems);set($('bPotion'),'🧪 '+S.potions);
  const q=QUESTS[S.q];set($('quest'),q?`◆ ${q.n}: ${q.d} (${Math.min(q.get(S),q.need)}/${q.need})`:'');
  const n=!paused&&nearby(),pr=$('prompt');pr.hidden=!n;if(n)set(pr,n.label);
  set($('wname'),weapon().n);
}
let last=performance.now(),acc=0,frame=0;
function loop(now){
  acc+=Math.min(100,now-last);last=now;
  while(acc>=16.66){acc-=16.66;if(!paused&&h)step()}
  draw();if(frame++%6===0)hud();requestAnimationFrame(loop);
}
migrateOld();if(profile())useProfile(META.cur);applySize();showMenu();requestAnimationFrame(loop);
if(Native)Native.ready();
