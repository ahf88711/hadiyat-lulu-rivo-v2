export class AppState extends EventTarget {
  constructor(save) {
    super();
    this.save = save;
    this.screen = 'title';
    this.selectedPlayer = null;
    this.game = null;
  }

  setScreen(screen) {
    this.screen = screen;
    this.dispatchEvent(new CustomEvent('screenchange', { detail: screen }));
  }

  setPlayer(player) {
    this.selectedPlayer = player;
    this.dispatchEvent(new CustomEvent('playerchange', { detail: player }));
  }
}
