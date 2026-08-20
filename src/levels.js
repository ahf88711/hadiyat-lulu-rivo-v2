import { GROUND_Y, TILE } from './config.js';

let nextId = 1;
const id = prefix => `${prefix}-${nextId++}`;

class LevelBuilder {
  constructor(number, name, theme, width) {
    this.level = { number, name, theme, width, height: 640, start: { x: 90, y: 470 }, solids: [], collectibles: [], enemies: [], hazards: [], checkpoints: [], portals: [], decorations: [], goal: null };
  }
  ground(x, w, y = GROUND_Y) { this.level.solids.push({ id:id('ground'), type:'ground', x, y, w, h:640-y }); return this; }
  platform(x, y, w, style = 'platform') { this.level.solids.push({ id:id(style), type:style, x, y, w, h:22 }); return this; }
  moving(x, y, w, axis='x', range=150, speed=55) { this.level.solids.push({ id:id('moving'), type:'moving', x, y, w, h:20, originX:x, originY:y, axis, range, speed, phase:(nextId%7)*.47, dx:0, dy:0 }); return this; }
  block(x, y, type='reward', content='star') { this.level.solids.push({ id:id(type), type, x, y, w:TILE, h:TILE, content, used:false, visible:type!=='hidden' }); return this; }
  blockRow(x, y, count, types=['plain']) { for(let i=0;i<count;i++) this.block(x+i*TILE,y,types[i%types.length], types[i%types.length]==='reward'?'star':undefined); return this; }
  star(x, y, kind='star') { this.level.collectibles.push({ id:id(kind), type:kind, x, y, w:25, h:25, collected:false, bob:(nextId%9)*.6 }); return this; }
  starLine(x, y, count, gap=48) { for(let i=0;i<count;i++) this.star(x+i*gap,y); return this; }
  starArc(x, y, count=5, gap=48, rise=28) { for(let i=0;i<count;i++){ const t=count===1?0:i/(count-1); this.star(x+i*gap,y-Math.sin(t*Math.PI)*rise); } return this; }
  power(x,y,type='shield'){ return this.star(x,y,type); }
  enemy(x,y=GROUND_Y-36,type='walker', options={}) { const sizes={walker:[38,34],jumper:[38,40],flyer:[42,30],guard:[44,42]}; const [w,h]=sizes[type]||sizes.walker; this.level.enemies.push({ id:id(type), type,x,y:y-(h-(type==='walker'?34:0)),w,h,vx:options.vx??(type==='guard'?-45:-62),vy:0,originX:x,originY:y,range:options.range||150,alive:true,onGround:false,timer:(nextId%5)*.3 }); return this; }
  spikes(x,y=GROUND_Y-24,count=2){ for(let i=0;i<count;i++) this.level.hazards.push({id:id('spike'),type:'spike',x:x+i*28,y,w:28,h:24}); return this; }
  orb(x,y,axis='y',range=100,speed=1.5){ this.level.hazards.push({id:id('orb'),type:'orb',x,y,w:28,h:28,originX:x,originY:y,axis,range,speed,phase:(nextId%7)*.6}); return this; }
  checkpoint(x,y=GROUND_Y-72){ this.level.checkpoints.push({id:id('checkpoint'),x,y,w:34,h:72,active:false}); return this; }
  portal(x,y,targetX,targetY,label='ممر سري'){ this.level.portals.push({id:id('portal'),x,y,w:52,h:72,targetX,targetY,label,cooldown:0}); return this; }
  decor(x,y,type='flower',scale=1){ this.level.decorations.push({id:id('decor'),x,y,type,scale}); return this; }
  goal(x,y=GROUND_Y-96){ this.level.goal={id:id('goal'),x,y,w:68,h:96}; return this; }
  done(){ return this.level; }
}

