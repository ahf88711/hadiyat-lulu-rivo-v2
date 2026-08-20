import { LEVEL_META, PLAYERS, arabicNumber } from './config.js';
import { completeLevel, selectPlayer, setSound } from './storage.js';

export class UIController {
  constructor({state,audio}){
    this.state=state;this.audio=audio;this.game=null;this.toastTimer=null;
    this.screens=[...document.querySelectorAll('.screen')];
    this.playerGrid=document.querySelector('#player-grid');this.levelGrid=document.querySelector('#level-grid');
    this.modal=document.querySelector('#modal');this.modalTitle=document.querySelector('#modal-title');this.modalKicker=document.querySelector('#modal-kicker');this.modalMessage=document.querySelector('#modal-message');this.modalIcon=document.querySelector('#modal-icon');this.modalStats=document.querySelector('#modal-stats');this.modalActions=document.querySelector('#modal-actions');
    this.renderPlayers();this.bind();this.syncSound();
  }

  attachGame(game){this.game=game;}

  bind(){
    document.querySelector('#start-button').addEventListener('click',()=>{this.click();this.showPlayerSelect();});
    document.querySelectorAll('.back-to-title').forEach(button=>button.addEventListener('click',()=>{this.click();this.showScreen('title');}));
    document.querySelector('#adventure-button').addEventListener('click',()=>{if(!this.state.selectedPlayer)return;this.click();this.renderLevels();this.showScreen('level');});
    document.querySelector('#change-player-button').addEventListener('click',()=>{this.click();this.showPlayerSelect();});
    document.querySelectorAll('.sound-button').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();this.audio.unlock();const enabled=!this.state.save.sound;setSound(this.state.save,enabled);this.audio.setEnabled(enabled);this.syncSound();if(enabled)this.audio.sound('button');}));
    document.querySelector('#pause-button').addEventListener('click',()=>{this.click();this.game?.pause();});
    window.addEventListener('keydown',event=>{if(event.code==='Escape'&&this.state.screen==='game'&&this.game?.running){event.preventDefault();this.game.paused?this.resume():this.game.pause();}});
    window.addEventListener('pointerdown',()=>this.audio.unlock(),{once:true,passive:true});
  }

  click(){this.audio.unlock().then(()=>this.audio.sound('button')).catch(()=>{});}

  showScreen(name){
    this.screens.forEach(screen=>screen.classList.toggle('active',screen.id===`${name}-screen`));
    this.state.setScreen(name);this.closeModal();
  }

  showPlayerSelect(){
    this.showScreen('player');this.renderPlayers();
  }

  renderPlayers(){
    this.playerGrid.replaceChildren();
    for(const player of PLAYERS){
      const button=document.createElement('button');button.type='button';button.className='player-card';button.style.setProperty('--card-color',player.color);button.dataset.playerId=player.id;button.setAttribute('role','radio');
      button.innerHTML=`<span class="check">✓</span><span class="avatar" aria-hidden="true">${player.avatar}</span><strong>${player.name}</strong><small>${player.note||'مستكشف النجوم'}</small>`;
      button.addEventListener('click',()=>{this.click();this.state.setPlayer(player);selectPlayer(this.state.save,player.id);this.updatePlayerSelection();});this.playerGrid.append(button);
    }
    this.updatePlayerSelection();
  }

  updatePlayerSelection(){
    const selected=this.state.selectedPlayer;
    this.playerGrid.querySelectorAll('.player-card').forEach(button=>{const active=button.dataset.playerId===selected?.id;button.classList.toggle('selected',active);button.setAttribute('aria-checked',String(active));});
    const adventure=document.querySelector('#adventure-button');adventure.disabled=!selected;
    document.querySelector('#selection-hint').textContent=selected?`اختيار رائع يا ${selected.name}!`:'اختر بطاقتك لبدء المغامرة';
  }

  renderLevels(){
    const save=this.state.save,completedCount=Object.keys(save.completed).length;
    document.querySelector('#welcome-player').textContent=`أهلاً يا ${this.state.selectedPlayer?.name||'صديقنا'}!`;
    this.levelGrid.replaceChildren();
    LEVEL_META.forEach(meta=>{
      const unlocked=meta.number<=save.unlocked,completed=save.completed[String(meta.number)];
      const button=document.createElement('button');button.type='button';button.className='level-card';button.disabled=!unlocked;button.style.setProperty('--level-a',meta.colors[0]);button.style.setProperty('--level-b',meta.colors[1]);button.style.setProperty('--level-icon',`"${meta.icon}"`);
      const status=completed?'✓':unlocked?'←':'🔒';const stars=completed?`✦ ${arabicNumber(completed.stars)} · ${arabicNumber(completed.score)}`:'☆☆☆';
      button.innerHTML=`<span class="status">${status}</span><small>المرحلة ${arabicNumber(meta.number)}</small><strong>${meta.name}</strong><span class="level-stars">${stars}</span>`;
      button.setAttribute('aria-label',`المرحلة ${meta.number}: ${meta.name}${unlocked?'':'، مقفلة'}`);
      if(unlocked)button.addEventListener('click',()=>{this.click();this.startLevel(meta.number);});this.levelGrid.append(button);
    });
    document.querySelector('#progress-text').textContent=`${arabicNumber(completedCount)} / ٦`;document.querySelector('#progress-fill').style.width=`${completedCount/6*100}%`;
  }

  startLevel(number){
    if(!this.state.selectedPlayer)return this.showPlayerSelect();
    const meta=LEVEL_META[number-1];this.showScreen('game');document.querySelector('#hud-player').textContent=this.state.selectedPlayer.name;
    const banner=document.querySelector('#level-banner');banner.innerHTML=`<small>المرحلة ${arabicNumber(number)}</small><strong>${meta.name}</strong>`;banner.style.animation='none';void banner.offsetWidth;banner.style.animation='';
    this.game.start(number);requestAnimationFrame(()=>document.querySelector('#game-canvas').focus({preventScroll:true}));
  }

  updateHud(data){
    document.querySelector('#hud-score').textContent=arabicNumber(data.score);document.querySelector('#hud-stars').textContent=arabicNumber(data.stars);document.querySelector('#hud-level').textContent=arabicNumber(data.level);document.querySelector('#hud-hearts').textContent='♥'.repeat(Math.max(0,data.health))+'♡'.repeat(Math.max(0,3-data.health));
  }

  syncSound(){document.querySelectorAll('.sound-button').forEach(button=>{button.textContent=this.state.save.sound?'🔊':'🔇';button.setAttribute('aria-label',this.state.save.sound?'كتم الصوت':'تشغيل الصوت');});}

  toast(message){
    const toast=document.querySelector('#toast');toast.textContent=message;toast.classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>toast.classList.remove('show'),1900);
  }

  openModal({icon='✦',kicker='',title,message='',stats=[],actions=[],final=false}){
    this.modalIcon.textContent=icon;this.modalKicker.textContent=kicker;this.modalTitle.textContent=title;this.modalMessage.textContent=message;this.modal.classList.toggle('final-modal',final);
    this.modalStats.replaceChildren(...stats.map(text=>{const span=document.createElement('span');span.textContent=text;return span;}));this.modalActions.replaceChildren();
    actions.forEach(action=>{const button=document.createElement('button');button.type='button';button.textContent=action.label;if(action.primary)button.classList.add('primary');button.addEventListener('click',()=>{this.click();action.handler();});this.modalActions.append(button);});
    this.modal.classList.add('open');this.modal.setAttribute('aria-hidden','false');this.modalActions.querySelector('button')?.focus();
  }

  closeModal(){this.modal.classList.remove('open','final-modal');this.modal.setAttribute('aria-hidden','true');}

  showPause(){this.openModal({icon:'Ⅱ',kicker:'توقّف قصير',title:'اللعبة متوقفة',message:'خذ نفساً، مغامرتك في أمان.',actions:[{label:'متابعة',primary:true,handler:()=>this.resume()},{label:'إعادة المرحلة',handler:()=>{this.closeModal();this.game.restart();}},{label:'القائمة الرئيسية',handler:()=>this.goHome()}]});}
  resume(){this.closeModal();this.game.resume();document.querySelector('#game-canvas').focus({preventScroll:true});}

  showComplete(result){
    completeLevel(this.state.save,result.level,result.score,result.stars);const final=result.level===6;const player=this.state.selectedPlayer?.name||'';
    if(final){this.openModal({icon:'🎁',kicker:`بطلة المغامرة: ${player}`,title:'مبروك! أكملت هدية لولو وريفو',message:'جمعت الشجاعة والنجوم وفتحت هدية النهاية. يا لها من مغامرة رائعة!',stats:[`✦ ${arabicNumber(result.stars)} نجمة`,`النقاط ${arabicNumber(result.score)}`,'🏆 اكتملت المراحل'],final:true,actions:[{label:'شاهد المراحل',primary:true,handler:()=>this.goHome()},{label:'العب المرحلة الأخيرة مجدداً',handler:()=>{this.closeModal();this.startLevel(6);}}]});
    }else{this.openModal({icon:'⭐',kicker:`أحسنت يا ${player}!`,title:'أكملت المرحلة',message:`انفتحت المرحلة ${arabicNumber(result.level+1)}. واصل البحث عن النجوم والأسرار!`,stats:[`✦ ${arabicNumber(result.stars)} / ${arabicNumber(result.totalStars)}`,`النقاط ${arabicNumber(result.score)}`],actions:[{label:`المرحلة ${arabicNumber(result.level+1)}`,primary:true,handler:()=>{this.closeModal();this.startLevel(result.level+1);}},{label:'اختيار المراحل',handler:()=>this.goHome()}]});}
  }

  showGameOver(result){this.openModal({icon:'💛',kicker:'لا بأس، كل محاولة تعلّمنا!',title:'لنحاول مرة أخرى',message:'نقطة العودة قريبة، والنجوم بانتظارك.',stats:[`✦ ${arabicNumber(result.stars)}`,`النقاط ${arabicNumber(result.score)}`],actions:[{label:'إعادة المحاولة',primary:true,handler:()=>{this.closeModal();this.game.restart();}},{label:'اختيار المراحل',handler:()=>this.goHome()}]});}

  goHome(){this.game?.stop();this.closeModal();this.renderLevels();this.showScreen('level');}
}
