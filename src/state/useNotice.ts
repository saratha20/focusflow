import { useContext } from 'react';
import { NoticeContext } from './notice';

/** Returns showNotice({ message, action? }). Must be used inside <NoticeProvider>. */
export function useNotice() {
  const show = useContext(NoticeContext);
  if (!show) throw new Error('useNotice must be used inside <NoticeProvider>');
  return show;
}
