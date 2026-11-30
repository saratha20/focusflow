// The top of the app: shows the welcome screen on the first visit,
// otherwise the header, the selected tab and any open popup.
import { useEffect, useState } from 'react';
import type { TabId } from './types';
import { isAddTaskShortcut } from './logic/shortcuts';
import { poolCount } from './logic/tasks';
import { useAppData } from './state/useAppData';
import { useThemeAttributes } from './state/useThemeAttributes';
import { WelcomeScreen } from './components/onboarding/WelcomeScreen';
import { Header } from './components/layout/Header';
import { PretendDateBanner } from './components/layout/PretendDateBanner';
import { TodayPage } from './components/today/TodayPage';
import { HabitsPage } from './components/habits/HabitsPage';
import { ProductivityPage } from './components/productivity/ProductivityPage';
import { AddTaskWizard } from './components/pool/AddTaskWizard';
import { TaskPoolPanel } from './components/pool/TaskPoolPanel';
import { FloatingAddButton } from './components/pool/AddTaskButton';
import { TaskDetailModal } from './components/task-detail/TaskDetailModal';
import { TimerBar } from './components/timer/TimerBar';
import { TimerFlowProvider } from './components/timer/TimerFlowProvider';
import { SettingsPanel } from './components/settings/SettingsPanel';
import { BackupProvider } from './state/BackupProvider';
import { NoticeProvider } from './state/NoticeProvider';
import { AutoBackupNudge } from './components/today/AutoBackupNudge';
import styles from './App.module.css';

/** Which popup is open. Task details remember where they were opened from, to go back there. */
type Popup = 'none' | 'pool' | 'addTask' | 'settings' | { taskId: string; from: 'pool' | 'board' };

export function App() {
  const { user, tasks, settings } = useAppData();
  const [tab, setTab] = useState<TabId>('today');
  const [popup, setPopup] = useState<Popup>('none');
  // Pastel / Vibrant and the sticky-note look (Settings → Appearance), also on the welcome screen.
  useThemeAttributes(settings.theme, settings.stickyNoteLook);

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

  // Both screens start with <NoticeProvider><BackupProvider>, so React keeps the SAME ones when
  // a restored backup switches the welcome screen to the board ("Backup restored" stays).
  if (!user) {
    return (
      <NoticeProvider>
        <BackupProvider>
          <PretendDateBanner />
          <WelcomeScreen />
        </BackupProvider>
      </NoticeProvider>
    );
  }

  const close = () => setPopup('none');
  const detail = typeof popup === 'object' ? popup : null;
  const detailTask = detail ? tasks.find((t) => t.id === detail.taskId) : undefined;
  return (
    <NoticeProvider>
      <BackupProvider>
        <TimerFlowProvider>
          {/* The pastel background follows the Official / Personal mode (see App.module.css). */}
          <div className={styles.app} data-mode={settings.focusMode}>
            <PretendDateBanner />
            <Header
              activeTab={tab}
              onTabChange={setTab}
              poolCount={poolCount(tasks)}
              onOpenPool={() => setPopup('pool')}
              onAddTask={() => setPopup('addTask')}
              onOpenSettings={() => setPopup('settings')}
            />
            <main className={styles.main}>
              {/* The Today tab places the timer bar under its heading; other tabs show it at the top. */}
              {tab !== 'today' && <TimerBar />}
              {tab === 'today' && (
                <TodayPage
                  userName={user.name}
                  onOpenTask={(id) => setPopup({ taskId: id, from: 'board' })}
                />
              )}
              {tab === 'habits' && <HabitsPage />}
              {tab === 'productivity' && <ProductivityPage />}
            </main>
            <FloatingAddButton onClick={() => setPopup('addTask')} />

            {popup === 'pool' && (
              <TaskPoolPanel
                onClose={close}
                onAddTask={() => setPopup('addTask')}
                onEditTask={(id) => setPopup({ taskId: id, from: 'pool' })}
              />
            )}
            {detail && detailTask?.status === 'active' && (
              <TaskDetailModal
                key={detailTask.id}
                task={detailTask}
                onClose={() => setPopup(detail.from === 'pool' ? 'pool' : 'none')}
              />
            )}
            {popup === 'addTask' && <AddTaskWizard onClose={close} />}
            {popup === 'settings' && <SettingsPanel onClose={close} />}
            {/* "Protect your tasks" — only when no other popup is open (it checks that itself). */}
            {tab === 'today' && <AutoBackupNudge />}
          </div>
        </TimerFlowProvider>
      </BackupProvider>
    </NoticeProvider>
  );
}
