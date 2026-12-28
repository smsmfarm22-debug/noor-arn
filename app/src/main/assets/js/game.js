'use strict';
/* العالم والحركة والقتال */
const GY=460;                       /* مستوى الأرض */
let L=null,h=null,E=[],shots=[],loot=[],fx=[],t=0,cam=0,shake=0,paused=true,banner='',bt=0;
const Input={x:0,y:0,keys:{},atkHeld:0,up:0};
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const say=m=>{banner=m;bt=170};

const lvl=id=>S.up[id]||0;
const maxHp=()=>100+S.lv*10+CL[S.cls].hp+lvl('vigor')*25+bless('life')*80;
const weapon=()=>WP.find(w=>w.id===S.eq[S.w])||WP[0];
const wdmg=w=>Math.round((w.d*(1+.18*((S.wl[w.id]||1)-1))+CL[S.cls].d+S.lv*2)*(1+bless('might')*.25)*(h&&h.pow&&h.pow.rage?1.6:1)*(charm('berserk')&&h&&h.hp<maxHp()*.4?1.4:1));
const sk=i=>S.tree[S.cls+i];
const canUse=w=>!w.cls||w.cls===S.cls;
function fixLoadout(){S.eq=S.eq.filter(id=>S.own.includes(id)&&canUse(WP.find(w=>w.id===id)));if(!S.eq.length)S.eq=['dagger'];S.w%=S.eq.length}