function levelOne(){
  const b=new LevelBuilder(1,'حديقة البدايات','garden',6260);
  b.ground(0,1120).ground(1270,920).ground(2350,1050).ground(3530,1220).ground(4910,1350);
  b.starLine(290,450,4).blockRow(520,390,4,['plain','reward','plain','breakable']).starArc(760,440,5)
   .enemy(900).platform(1040,455,150).starLine(1080,410,2).starArc(1170,430,5).enemy(1510,GROUND_Y-34,'walker')
   .block(1650,398,'reward','shield').blockRow(1698,398,3,['plain','breakable','plain']).starLine(1810,340,3)
   .platform(2050,450,150).starArc(2150,420,5).enemy(2520).block(2670,400,'hidden','star').block(2718,400,'reward','jump')
   .platform(2860,430,170).starLine(2900,380,3).enemy(3120,GROUND_Y-34,'jumper').checkpoint(3290)
   .starArc(3420,430,5).platform(3660,438,140).blockRow(3850,365,5,['breakable','reward','plain','reward','breakable'])
   .starLine(3900,315,3).enemy(4200).starArc(4580,435,5).platform(4740,410,140)
   .enemy(5100).block(5260,390,'reward','speed').starLine(5380,440,4).enemy(5680,GROUND_Y-34,'jumper')
   .starArc(5790,430,5).goal(6090);
  [180,420,800,1400,1900,2450,3190,3700,4480,5200,5930].forEach((x,i)=>b.decor(x,GROUND_Y-22,i%2?'flower':'bush',.8+(i%3)*.15));
  return b.done();
}

function levelTwo(){
  const b=new LevelBuilder(2,'تلال النطّاطات','hills',7340);
  b.ground(0,760).ground(930,690).ground(1840,620).ground(2750,820).ground(3870,680).ground(4860,620).ground(5760,1580)
   .platform(330,435,170).starArc(320,390,4).block(540,350,'reward','star').enemy(650)
   .moving(770,470,130,'x',90,52).moving(990,400,130,'y',85,50).starArc(790,350,6)
   .platform(1280,360,170).blockRow(1280,300,3,['plain','hidden','reward']).starLine(1305,255,3).enemy(1460,GROUND_Y-34,'jumper')
   .moving(1640,450,140,'x',130,62).starArc(1670,380,5).platform(1920,430,150).enemy(2100).block(2220,350,'reward','speed')
   .moving(2470,450,130,'y',125,58).moving(2630,355,120,'x',100,65).starArc(2460,300,7).checkpoint(2960)
   .platform(3140,440,140).platform(3330,350,150).platform(3530,275,145).starArc(3160,390,4).starArc(3350,300,4).starLine(3570,225,2)
   .enemy(3400,350-40,'guard',{range:90}).block(3670,210,'hidden','shield')
   .moving(3730,420,135,'x',110,68).starArc(3740,350,5).enemy(4110).spikes(4290,GROUND_Y-24,3)
   .platform(4510,420,160).blockRow(4530,350,3,['breakable','reward','breakable']).starLine(4555,300,2)
   .moving(4690,330,125,'y',100,62).moving(4890,430,130,'x',120,72).starArc(4720,270,6)
   .enemy(5150,GROUND_Y-34,'jumper').platform(5390,405,150).platform(5580,458,120).starLine(5420,355,3).checkpoint(5660)
   .moving(5840,450,120,'y',115,72).moving(6060,365,120,'x',120,75).moving(6300,290,130,'y',100,68)
   .starArc(5820,290,10,55,60).enemy(6530,GROUND_Y-34,'guard',{range:120}).block(6700,390,'reward','invincible')
   .spikes(6880,GROUND_Y-24,3).starArc(6960,410,5).goal(7190);
  return b.done();
}

function levelThree(){
  const b=new LevelBuilder(3,'كهوف البلّور','cave',8650);
  b.ground(0,1080).ground(1220,780).ground(2140,950).ground(3260,820).ground(4250,980).ground(5380,1780).ground(7580,1000,540)
   .blockRow(300,430,5,['plain','reward','breakable','plain','hidden']).starLine(340,380,4).enemy(730)
   .platform(900,390,150).starArc(920,340,4).spikes(1080,GROUND_Y-24,4).platform(1240,450,130)
   .blockRow(1420,370,6,['breakable','plain','reward','breakable']).enemy(1730,GROUND_Y-34,'jumper').starLine(1440,320,5)
   .platform(1980,430,145).starArc(1980,370,5).enemy(2280).block(2430,385,'hidden','shield').blockRow(2478,385,4,['plain','breakable','reward','plain'])
   .starLine(2510,335,4).portal(2790,GROUND_Y-72,7650,460,'اكتشفت غرفة البلّور!').checkpoint(3000)
   .platform(3300,420,160).platform(3500,340,160).platform(3700,420,160).starArc(3300,290,9,50,70).orb(3580,445,'y',85,1.4)
   .enemy(3890).blockRow(4030,370,4,['breakable','reward','breakable','hidden']).starLine(4060,320,3)
   .spikes(4245,GROUND_Y-24,4).moving(4400,440,140,'x',100,55).moving(4620,350,130,'y',90,50).starArc(4420,290,7)
   .enemy(4930,GROUND_Y-34,'guard',{range:110}).block(5090,385,'reward','jump').starLine(5200,450,4)
   .platform(5460,410,150).platform(5650,330,150).platform(5840,410,150).enemy(5650,330-40,'jumper').starArc(5450,275,9,50,55)
   .checkpoint(6100).spikes(6270,GROUND_Y-24,5).blockRow(6460,385,5,['breakable','reward','plain']).enemy(6760).starLine(6480,335,4)
   .orb(6890,420,'x',100,1.7).starArc(6980,420,5).goal(7040)
   .platform(7620,520,880,'platform').starLine(7720,455,8,72).blockRow(7800,365,6,['reward','breakable','hidden']).power(8170,315,'invincible')
   .portal(8420,468,2890,460,'عدت إلى النفق');
  return b.done();
}

