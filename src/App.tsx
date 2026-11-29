// The top of the app: shows the welcome screen on the first visit,
// otherwise the header, the selected tab and any open popup.
import { useEffect, useState } from 'react';
import type { TabId } from './types';
import { isAddTaskShortcut } from './logic/shortcuts';
import { poolCount } from './logic/tasks';
import { useAppData } from './state/useAppData';
import { WelcomeScreen } from './components/onboarding/WelcomeScreen';
import { Header } from './components/layout/Header';
import { PretendDateBanner } from './components/layout/PretendDateBanner';
import { TodayPage } from './components/today/TodayPage';
import { HabitsPage } from './components/habits/HabitsPage';
import { ProductivityPage } from './components/productivity/ProductivityPage';
import { AddTaskWizard } from './components/pool/AddTaskWizard';
import { TaskPoolPanel } from './components/pool/TaskPoolPanel';
import { FloatingAddButton } from './components/pool/AddToPoolButton';
import { EditTaskModal } from './components/task-detail/EditTaskModal';
import styles from './App.module.css';

/** Which popup is open. Editing remembers the task, and goes back to the pool when closed. */
type Popup = 'none' | 'pool' | 'addTask' | { editTaskId: string };

export function App() {
  const { user, tasks } = useAppData();
  const [tab, setTab] = useState<TabId>('today');
  const [popup, setPopup] = useState<Popup>('none');

  // Keyboard shortcut: press N anywhere to add a task.
  useEffect(() => {
    if (!user) return;
    function handleKey(event: KeyboardEvent) {
      if (isAddTaskShortcut(event, popup !== 'none')) {
        event.preventDefault(); // don't type the "n" into the name box that opens
        setPopup('addTask');
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [user, popup]);

  if (!user) {
    return (
      <>
        <PretendDateBanner />
        <WelcomeScreen />
      </>
    );
  }

  const close = () => setPopup('none');
  const editing = typeof popup === 'object' ? tasks.find((t) => t.id === popup.editTaskId) : null;
  return (
    <div className={styles.app}>
      <PretendDateBanner />
      <Header
        activeTab={tab}
        onTabChange={setTab}
        poolCount={poolCount(tasks)}
        onOpenPool={() => setPopup('pool')}
        onAddTask={() => setPopup('addTask')}
      />
      <main className={styles.main}>
        {tab === 'today' && <TodayPage userName={user.name} onOpenPool={() => setPopup('pool')} />}
        {tab === 'habits' && <HabitsPage />}
        {tab === 'productivity' && <ProductivityPage />}
      </main>
      <FloatingAddButton onClick={() => setPopup('addTask')} />

      {popup === 'pool' && (
        <TaskPoolPanel
          onClose={close}
          onAddTask={() => setPopup('addTask')}
          onEditTask={(id) => setPopup({ editTaskId: id })}
        />
      )}
      {editing && <EditTaskModal task={editing} onClose={() => setPopup('pool')} />}
      {popup === 'addTask' && <AddTaskWizard onClose={close} />}
    </div>
  );
}