/* ---------- بناء المناطق ---------- */
function layout(z){
  const Zd=ZONES[z],W=Zd.W,l={W,ground:[[0,W]],plats:[],spikes:[],chests:[],flags:[],npcs:[],relic:null,rune:null,tunnels:[],pads:[],pots:[]};
  const P=(x,y,w,m)=>l.plats.push({x,y,w,m:m||0});
  if(z==='town'){
    P(380,370,90);P(540,285,90);P(700,200,140);
    l.npcs=[[260,'الحكيمة سلمى',elder,'#7d5ba6'],[520,'الحداد برهان',smith,'#8b4a32'],[780,'التاجرة ليلى',shop,'#a8486b'],[1040,'المدرب فارس',trainer,'#3d6b4f'],[1300,'النزل',inn,'#5a6f9a'],[1540,'لوحة المهام',quests,'#8a7a3a'],[1800,'معبد الجواهر',shrine,'#2e8b98'],[2100,'بوابة السفر',gate,'#4a3f8f'],[2360,'مروّضة الرفاق',stable,'#b86a3a']];
  }else if(z==='tower'||z==='temple'||z==='arena'){
    P(250,370,130);P(1220,370,130);P(640,285,120);P(930,285,120);
    if(z==='temple')l.npcs=RUNE_ORDER.map((r,i)=>[[520,820,1120][[2,0,1][i]],PILLAR[r],()=>pillar(r),['#4f9a4b','#7a6d88','#b4634a'][i]]);
  }else{
    const gaps=[[760,900],[1640,1800],[2620,2790],[3420,3580],[4330,4460],[5120,5270]].filter(g=>g[1]<W-700).slice(0,2+Zd.tier);
    let x=0;l.ground=[];for(const g of gaps){l.ground.push([x,g[0]]);x=g[1]}l.ground.push([x,W]);
    for(const g of gaps)P(g[0]+20,385,g[1]-g[0]-40,Zd.tier>1?55:0);
    P(300,370,120);P(480,285,100);P(1150,370,120);P(1320,285,100);P(1480,200,100);
    P(2000,370,110);P(2250,370,110);P(2410,285,100);P(2580,200,90);P(2770,122,140);P(3000,200,80,60);
    P(3850,370,100);P(4010,285,100);P(4170,205,130);
    l.spikes=[[1050,70],[2150,80],[2930,80],[3950,110]].slice(0,1+Zd.tier).map(s=>({x:s[0],w:s[1]}));
    l.chests=[{id:z+'1',x:530,y:285},{id:z+'2',x:1530,y:200},{id:z+'3',x:4235,y:205}];
    l.flags=[1180,2450,3700,W-1100];
    l.relic={x:2830,y:122};
    /* نقش مخفي: خلف ممر منخفض لا يُعبر إلا بالانزلاق */
    l.tunnels=[{x:3060,w:150}];P(3060,GY-190,150);if(RUNES[z])l.rune={x:3300,y:GY};else l.chests.push({id:z+'4',x:3310,y:GY});
    l.pads=[640,2180,4700].map(x=>({x}));P(600,180,130);P(4650,180,130);
    l.chests.push({id:z+'5',x:4715,y:180});
    for(const x of[360,400,1420,2080,2120,3780,4560,5000])if(x<W-500&&solidIn(l,x))l.pots.push({x,y:GY});
  }
  return l;
}
const solidIn=(l,x)=>l.ground.some(g=>x>g[0]+10&&x<g[1]-10);
function foe(x,type,rank,tier,scale){
  const s=[38,62,92][rank],m=scale||1;
  const hp=Math.round((rank===2?520:rank===1?230:38)*tier**1.45*m*(META.opt.easy?.7:1));
  const elite=!rank&&Math.random()<.09;
  if(elite)return{...base(x,type,rank,tier,44,Math.round(hp*2.6)),elite:1};
  return base(x,type,rank,tier,s,hp,m);
}
function base(x,type,rank,tier,s,hp,m=1){
  return{x,y:GY-s*(rank?1.3:1),w:s,h:s*(rank?1.3:1),hp,max:hp,d:Math.round((7+tier*5+rank*4)*(1+(m-1)*.5)*(META.opt.easy?.65:1)),
    type,rank,tier,home:x,vx:0,vy:0,cd:rnd(60,120),stun:0,flash:0,f:-1,tele:0,charge:0,fly:!rank&&type===1&&tier!==1};
}
function load(z,x){
  S.zone=z;L=layout(z);E=[];shots=[];loot=[];fx=[];
  const Zd=ZONES[z];
  B={};if(!['town','tower','temple','arena'].includes(z)){
    const n=9+Zd.tier*3;
    for(let i=0;i<n;i++){
      let fxp=520+i*((L.W-1500)/n)+rnd(-40,40);
      const g=L.ground.find(g=>fxp>g[0]+60&&fxp<g[1]-90);if(!g)fxp+=200;
      E.push(foe(fxp,i%(Zd.tier>2?4:3),0,Zd.tier));
    }
    if(!S.mini[z])E.push(foe(2250,0,1,Zd.tier));
    E.push(foe(L.W-450,0,2,Zd.tier,S.boss[z]?1.4:1));
  }
  if(z==='tower')spawnFloor();
  L.seq=[];L.woke=0;L.wave=0;if(z==='arena')L.next=40;
  h={x:x||120,y:GY-52,vx:0,f:1,vy:0,hp:maxHp(),j:0,on:1,a:0,combo:0,ct:0,slide:0,scd:0,inv:50,charge:0,energy:0,swing:0,walk:0,touched:0,pow:{},shield:0,slip:0};
  pal={x:h.x-40,y:h.y,cd:60,target:null};
  cam=clamp(h.x-viewW()*.4,0,Math.max(0,L.W-viewW()));S.cp=h.x;save();
}
function spawnFloor(){
  const f=S.tower+1,scale=1+f*.16,n=Math.min(7,2+Math.floor(f/2));
  for(let i=0;i<n;i++)E.push(foe(700+i*120,(i+f)%3,0,2,scale));
  if(f%5===0)E.push(foe(1250,0,f%10===0?2:1,2,scale));
  say('الطابق '+f);
}

