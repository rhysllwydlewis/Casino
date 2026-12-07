import { audio } from '../audio/audio';
import { loadPrefs, savePrefs, type Prefs } from './prefs';
import { store } from './store';

const current = (): Prefs => ({
  master: audio.settings.master,
  music: audio.settings.music,
  sfx: audio.settings.sfx,
  muted: audio.settings.muted,
  turbo: store.state.turbo,
  auto: store.state.autoCfg,
  reminderMins: store.state.reminderMins,
});

/** Applies the saved preferences before the first screen, then saves them whenever they change. */
export function startPrefsSync(): void {
  const p = loadPrefs();
  Object.assign(audio.settings, { master: p.master, music: p.music, sfx: p.sfx, muted: p.muted });
  store.set({ turbo: p.turbo, autoCfg: p.auto, reminderMins: p.reminderMins });
  let last = JSON.stringify(current());
  const save = () => {
    const next = JSON.stringify(current());
    if (next === last) return;
    last = next;
    savePrefs(current());
  };
  store.subscribe(save);
  audio.listeners.add(save);
}
