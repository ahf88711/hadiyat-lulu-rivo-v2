import { PHYSICS, WORLD_HEIGHT } from './config.js';

export const overlaps = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;

function solidForPlayer(solid, player, direction) {
  if (solid.removed) return false;
  if (solid.type === 'hidden' && !solid.visible && direction !== 'up') return false;
  return true;
}

export class PhysicsSystem {
  updateMoving(level, elapsed, dt) {
    for (const platform of level.solids) {
      if (platform.type !== 'moving') continue;
      const previousX=platform.x, previousY=platform.y;
      const offset=Math.sin(elapsed*platform.speed*.012+platform.phase)*platform.range;
      platform.x=platform.originX+(platform.axis==='x'?offset:0);
      platform.y=platform.originY+(platform.axis==='y'?offset:0);
      platform.dx=platform.x-previousX;
      platform.dy=platform.y-previousY;
    }
    for (const hazard of level.hazards) {
      if (hazard.type !== 'orb') continue;
      const offset=Math.sin(elapsed*hazard.speed+hazard.phase)*hazard.range;
      hazard.x=hazard.originX+(hazard.axis==='x'?offset:0);
      hazard.y=hazard.originY+(hazard.axis==='y'?offset:0);
    }
  }

  updatePlayer(game, dt) {
    const p=game.player, input=game.input, level=game.level;
    const speedFactor=p.power.speed>0?1.28:1;
    const jumpFactor=p.power.jump>0?1.18:1;
    const direction=(input.held.right?1:0)-(input.held.left?1:0);
    if(direction){
      p.vx+=direction*(p.onGround?PHYSICS.acceleration:PHYSICS.airAcceleration)*dt;
      p.facing=direction;
      p.runTime+=dt*Math.abs(p.vx)/80;
      if(p.onGround){p.stepTimer-=dt;if(p.stepTimer<=0){game.audio.sound('step');p.stepTimer=.24;}}
    }else if(p.onGround){
      const change=PHYSICS.friction*dt;
      p.vx=Math.abs(p.vx)<=change?0:p.vx-Math.sign(p.vx)*change;
      p.stepTimer=0;
    }
    p.vx=Math.max(-PHYSICS.maxSpeed*speedFactor,Math.min(PHYSICS.maxSpeed*speedFactor,p.vx));
    p.coyote=p.onGround?PHYSICS.coyoteTime:Math.max(0,p.coyote-dt);
    p.jumpBuffer=input.consumeJump()?PHYSICS.jumpBuffer:Math.max(0,p.jumpBuffer-dt);
    if(p.jumpBuffer>0&&p.coyote>0){
      p.vy=PHYSICS.jumpVelocity*jumpFactor;p.onGround=false;p.coyote=0;p.jumpBuffer=0;
      game.audio.sound('jump');game.emitParticles(p.x+p.w/2,p.y+p.h,'jump',6);
    }
    if(!input.held.jump&&p.vy<-270)p.vy+=PHYSICS.gravity*1.55*dt;
    p.vy=Math.min(PHYSICS.maxFall,p.vy+PHYSICS.gravity*dt);

    const oldX=p.x;
    p.x+=p.vx*dt;
    p.x=Math.max(0,Math.min(level.width-p.w,p.x));
    for(const s of level.solids){
      if(!solidForPlayer(s,p,'side')||!overlaps(p,s))continue;
      if(p.vx>0)p.x=s.x-p.w;else if(p.vx<0)p.x=s.x+s.w;
      p.vx=0;
    }

    const previousBottom=p.y+p.h;
    const previousTop=p.y;
    p.y+=p.vy*dt;
    p.onGround=false;
    let landedOn=null;
    for(const s of level.solids){
      const dir=p.vy<0?'up':'down';
      if(!solidForPlayer(s,p,dir)||!overlaps(p,s))continue;
      if(p.vy>=0&&previousBottom<=s.y+Math.max(10,Math.abs(s.dy||0)+5)){
        p.y=s.y-p.h;p.vy=0;p.onGround=true;landedOn=s;
      }else if(p.vy<0&&previousTop>=s.y+s.h-12){
        p.y=s.y+s.h;p.vy=35;game.hitBlock(s);
      }else{
        const fromLeft=oldX+p.w<=s.x+10;
        p.x=fromLeft?s.x-p.w:s.x+s.w;p.vx=0;
      }
    }
    if(landedOn?.type==='moving'){
      p.x+=landedOn.dx||0;
      p.y+=Math.min(0,landedOn.dy||0);
    }
    if(p.onGround&&!p.wasOnGround&&p.vy===0){ game.audio.sound('land'); game.emitParticles(p.x+p.w/2,p.y+p.h,'dust',4); p.landSquash=.16; }
    p.wasOnGround=p.onGround;
    if(p.y>WORLD_HEIGHT+160)game.loseLife('fall');
  }