/* ---------- الأفعال الأربعة ---------- */
function actJump(){
  if(paused)return;
  if(h.on){h.vy=-12.4;h.on=0;h.j=1;tone(260,.14,'square',.04,620);burst(h.x,GYf(),'#eee',6,2)}
  else if(h.j<(S.lv>=3?2:1)+(charm('feather')?1:0)){h.vy=-11;h.j++;tone(380,.14,'square',.04,800);burst(h.x,h.y+50,'#9fe8ff',10,3)}
}
const GYf=()=>h.y+52;
function actSlide(){
  if(paused||h.slide||h.scd)return;
  h.slide=24;h.scd=46-lvl('boots')*3-(charm('swift')?14:0);h.inv=Math.max(h.inv,22);h.charge=0;
  S.stats.slides++;daily('slides');tone(900,.2,'triangle',.06,180);
}
function actSwitch(){
  if(paused)return;
  if(S.eq.length<2)return say('اختر أسلحة إضافية من الحقيبة أو الحداد');
  S.w=(S.w+1)%S.eq.length;h.a=Math.min(h.a,6);h.combo=0;say(weapon().n);tone(520,.08,'square',.05,780);
}
function attackDown(){if(paused)return;Input.atkHeld=1;h.charge=0;swingWeapon()}
function attackUp(){
  if(!Input.atkHeld)return;Input.atkHeld=0;
  if(!paused&&h.charge>28&&h.energy>=100&&sk(0))skill();
  h.charge=0;
}
function swingWeapon(){
  if(h.a>0||h.slide)return;
  const w=weapon();h.combo=h.ct>0?(h.combo+1)%3:0;h.ct=w.cd+22;h.a=w.cd;h.swing=10;
  const last=h.combo===2,mul=last?1.8:1;
  for(const p of[...L.pots])if((p.x-h.x)*h.f>-24&&(p.x-h.x)*h.f<(w.kind==='melee'?w.reach:150)&&Math.abs(p.y-h.y-52)<50)smash(p);
  if(w.kind!=='melee'){
    shots.push({x:h.x+h.f*16,y:h.y+22,vx:h.f*(w.kind==='bow'?12:9),vy:0,d:wdmg(w)*mul,life:55,c:w.c,r:last?9:6,arrow:w.kind==='bow',hit:[],fin:last});
  }else{
    for(const e of[...E]){
      const dx=(e.x+e.w/2-h.x)*h.f;
      if(dx>-24&&dx<w.reach*(last?1.2:1)+e.w/2&&e.y<h.y+66&&e.y+e.h>h.y-24)strike(e,wdmg(w)*mul,h.f*(last?22:8),last);
    }
  }
  tone(last?520:720,.09,'sawtooth',.035,160);
}
function skill(){
  h.energy=0;h.swing=14;
  const d=wdmg(weapon())*(sk(2)?3.4:2.3),c=CL[S.cls].c;
  if(S.cls==='war'){
    for(const e of[...E])if(Math.abs(e.x+e.w/2-h.x)<(sk(2)?230:160))strike(e,d*1.2,Math.sign(e.x-h.x)*40);
    burst(h.x,h.y+25,c,60,11);
  }else for(const v of sk(2)?[-2.2,0,2.2]:[0])shots.push({x:h.x,y:h.y+22,vx:h.f*9.5,vy:v,d:d*(v?.55:1),life:65,c,r:14,pierce:1,hit:[]});
  shake=14;buzz(60);tone(200,.45,'sawtooth',.09,950);
}
function drink(){
  if(paused||!S.potions||h.hp>=maxHp())return;
  S.potions--;h.hp=Math.min(maxHp(),h.hp+80+lvl('flask')*40);jingle([440,660,880]);burst(h.x,h.y+30,'#6fe08a',25,4);save();
}

