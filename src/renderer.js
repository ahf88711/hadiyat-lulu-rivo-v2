import { THEMES, WORLD_HEIGHT } from './config.js';

const TAU=Math.PI*2;
const rounded=(ctx,x,y,w,h,r)=>{
  r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,r):(ctx.rect(x,y,w,h));
};

export class Renderer {
  constructor(canvas){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
    this.dpr=1;this.scale=1;this.viewWidth=960;this.cameraX=0;this.shake=0;this.flash=0;
    this.resize();
  }

  resize(){
    const rect=this.canvas.getBoundingClientRect();
    this.dpr=Math.min(2,window.devicePixelRatio||1);
    this.canvas.width=Math.max(1,Math.round(rect.width*this.dpr));
    this.canvas.height=Math.max(1,Math.round(rect.height*this.dpr));
    this.scale=this.canvas.height/WORLD_HEIGHT;
    this.viewWidth=this.canvas.width/this.scale;
    this.ctx.imageSmoothingEnabled=true;
  }

  worldToScreen(x,y){return{x:(x-this.cameraX)*this.scale,y:y*this.scale};}

  render(game,dt){
    const {ctx}=this, level=game.level, theme=THEMES[level.theme];
    const lookAhead=game.player.facing*70;
    const target=Math.max(0,Math.min(level.width-this.viewWidth,game.player.x+game.player.w/2-this.viewWidth*.42+lookAhead));
    this.cameraX+=(target-this.cameraX)*Math.min(1,dt*5.5);
    if(game.player.x<180)this.cameraX=0;
    const shakeX=this.shake>0?(Math.random()-.5)*this.shake:0;
    this.shake=Math.max(0,this.shake-dt*34);this.flash=Math.max(0,this.flash-dt*2.6);
    this.drawBackground(theme,level,game.elapsed);
    ctx.save();ctx.setTransform(this.scale,0,0,this.scale,(-this.cameraX+shakeX)*this.scale,0);
    this.drawDecorations(ctx,level,theme);
    this.drawGoal(ctx,level.goal,theme,game.elapsed);
    this.drawPortals(ctx,level.portals,game.elapsed);
    this.drawSolids(ctx,level.solids,theme,game.elapsed);
    this.drawCheckpoints(ctx,level.checkpoints,theme,game.elapsed);
    this.drawHazards(ctx,level.hazards,theme,game.elapsed);
    this.drawCollectibles(ctx,level.collectibles,theme,game.elapsed);
    this.drawEnemies(ctx,level.enemies,theme,game.elapsed);
    this.drawParticles(ctx,game.particles);
    this.drawPlayer(ctx,game.player,game.elapsed);
    ctx.restore();
    if(this.flash>0){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=`rgba(255,255,255,${Math.min(.45,this.flash)})`;ctx.fillRect(0,0,this.canvas.width,this.canvas.height);}
  }

