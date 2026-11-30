import { displayName } from '../../logic/names';
import styles from './Greeting.module.css';

/**
 * "Hi Bannishika Banerjee 👋" on the left of the Today row. Each word of the name is shown
 * with a capital letter (the saved name isn't changed). At most 2 lines, then "…";
 * hovering shows the full name.
 */
export function Greeting({ userName }: { userName: string }) {
  const text = `Hi ${displayName(userName)} 👋`;
  return (
    <h1 className={styles.greeting} title={text}>
      {text}
    </h1>
  );
}
