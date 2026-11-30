import { displayName } from '../../logic/names';
import styles from './Greeting.module.css';

/**
 * "Hi Bannishika Banerjee 👋" on the left of the Today row, like a greeting card: "Hi" in the
 * normal font, the name in the handwriting font in deep purple. Each word of the name is shown
 * with a capital letter (the saved name isn't changed). At most 2 lines, then "…"; hovering
 * shows the full greeting.
 */
export function Greeting({ userName }: { userName: string }) {
  const name = displayName(userName);
  return (
    <h1 className={styles.greeting} title={`Hi ${name} 👋`}>
      Hi <span className={styles.name}>{name}</span> 👋
    </h1>
  );
}
