'use strict';
/* محتوى التوسعة: الرفاق، التمائم، القوى المؤقتة، ساحة التحدي، الإنجازات */
const PETS=[
  {id:'falcon',n:'صقر الفجر',d:'ينقضّ على أقرب عدو',gems:120,c:'#e8b25a'},
  {id:'fox',n:'ثعلب الكنوز',d:'يجذب الغنائم من بعيد ويزيد الذهب',gems:150,c:'#ff8a3d'},
  {id:'fairy',n:'جنية النبع',d:'تعالجك كل بضع ثوانٍ',gems:220,c:'#8affc1'}
];
const CHARMS=[
  {id:'vamp',n:'ناب مصاص الدماء',d:'كل قتل يعيد 4% من صحتك',gems:90},
  {id:'thorns',n:'درع الأشواك',d:'من يلمسك يتأذى',gems:90},
  {id:'feather',n:'ريشة العنقاء',d:'قفزة ثلاثية',gems:140},
  {id:'berserk',n:'قلب الهائج',d:'+40% ضرر إذا قلّت صحتك عن 40%',gems:120},
  {id:'greed',n:'خاتم الطمع',d:'+35% ذهب',gems:80},
  {id:'swift',n:'وشاح الريح',d:'انزلاق متكرر أسرع',gems:100}
];
const POWERS={rage:{n:'غضب',c:'#ff5a4d',s:'ق'},haste:{n:'سرعة',c:'#ffd34d',s:'س'},shield:{n:'درع',c:'#6fc8ff',s:'د'},magnet:{n:'مغناطيس',c:'#d58bff',s:'م'}};
const BLESS=[
  {id:'might',n:'قوة العمالقة',d:'+25% ضرر'},{id:'life',n:'دم التنين',d:'+80 صحة وشفاء كامل'},
  {id:'wind',n:'خطى الريح',d:'+12% سرعة'},{id:'leech',n:'ظمأ الظل',d:'ضرباتك تعالجك'},
  {id:'crit',n:'عين القدر',d:'+15% ضربات حرجة'},{id:'iron',n:'جلد الصخر',d:'-18% ضرر عليك'},
  {id:'energy',n:'فيض النور',d:'الطاقة تمتلئ ضعف السرعة'}
];
let B={};           /* بركات الساحة، تزول بالخروج منها */
const bless=id=>B[id]||0;
const charm=id=>S.charmEq.includes(id);
const pet=()=>PETS.find(p=>p.id===S.pet);
const petLv=()=>S.pets[S.pet]||0;
let pal={x:0,y:0,cd:60,dive:0,target:null};

function updatePet(){
  const p=pet();if(!p||!h)return;
  if(Math.abs(pal.x-h.x)>600){pal.x=h.x;pal.y=h.y}
  if(pal.cd>0)pal.cd--;
  let tx=h.x-h.f*42,ty=p.id==='fox'?GY-16:h.y-6+Math.sin(t/14)*8;
  if(p.id==='falcon'){
    if(!pal.target&&pal.cd===0)pal.target=E.find(e=>Math.abs(e.x-h.x)<300)||null;
    if(pal.target){
      if(!E.includes(pal.target))pal.target=null;
      else{tx=pal.target.x+pal.target.w/2;ty=pal.target.y+pal.target.h/2;
        if(Math.hypot(tx-pal.x,ty-pal.y)<30){strike(pal.target,6+petLv()*7+S.lv,0);pal.target=null;pal.cd=110-petLv()*10}}
    }
  }else if(p.id==='fairy'&&pal.cd===0&&h.hp<maxHp()){
    h.hp=Math.min(maxHp(),h.hp+maxHp()*(.015+petLv()*.008));pal.cd=260-petLv()*20;burst(h.x,h.y+20,'#8affc1',10,2);
  }
  const k=pal.target?.16:.09;pal.x+=(tx-pal.x)*k;pal.y+=(ty-pal.y)*k;
}
function drawPet(){
  const p=pet();if(!p)return;const f=h.f;
  g.save();g.translate(pal.x,pal.y);g.scale(f,1);
  if(p.id==='falcon'){const u=Math.sin(t/4)*9;poly(p.c,-2,0,-18,-8-u,-8,3);poly(p.c,2,0,16,-10-u,9,3);dot(0,1,7,'#a8702a');poly('#ffd34d',5,-1,13,1,5,4);dot(3,-2,1.6,'#222')}
  else if(p.id==='fox'){const s=Math.sin(t/5)*3;poly(p.c,-14,4,-28,-10+s,-10,-4);poly(p.c,-12,8,-10,-4,8,-4,10,8);dot(9,-8,8,p.c);poly(p.c,4,-13,6,-23,11,-15);poly(p.c,10,-14,16,-22,16,-10);poly('#fff',9,-6,19,-5,10,-1);dot(11,-10,1.6,'#222');line('#6b3514',3,-7,8,-7+s,15);line('#6b3514',3,6,8,6-s,15)}
  else{const u=Math.sin(t/3)*5;g.globalAlpha=.35;dot(0,0,15,p.c);g.globalAlpha=.85;poly('#dffff0',0,0,-15,-11-u,-10,4);poly('#dffff0',0,0,15,-11-u,10,4);g.globalAlpha=1;dot(0,0,5,p.c);dot(0,-7,4,'#ffe3c4')}
  g.restore();
}
function givePower(id){
  if(id==='shield')h.shield=3;else h.pow[id]=600;
  say('قوة: '+POWERS[id].n);jingle([523,784,1047]);burst(h.x,h.y+20,POWERS[id].c,30,6);
}

