export const WORLD_HEIGHT = 640;
export const GROUND_Y = 548;
export const TILE = 48;

export const PHYSICS = Object.freeze({
  gravity: 1950,
  maxFall: 980,
  acceleration: 2250,
  airAcceleration: 1350,
  friction: 2700,
  maxSpeed: 310,
  jumpVelocity: -690,
  coyoteTime: 0.11,
  jumpBuffer: 0.13,
});

export const PLAYERS = Object.freeze([
  { id: 'deem', name: 'ديم', avatar: '🌸', color: '#ff6f91' },
  { id: 'ghand', name: 'غند', avatar: '☀️', color: '#ffad42' },
  { id: 'sahab', name: 'سحاب', avatar: '🌷', color: '#d35fc8' },
  { id: 'lulu', name: 'لولو', avatar: '🦋', color: '#4aa9ec' },
  { id: 'revan', name: 'ريفان', avatar: '🌙', color: '#7259dc' },
]);

export const LEVEL_META = Object.freeze([
  { number: 1, name: 'حديقة البدايات', subtitle: 'رحلة لطيفة بين الزهور', icon: '🌼', colors: ['#44c8a1', '#218f78'], stars: 18, theme: 'garden' },
  { number: 2, name: 'تلال النطّاطات', subtitle: 'منصات تتحرك وأسرار أعلى', icon: '⛰️', colors: ['#ff9e54', '#e85d75'], stars: 22, theme: 'hills' },
  { number: 3, name: 'كهوف البلّور', subtitle: 'أنفاق لامعة وغرفة خفية', icon: '💎', colors: ['#755ed6', '#44388f'], stars: 24, theme: 'cave' },
  { number: 4, name: 'جزر السحاب', subtitle: 'قفزات عالية بين الغيوم', icon: '☁️', colors: ['#55b8ee', '#5672dc'], stars: 26, theme: 'sky' },
  { number: 5, name: 'وادي الومضات', subtitle: 'إيقاع سريع وتحدٍّ عادل', icon: '⚡', colors: ['#ff795b', '#c43d66'], stars: 28, theme: 'sunset' },
  { number: 6, name: 'قلعة الهدايا', subtitle: 'المغامرة الكبرى والأخيرة', icon: '🎁', colors: ['#8d59dc', '#492b9b'], stars: 34, theme: 'castle' },
]);

export const THEMES = Object.freeze({
  garden: { skyTop:'#74dcff', skyBottom:'#e8fff2', far:'#8bd8a6', near:'#42b878', ground:'#6bce77', soil:'#9a673d', accent:'#fff174' },
  hills: { skyTop:'#8ae3ff', skyBottom:'#fff2cb', far:'#d9b373', near:'#78b96c', ground:'#ecaa54', soil:'#9b593e', accent:'#ffef7a' },
  cave: { skyTop:'#161738', skyBottom:'#323265', far:'#41406f', near:'#28284d', ground:'#665ba1', soil:'#3e376f', accent:'#8df4ff' },
  sky: { skyTop:'#61bdff', skyBottom:'#eaf9ff', far:'#b6e9ff', near:'#ffffff', ground:'#acdff1', soil:'#6586ca', accent:'#fff28a' },
  sunset: { skyTop:'#754ea8', skyBottom:'#ffab71', far:'#ad5170', near:'#69405f', ground:'#e3715d', soil:'#7c3a50', accent:'#ffe47d' },
  castle: { skyTop:'#17163b', skyBottom:'#5b3f91', far:'#4b3978', near:'#30265c', ground:'#8063b6', soil:'#433273', accent:'#ffd75f' },
});

export const arabicNumber = value => Number(value || 0).toLocaleString('ar-SA');