  updateEnemies(game, dt, elapsed) {
    const level=game.level;
    for(const enemy of level.enemies){
      if(!enemy.alive)continue;
      if(enemy.type==='flyer'){
        enemy.x+=enemy.vx*dt;
        if(Math.abs(enemy.x-enemy.originX)>enemy.range){enemy.vx*=-1;enemy.x=enemy.originX+Math.sign(enemy.x-enemy.originX)*enemy.range;}
        enemy.y=enemy.originY+Math.sin(elapsed*2.4+enemy.timer)*28;
        continue;
      }
      enemy.timer-=dt;
      if(enemy.type==='jumper'&&enemy.onGround&&enemy.timer<=0){enemy.vy=-490;enemy.timer=1.55+(enemy.id.length%3)*.2;}
      enemy.vy=Math.min(850,enemy.vy+PHYSICS.gravity*dt);
      const oldX=enemy.x, oldBottom=enemy.y+enemy.h;
      enemy.x+=enemy.vx*dt;
      let hitWall=false;
      for(const s of level.solids){
        if(s.removed||s.type==='hidden'&&!s.visible||!overlaps(enemy,s))continue;
        enemy.x=enemy.vx>0?s.x-enemy.w:s.x+s.w;hitWall=true;break;
      }
      if(hitWall)enemy.vx*=-1;
      enemy.y+=enemy.vy*dt;enemy.onGround=false;
      for(const s of level.solids){
        if(s.removed||s.type==='hidden'&&!s.visible||!overlaps(enemy,s))continue;
        if(enemy.vy>=0&&oldBottom<=s.y+14){enemy.y=s.y-enemy.h;enemy.vy=0;enemy.onGround=true;break;}
      }
      if(enemy.onGround&&!hitWall){
        const lookX=enemy.vx>0?enemy.x+enemy.w+5:enemy.x-5;
        const foot={x:lookX,y:enemy.y+enemy.h+3,w:3,h:8};
        const supported=level.solids.some(s=>!s.removed&&(s.type!=='hidden'||s.visible)&&overlaps(foot,s));
        if(!supported){enemy.vx*=-1;enemy.x=oldX;}
      }
      if(enemy.y>WORLD_HEIGHT+100){enemy.alive=false;}
    }
  }

  resolveInteractions(game, dt) {
    const p=game.player, level=game.level;
    for(const item of level.collectibles){
      if(!item.collected&&overlaps(p,item)){item.collected=true;game.collect(item);}
    }
    for(const enemy of level.enemies){
      if(!enemy.alive||!overlaps(p,enemy))continue;
      if(p.power.invincible>0){game.defeatEnemy(enemy);continue;}
      const stomp=p.vy>80&&p.y+p.h-enemy.y<24;
      if(stomp){game.defeatEnemy(enemy);p.vy=-430;p.onGround=false;}
      else game.damage();
    }
    for(const hazard of level.hazards){
      if(overlaps(p,hazard)){ if(p.power.invincible>0) continue; game.damage(); }
    }
    for(const checkpoint of level.checkpoints){
      if(!checkpoint.active&&overlaps(p,checkpoint)){level.checkpoints.forEach(c=>c.active=false);checkpoint.active=true;game.checkpoint={x:checkpoint.x+10,y:checkpoint.y-10};game.audio.sound('checkpoint');game.toast('تم حفظ نقطة العودة ✦');}
    }
    for(const portal of level.portals){
      portal.cooldown=Math.max(0,portal.cooldown-dt);
      if(portal.cooldown<=0&&overlaps(p,portal)){
        p.x=portal.targetX;p.y=portal.targetY;p.vx=0;p.vy=0;
        level.portals.forEach(item=>item.cooldown=1.25);
        game.audio.sound('secret');game.toast(portal.label);game.emitParticles(p.x,p.y,'secret',18);
        break;
      }
    }
    if(level.goal&&overlaps(p,level.goal))game.complete();
  }
}
