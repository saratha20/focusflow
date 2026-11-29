// The top of the app: shows the welcome screen on the first visit,
// otherwise the header and whichever tab is selected.
import { useState } from 'react';
import type { TabId } from './types';
import { useAppData } from './state/useAppData';
import { WelcomeScreen } from './components/onboarding/WelcomeScreen';
import { Header } from './components/layout/Header';
import { PretendDateBanner } from './components/layout/PretendDateBanner';
import { TodayPage } from './components/today/TodayPage';
import { HabitsPage } from './components/habits/HabitsPage';
import { ProductivityPage } from './components/productivity/ProductivityPage';
import styles from './App.module.css';

export function App() {
  const { user } = useAppData();
  const [tab, setTab] = useState<TabId>('today');

  if (!user) {
    return (
      <>
        <PretendDateBanner />
        <WelcomeScreen />
      </>
    );
  }

  return (
    <div className={styles.app}>
      <PretendDateBanner />
      <Header activeTab={tab} onTabChange={setTab} />
      <main className={styles.main}>
        {tab === 'today' && <TodayPage userName={user.name} />}
        {tab === 'habits' && <HabitsPage />}
        {tab === 'productivity' && <ProductivityPage />}
      </main>
    </div>
  );
}
