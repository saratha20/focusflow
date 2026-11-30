import { forwardRef, type ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerFilled';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

/**
 * The app's standard button.
 * primary = purple, secondary = white with border, ghost = no border,
 * danger = red text (e.g. "Delete task"), dangerFilled = solid red (the final "Delete").
 */
// forwardRef lets other components reach the real <button>, e.g. to put the cursor on it.
export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'secondary', fullWidth, className, type, ...rest },
  ref,
) {
  const classes = [styles.button, styles[variant], fullWidth ? styles.full : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return <button ref={ref} type={type ?? 'button'} className={classes} {...rest} />;
});