function smash(p){
  L.pots.splice(L.pots.indexOf(p),1);S.stats.pots++;burst(p.x,p.y-14,'#c98a5a',14,4);tone(240,.12,'square',.06,80);
  const r=Math.random();
  if(r<.3)givePower(Object.keys(POWERS)[Math.floor(Math.random()*4)]);
  else if(r<.38)drop(p.x,p.y-20,'potion',1);
  else for(let i=0;i<4;i++)drop(p.x,p.y-20,'gold',4+ZONES[S.zone].tier*2);
}
/* ---------- الضرر والمكافآت ---------- */
function strike(e,d,knock,fin){
  if(!E.includes(e))return;
  const crit=Math.random()<.06+lvl('luck')*.03+bless('crit')*.15+(S.cls==='arc'&&sk(1)?.18:0);
  d=Math.round(d*(crit?1.9:1)*rnd(.92,1.08));
  e.hp-=d;e.flash=8;e.stun=e.rank?3:14;
  if(!e.rank&&knock)e.x=clamp(e.x+knock,0,L.W-e.w);
  if(fin){S.stats.combos++;daily('combos');shake=Math.max(shake,6)}
  fx.push({x:e.x+e.w/2,y:e.y-4,vx:rnd(-.5,.5),vy:-1.6,l:40,c:crit?'#ff8a3d':'#ffe9a0',txt:(crit?'✸':'')+d,s:crit?24:18});
  burst(e.x+e.w/2,e.y+e.h/2,'#ffd34d',6,4);tone(180,.07,'square',.06,60);
  h.energy=Math.min(100,h.energy+(1+bless('energy'))*(9+lvl('focus')*2)*(S.cls==='mage'&&sk(1)?1.6:1));
  const leech=(S.cls==='shadow'&&sk(1)?.08:0)+bless('leech')*.05;if(leech)h.hp=Math.min(maxHp(),h.hp+d*leech);
  if(e.hp<=0)kill(e);
}
function drop(x,y,kind,n){loot.push({x,y,vx:rnd(-3,3),vy:rnd(-8,-4),kind,n,life:900})}
function kill(e){
  E.splice(E.indexOf(e),1);
  const Zd=ZONES[S.zone],r=e.rank,luck=1+lvl('luck')*.12;
  S.stats.kills++;daily('kills');
  if(charm('vamp'))h.hp=Math.min(maxHp(),h.hp+maxHp()*.04);
  if(e.elite){S.stats.elites++;for(let i=0;i<3;i++)drop(e.x+e.w/2,e.y,'gem',1);if(Math.random()<.4)givePower('rage')}
  S.xp+=Math.round([18,90,240][r]*(1+(e.tier-1)*.5));
  while(S.xp>=S.lv*60){S.xp-=S.lv*60;S.lv++;S.pts++;h.hp=maxHp();say('مستوى جديد! +1 نقطة مهارة');jingle([392,494,587,784]);burst(h.x,h.y,'#8ab4ff',40,7)}
  S.mats[Zd.mat]=(S.mats[Zd.mat]||0)+[1,4,10][r];
  const cx=e.x+e.w/2;
  for(let i=0;i<[2,6,12][r];i++)drop(cx,e.y+e.h/2,'gold',Math.round((3+e.tier*2)*luck*(charm('greed')?1.35:1)*(S.pet==='fox'?1+petLv()*.08:1)));
  const gems=r===2?15:r===1?6:Math.random()<.1*luck?1:0;
  for(let i=0;i<gems;i++)drop(cx,e.y+e.h/2,'gem',1);
  if(!r&&Math.random()<.06)drop(cx,e.y,'potion',1);
  burst(cx,e.y+e.h/2,'#c9405a',r?70:20,r?9:4);shake=Math.max(shake,r*8+3);tone(300,.3,'sawtooth',.07,40);
  if(r)jingle([392,523,659,784]);
  if(S.zone==='tower'){if(!E.length)floorCleared();return}
  if(S.zone==='arena'){if(!E.length&&!L.next)arenaCleared();return}
  if(r===1){if(!S.mini[S.zone])dropCharm();S.mini[S.zone]=1;say('هُزم '+Zd.mini)}
  if(r===2){
    if(!h.touched)achieve('clean','دون خدش',20);
    if(S.zone==='temple')return templeWon();
    const first=!S.boss[S.zone];
    if(S.zone==='castle'&&first)return ending();
    S.boss[S.zone]=1;if(first)dropCharm();save();
    if(first)talk([['بعد المعركة',Zd.out]],()=>{load('town');say('عدت إلى المدينة')});else say('هزمت '+Zd.boss+' من جديد');
  }
  if(S.stats.kills>=50)achieve('hunt','صياد الوحوش',15);
  if(S.stats.kills>=300)achieve('slayer','قاهر الظلام',60);
  save();
}
function floorCleared(){
  S.tower++;S.gems+=S.tower%5===0?15:2;S.gold+=20+S.tower*5;save();
  say(`اكتمل الطابق ${S.tower}`);jingle([659,880,1047]);h.hp=Math.min(maxHp(),h.hp+maxHp()*.25);
  L.next=120;
}
function achieve(id,name,gems){if(!S.ach[id]){S.ach[id]=name;S.gems+=gems;say(`إنجاز: ${name} (+${gems} جوهرة)`)}}
function hurt(d){
  if(h.inv>0)return;
  if(h.shield){h.shield--;h.inv=45;burst(h.x,h.y+24,'#6fc8ff',20,5);tone(500,.2,'triangle',.08,200);return}
  const red=Math.max(.25,1-lvl('armor')*.05-bless('iron')*.18-(S.cls==='war'&&sk(1)?.3:0));
  h.hp-=Math.round(d*red);h.inv=55;h.touched=1;shake=10;buzz(40);h.charge=0;
  burst(h.x,h.y+24,'#e5484d',14,4);tone(140,.22,'sawtooth',.09,50);
  if(h.hp<=0)die();
}
function die(){
  h.hp=0;S.stats.deaths++;const z=S.zone,x=S.cp;save();
  panel('سقطت','لا بأس. انهض وحاول من جديد.',[['انهض من آخر راية',()=>{closePanel();load(z,x)}],['ارجع إلى المدينة',()=>{closePanel();load('town')}],
    ['أكمل هنا (10 جواهر)',()=>{S.gems-=10;closePanel();h.hp=maxHp();h.inv=150;if(h.y>540){h.y=200;h.x=S.cp}h.vy=0;save()},S.gems<10]],true);
}

