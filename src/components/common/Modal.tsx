// A popup window. Closes with Esc, the ✕ button or a click on the dark background.
// Keyboard focus stays inside the popup while it's open (so Tab doesn't wander behind it).
// Popups can open on top of each other (e.g. "Switch tasks?" over Task details): only the
// top one reacts to Esc and Tab. Put `data-autofocus` on the element that should get the cursor.
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { addOpenModal, isTopModal, removeOpenModal } from './modalStack';
import styles from './Modal.module.css';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /**
   * "center" = normal popup; "side" = panel that slides in from the right;
   * "full" = covers the whole screen (the "All done for today!" celebration);
   * "sheet" = like "center" but wider, on light grey (Settings, with white section cards).
   */
  variant?: 'center' | 'side' | 'full' | 'sheet';
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function Modal({ title, onClose, children, variant = 'center' }: Props) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  // Keep the latest onClose in a ref so the Esc handler below always calls the current one.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const box = boxRef.current!;
    addOpenModal(box);
    // Focus the chosen element, else the first text box, otherwise the popup itself.
    const first =
      box.querySelector<HTMLElement>('[data-autofocus]') ??
      box.querySelector<HTMLElement>('input, textarea, select');
    (first ?? box).focus();

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // stop the page behind from scrolling

    function handleKey(event: KeyboardEvent) {
      if (!isTopModal(box)) return; // another popup is on top
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.hasAttribute('disabled'),
      );
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      removeOpenModal(box);
      document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={boxRef}
        className={variant === 'center' ? styles.box : `${styles.box} ${styles[variant]}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
