'use strict';
/* الرسم: كل الأشكال مرسومة بالكود */
const CV=document.getElementById('c'),g=CV.getContext('2d');
let VW=960,VH=540,sc=1,offY=0;
const viewW=()=>VW;
function resize(){
  const r=Math.min(2,window.devicePixelRatio||1),w=window.innerWidth,hh=window.innerHeight;
  CV.width=w*r;CV.height=hh*r;
  sc=Math.min(CV.height/540,CV.width/780);VW=CV.width/sc;VH=CV.height/sc;offY=VH-540;
}
addEventListener('resize',resize);resize();
const R=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x,y,w,hh)};
const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const line=(c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};
const T=(s,x,y,c='#fff',n=16)=>{g.font=`bold ${n}px Tahoma,sans-serif`;g.textAlign='center';g.direction='rtl';g.lineWidth=3;g.strokeStyle='#000a';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)};

function background(){
  const z=ZONES[S.zone],s=g.createLinearGradient(0,-offY,0,540);s.addColorStop(0,z.sky[0]);s.addColorStop(1,z.sky[1]);R(0,-offY,VW,VH,s);
  g.globalAlpha=.9;dot(VW*.78-cam*.02%40,90,36,S.zone==='castle'?'#ff9a6a':'#fff3c4');g.globalAlpha=1;
  for(const[sp,col,y]of[[.15,'#0002',220],[.35,'#0003',285],[.6,'#0004',350]]){
    const first=Math.floor(cam*sp/220)-1;
    for(let i=first;i<first+Math.ceil(VW/220)+3;i++){
      const x=i*220-cam*sp,hh=y+((i*67%90)+90)%90;g.fillStyle=col;g.beginPath();g.moveTo(x,GY+20);
      if(S.zone==='forest'){g.lineTo(x+40,hh);g.lineTo(x+20,hh);g.lineTo(x+70,hh-80);g.lineTo(x+120,hh);g.lineTo(x+100,hh);g.lineTo(x+140,GY+20)}
      else if(S.zone==='desert'){g.quadraticCurveTo(x+110,hh-60,x+240,GY+20)}
      else if(S.zone==='castle'||S.zone==='town'||S.zone==='arena'){g.lineTo(x,hh);for(let k=0;k<5;k++){g.lineTo(x+k*24,hh-(k%2?0:18));g.lineTo(x+(k+1)*24,hh-(k%2?0:18))}g.lineTo(x+120,GY+20)}
      else{g.lineTo(x+40,hh);g.lineTo(x+70,hh-90);g.lineTo(x+95,hh-10);g.lineTo(x+150,GY+20)}
      g.fill();
    }
  }
}
function block(x,y,w,hh,c){
  R(x,y,w,hh,'#2f2632');R(x,y,w,9,c);R(x,y+9,w,3,'#0006');
  for(let i=x+14;i<x+w-10;i+=38)R(i,y+20+(i%3)*9,12,6,'#ffffff12');
}
function hero(){
  const gold=META.golden,c=gold?'#d9a520':CL[S.cls].c,f=h.f,q=Math.sin(h.walk)*8*(h.on?1:0);
  g.save();g.translate(h.x,h.y+52);
  g.fillStyle='#0005';g.beginPath();g.ellipse(0,h.on?0:GY-h.y-52,18,5,0,0,7);if(solidAt(h.x))g.fill();
  if(h.inv%8>4&&!h.slide)g.globalAlpha=.4;
  g.scale(f,1);
  if(h.slide){g.translate(0,-2);g.rotate(-1.25);g.translate(0,6)}
  poly('#7a2f3a',-6,-36,-22-Math.abs(q),-8+Math.sin(t/8)*3,-3,-12);
  line('#2a2230',7,-4,-16,-6+q,-1);line('#2a2230',7,4,-16,6-q,-1);
  poly(c,-12,-15,-9,-37,9,-37,12,-15);line('#ffe08a',3,-11,-19,11,-19);
  dot(0,-44,10,'#e8c39e');dot(5,-45,2,'#222');
  if(S.cls==='war')poly('#b8bec8',-11,-45,-9,-56,9,-56,11,-48);
  else if(S.cls==='mage')poly('#35508f',-17,-50,17,-50,-4,-74);
  else if(S.cls==='arc'||S.cls==='shadow')poly(c,-13,-38,-11,-56,6,-58,13,-49,-3,-48);
  else poly(gold?'#ffe27a':'#5a3b22',-11,-44,-10,-55,6,-56,11,-48);
  const w=weapon(),p=h.swing/10;
  g.translate(9,-26);g.rotate(h.swing?-.7+(1-p)*2.6:.55);
  if(w.kind==='bow'){g.rotate(-.55);g.strokeStyle=w.c;g.lineWidth=3;g.beginPath();g.arc(0,0,18,-1.4,1.4);g.stroke();line('#ddd',1,3,-18,3,18)}
  else if(w.kind==='staff'){line('#8a5a30',4,0,16,0,-26);dot(0,-30,6+Math.sin(t/8),w.c)}
  else if(w.id==='axe'){line('#8a5a30',4,0,6,0,-30);poly(w.c,0,-30,16,-36,18,-18,0,-20)}
  else if(w.id==='scythe'){line('#4a3050',4,0,8,0,-34);poly(w.c,0,-34,24,-30,30,-16,16,-27,0,-28)}
  else{const len=w.id==='dagger'?18:30;line(w.c,w.id==='dagger'?4:5,0,0,0,-len);line('#d9a441',4,-7,-1,7,-1)}
  g.restore();
  if(h.swing&&w.kind==='melee'){g.globalAlpha=h.swing/11;g.strokeStyle=w.c;g.lineWidth=h.combo===2?11:6;g.beginPath();g.arc(h.x,h.y+26,w.reach*.72,f>0?-1.25:Math.PI-.95,f>0?.95:Math.PI+1.25);g.stroke();g.globalAlpha=1}
  if(Input.atkHeld&&sk(0)&&h.energy>=100&&h.charge>6){const p2=Math.min(1,h.charge/28);g.strokeStyle=CL[S.cls].c;g.lineWidth=5;g.beginPath();g.arc(h.x,h.y+26,42,-1.57,-1.57+p2*6.283);g.stroke()}
}
function monster(e){
  const z=S.zone,s=Math.sin(t/8+e.home);
  g.save();g.translate(e.x+e.w/2,e.y+e.h);
  g.fillStyle='#0005';g.beginPath();g.ellipse(0,e.fly?GY-e.y-e.h:0,e.w*.55,5,0,0,7);g.fill();
  g.scale(e.f*e.w/40,e.h/50);
  if(e.tele){g.shadowColor='#ff3b3b';g.shadowBlur=20+10*Math.sin(t)}
  const tint=c=>e.flash>4?'#fff':c;
  if(e.rank){
    const col={desert:'#b8862f',ice:'#3f6fb8',arena:'#8a2f4a',forest:'#2f6b3a',cave:'#3f8fae',castle:'#4a1f4f',tower:'#35457f',temple:'#155a63'}[z]||'#555';
    poly(tint('#2a1a26'),-20,0,-24,-24,-12,-20);poly(tint('#2a1a26'),20,0,24,-24,12,-20);
    poly(tint(col),-16,0,-19,-34,-8,-42,8,-42,19,-34,16,0,6,-8,-6,-8);
    dot(0,-40,11,tint('#77708a'));
    for(const d of[-1,1])poly(tint(e.rank===2?'#ffd34d':'#ddd2c0'),d*5,-48,d*19,-62,d*11,-43);
    for(const i of[-1,7])dot(i,-41,2.6,'#ff3b3b');
    if(e.rank===2){poly('#ffd34d',-9,-49,-8,-60,-3,-53,0,-63,3,-53,8,-60,9,-49);dot(0,-22,5,'#9fe8ff')}
    line(tint('#c8ccd6'),4,17,-24,30,-44+s*4);
  }else if(e.type===0){
    const c=tint({desert:'#a8632a',ice:'#eef8ff',arena:'#8a5a5a',forest:'#8a8078',cave:'#d8d0bc',castle:'#2f3040',tower:'#5a68a0',temple:'#2f7b80'}[z]||'#777');
    if(z==='cave'){line(c,4,-9+s*3,0,0,-16,9-s*3,0);line(c,4,0,-16,0,-34);for(const i of[-30,-24])line(c,2,-9,i,9,i);dot(0,-41,9,c);dot(4,-42,2.5,'#222')}
    else if(z==='forest'||z==='ice'){poly(c,-20,-14,-12,-30,8,-28,12,-42,18,-32,27,-24,12,-18,8,-10);for(const i of[-14,-6,3,9])line('#4d4843',4,i,-14,i+s*(i%2?5:-5),0);poly(c,-18,-22,-30,-36,-12,-28);dot(15,-30,2,'#ff4d4d')}
    else{poly(c,-12,0,-13,-32,13,-32,12,0);dot(0,-40,10,'#8f93a8');R(-2,-43,12,4,'#ff3b3b');line('#ccd',4,12,-18,25,-38+s*3)}
  }else if(e.type===1){
    if(e.fly){const u=Math.sin(t/4)*14,c=tint(z==='castle'?'#cfe6ff':z==='desert'?'#8a5a2a':z==='ice'?'#8fd4ff':'#4a3664');poly(c,0,-25,-30,-42-u,-21,-22,-12,-28,0,-12,12,-28,21,-22,30,-42-u);dot(0,-28,10,c);for(const i of[-3,4])dot(i,-30,2.2,'#ff5252')}
    else{for(let i=0;i<4;i++)for(const d of[-1,1])line('#241a2b',3,0,-18,d*(14+i*4),-34+i*5+s*2,d*(18+i*3),0);dot(-8,-20,15,tint('#5a3560'));dot(9,-18,10,tint('#452a50'));for(const i of[6,12])dot(i,-21,2,'#ff3b3b')}
  }else if(e.type===3){
    const lit=e.fuse&&e.fuse%8<4;dot(0,-18,17,lit?'#fff':tint('#3a2c34'));dot(0,-18,11,lit?'#ffd34d':'#ff6a3d');line('#8a6a4a',3,2,-34,9,-44);dot(9,-45,3+s,'#ffd34d');
    for(const i of[-6,6])dot(i,-21,2.4,'#fff');line('#2a2230',4,-7,-4,-10,0);line('#2a2230',4,7,-4,10,0);
  }else{
    const c=tint({desert:'#d9b25a',ice:'#5a8ad8',arena:'#a8486b',forest:'#4f7a32',cave:'#5e4a8a',castle:'#8c2f2f',tower:'#6b4f9a',temple:'#1f8a7a'}[z]||'#777');
    poly(c,-15,0,-7,-34,7,-34,15,0);dot(0,-38,10,c);poly('#15101c',-4,-44,9,-42,7,-31,-4,-31);
    for(const i of[0,6])dot(i,-38,1.8,'#ffd34d');line('#8a5a30',3,13,0,15,-36);dot(15,-41,4+s,'#ff8a5a');
  }
  g.restore();
  if(e.elite){g.strokeStyle='#ffd34d';g.lineWidth=2;g.beginPath();g.ellipse(e.x+e.w/2,e.y+e.h,e.w*.7,8,0,0,7);g.stroke();T('نخبة',e.x+e.w/2,e.y-14,'#ffd34d',12)}
  if(e.tele)T('!',e.x+e.w/2,e.y-34,'#ff5a4d',30);
  if(!e.rank&&e.hp<e.max){R(e.x,e.y-10,e.w,5,'#222');R(e.x,e.y-10,e.w*Math.max(0,e.hp)/e.max,5,'#e5484d')}
}
function gemShape(x,y,r){poly('#5ff0ff',x,y-r,x+r,y-r*.2,x,y+r,x-r,y-r*.2);poly('#d8fdff',x,y-r,x+r*.4,y-r*.2,x-r*.4,y-r*.2)}
function draw(){
  g.setTransform(1,0,0,1,0,0);
  if(!L){R(0,0,CV.width,CV.height,'#141735');return}
  g.setTransform(sc,0,0,sc,0,offY*sc);
  if(shake>0){if(META.opt.shake)g.translate(rnd(-shake,shake)*.5,rnd(-shake,shake)*.5);shake--}
  background();
  const z=ZONES[S.zone];
  g.save();g.translate(-cam,0);
  for(const a of L.ground)block(a[0],GY,a[1]-a[0],90,z.gr);
  for(const p of L.plats)block(platX(p,t),p.y,p.w,18,p.m?'#d9a441':z.gr);
  for(const s of L.spikes)for(let x=s.x;x<s.x+s.w;x+=14)poly('#d8d8e0',x,GY,x+7,GY-18,x+14,GY);
  for(const u of L.tunnels){R(u.x,GY-190,u.w,156,'#2a222c');R(u.x,GY-40,u.w,6,z.gr);T('انزلق »',u.x+u.w/2,GY-60,'#ffffffaa',16)}
  if(L.rune&&!S.runes.includes(S.zone)){g.globalAlpha=.6+.4*Math.sin(t/15);T('ᚱ',L.rune.x,GY-18,'#7ff5ff',34);g.globalAlpha=1}
  if(L.relic&&!S.relics.includes(S.zone))T('✦',L.relic.x,L.relic.y-16+Math.sin(t/20)*4,'#fff27a',34);
  for(const c of L.chests){const open=S.chests.includes(c.id);R(c.x-17,c.y-22,34,22,open?'#5a4632':'#9a6a2f');R(c.x-18,c.y-(open?36:26),36,8,'#c99a4a');if(!open)R(c.x-4,c.y-20,8,9,'#ffe08a')}
  for(const c of L.flags){R(c,GY-60,5,60,'#222');poly(S.cp>=c?'#ffd34d':'#999',c+5,GY-60,c+38,GY-50,c+5,GY-38)}
  for(const[x,n,,col]of L.npcs){
    if(S.zone==='town'){R(x-62,GY-135,124,135,'#5d4337');R(x-50,GY-115,24,26,'#ffcf6a');R(x+28,GY-115,24,26,'#ffcf6a');poly(col,x-78,GY-135,x,GY-205,x+78,GY-135);
      poly(col,x-12,GY,x-9,GY-36,x+9,GY-36,x+12,GY);dot(x,GY-44,9,'#e8c39e');dot(x-4,GY-45,1.8,'#222');T(n,x,GY-214,'#fff',15)}
    else{const lit=L.seq.some(r=>PILLAR[r]===n)||S.boss.temple;R(x-18,GY-130,36,130,'#3a555c');R(x-26,GY-145,52,18,col);dot(x,GY-85,11,lit?'#b8fbff':'#1a2b30');T(n,x,GY-154,'#fff',13)}
  }
  if(S.zone!=='town'){R(40,GY-90,50,90,'#2b2140');dot(65,GY-90,25,'#2b2140');g.globalAlpha=.7;dot(65,GY-55,16+Math.sin(t/10)*3,'#8ad8ff');g.globalAlpha=1;T('المدينة',65,GY-125,'#fff',13)}
  for(const p of L.pads){const sq=t-(p.t||-99)<10?5:0;R(p.x-24,GY-8+sq,48,8-sq,'#2f9a6a');R(p.x-20,GY-12+sq,40,4,'#8affc1')}
  for(const p of L.pots){poly('#a8683a',p.x-9,p.y,p.x-14,p.y-16,p.x-7,p.y-28,p.x+7,p.y-28,p.x+14,p.y-16,p.x+9,p.y);R(p.x-9,p.y-31,18,5,'#c98a5a');R(p.x-13,p.y-17,26,3,'#ffd34d88')}
  for(const e of E)monster(e);
  for(const o of loot){if(o.kind==='gem')gemShape(o.x,o.y,8);else if(o.kind==='gold'){dot(o.x,o.y,6,'#ffcf3f');dot(o.x,o.y,3,'#fff1a8')}else{R(o.x-5,o.y-6,10,12,'#e5484d');R(o.x-3,o.y-10,6,4,'#ddd')}}
  hero();drawPet();
  if(h.shield){g.strokeStyle='#6fc8ffaa';g.lineWidth=3;g.beginPath();g.arc(h.x,h.y+26,36+Math.sin(t/8)*2,0,7);g.stroke()}
  for(const s of shots){
    if(s.arrow){const d=Math.sign(s.vx);line(s.c,3,s.x-d*22,s.y,s.x,s.y);poly('#fff',s.x,s.y-4,s.x+d*9,s.y,s.x,s.y+4)}
    else{g.globalAlpha=.35;dot(s.x,s.y,s.r*1.8,s.c);g.globalAlpha=1;dot(s.x,s.y,s.r,s.c);dot(s.x,s.y,s.r*.45,'#fff')}
  }
  fx=fx.filter(p=>p.l>0).slice(-350);
  for(const p of fx){if(!paused){p.l--;p.x+=p.vx;p.y+=p.vy;if(!p.txt)p.vy+=.14}g.globalAlpha=Math.min(1,p.l/18);p.txt?T(p.txt,p.x,p.y,p.c,p.s):R(p.x-p.s/2,p.y-p.s/2,p.s,p.s,p.c)}
  g.globalAlpha=1;g.restore();
  /* جسيمات الجو */
  const amb={desert:'#ffe0a0',ice:'#ffffff',arena:'#ff6a8a',town:'#ffe08a',forest:'#c6f06a',cave:'#9fe8ff',castle:'#ff7a3a',tower:'#c9d4ff',temple:'#7fffe0'}[S.zone];
  const storm=S.zone==='desert'&&t%600>420,snow=S.zone==='ice';
  if(storm){g.globalAlpha=.18;R(0,-offY,VW,VH,'#d9a45a');g.globalAlpha=1}
  for(let i=0;i<(storm||snow?80:28);i++){const x=((i*137+t*(storm?-9:.4)-cam*.6)%VW+VW)%VW,y=((i*89+t*(S.zone==='castle'?-.6:snow?1.6:.4))%540+540)%540;g.globalAlpha=.25+.25*Math.sin(t/20+i);dot(x,y,2,amb)}
  g.globalAlpha=1;
  const boss=E.find(e=>e.rank&&Math.abs(e.x-h.x)<600);
  if(boss){const w=Math.min(420,VW*.45),x=(VW-w)/2,y=104-offY;R(x-2,y-2,w+4,14,'#000a');R(x,y,w*Math.max(0,boss.hp)/boss.max,10,boss.hp<boss.max/2?'#ff7a2f':'#d8343f');T(boss.rank===2?z.boss:z.mini,VW/2,y-8,'#fff',15)}
  let px=0;for(const[id,v]of Object.entries(h.shield?{...h.pow,shield:h.shield}:h.pow)){const p=POWERS[id];T(`${p.n} ${id==='shield'?v:Math.ceil(v/60)}`,VW/2-120+px*80,74-offY,p.c,15);px++}
  if(S.zone==='arena')T(`الموجة ${L.wave} • الأفضل ${S.arena}`,VW/2,172-offY,'#fff',15);
  if(bt>0){bt--;T(banner,VW/2,148-offY,'#ffe08a',21)}
}