/* ---------- التفاعل ---------- */
function nearby(){
  if(!L)return null;
  for(const n of L.npcs)if(Math.abs(n[0]-h.x)<55&&h.y>GY-110)return{label:n[1],go:n[2]};
  if(S.zone!=='town'&&h.x<110&&h.y>GY-110)return{label:'العودة إلى المدينة',go:()=>load('town',2100)};
  for(const c of L.chests)if(!S.chests.includes(c.id)&&Math.abs(c.x-h.x)<45&&Math.abs(c.y-h.y-52)<30)return{label:'افتح الصندوق',go:()=>openChest(c)};
  return null;
}
function interact(){if(paused)return;const n=nearby();if(n)n.go()}
function openChest(c){
  S.chests.push(c.id);S.stats.chests++;daily('chests');
  const gems=4+ZONES[S.zone].tier*2;for(let i=0;i<gems;i++)drop(c.x,c.y-20,'gem',1);
  for(let i=0;i<8;i++)drop(c.x,c.y-20,'gold',10*ZONES[S.zone].tier);
  jingle([523,659,784,1047]);save();
}
function daily(id){
  const day=new Date().toLocaleDateString('en-CA');
  if(!S.daily||S.daily.day!==day)S.daily={day,n:{},got:[]};
  if(id)S.daily.n[id]=(S.daily.n[id]||0)+1;
}
function checkQuest(){
  const q=QUESTS[S.q];if(!q||q.get(S)<q.need)return;
  S.q++;for(const k in q.r)S[k]+=q.r[k];
  say(`اكتملت المهمة: ${q.n}`+(q.r.gems?` (+${q.r.gems} جوهرة)`:''));jingle([523,784,1047]);save();
}

/* ---------- التحديث ---------- */
function burst(x,y,c,n=12,sp=4){for(let i=0;i<n;i++)fx.push({x,y,vx:rnd(-sp,sp),vy:rnd(-sp,sp*.3),l:30,c,s:rnd(2,6)})}
const solidAt=x=>L.ground.some(g=>x>g[0]-8&&x<g[1]+8);
const bossNear=()=>!!L&&E.some(e=>e.rank&&Math.abs(e.x-h.x)<550);
const platX=(p,at)=>p.x+(p.m?Math.sin(at/60)*p.m:0);