function levelFour(){
  const b=new LevelBuilder(4,'جزر السحاب','sky',7880);
  b.ground(0,610).ground(7310,570)
   .platform(680,475,150).moving(900,410,135,'y',110,58).platform(1120,340,155).starArc(650,300,10,56,100)
   .enemy(1140,340-34,'walker',{range:90}).moving(1350,430,135,'x',130,64).moving(1600,350,130,'y',100,62).platform(1840,280,160)
   .starArc(1370,245,10,53,70).power(1900,225,'jump').enemy(1870,280-30,'flyer',{range:100})
   .moving(2100,400,130,'x',150,70).platform(2390,330,150).moving(2610,260,125,'y',125,68).starArc(2100,230,11,55,90)
   .platform(2860,410,150).checkpoint(2900,338).enemy(2920,410-30,'flyer',{range:120})
   .moving(3120,330,120,'x',150,74).moving(3400,240,120,'y',130,72).platform(3660,340,160).starArc(3150,170,11,55,80)
   .blockRow(3690,275,3,['reward','hidden','breakable']).starLine(3710,225,3).enemy(3830,340-34,'walker',{range:100})
   .moving(3970,450,140,'y',135,74).moving(4220,360,130,'x',145,75).moving(4490,270,125,'y',110,70)
   .starArc(3970,235,12,53,95).power(4520,205,'shield').platform(4780,360,160).enemy(4820,330,'flyer',{range:120})
   .checkpoint(4980,288).moving(5050,430,130,'x',160,80).moving(5360,335,130,'y',125,75).platform(5640,245,155)
   .starArc(5050,175,12,55,100).orb(5690,340,'y',105,1.6)
   .moving(5880,380,130,'x',160,78).platform(6190,300,150).moving(6450,410,130,'y',120,78).platform(6710,320,165)
   .enemy(6200,270,'flyer',{range:130}).starArc(5890,180,14,55,85).block(6730,250,'reward','invincible')
   .moving(6940,430,130,'x',130,75).starArc(6920,330,6).enemy(7410).goal(7720);
  return b.done();
}

function levelFive(){
  const b=new LevelBuilder(5,'وادي الومضات','sunset',8660);
  b.ground(0,820).ground(1000,610).ground(1800,700).ground(2680,620).ground(3490,720).ground(4390,620).ground(5190,800).ground(6150,670).ground(7000,1660)
   .starArc(230,430,5).enemy(480).enemy(690,GROUND_Y-34,'jumper').spikes(820,GROUND_Y-24,4)
   .moving(850,450,120,'x',95,82).platform(1030,410,150).enemy(1180).blockRow(1310,350,4,['breakable','reward','hidden','plain']).starLine(1330,300,4)
   .spikes(1600,GROUND_Y-24,4).moving(1640,430,125,'y',105,80).starArc(1630,300,6).enemy(1920,GROUND_Y-34,'guard',{range:140})
   .orb(2150,430,'y',90,2).block(2260,380,'reward','speed').starLine(2320,450,4).spikes(2495,GROUND_Y-24,6)
   .moving(2520,450,125,'x',125,86).moving(2720,360,125,'y',105,80).starArc(2530,270,8).checkpoint(2880)
   .enemy(3060,GROUND_Y-34,'jumper').enemy(3220).spikes(3330,GROUND_Y-24,5).platform(3520,420,150)
   .blockRow(3700,340,5,['breakable','reward','breakable','hidden']).starLine(3720,290,5).enemy(3970,GROUND_Y-34,'guard',{range:100})
   .moving(4160,430,125,'x',110,90).starArc(4140,350,6).orb(4480,415,'x',100,2.1).enemy(4700,GROUND_Y-34,'jumper')
   .block(4860,380,'reward','shield').spikes(5040,GROUND_Y-24,5).moving(5050,445,125,'x',120,92)
   .enemy(5350).platform(5500,390,150).enemy(5525,350,'flyer',{range:120}).starArc(5310,300,9,50,65)
   .checkpoint(5820).spikes(5980,GROUND_Y-24,6).moving(6000,440,125,'y',115,86).moving(6240,340,125,'x',120,94)
   .starArc(6000,245,8).enemy(6530,GROUND_Y-34,'guard',{range:120}).orb(6740,420,'y',95,2.2)
   .spikes(6840,GROUND_Y-24,5).moving(6860,445,120,'x',90,95).enemy(7160).enemy(7310,GROUND_Y-34,'jumper')
   .block(7480,380,'reward','invincible').starArc(7550,420,6).spikes(7810,GROUND_Y-24,5).enemy(8040,GROUND_Y-34,'guard',{range:130})
   .starArc(8160,410,5).goal(8490);
  return b.done();
}

