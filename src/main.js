import { PLAYERS } from './config.js';
import { loadSave, SAVE_KEY } from './storage.js';
import { AppState } from './state.js';
import { AudioManager } from './audio.js';
import { InputController } from './input.js';
import { Game } from './game.js';
import { UIController } from './ui.js';

const save=loadSave();
const state=new AppState(save);
const savedPlayer=PLAYERS.find(player=>player.id===save.selectedPlayerId);
if(savedPlayer)state.setPlayer(savedPlayer);

const audio=new AudioManager(save.sound);
const input=new InputController(document.querySelector('#touch-controls'));
const ui=new UIController({state,audio});
const game=new Game({
  canvas:document.querySelector('#game-canvas'),input,audio,
  onHud:data=>ui.updateHud(data),onPause:()=>ui.showPause(),onComplete:data=>ui.showComplete(data),onGameOver:data=>ui.showGameOver(data),onToast:message=>ui.toast(message),
});
ui.attachGame(game);state.game=game;

window.__LULU_RIVO__={
  version:'2.0.0',
  state,
  game,
  startLevel:number=>ui.startLevel(Number(number)),
  teleport:(x,y)=>game.debugTeleport(Number(x),y===undefined?400:Number(y)),
  complete:()=>game.complete(),
  damage:()=>game.damage(),
  clearSave:()=>localStorage.removeItem(SAVE_KEY),
};