function step(){
  t++;
  for(const k of['a','ct','slide','scd','inv','swing'])if(h[k]>0)h[k]--;
  const k=Input.keys;
  let mv=Input.x;if(k.KeyA||k.ArrowLeft)mv=-1;if(k.KeyD||k.ArrowRight)mv=1;
  if(Math.abs(mv)<.18)mv=0;
  if(mv&&!h.slide)h.f=Math.sign(mv);
  if(Input.atkHeld){h.charge++;if(h.a===0&&!(sk(0)&&h.energy>=100))swingWeapon()}
  /* دفع المقبض للأعلى يتفاعل مع ما حولك */
  const up=Input.y<-.75;if(up&&!Input.up)interact();Input.up=up;
  if(paused)return;

  for(const id in h.pow)if(--h.pow[id]<=0)delete h.pow[id];
  const speed=(4.4+lvl('boots')*.28)*(1+bless('wind')*.12)*(h.pow.haste?1.35:1);
  /* الجليد زلق */
  h.slip=S.zone==='ice'&&h.on?h.slip+(mv*speed-h.slip)*.07:mv*speed;
  let nx=h.x+(h.slide?h.f*(speed+5.5):h.slip);
  if(S.zone==='desert'&&t%600>420&&!h.slide)nx-=1.9;
  if(S.zone==='desert'&&t%600===420)say('عاصفة رملية!');
  if(S.zone==='ice'&&t%75===0)shots.push({x:h.x+rnd(-260,320),y:-40,vx:0,vy:4,g:.14,d:26,life:200,foe:1,r:9,c:'#bfefff',ice:1});
  /* الممر المنخفض: لا يمكن دخوله إلا منزلقاً */
  for(const u of L.tunnels){
    const inside=nx>u.x&&nx<u.x+u.w&&h.y+52>GY-186&&h.y<GY-34;
    if(inside&&!h.slide){if(h.x>u.x&&h.x<u.x+u.w)h.slide=2;else nx=h.x}
  }
  h.x=clamp(nx,18,L.W-18);
  if(mv&&h.on)h.walk+=.28*Math.abs(mv);
  const old=h.y+52;h.vy=Math.min(14,h.vy+.62);h.y+=h.vy;h.on=0;
  for(const p of L.plats){
    const px=platX(p,t),dx=px-platX(p,t-1);
    if(h.vy>=0&&old<=p.y+2&&h.y+52>=p.y&&h.x>px-10&&h.x<px+p.w+10){h.y=p.y-52;h.vy=0;h.on=1;h.j=0;h.x+=dx}
  }
  if(solidAt(h.x)&&old<=GY+2&&h.y+52>=GY){h.y=GY-52;h.vy=0;h.on=1;h.j=0}
  if(h.y>620){h.inv=0;h.hp=0;return die()}

  for(const p of L.pads)if(h.on&&h.y>GY-60&&Math.abs(h.x-p.x)<26){h.vy=-18.5;h.on=0;h.j=1;p.t=t;tone(200,.25,'sine',.12,900);burst(p.x,GY,'#8affc1',16,4)}
  updatePet();
  for(const c of L.flags)if(h.x>c&&S.cp<c){S.cp=c;h.hp=maxHp();save();say('حُفظ التقدم');jingle([523,784])}
  if(h.on&&h.y>GY-60)for(const s of L.spikes)if(h.x>s.x&&h.x<s.x+s.w&&!h.slide)hurt(10+ZONES[S.zone].tier*5);
  if(L.relic&&!S.relics.includes(S.zone)&&Math.abs(h.x-L.relic.x)<40&&Math.abs(h.y+52-L.relic.y)<40){S.relics.push(S.zone);S.gems+=10;save();say('وجدت أثراً مخفياً! +10 جواهر');jingle([659,880,1109,1319])}
  if(L.rune&&!S.runes.includes(S.zone)&&Math.abs(h.x-L.rune.x)<30&&h.y>GY-90){
    S.runes.push(S.zone);S.gems+=15;save();jingle([440,554,659,880]);
    talk([['نقش قديم',RUNES[S.zone]+`\n\nجمعت ${S.runes.length} من 3 نقوش.`+(S.runes.length===3?'\nاهتزّت بوابة السفر... ظهر طريق جديد!':'')]]);
  }
  if(L.next&&--L.next===0){if(S.zone==='tower')load('tower');else{L.next=0;L.wave?chooseBlessing():arenaWave()}}

  for(const e of[...E])updateFoe(e);
  for(const s of[...shots]){
    s.x+=s.vx;s.y+=s.vy||0;let dead=--s.life<=0;
    if(s.g)s.vy+=s.g;
    if(s.foe){if(Math.abs(s.x-h.x)<14+s.r&&s.y>h.y+(h.slide?32:0)-s.r&&s.y<h.y+52+s.r){hurt(s.d);dead=true}}
    else for(const e of[...E])if(!s.hit.includes(e)&&s.x>e.x-s.r&&s.x<e.x+e.w+s.r&&s.y>e.y-s.r&&s.y<e.y+e.h+s.r){
      s.hit.push(e);strike(e,s.d,Math.sign(s.vx)*8,s.fin);if(!s.pierce){dead=true;break}}
    if(dead){const i=shots.indexOf(s);if(i>=0)shots.splice(i,1)}
  }
  for(const o of[...loot]){
    const dx=h.x-o.x,dy=h.y+25-o.y,d=Math.hypot(dx,dy);
    if(d<(h.pow.magnet?700:S.pet==='fox'?200+petLv()*30:130)&&o.life<880){o.x+=dx/d*9;o.y+=dy/d*9}
    else{o.vy+=.45;o.x+=o.vx;o.y+=o.vy;if(o.y>GY-8&&solidAt(o.x)){o.y=GY-8;o.vy*=-.4;o.vx*=.7}}
    if(d<24){if(o.kind==='gold')S.gold+=o.n;else if(o.kind==='gem')S.gems+=o.n;else S.potions+=o.n;tone(o.kind==='gem'?1320:988,.07,'triangle',.06);loot.splice(loot.indexOf(o),1)}
    else if(--o.life<=0||o.y>700){
      if(o.kind==='gold')S.gold+=o.n;else if(o.kind==='gem')S.gems+=o.n;loot.splice(loot.indexOf(o),1)}
  }
  if(t%30===0){checkQuest();checkFeats()}
  const max=Math.max(0,L.W-viewW());
  cam+=(clamp(h.x-viewW()*(h.f>0?.4:.6),0,max)-cam)*.09;
}
function fire(e,vx,vy,extra){shots.push({x:e.x+e.w/2,y:e.y+e.h*.45,vx,vy,d:e.d,life:150,foe:1,r:e.rank?11:7,c:'#ff6b4a',...extra})}
function updateFoe(e){
  if(e.flash)e.flash--;
  const dx=h.x-(e.x+e.w/2),dist=Math.abs(dx),near=S.zone==='arena'||dist<(e.rank?600:340),spd=1+e.tier*.18+(e.rank?.2:0);
  if(e.stun>0){e.stun--;}
  else{
    if(near)e.f=Math.sign(dx)||1;
    const ranged=!e.rank&&e.type===2;
    if(e.type===3&&!e.rank){
      if(e.fuse){if(--e.fuse===0){burst(e.x+e.w/2,e.y+e.h/2,'#ff9a3d',50,9);shake=12;tone(80,.4,'sawtooth',.12,30);if(Math.hypot(h.x-e.x-e.w/2,h.y+26-e.y-e.h/2)<105)hurt(e.d*1.7);E.splice(E.indexOf(e),1);if(S.zone==='arena'&&!E.length&&!L.next)arenaCleared()}return}
      if(dist<70&&Math.abs(h.y+52-e.y-e.h)<60){e.fuse=45;tone(880,.4,'square',.05,1300);return}
    }
    let vx=near?e.f*spd:Math.sin(t/60+e.home)*.7;
    if(ranged&&near)vx=dist<200?-e.f*spd*.7:dist>300?e.f*spd:0;
    if(e.charge>0){e.charge--;vx=e.f*9}
    else if(e.tele>0)vx=0;
    const nx=e.x+vx;
    if(e.fly||(solidAt(nx+6)&&solidAt(nx+e.w-6)))e.x=clamp(nx,0,L.W-e.w);else e.charge=0;
    if(ranged&&near&&--e.cd<=0){e.cd=130-e.tier*10;const a=Math.atan2(h.y+25-e.y-e.h*.45,dx);fire(e,Math.cos(a)*4.6,Math.sin(a)*4.6)}
    if(e.rank&&near){
      if(e.tele>0){if(--e.tele===0)bossMove(e)}
      else if(--e.cd<=0){e.move=(e.move==null?0:e.move+1)%(e.rank===2?4:2);e.tele=38;tone(120,.3,'sawtooth',.06,240)}
    }
  }
  if(e.fly){const ty=near?h.y-4+Math.sin(t/18)*24:300+Math.sin(t/30+e.home)*40;e.y+=(ty-e.y)*.022}
  else{
    const was=e.vy;e.vy+=.6;e.y+=e.vy;
    if(e.y>=GY-e.h){e.y=GY-e.h;e.vy=0;
      if(e.slam&&was>2){e.slam=0;shake=14;for(const d of[-1,1])shots.push({x:e.x+e.w/2,y:GY-10,vx:d*6,vy:0,d:e.d,life:80,foe:1,r:10,c:'#ffb347'})}
      else if(!e.rank&&e.type===0&&near&&dist<130&&e.vy===0&&t%70===0)e.vy=-9;
    }
  }
  if(!e.stun&&h.x+12>e.x+4&&h.x-12<e.x+e.w-4&&h.y+52>e.y+4&&h.y+(h.slide?30:0)<e.y+e.h){if(charm('thorns')&&h.inv===0){hurt(e.d);strike(e,wdmg(weapon())*.8,0)}else hurt(e.d)}
}
function bossMove(e){
  const angry=e.hp<e.max/2;e.cd=angry?55:95;
  const m=e.move;
  if(m===0){const n=e.rank===2?(angry?5:3):2;for(let i=0;i<n;i++)fire(e,e.f*5,(i-(n-1)/2)*1.5)}
  else if(m===1){e.charge=34}
  else if(m===2){e.vy=-13;e.slam=1;e.y-=2}
  else{
    if(angry&&E.length<14){for(const d of[-1,1])E.push(foe(clamp(e.x+d*130,40,L.W-90),0,0,e.tier))}
    for(let i=0;i<6;i++)shots.push({x:h.x+(i-2.5)*110+rnd(-30,30),y:-20-i*30,vx:0,vy:3,d:e.d,life:200,foe:1,r:9,c:'#c77dff'});
  }
}

