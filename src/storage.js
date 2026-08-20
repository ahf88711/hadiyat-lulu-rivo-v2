export const SAVE_KEY = 'hadiyat-lulu-rivo-v2-save-v1';
const KEY = SAVE_KEY;
const DEFAULT_SAVE = Object.freeze({ selectedPlayerId: null, unlocked: 1, completed: {}, sound: true, highScores: {} });

export function loadSave() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      unlocked: Math.max(1, Math.min(6, Number(parsed.unlocked) || 1)),
      completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
      highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
      sound: parsed.sound !== false,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function writeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing can reject writes */ }
}

export function selectPlayer(save, id) {
  save.selectedPlayerId = id;
  writeSave(save);
}

export function completeLevel(save, level, score, stars) {
  const key = String(level);
  const previous = save.completed[key] || {};
  save.completed[key] = { score: Math.max(score, previous.score || 0), stars: Math.max(stars, previous.stars || 0) };
  save.highScores[key] = Math.max(score, save.highScores[key] || 0);
  if (level < 6) save.unlocked = Math.max(save.unlocked, level + 1);
  writeSave(save);
}

export function setSound(save, enabled) {
  save.sound = enabled;
  writeSave(save);
}
