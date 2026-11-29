// Sound on/off, volume, and which sound theme to use (with a "Preview" button for each).
// Changes are saved straight away.
import { playSound } from '../../sound/sounds';
import { useAppData } from '../../state/useAppData';
import type { SoundTheme } from '../../types';
import form from '../common/Form.module.css';
import styles from './SoundSettings.module.css';

const THEMES: { id: SoundTheme; name: string; about: string }[] = [
  { id: 'arcade', name: 'Arcade', about: 'Bleepy retro game sounds' },
  { id: 'soft-chimes', name: 'Soft chimes', about: 'Gentle bells' },
  { id: 'classic', name: 'Classic', about: 'Calm, rounded tones' },
];

export function SoundSettings() {
  const { settings, updateSettings } = useAppData();
  const { soundOn, volume, soundTheme } = settings;
  const percent = Math.round(volume * 100);

  return (
    <fieldset className={styles.group}>
      <legend className={styles.heading}>Sounds</legend>

      <label className={styles.switchRow}>
        <input
          type="checkbox"
          className={styles.switch}
          checked={soundOn}
          onChange={(e) => updateSettings({ soundOn: e.target.checked })}
        />
        <span className={form.label}>Play celebration sounds</span>
      </label>

      <div className={form.field}>
        <label htmlFor="volume" className={form.label}>
          Volume <span className={form.optional}>{percent}%</span>
        </label>
        <input
          id="volume"
          type="range"
          className={styles.slider}
          min={0}
          max={100}
          step={5}
          value={percent}
          disabled={!soundOn}
          onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })}
        />
      </div>

      <div className={form.field} role="radiogroup" aria-label="Sound theme">
        <span className={form.label} aria-hidden="true">
          Sound theme
        </span>
        {THEMES.map((theme) => (
          <div key={theme.id} className={styles.theme}>
            <label className={styles.themeLabel}>
              <input
                type="radio"
                name="sound-theme"
                className={styles.radio}
                checked={soundTheme === theme.id}
                onChange={() => updateSettings({ soundTheme: theme.id })}
              />
              <span>
                <span className={styles.themeName}>{theme.name}</span>
                <span className={styles.about}>{theme.about}</span>
              </span>
            </label>
            <button
              type="button"
              className={styles.preview}
              aria-label={`Preview ${theme.name}`}
              // Preview plays even when sounds are switched off, so you can choose first.
              onClick={() => playSound('levelUp', { soundOn: true, volume, soundTheme: theme.id })}
            >
              ▶ Preview
            </button>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
