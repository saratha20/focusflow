// Settings → 🎨 Appearance: Pastel / Vibrant theme, and the "Sticky-note look" switch.
// Changes are saved straight away and show instantly (no reload).
import { useAppData } from '../../state/useAppData';
import type { TaskColor, ThemeName } from '../../types';
import styles from './AppearanceSettings.module.css';

const THEMES: { id: ThemeName; name: string; about: string }[] = [
  { id: 'pastel', name: 'Pastel', about: 'Soft and calm' },
  { id: 'vibrant', name: 'Vibrant', about: 'Bright and bold' },
];

/** Little sticky-note dots in each option, drawn in that theme's own shades. */
const PREVIEW: TaskColor[] = ['lemon', 'pink', 'mint', 'lavender', 'sky'];

export function AppearanceSettings() {
  const { settings, updateSettings } = useAppData();

  return (
    <>
      <div className={styles.segments} role="radiogroup" aria-label="Colour theme">
        {THEMES.map((theme) => (
          <label key={theme.id} className={styles.segment}>
            <input
              type="radio"
              name="colour-theme"
              className={styles.radio}
              checked={settings.theme === theme.id}
              onChange={() => updateSettings({ theme: theme.id })}
            />
            <span className={styles.name}>{theme.name}</span>
            {/* data-theme makes the dots use this option's shades, whatever theme is on. */}
            <span className={styles.preview} data-theme={theme.id} aria-hidden="true">
              {PREVIEW.map((color) => (
                <span key={color} className={styles.dot} data-task-color={color} />
              ))}
            </span>
            <span className={styles.about}>{theme.about}</span>
          </label>
        ))}
      </div>

      <label className={styles.switchRow}>
        <input
          type="checkbox"
          className={styles.switch}
          checked={settings.stickyNoteLook}
          onChange={(e) => updateSettings({ stickyNoteLook: e.target.checked })}
        />
        <span>
          <span className={styles.switchName}>Sticky-note look</span>
          <span className={styles.about}>Cards tilt a tiny bit, like paper notes</span>
        </span>
      </label>
    </>
  );
}
