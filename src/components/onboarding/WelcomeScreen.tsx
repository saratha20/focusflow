import { useState, type FormEvent } from 'react';
import { useAppData } from '../../state/useAppData';
import { Logo } from '../layout/Logo';
import { ImportBackupButton } from '../settings/ImportBackupButton';
import { WelcomeIllustration } from './WelcomeIllustration';
import { SideDoodles } from './SideDoodles';
import { StartingHabits } from './StartingHabits';
import type { HabitDraft } from '../../logic/habits';
import { OFFICIAL_DOODLES } from './officialDoodles';
import { PERSONAL_DOODLES } from './personalDoodles';
import styles from './WelcomeScreen.module.css';

const MAX_NAME_LENGTH = 40;

/** First visit only: asks the user's name and starting habits, or restores a backup instead. */
export function WelcomeScreen() {
  const { completeOnboarding } = useAppData();
  const [name, setName] = useState('');
  const [habits, setHabits] = useState<HabitDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); // stop the browser reloading the page
    if (!trimmed) return;
    setSaving(true);
    try {
      await completeOnboarding(trimmed, habits);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      setSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      {/* Soft blurred colour blobs behind the card (decorative only). */}
      <div className={`${styles.blob} ${styles.blobMint}`} aria-hidden="true" />
      <div className={`${styles.blob} ${styles.blobPink}`} aria-hidden="true" />
      {/* Work pictures on the left, personal pictures on the right (wide screens only). */}
      <SideDoodles side="left" doodles={OFFICIAL_DOODLES} />
      <SideDoodles side="right" doodles={PERSONAL_DOODLES} />
      {/* Laptop (≥ 900px): two columns, so the whole card fits without scrolling.
          Left: intro + name, with Start at the bottom. Right: picture + starting habits.
          Narrower: one column, and Start sticks to the bottom of the screen. */}
      <form className={styles.card} onSubmit={handleSubmit}>
        <div className={styles.intro}>
          <Logo />
          <h1 className={styles.title}>Welcome! Let's get you set up.</h1>
          <p className={styles.text}>
            FocusFlow helps you plan your day, focus on one task at a time and build good habits.
          </p>
          <label htmlFor="welcome-name" className={styles.label}>
            What should we call you?
          </label>
          <input
            id="welcome-name"
            className={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME_LENGTH}
            placeholder="Your first name"
            autoComplete="given-name"
            autoFocus
          />
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>

        <div className={styles.habits}>
          <WelcomeIllustration />
          <StartingHabits value={habits} onChange={setHabits} />
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.button} disabled={!trimmed || saving}>
            Let's start
          </button>
          {/* After clearing site data, bring everything back in one go (name included). */}
          <p className={styles.restore}>
            Have a backup? <ImportBackupButton look="link" />
          </p>
          <p className={styles.note}>
            🔒 Your data is saved only in this browser — nothing is sent to a server.
          </p>
        </div>
      </form>
    </div>
  );
}
