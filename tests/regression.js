import { PLAYERS } from '../src/config.js';
import { createLevel } from '../src/levels.js';
import { loadSave, completeLevel, selectPlayer, SAVE_KEY } from '../src/storage.js';
import { InputController } from '../src/input.js';
import { Game } from '../src/game.js';

const results=[];
const test=async(name,fn)=>{try{await fn();results.push({name,ok:true});}catch(error){results.push({name,ok:false,error:error.message});}};
const assert=(condition,message)=>{if(!condition)throw new Error(message);};

await test('ستة مستويات مميزة ومكتملة البيانات',()=>{
  const levels=Array.from({length:6},(_,i)=>createLevel(i+1));
  assert(levels.length===6,'عدد المستويات غير صحيح');
  assert(new Set(levels.map(l=>l.name)).size===6,'أسماء المستويات ليست مميزة');
  assert(new Set(levels.map(l=>l.theme)).size===6,'البيئات ليست مميزة');
  levels.forEach((level,i)=>{assert(level.number===i+1,'ترقيم خاطئ');assert(level.width>6000,'المستوى قصير');assert(level.goal,'لا توجد نهاية');assert(level.solids.length>20,'منصات غير كافية');assert(level.collectibles.length>40,'مكافآت غير كافية');assert(level.enemies.length>=7,'أعداء غير كافين');});
});

await test('تغطية الميكانيكيات والأسرار والقوى',()=>{
  const levels=Array.from({length:6},(_,i)=>createLevel(i+1));
  const solids=levels.flatMap(l=>l.solids),enemies=levels.flatMap(l=>l.enemies),items=levels.flatMap(l=>l.collectibles),hazards=levels.flatMap(l=>l.hazards);
  ['moving','reward','hidden','breakable'].forEach(type=>assert(solids.some(s=>s.type===type),`لا يوجد ${type}`));
  ['walker','jumper','flyer','guard'].forEach(type=>assert(enemies.some(e=>e.type===type),`لا يوجد عدو ${type}`));
  ['shield','speed','jump','invincible','heart'].forEach(type=>assert(items.some(e=>e.type===type)||solids.some(s=>s.content===type),`لا توجد قوة ${type}`));
  assert(levels.some(l=>l.portals.length>=2),'لا توجد منطقة سرية');assert(hazards.some(h=>h.type==='spike')&&hazards.some(h=>h.type==='orb'),'المخاطر غير متنوعة');assert(levels.filter(l=>l.checkpoints.length).length>=5,'نقاط العودة غير كافية');
});

await test('قائمة اللاعبين الخمسة مطابقة ومستقلة',()=>{
  const expected=['ديم','غند','سحاب','لولو','ريفان'];
  assert(PLAYERS.length===5,'يجب وجود خمسة لاعبين بالضبط');
  assert(PLAYERS.map(player=>player.name).join('|')===expected.join('|'),'أسماء اللاعبين أو ترتيبهم غير صحيح');
  assert(new Set(PLAYERS.map(player=>player.id)).size===5,'معرفات اللاعبين ليست مستقلة');
});

await test('الحفظ المحلي وفتح المراحل',()=>{
  const originalKey='hadiyat-lulu-rivo-save-v1',before=localStorage.getItem(SAVE_KEY),originalBefore=localStorage.getItem(originalKey);
  try{localStorage.setItem(originalKey,JSON.stringify({selectedPlayerId:'legacy-player',unlocked:6}));localStorage.removeItem(SAVE_KEY);const save=loadSave();assert(save.unlocked===1&&save.selectedPlayerId===null,'حفظ النسخة الأصلية أثّر في النسخة الجديدة');selectPlayer(save,'lulu');completeLevel(save,1,1500,12);const restored=loadSave();assert(restored.selectedPlayerId==='lulu','لم يحفظ اللاعب');assert(restored.unlocked===2,'لم تفتح المرحلة الثانية');assert(restored.completed['1'].score===1500,'لم تحفظ النتيجة');}finally{if(before===null)localStorage.removeItem(SAVE_KEY);else localStorage.setItem(SAVE_KEY,before);if(originalBefore===null)localStorage.removeItem(originalKey);else localStorage.setItem(originalKey,originalBefore);}
});

