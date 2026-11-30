// One place for the short messages at the bottom of the screen ("Backup restored",
// "Task deleted · Undo"), so two of them never sit on top of each other.
import { useCallback, useState, type ReactNode } from 'react';
import { Toast } from '../components/celebrations/Toast';
import { NoticeContext, type Notice } from './notice';

export function NoticeProvider({ children }: { children: ReactNode }) {
  // `id` restarts the timer when a new message replaces an old one.
  const [notice, setNotice] = useState<(Notice & { id: number }) | null>(null);
  const show = useCallback((next: Notice) => setNotice({ ...next, id: Date.now() }), []);
  const hide = useCallback(() => setNotice(null), []);

  return (
    <NoticeContext.Provider value={show}>
      {children}
      {notice && (
        <Toast
          key={notice.id}
          message={notice.message}
          action={notice.action}
          durationMs={notice.durationMs}
          onDone={hide}
        />
      )}
    </NoticeContext.Provider>
  );
}