/* ---------- ساحة التحدي ---------- */
function arenaWave(){
  L.wave++;const w=L.wave,tier=1+Math.min(4,Math.floor(w/4)),scale=1+w*.09,n=Math.min(9,3+Math.floor(w/2));
  for(let i=0;i<n;i++){const left=i%2;E.push(foe(left?90+i*45:1500-i*45,Math.floor(Math.random()*(w>2?4:3)),0,tier,scale))}
  if(w%5===0)E.push(foe(1300,0,2,tier,scale*.8));
  say('الموجة '+w);
}
function arenaCleared(){
  const w=L.wave;S.gold+=15+w*6;S.gems+=w%3===0?4:1;daily('waves');
  if(w>S.arena){S.arena=w;S.gems+=2}
  save();L.next=80;
}
function chooseBlessing(){
  const three=[...BLESS].sort(()=>Math.random()-.5).slice(0,3);
  panel(`انتهت الموجة ${L.wave}`,'اختر بركة تدوم حتى تغادر الساحة:',three.map(b=>[`${b.n}: ${b.d}${B[b.id]?` (لديك ${B[b.id]})`:''}`,()=>{
    B[b.id]=(B[b.id]||0)+1;if(b.id==='life')h.hp=maxHp();closePanel();arenaWave()}]),true);
}

/* ---------- الرفاق والتمائم ---------- */
function stable(){
  panel('مروّضة الرفاق',`${wallet()}\nرفيق واحد يرافقك، وكل ترقية تقويه.`,[...PETS.flatMap(p=>{
    const l=S.pets[p.id]||0,on=S.pet===p.id,cost=l?l*60:p.gems;
    const rows=[[l?`${on?'✓ ':''}${p.n} ★${l}: ${p.d}`:`${p.n}: ${p.d} • ${p.gems} 💎`,()=>{if(!l){S.gems-=p.gems;S.pets[p.id]=1;jingle([660,880,1100])}S.pet=on&&l?null:p.id;save();stable()},!l&&S.gems<p.gems,on?'sel':'']];
    if(l&&l<5)rows.push([`ترقية ${p.n} • ${cost} 💎`,()=>{S.gems-=cost;S.pets[p.id]=l+1;save();stable()},S.gems<cost,'ghost']);
    return rows}),back]);
}
function charms(){
  panel('التمائم',`${wallet()}\nارتدِ تميمتين معاً (${S.charmEq.length}/2). بعضها يسقط من الزعماء.`,[...CHARMS.map(c=>{
    const own=S.charms.includes(c.id),on=charm(c.id);
    return[own?`${on?'✓ ':''}${c.n}: ${c.d}`:`${c.n}: ${c.d} • ${c.gems} 💎`,()=>{
      if(!own){S.gems-=c.gems;S.charms.push(c.id)}
      if(on)S.charmEq=S.charmEq.filter(i=>i!==c.id);else S.charmEq=[...S.charmEq,c.id].slice(-2);
      save();charms()},!own&&S.gems<c.gems,on?'sel':'']}),back]);
}
function dropCharm(){
  const left=CHARMS.filter(c=>!S.charms.includes(c.id));if(!left.length)return;
  const c=left[Math.floor(Math.random()*left.length)];S.charms.push(c.id);if(S.charmEq.length<2)S.charmEq.push(c.id);
  toast('حصلت على تميمة: '+c.n);
}

/* ---------- الإنجازات ولوحة الأبطال ---------- */
const FEATS=[
  ['kill100','مئة وحش',s=>s.stats.kills>=100,15],['kill1000','ألف وحش',s=>s.stats.kills>=1000,100],
  ['elite','صائد النخبة: 10 من وحوش النخبة',s=>s.stats.elites>=10,30],['pots','محطّم الجرار: 40 جرة',s=>s.stats.pots>=40,20],
  ['wave10','صمود: الموجة 10 في الساحة',s=>s.arena>=10,40],['wave25','أسطورة الساحة: الموجة 25',s=>s.arena>=25,150],
  ['pets','صديق الجميع: امتلك كل الرفاق',s=>Object.keys(s.pets).length>=3,50],['charms','جامع التمائم',s=>s.charms.length>=6,60],
  ['tower20','قمة البرج: الطابق 20',s=>s.tower>=20,80],['rich','ثروة: 5000 ذهب',s=>s.gold>=5000,25]
];
function checkFeats(){for(const[id,n,ok,gems]of FEATS)if(!S.ach[id]&&ok(S))achieve(id,n,gems)}
function feats(){
  const rows=FEATS.map(([id,n,,gm])=>`${S.ach[id]?'✓':'◇'} ${n} (${gm} 💎)`).join('\n');
  const board=META.list.map(p=>{const d=p.id===META.cur?S:hydrate(Store.get('noor.save.'+p.id));return{n:p.name,a:d.arena,t:d.tower}}).sort((a,b)=>b.a-a.a||b.t-a.t)
    .map((r,i)=>`${i+1}. ${r.n}: ساحة ${r.a} • برج ${r.t}`).join('\n');
  panel('الإنجازات ولوحة الأبطال',`${rows}\n\nأبطال هذا الجهاز:\n${board}`,[back]);
}
