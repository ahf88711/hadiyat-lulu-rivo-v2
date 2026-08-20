import { createLevel, countLevelStars } from './levels.js';
import { PhysicsSystem } from './physics.js';
import { Renderer } from './renderer.js';

export class Game {
  constructor({canvas,input,audio,onHud,onPause,onComplete,onGameOver,onToast}){
    this.canvas=canvas;this.input=input;this.audio=audio;this.onHud=onHud;this.onPause=onPause;this.onComplete=onComplete;this.onGameOver=onGameOver;this.onToast=onToast;
    this.renderer=new Renderer(canvas);this.physics=new PhysicsSystem();this.level=null;this.player=null;this.running=false;this.paused=false;this.completed=false;this.elapsed=0;this.lastTime=0;this.frame=0;this.score=0;this.stars=0;this.totalStars=0;this.particles=[];this.checkpoint=null;this.toastTimer=null;
    this.loop=this.loop.bind(this);this.resize=this.resize.bind(this);window.addEventListener('resize',this.resize,{passive:true});window.addEventListener('orientationchange',()=>setTimeout(this.resize,120),{passive:true});
  }

  start(number){
    this.level=createLevel(number);this.totalStars=countLevelStars(this.level);this.score=0;this.stars=0;this.elapsed=0;this.completed=false;this.particles=[];
    this.player={x:this.level.start.x,y:this.level.start.y,w:34,h:48,vx:0,vy:0,facing:1,onGround:false,wasOnGround:false,coyote:0,jumpBuffer:0,runTime:0,stepTimer:0,landSquash:0,health:3,lives:3,invulnerable:0,power:{shield:0,speed:0,jump:0,invincible:0}};
    this.checkpoint={...this.level.start};this.running=true;this.paused=false;this.input.reset();this.renderer.cameraX=0;this.audio.startMusic(this.level.theme);this.resize();this.updateHud();this.syncCanvasStatus();
    this.lastTime=performance.now();if(!this.frame)this.frame=requestAnimationFrame(this.loop);
  }

  loop(now){
    this.frame=requestAnimationFrame(this.loop);
    if(!this.level||!this.running)return;
    const dt=Math.min(.034,Math.max(0,(now-this.lastTime)/1000));this.lastTime=now;
    if(!this.paused){this.update(dt);this.renderer.render(this,dt);}else this.renderer.render(this,0);
  }

  update(dt){
    this.elapsed+=dt;
    this.physics.updateMoving(this.level,this.elapsed,dt);
    this.physics.updatePlayer(this,dt);
    this.physics.updateEnemies(this,dt,this.elapsed);
    this.physics.resolveInteractions(this,dt);
    for(const key of Object.keys(this.player.power))this.player.power[key]=Math.max(0,this.player.power[key]-dt);
    this.player.invulnerable=Math.max(0,this.player.invulnerable-dt);this.player.landSquash=Math.max(0,this.player.landSquash-dt);
    for(const solid of this.level.solids)if(solid.bump)solid.bump=Math.max(0,solid.bump-dt*5);
    for(const particle of this.particles){particle.life-=dt;particle.x+=particle.vx*dt;particle.y+=particle.vy*dt;particle.vy+=particle.gravity*dt;}
    this.particles=this.particles.filter(p=>p.life>0);
    this.syncCanvasStatus();
  }

  hitBlock(block){
    block.bump=1;
    if(block.type==='breakable'&&!block.removed){
      if(this.player.power.jump>0||this.player.power.invincible>0){block.removed=true;this.score+=50;this.audio.sound('break');this.emitParticles(block.x+24,block.y+24,'break',12);this.renderer.shake=4;}
      else this.audio.sound('hit');
      return;
    }
    if(block.type==='hidden'&&!block.visible){block.visible=true;this.score+=100;this.audio.sound('secret');this.toast('كتلة خفية!');}
    if(['reward','hidden'].includes(block.type)&&!block.used){
      block.used=true;const type=block.content||'star';this.level.collectibles.push({id:`spawn-${Date.now()}-${Math.random()}`,type,x:block.x+12,y:block.y-34,w:25,h:25,collected:false,bob:0});this.score+=25;this.audio.sound(type==='star'?'hit':'power');
    }else if(block.type!=='breakable')this.audio.sound('hit');
    this.updateHud();
  }

