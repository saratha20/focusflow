// One white card in the Settings popup (Appearance, Sounds, Backup), with an icon + heading,
// so the sections are easy to tell apart (DESIGN.md decision 77).
import type { ReactNode } from 'react';
import styles from './SettingsCard.module.css';

interface Props {
  id: string; // used to connect the heading to the section for screen readers
  icon: string; // an emoji, e.g. "🎨" (decorative, hidden from screen readers)
  title: string;
  children: ReactNode;
}

export function SettingsCard({ id, icon, title, children }: Props) {
  const headingId = `${id}-heading`;
  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}
