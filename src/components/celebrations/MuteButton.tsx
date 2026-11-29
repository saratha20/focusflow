// The speaker button on celebration popups: turns all app sounds off (or back on).
import { useAppData } from '../../state/useAppData';
import styles from './MuteButton.module.css';

export function MuteButton() {
  const { settings, updateSettings } = useAppData();
  const muted = !settings.soundOn;
  return (
    <button
      type="button"
      className={styles.mute}
      aria-pressed={muted}
      aria-label={muted ? 'Sounds are off. Turn sounds on' : 'Mute sounds'}
      title={muted ? 'Turn sounds on' : 'Mute sounds'}
      onClick={() => updateSettings({ soundOn: muted })}
    >
      {muted ? <SpeakerOff /> : <SpeakerOn />}
    </button>
  );
}

function SpeakerOn() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function SpeakerOff() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="m22 9-6 6M16 9l6 6" />
    </svg>
  );
}