  collect(item){
    const powerLabels={shield:'درع الفقاعة!',speed:'سرعة البرق!',jump:'قفزة الريشة!',invincible:'ألوان الحماية!',heart:'قلب إضافي!'};
    if(item.type==='star'){this.stars++;this.score+=100;this.audio.sound('collect');this.emitParticles(item.x,item.y,'star',8);}
    else if(item.type==='heart'){this.player.health=Math.min(3,this.player.health+1);this.score+=200;this.audio.sound('power');this.toast(powerLabels.heart);}
    else{const durations={shield:20,speed:11,jump:18,invincible:8};this.player.power[item.type]=durations[item.type]||10;this.score+=250;this.audio.sound('power');this.toast(powerLabels[item.type]||'قوة جديدة!');this.emitParticles(item.x,item.y,'power',16);}
    this.updateHud();
  }

  defeatEnemy(enemy){enemy.alive=false;this.score+=200;this.audio.sound('stomp');this.emitParticles(enemy.x+enemy.w/2,enemy.y+enemy.h/2,'stomp',10);this.updateHud();}

  damage(){
    const p=this.player;if(p.invulnerable>0||!this.running)return;
    if(p.power.shield>0){p.power.shield=0;p.invulnerable=1.2;this.audio.sound('hurt');this.toast('حماك الدرع!');this.renderer.shake=7;return;}
    p.health--;p.invulnerable=1.7;p.vy=-360;p.vx=-p.facing*190;this.audio.sound('hurt');this.renderer.shake=10;this.renderer.flash=.5;this.updateHud();
    if(p.health<=0)this.loseLife('damage');
  }

  loseLife(reason){
    if(!this.running)return;const p=this.player;p.lives--;
    if(p.lives<=0){this.running=false;this.audio.stopMusic();this.audio.sound('gameover');this.syncCanvasStatus();this.onGameOver?.({score:this.score,stars:this.stars,reason});return;}
    p.x=this.checkpoint.x;p.y=this.checkpoint.y;p.vx=0;p.vy=0;p.health=3;p.invulnerable=2;p.power.shield=0;this.renderer.cameraX=Math.max(0,p.x-this.renderer.viewWidth*.35);this.audio.sound('hurt');this.toast(`محاولة جديدة — بقيت ${p.lives}`);this.updateHud();
  }

  complete(){
    if(this.completed||!this.running)return;this.completed=true;this.running=false;this.paused=false;this.score+=1000+this.player.lives*250+this.stars*50;this.audio.stopMusic();this.audio.sound('complete');this.emitParticles(this.player.x,this.player.y,'celebrate',36);this.syncCanvasStatus();this.onComplete?.({level:this.level.number,score:this.score,stars:this.stars,totalStars:this.totalStars,lives:this.player.lives});
  }

  pause(){if(!this.running||this.paused)return;this.paused=true;this.input.reset();this.audio.stopMusic();this.syncCanvasStatus();this.onPause?.();}
  resume(){if(!this.running)return;this.paused=false;this.lastTime=performance.now();this.audio.startMusic(this.level.theme);this.syncCanvasStatus();}
  stop(){this.running=false;this.paused=false;this.input.reset();this.audio.stopMusic();this.syncCanvasStatus();}
  restart(){if(this.level)this.start(this.level.number);}
  resize(){this.renderer.resize();}
  updateHud(){this.onHud?.({score:this.score,stars:this.stars,health:this.player?.health||0,lives:this.player?.lives||0,level:this.level?.number||0});}
  syncCanvasStatus(){if(!this.player)return;this.canvas.dataset.playerX=String(Math.round(this.player.x));this.canvas.dataset.playerY=String(Math.round(this.player.y));this.canvas.dataset.level=String(this.level?.number||0);this.canvas.dataset.status=this.paused?'paused':this.running?'running':this.completed?'complete':'stopped';}
  toast(message){this.onToast?.(message);}

  emitParticles(x,y,type,count=8){
    const palettes={jump:['#fff','#c5f4ff'],dust:['#fff3cf','#d8c295'],star:['#ffe45f','#fff5b0'],power:['#75efe0','#ff8eb0','#ffe56a'],break:['#e58d68','#9c5360'],stomp:['#fff','#ffcf69'],secret:['#8af6ea','#b891ff','#fff'],celebrate:['#ff708f','#ffe35e','#6ae2c2','#9d7aea']};const colors=palettes[type]||palettes.dust;
    for(let i=0;i<count;i++){const angle=Math.random()*Math.PI*2,speed=45+Math.random()*190;this.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-(type==='celebrate'?120:30),gravity:type==='star'?120:300,life:.45+Math.random()*.65,maxLife:1,size:2+Math.random()*5,color:colors[i%colors.length],shape:['star','secret','celebrate'].includes(type)?'star':'dot'});const p=this.particles.at(-1);p.maxLife=p.life;}
  }

  debugTeleport(x,y=400){if(this.player){this.player.x=x;this.player.y=y;this.player.vx=0;this.player.vy=0;}}
}
