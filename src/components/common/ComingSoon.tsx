import styles from './ComingSoon.module.css';

interface Props {
  title: string;
  sprint: string;
  children: string;
}

/** Friendly placeholder for tabs that are built in later sprints. */
export function ComingSoon({ title, sprint, children }: Props) {
  return (
    <section className={styles.box}>
      <span className={styles.badge}>Coming in {sprint}</span>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.text}>{children}</p>
    </section>
  );
}