function levelSix(){
  const b=new LevelBuilder(6,'قلعة الهدايا','castle',10680);
  b.ground(0,900).ground(1080,920).ground(2170,800).ground(3160,720).ground(4040,850).ground(5070,720).ground(5970,750).ground(6880,720).ground(7800,1880).ground(9880,760,540)
   .starLine(250,450,5).enemy(570).blockRow(700,380,4,['reward','breakable','hidden','plain']).spikes(900,GROUND_Y-24,5)
   .moving(930,440,125,'x',110,70).platform(1120,410,150).enemy(1320,GROUND_Y-34,'jumper').starArc(1180,320,7)
   .block(1510,365,'reward','shield').enemy(1710,GROUND_Y-34,'guard',{range:120}).spikes(1980,GROUND_Y-24,6)
   .moving(2020,440,125,'y',100,72).moving(2220,350,125,'x',120,75).platform(2480,280,150).starArc(2030,190,11,55,95)
   .enemy(2500,245,'flyer',{range:110}).blockRow(2640,360,5,['breakable','reward','plain','hidden']).starLine(2660,310,4)
   .checkpoint(2920).spikes(3040,GROUND_Y-24,4).enemy(3250).orb(3430,420,'y',100,1.8).enemy(3640,GROUND_Y-34,'jumper')
   .moving(3890,440,125,'x',120,78).platform(4080,390,150).platform(4300,310,150).moving(4510,230,120,'y',110,74)
   .starArc(3940,175,12,52,95).power(4550,170,'jump').enemy(4680,350,'flyer',{range:140})
   .platform(4910,420,135).spikes(5050,GROUND_Y-24,6).moving(5070,440,120,'x',115,86).moving(5290,340,120,'y',100,80)
   .blockRow(5510,300,4,['breakable','reward','hidden','breakable']).starLine(5530,250,4).enemy(5710,GROUND_Y-34,'guard',{range:110})
   .checkpoint(5880).enemy(6080).spikes(6200,GROUND_Y-24,5).orb(6400,420,'x',100,2).block(6550,380,'reward','speed')
   .moving(6740,430,120,'x',110,90).moving(6940,330,120,'y',110,84).moving(7160,250,120,'x',130,88).starArc(6760,175,11,55,85)
   .enemy(7350,330,'flyer',{range:140}).portal(7540,GROUND_Y-72,9960,455,'وجدت مخزن الهدايا!')
   .checkpoint(7760).enemy(7930,GROUND_Y-34,'jumper').enemy(8120,GROUND_Y-34,'guard',{range:120}).spikes(8310,GROUND_Y-24,5)
   .blockRow(8450,360,6,['breakable','reward','plain','hidden','breakable']).starLine(8470,310,6).orb(8780,410,'y',105,2.1)
   .enemy(8950).spikes(9100,GROUND_Y-24,5).block(9270,370,'reward','invincible').starArc(9330,415,6).goal(9530)
   .platform(9920,515,680).starLine(9960,450,9,66).blockRow(10000,350,6,['reward','breakable','hidden']).power(10300,295,'heart')
   .portal(10460,468,7660,455,'عدت إلى القلعة');
  return b.done();
}

const FACTORIES=[levelOne,levelTwo,levelThree,levelFour,levelFive,levelSix];

export function createLevel(number){
  nextId=number*1000;
  const level=FACTORIES[number-1]?.();
  if(!level) throw new Error(`Unknown level ${number}`);
  return level;
}

export function countLevelStars(level){
  return level.collectibles.filter(item=>item.type==='star').length + level.solids.filter(item=>['reward','hidden'].includes(item.type)&&item.content==='star').length;
}
