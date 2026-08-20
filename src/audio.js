const NOTES = {
  garden: [261.6, 329.6, 392, 523.2, 392, 329.6, 293.7, 349.2],
  hills: [293.7, 370, 440, 587.3, 440, 392, 329.6, 440],
  cave: [196, 233.1, 293.7, 349.2, 293.7, 233.1, 207.7, 261.6],
  sky: [349.2, 440, 523.2, 698.5, 587.3, 523.2, 440, 523.2],
  sunset: [246.9, 311.1, 370, 493.9, 415.3, 370, 311.1, 370],
  castle: [220, 261.6, 329.6, 440, 392, 329.6, 293.7, 370],
};

export class AudioManager {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.theme = 'garden';
  }

  async unlock() {
    if (!this.context) this.context = new (window.AudioContext || window.webkitAudioContext)();
    if (this.context.state === 'suspended') await this.context.resume();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.stopMusic();
    else if (this.context) this.startMusic(this.theme);
  }

  tone(frequency, duration = .1, type = 'sine', volume = .08, delay = 0, glide = null) {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (glide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, glide), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + .02);
  }

  sound(name) {
    if (!this.enabled || !this.context) return;
    const sounds = {
      button: () => this.tone(520,.055,'sine',.045,0,650),
      step: () => this.tone(105,.035,'triangle',.018,0,82),
      jump: () => this.tone(330,.13,'square',.055,0,520),
      land: () => this.tone(120,.055,'triangle',.035),
      collect: () => { this.tone(740,.09,'sine',.065); this.tone(990,.12,'sine',.05,.06); },
      hit: () => this.tone(180,.09,'square',.05,0,280),
      break: () => { this.tone(130,.11,'sawtooth',.055,0,70); this.tone(260,.06,'square',.035,.03); },
      power: () => [440,550,660,880].forEach((n,i)=>this.tone(n,.14,'sine',.055,i*.055)),
      stomp: () => this.tone(150,.1,'triangle',.07,0,80),
      hurt: () => { this.tone(240,.22,'sawtooth',.07,0,110); },
      checkpoint: () => [523,659,784].forEach((n,i)=>this.tone(n,.18,'triangle',.055,i*.08)),
      secret: () => [392,523,659,784].forEach((n,i)=>this.tone(n,.22,'sine',.06,i*.1)),
      complete: () => [523,659,784,1046].forEach((n,i)=>this.tone(n,.32,'triangle',.075,i*.14)),
      gameover: () => [330,277,220].forEach((n,i)=>this.tone(n,.28,'triangle',.065,i*.16)),
    };
    sounds[name]?.();
  }

  startMusic(theme = 'garden') {
    this.theme = theme;
    this.stopMusic();
    if (!this.enabled || !this.context) return;
    const notes = NOTES[theme] || NOTES.garden;
    this.musicStep = 0;
    const play = () => {
      if (!this.enabled || !this.context || this.context.state !== 'running') return;
      const note = notes[this.musicStep % notes.length];
      const downbeat = this.musicStep % 4 === 0;
      this.tone(note,.24,'triangle',.018);
      if (downbeat) this.tone(note/2,.28,'sine',.014);
      this.musicStep += 1;
    };
    play();
    this.musicTimer = window.setInterval(play, 360);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