await test('اللمس المتعدد: اتجاه وقفز معاً',()=>{
  const root=document.querySelector('#controls');root.querySelectorAll('button').forEach(b=>b.setPointerCapture=()=>{});const input=new InputController(root);const right=root.querySelector('[data-control="right"]'),jump=root.querySelector('[data-control="jump"]');
  right.dispatchEvent(new PointerEvent('pointerdown',{pointerId:11,bubbles:true}));jump.dispatchEvent(new PointerEvent('pointerdown',{pointerId:12,bubbles:true}));
  assert(input.held.right&&input.held.jump,'لم يعمل الضغط المتزامن');assert(input.consumeJump(),'لم تسجل ضغطة القفز');right.dispatchEvent(new PointerEvent('pointerup',{pointerId:11,bubbles:true}));jump.dispatchEvent(new PointerEvent('pointerup',{pointerId:12,bubbles:true}));assert(!input.held.right&&!input.held.jump,'لم تتحرر الأزرار');input.reset();
});

await test('الفيزياء: حركة وتسارع وقفز وهبوط',()=>{
  const root=document.querySelector('#controls');const input={held:{left:false,right:false,jump:false},pressed:{jump:false},consumeJump(){const p=this.pressed.jump;this.pressed.jump=false;return p;},reset(){this.held.left=this.held.right=this.held.jump=false;}};
  const audio={sound(){},startMusic(){},stopMusic(){}};let completed=false;const game=new Game({canvas:document.querySelector('#canvas'),input,audio,onComplete:()=>completed=true});game.start(1);cancelAnimationFrame(game.frame);game.frame=0;
  for(let i=0;i<5;i++)game.update(1/60);const startX=game.player.x;input.held.right=true;for(let i=0;i<55;i++)game.update(1/60);assert(game.player.x>startX+100,'الحركة اليمنى ضعيفة');
  input.pressed.jump=true;input.held.jump=true;const groundY=game.player.y;game.update(1/60);for(let i=0;i<12;i++)game.update(1/60);assert(game.player.y<groundY-40,'القفز لا يرتفع');input.held.jump=false;for(let i=0;i<70;i++)game.update(1/60);assert(game.player.onGround,'لم يهبط اللاعب');game.stop();cancelAnimationFrame(game.frame);
});

await test('الكتل والمكافآت والضرر والإعادة',()=>{
  const input={held:{left:false,right:false,jump:false},consumeJump(){return false;},reset(){}};const audio={sound(){},startMusic(){},stopMusic(){}};const game=new Game({canvas:document.querySelector('#canvas'),input,audio});game.start(1);cancelAnimationFrame(game.frame);game.frame=0;
  const reward=game.level.solids.find(s=>s.type==='reward');const count=game.level.collectibles.length;game.hitBlock(reward);assert(reward.used&&game.level.collectibles.length===count+1,'كتلة المكافأة لا تعمل');
  const hidden=game.level.solids.find(s=>s.type==='hidden');game.hitBlock(hidden);assert(hidden.visible&&hidden.used,'الكتلة الخفية لا تعمل');const hp=game.player.health;game.damage();assert(game.player.health===hp-1&&game.player.invulnerable>0,'الضرر لا يعمل');game.player.invulnerable=0;game.player.health=1;game.damage();assert(game.player.lives===2&&game.player.health===3,'العودة بعد الموت لا تعمل');game.stop();cancelAnimationFrame(game.frame);
});

await test('الإيقاف والاستئناف ونهايات المستويات الستة',()=>{
  const input={held:{left:false,right:false,jump:false},consumeJump(){return false;},reset(){}};const audio={sound(){},startMusic(){},stopMusic(){}};let completed=[];const game=new Game({canvas:document.querySelector('#canvas'),input,audio,onComplete:r=>completed.push(r.level)});
  for(let number=1;number<=6;number++){game.start(number);cancelAnimationFrame(game.frame);game.frame=0;game.pause();assert(game.paused,'لم يتوقف');game.resume();assert(!game.paused,'لم يستأنف');game.player.x=game.level.goal.x;game.player.y=game.level.goal.y;game.physics.resolveInteractions(game,1/60);assert(completed.includes(number),`نهاية المرحلة ${number} لا تعمل`);}game.stop();cancelAnimationFrame(game.frame);
});

const list=document.querySelector('#results');results.forEach(result=>{const li=document.createElement('li');li.className=result.ok?'pass':'fail';li.textContent=`${result.ok?'✓':'✗'} ${result.name}${result.error?` — ${result.error}`:''}`;list.append(li);});const passed=results.filter(r=>r.ok).length;document.querySelector('#summary').textContent=`${passed} / ${results.length} ناجحة`;document.body.dataset.passed=String(passed);document.body.dataset.total=String(results.length);