/* ---------- المعبد المخفي ---------- */
function pillar(r){
  if(S.boss.temple)return say('الأعمدة هادئة الآن');
  if(L.woke)return;
  L.seq.push(r);tone(330+RUNE_ORDER.indexOf(r)*110,.6,'sine',.12);burst(h.x,h.y,'#9fe8ff',20,5);
  const i=L.seq.length-1;
  if(L.seq[i]!==RUNE_ORDER[i]){L.seq=[];say('ترتيب خاطئ... استيقظ الحراس!');shake=12;for(let n=0;n<3;n++)E.push(foe(300+n*520,n,0,3));return}
  say(`${PILLAR[r]} أضاء (${L.seq.length}/3)`);
  if(L.seq.length===3){L.woke=1;E.push(foe(1350,0,2,4,1.25));say('ظهر ظل النور!')}
}
function templeWon(){
  const first=!S.boss.temple;S.boss.temple=1;
  if(first){S.own.push('light');S.wl.light=1;S.eq=['light',...S.eq].slice(0,3);S.w=0;S.gems+=100;achieve('echo','كاشف الأصداء',100)}
  save();talk([['ظل النور','كنتُ الجزء الذي خافه الملك من نفسه. خذ النصل... واحمِ الفجر.'],['الراوي','حصلت على «نصل النور»، أقوى سلاح في أرن.']],()=>load('town'));
}
function ending(){
  const choose=spare=>{
    S.boss.castle=1;closePanel();
    const good=S.relics.length>2&&spare;
    const [n,x]=good?['فجر أرن (النهاية الحقيقية)','رأى مالك تذكارات ابنته فبكى، وأعاد بيديه لحم البلورة.']:S.cls==='none'?['البطل العادي (نهاية سرية)','بلا فئة ولا لقب، هزمت ملكاً.']:spare?['الرحمة الناقصة','عفوت عنه، لكن قلبه بقي مظلماً. عاد النور خافتاً.']:['العرش الرمادي','سقط الملك وبقي العرش خالياً... وبدأت الشظايا تهمس لك أنت.'];
    achieve('end'+n,n,30);load('town');
    panel(n,x+'\n\nانفتح لك «برج الشظايا» من بوابة السفر: طوابق بلا نهاية.\nويقال إن في المناطق نقوشاً لا يراها إلا من ينزلق تحت الصخر...',[['تابع',closePanel]]);
  };
  talk([['الملك مالك',ZONES.castle.out]],()=>panel('القرار','ماذا تفعل بالملك؟',[['اعفُ عنه',()=>choose(1)],['أنهِ حكمه',()=>choose(0)]],true));
}