  drawBackground(theme,level,time){
    const {ctx,canvas}=this;ctx.setTransform(1,0,0,1,0,0);
    const gradient=ctx.createLinearGradient(0,0,0,canvas.height);gradient.addColorStop(0,theme.skyTop);gradient.addColorStop(1,theme.skyBottom);ctx.fillStyle=gradient;ctx.fillRect(0,0,canvas.width,canvas.height);
    const s=this.scale,view=this.viewWidth;
    ctx.save();ctx.scale(s,s);ctx.translate(-(this.cameraX*.1)%900,0);
    if(level.theme==='cave'||level.theme==='castle'){
      ctx.fillStyle=theme.far;
      for(let x=-200;x<view+1100;x+=180){const h=90+(Math.abs(Math.sin(x*.018))*120);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+70,h);ctx.lineTo(x+130,0);ctx.closePath();ctx.fill();}
      if(level.theme==='castle'){ctx.fillStyle='rgba(255,224,117,.7)';for(let x=80;x<view+950;x+=260){ctx.fillRect(x,160,24,45);ctx.beginPath();ctx.arc(x+12,160,12,Math.PI,0);ctx.fill();}}
    }else if(level.theme==='sky'){
      ctx.fillStyle='rgba(255,255,255,.75)';for(let x=-50;x<view+1000;x+=240){const y=120+(x%4)*30;this.cloud(ctx,x,y,1+(x%3)*.15);}
    }else{
      ctx.fillStyle=theme.far;for(let x=-300;x<view+1100;x+=360){ctx.beginPath();ctx.arc(x+180,500,220,Math.PI,TAU);ctx.fill();}
    }
    ctx.restore();
    ctx.save();ctx.scale(s,s);ctx.translate(-(this.cameraX*.28)%1300,0);ctx.fillStyle=theme.near;
    if(level.theme==='sky'){for(let x=-100;x<view+1400;x+=330)this.cloud(ctx,x,430+(x%90),1.8);}
    else if(level.theme==='cave'){for(let x=-100;x<view+1400;x+=210){ctx.beginPath();ctx.moveTo(x,640);ctx.lineTo(x+70,430);ctx.lineTo(x+145,640);ctx.fill();}}
    else{for(let x=-250;x<view+1400;x+=430){ctx.beginPath();ctx.arc(x+210,590,240,Math.PI,TAU);ctx.fill();}}
    ctx.restore();
    if(level.theme==='cave'||level.theme==='castle'){ctx.setTransform(1,0,0,1,0,0);const glow=ctx.createRadialGradient(canvas.width*.5,canvas.height*.45,0,canvas.width*.5,canvas.height*.45,canvas.width*.7);glow.addColorStop(0,'rgba(150,130,255,.1)');glow.addColorStop(1,'rgba(0,0,20,.35)');ctx.fillStyle=glow;ctx.fillRect(0,0,canvas.width,canvas.height);}
  }

  cloud(ctx,x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.beginPath();ctx.arc(20,18,22,0,TAU);ctx.arc(52,4,31,0,TAU);ctx.arc(86,18,25,0,TAU);ctx.rect(20,18,66,28);ctx.fill();ctx.restore();}

  drawDecorations(ctx,level,theme){
    for(const d of level.decorations){ctx.save();ctx.translate(d.x,d.y);ctx.scale(d.scale,d.scale);if(d.type==='flower'){ctx.strokeStyle='#318f61';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-28);ctx.stroke();for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#fff3a5':'#ff8fa8';ctx.beginPath();ctx.arc(Math.cos(i*TAU/5)*10,-28+Math.sin(i*TAU/5)*10,7,0,TAU);ctx.fill();}ctx.fillStyle='#ffc83d';ctx.beginPath();ctx.arc(0,-28,6,0,TAU);ctx.fill();}else{ctx.fillStyle=theme.near;ctx.beginPath();ctx.arc(-10,-12,18,0,TAU);ctx.arc(10,-17,22,0,TAU);ctx.arc(28,-10,16,0,TAU);ctx.fill();}ctx.restore();}
  }

  drawSolids(ctx,solids,theme,time){
    for(const s of solids){if(s.removed||s.type==='hidden'&&!s.visible)continue;
      if(s.type==='ground'){
        ctx.fillStyle=theme.soil;ctx.fillRect(s.x,s.y,s.w,s.h);ctx.fillStyle=theme.ground;ctx.fillRect(s.x,s.y,s.w,18);
        ctx.fillStyle='rgba(255,255,255,.2)';for(let x=s.x+12;x<s.x+s.w;x+=46){ctx.beginPath();ctx.arc(x,s.y+6,5,0,Math.PI);ctx.fill();}
      }else if(['platform','moving'].includes(s.type)){
        ctx.save();rounded(ctx,s.x,s.y,s.w,s.h+8,9);ctx.fillStyle=s.type==='moving'?theme.accent:theme.ground;ctx.fill();ctx.fillStyle=theme.soil;ctx.fillRect(s.x+8,s.y+13,s.w-16,s.h+1);if(s.type==='moving'){ctx.fillStyle='rgba(255,255,255,.8)';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(s.axis==='x'?'↔':'↕',s.x+s.w/2,s.y+15);}ctx.restore();
      }else this.drawBlock(ctx,s,theme,time);
    }
  }

  drawBlock(ctx,b,theme,time){
    const bump=b.bump?Math.sin(b.bump*Math.PI)*7:0;ctx.save();ctx.translate(0,-bump);
    const colors={plain:['#8b70c7','#58489c'],reward:['#ffcf4f','#e59237'],breakable:['#db8460','#954b50'],hidden:['#8ce7e0','#45aaa8']};const c=colors[b.type]||colors.plain;
    rounded(ctx,b.x+2,b.y+2,b.w-4,b.h-4,10);ctx.fillStyle=b.used?'#9794a4':c[0];ctx.fill();ctx.strokeStyle=b.used?'#777482':c[1];ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.32)';rounded(ctx,b.x+8,b.y+7,b.w-16,7,4);ctx.fill();
    if(b.type==='reward'&&!b.used){ctx.fillStyle='#fff';ctx.font='900 25px Tahoma';ctx.textAlign='center';ctx.fillText('✦',b.x+b.w/2,b.y+32);}
    if(b.type==='hidden'){ctx.fillStyle='#fff';ctx.font='900 19px Tahoma';ctx.textAlign='center';ctx.fillText('؟',b.x+b.w/2,b.y+31);}
    if(b.type==='breakable'){ctx.strokeStyle='rgba(95,50,65,.5)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x+4,b.y+24);ctx.lineTo(b.x+44,b.y+24);ctx.moveTo(b.x+24,b.y+4);ctx.lineTo(b.x+24,b.y+23);ctx.moveTo(b.x+13,b.y+25);ctx.lineTo(b.x+13,b.y+44);ctx.moveTo(b.x+37,b.y+25);ctx.lineTo(b.x+37,b.y+44);ctx.stroke();}
    ctx.restore();
  }

  drawCollectibles(ctx,items,theme,time){
    for(const item of items){if(item.collected)continue;const bob=Math.sin(time*4+item.bob)*4;ctx.save();ctx.translate(item.x+item.w/2,item.y+item.h/2+bob);const pulse=1+Math.sin(time*6+item.bob)*.06;ctx.scale(pulse,pulse);
      if(item.type==='star'){this.starPath(ctx,0,0,13,6);ctx.fillStyle='#ffe45f';ctx.shadowColor='#fff3a4';ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#e7a83a';ctx.lineWidth=2;ctx.stroke();}
      else{const icons={shield:'🛡️',speed:'⚡',jump:'🪽',invincible:'🌈',heart:'♥'};ctx.font='25px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(icons[item.type]||'✦',0,0);}
      ctx.restore();
    }
  }

  starPath(ctx,x,y,outer,inner){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?inner:outer;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();}

  drawEnemies(ctx,enemies,theme,time){
    for(const e of enemies){if(!e.alive)continue;ctx.save();ctx.translate(e.x+e.w/2,e.y+e.h/2);const flip=e.vx>0?-1:1;ctx.scale(flip,1);
      if(e.type==='flyer'){
        ctx.fillStyle='#ffce69';ctx.beginPath();ctx.ellipse(0,2,18,13,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,.85)';const wing=Math.sin(time*12)*8;ctx.beginPath();ctx.ellipse(-18,-5-wing*.25,12,7,-.3,0,TAU);ctx.ellipse(18,-5+wing*.25,12,7,.3,0,TAU);ctx.fill();
      }else{
        const color=e.type==='jumper'?'#72d5c3':e.type==='guard'?'#bd78db':'#ff8e6d';ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,4,e.w/2,e.h/2-2,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(-6,-4,7,0,TAU);ctx.fill();if(e.type==='jumper'){ctx.strokeStyle='#3b8c85';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-10,16);ctx.lineTo(-16,23);ctx.moveTo(10,16);ctx.lineTo(16,23);ctx.stroke();}if(e.type==='guard'){ctx.fillStyle='#ffd85c';ctx.beginPath();ctx.moveTo(-18,-12);ctx.lineTo(-10,-25);ctx.lineTo(0,-13);ctx.lineTo(10,-25);ctx.lineTo(18,-12);ctx.closePath();ctx.fill();}
      }
      ctx.fillStyle='#263052';ctx.beginPath();ctx.arc(-6,-3,3,0,TAU);ctx.arc(6,-3,3,0,TAU);ctx.fill();ctx.strokeStyle='#263052';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,4,6,.15,Math.PI-.15);ctx.stroke();ctx.restore();
    }
  }

  drawHazards(ctx,hazards,theme,time){
    for(const h of hazards){ctx.save();if(h.type==='spike'){ctx.fillStyle='#e7e5f2';ctx.strokeStyle='#75698f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(h.x,h.y+h.h);ctx.lineTo(h.x+h.w/2,h.y);ctx.lineTo(h.x+h.w,h.y+h.h);ctx.closePath();ctx.fill();ctx.stroke();}else{ctx.translate(h.x+h.w/2,h.y+h.h/2);ctx.rotate(time*2.5);ctx.fillStyle='#ff678a';this.starPath(ctx,0,0,16,11);ctx.fill();ctx.fillStyle='#ffe870';ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();}ctx.restore();}
  }

  drawCheckpoints(ctx,checkpoints,theme,time){for(const c of checkpoints){ctx.strokeStyle=c.active?'#ffe361':'rgba(255,255,255,.8)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(c.x+6,c.y+c.h);ctx.lineTo(c.x+6,c.y);ctx.stroke();ctx.fillStyle=c.active?'#ffe361':'#fff';ctx.beginPath();ctx.moveTo(c.x+7,c.y+4);ctx.quadraticCurveTo(c.x+45,c.y+14,c.x+8,c.y+35);ctx.closePath();ctx.fill();if(c.active){ctx.fillStyle='rgba(255,230,91,.25)';ctx.beginPath();ctx.arc(c.x+8,c.y+12,34+Math.sin(time*5)*4,0,TAU);ctx.fill();}}}

  drawPortals(ctx,portals,time){for(const p of portals){ctx.save();ctx.translate(p.x+p.w/2,p.y+p.h/2);const grad=ctx.createRadialGradient(0,0,4,0,0,36);grad.addColorStop(0,'rgba(255,255,255,.9)');grad.addColorStop(.45,'rgba(115,241,232,.65)');grad.addColorStop(1,'rgba(102,75,207,.2)');ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,29,42,0,0,TAU);ctx.fill();ctx.strokeStyle='#9ff8ec';ctx.lineWidth=5;ctx.setLineDash([8,7]);ctx.lineDashOffset=-time*20;ctx.stroke();ctx.restore();}}

  drawGoal(ctx,g,theme,time){if(!g)return;ctx.save();ctx.translate(g.x,g.y);ctx.strokeStyle='#fff0ad';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(12,g.h);ctx.lineTo(12,6);ctx.stroke();ctx.fillStyle='#ff6f91';ctx.beginPath();ctx.moveTo(16,10);ctx.quadraticCurveTo(74,20,18,57);ctx.closePath();ctx.fill();ctx.fillStyle='#fff1a4';this.starPath(ctx,38,27,10,5);ctx.fill();ctx.fillStyle='rgba(255,236,125,.22)';ctx.beginPath();ctx.arc(13,12,28+Math.sin(time*4)*4,0,TAU);ctx.fill();ctx.restore();}

  drawPlayer(ctx,p,time){
    if(p.invulnerable>0&&Math.floor(p.invulnerable*12)%2===0)return;ctx.save();ctx.translate(p.x+p.w/2,p.y+p.h/2);
    const squash=p.landSquash>0?p.landSquash/.16:0;ctx.scale(p.facing||1,1);ctx.scale(1+squash*.13,1-squash*.13);
    if(p.power.invincible>0){ctx.fillStyle=`hsla(${(time*120)%360},90%,65%,.25)`;ctx.beginPath();ctx.arc(0,0,34+Math.sin(time*8)*3,0,TAU);ctx.fill();}
    if(p.power.shield>0){ctx.strokeStyle='rgba(102,235,242,.8)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,31+Math.sin(time*5)*2,0,TAU);ctx.stroke();}
    if(p.power.speed>0){ctx.strokeStyle='rgba(255,226,92,.75)';ctx.lineWidth=3;for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(-26,-8+i*10);ctx.lineTo(-43-Math.sin(time*12+i)*6,-8+i*10);ctx.stroke();}}
    if(p.power.jump>0){ctx.fillStyle='rgba(255,255,255,.78)';ctx.beginPath();ctx.ellipse(-21,1,10,5,-.45,0,TAU);ctx.ellipse(21,1,10,5,.45,0,TAU);ctx.fill();}
    const bounce=p.onGround&&Math.abs(p.vx)>20?Math.sin(p.runTime*8)*2:p.onGround?Math.sin(time*2.4)*1.2:0;ctx.translate(0,bounce);if(!p.onGround)ctx.rotate(Math.max(-.12,Math.min(.12,p.vy*.00025)));
    ctx.fillStyle='#7657d8';rounded(ctx,-16,-18,32,38,12);ctx.fill();ctx.fillStyle='#9076e9';ctx.beginPath();ctx.moveTo(-12,-14);ctx.lineTo(-17,-32);ctx.quadraticCurveTo(-7,-32,-3,-17);ctx.moveTo(8,-15);ctx.lineTo(15,-31);ctx.quadraticCurveTo(22,-24,13,-11);ctx.fill();
    ctx.fillStyle='#ffd5bb';ctx.beginPath();ctx.ellipse(0,-9,12,11,0,0,TAU);ctx.fill();ctx.fillStyle='#293052';ctx.beginPath();ctx.arc(-4,-11,2.2,0,TAU);ctx.arc(4,-11,2.2,0,TAU);ctx.fill();ctx.strokeStyle='#d85a76';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-7,4,.1,Math.PI-.1);ctx.stroke();
    ctx.fillStyle='#ffcc54';rounded(ctx,-12,3,24,16,6);ctx.fill();ctx.fillStyle='#fff3a5';this.starPath(ctx,0,11,6,3);ctx.fill();
    ctx.strokeStyle='#4e3aa2';ctx.lineWidth=6;ctx.lineCap='round';const leg=p.onGround&&Math.abs(p.vx)>20?Math.sin(p.runTime*8)*6:0;ctx.beginPath();ctx.moveTo(-7,17);ctx.lineTo(-7+leg,25);ctx.moveTo(7,17);ctx.lineTo(7-leg,25);ctx.stroke();
    ctx.restore();
  }

  drawParticles(ctx,particles){for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.maxLife);ctx.fillStyle=p.color;if(p.shape==='star'){this.starPath(ctx,p.x,p.y,p.size,p.size*.45);ctx.fill();}else{ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,TAU);ctx.fill();}ctx.globalAlpha=1;}}
}
