# FocusFlow — Technical Design (v1)

This document explains **how** we will build what `requirements.md` describes.
The visual source of truth is `today-screen-mockup.html` / `Today screen@1x.png`.

---

## 1. Tech stack and libraries

| Library | Why we use it |
|---|---|
| **React 18** | Builds the screen from small reusable components. |
| **Vite** | Very fast dev server and build tool; Vercel supports it out of the box. |
| **TypeScript** (strict) | Catches mistakes (like a missing field) before the app runs. |
| **CSS Modules** + CSS variables | Plain CSS scoped to each component; no extra styling library to learn. |
| **@dnd-kit/core** + **@dnd-kit/sortable** | Drag-and-drop cards within and between columns (required by spec), works with touch and keyboard. |
| **date-fns** | Small, reliable helpers for "add 1 day", "start of week", "days between" etc. |
| **canvas-confetti** | Lightweight confetti effect for celebrations. |
| **xlsx (SheetJS)** | Creates the `.xlsx` download. Install the current version from the SheetJS CDN (`npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`) because the copy on npm is old. Loaded only when the user clicks "Download Excel" so the app stays fast. |
| **Web Audio API** (built into browsers) | Generates the celebration sounds in code, so there are no copyright risks and no sound files to download. |
| **crypto.randomUUID()** (built in) | Makes unique ids for tasks, habits, sessions. |
| **Vitest** | Unit test runner that works natively with Vite. |
| **@testing-library/react** + **jsdom** | Lets us test a few key components (e.g. the add-task wizard) in a fake browser. |
| **ESLint + Prettier** | Keep code style consistent and catch common errors. |
| **Vercel** | Free hosting. Every push to a pull-request branch gets its own **preview link** (posted on the PR) for the owner to test; merging to `main` updates the live link. |
| **GitHub Actions** | Runs the tests and build on every push, so a ✅ / ❌ appears on each pull request. |

Deliberately **not** used: Redux (React context is enough), a router library (three tabs can be a
simple state value), a chart library (the weekly bar chart is a few `<div>`s), a CSS framework.

---

## 2. Data model (`src/types.ts`)

```ts
/** A calendar day in the user's local time, e.g. "2026-11-29". */
export type LocalDate = string;
/** An exact moment: milliseconds since 1 Jan 1970 (Date.now()). */
export type Timestamp = number;
export type Id = string;

export type Category = 'personal' | 'official';

/** How important a task is. New tasks are 'medium' unless the name says "urgent" etc. */
export type Priority = 'high' | 'medium' | 'low';

/** A task's sticky-note colour, saved as a NAME (decision 77). The theme picks the shade. */
export type TaskColor = 'lemon' | 'peach' | 'pink' | 'rose' | 'lavender' | 'mint' | 'teal' | 'sky';

export interface SubTask {
  id: Id;
  title: string;
  plannedDate: LocalDate | null; // null = same as parent task
  deadline: LocalDate | null;    // must be <= parent deadline
  done: boolean;
  completedAt: Timestamp | null;
  order: number;                 // position inside the checklist
}

export interface Task {
  id: Id;
  title: string;
  notes: string;
  category: Category;
  priority: Priority;            // High cards come first in each list, then Medium, then Low
  plannedDate: LocalDate | null; // the day it shows on now; null = sits in the pool, not on any day
  originalPlannedDate: LocalDate | null; // the FIRST day it was ever planned for; set once, never
                                         // changed by rollover (shown as "First planned: 26 Nov")
  deadline: LocalDate | null;    // must be >= plannedDate
  color: TaskColor;              // a name, e.g. 'lemon' (data version 4; before: { bg, label } hex pair)
  order: number;                 // position inside its column
  subTasks: SubTask[];           // stored inside the task (simple for localStorage)
  status: 'active' | 'completed';
  createdAt: Timestamp;
  completedAt: Timestamp | null;
  rolloverCount: number;         // 0 = never rolled over; drives "From yesterday" / "Rolled over 2×"
}

export interface Habit {
  id: Id;
  name: string;
  emoji: string | null;          // e.g. "💧"
  color: HabitColor;             // 'lemon' | 'lilac' | 'mint' | 'peach' | 'pink' | 'sky' (Sky blue is back, decision 77)
  createdAt: Timestamp;          // stats only count days from this date
  order: number;
}

/** One tick: "habit X was done on day Y". No row = not done. */
export interface HabitLog {
  habitId: Id;
  date: LocalDate;
  tickedAt: Timestamp;
}

/** One continuous block of focused work (pausing ends a session). */
export interface Session {
  id: Id;
  taskId: Id;
  subTaskId: Id | null;
  // Copies of names/category at the time, so history still reads correctly
  // if the task is renamed, recategorised or deleted later.
  taskTitle: string;
  subTaskTitle: string | null;
  category: Category;
  start: Timestamp;
  end: Timestamp;
}

/** The timer that is currently running or paused (only one at a time). Saved so it survives refresh. */
export interface ActiveTimer {
  taskId: Id;
  subTaskId: Id | null;
  status: 'running' | 'paused';
  segmentStart: Timestamp | null; // when the current running segment began (null while paused)
  runStartedAt: Timestamp;        // when Start was first clicked (sessions since then belong to this run)
}

export type SoundTheme = 'arcade' | 'soft-chimes' | 'classic';

/** How the Today board draws tasks: coloured cards in a grid, or slim one-line rows. */
export type BoardView = 'cards' | 'list';

/** The task (or sub-task) picked for the timer bar's Start button. Only kept in memory. */
export interface TimerSelection {
  taskId: Id;
  subTaskId: Id | null;           // null = the whole task
}

export interface Settings {
  soundOn: boolean;
  volume: number;                 // 0 to 1
  soundTheme: SoundTheme;
  focusMode: Category;            // which column is large on the Today screen
  boardView: BoardView;           // "Cards | List" toggle (default 'cards'; in backups via settings)
  theme: ThemeName;               // 'pastel' (default) | 'vibrant' — Settings → Appearance
  stickyNoteLook: boolean;        // cards slightly tilted like paper notes (default false)
  timelineStartHour: number;      // default 6  (6 AM)
  timelineEndHour: number;        // default 24 (midnight)
}

export interface User {
  name: string;                   // used in greetings: "Great job, Priya!"
  onboardedAt: Timestamp;         // when the welcome screen was finished (no User saved = show welcome)
}

/** What the classifier has learned: per word, how often the user chose each category. */
export type ClassifierMemory = Record<string, { personal: number; official: number }>;

/**
 * A backup file (Export backup and the auto-backup file). `data` holds every saved
 * FocusFlow item exactly as stored, by name without the "focusflow:" prefix
 * (data.tasks, data.settings, data.user, data.classifier, data.sessions, data.activeTimer …),
 * so data added later (habits) is included automatically.
 */
export interface BackupFile {
  app: 'focusflow';
  formatVersion: number;          // layout of this file (BACKUP_FORMAT_VERSION = 1)
  schemaVersion: number;          // data version → older backups are upgraded on import
  exportedAt: Timestamp;
  exportedAtText: string;         // same moment, readable (ISO text)
  data: Record<string, unknown>;
}

/** Auto-backup state shown in Settings / on the board. */
export type AutoBackupStatus = 'unsupported' | 'off' | 'on' | 'paused';

/** A task in "Recently deleted": the task exactly as it was, plus when it was deleted. */
export interface DeletedTask {
  task: Task;
  deletedAt: Timestamp;
}

/** The "Protect your tasks" popup's memory. */
export interface AutoBackupNudge {
  laterUntil: Timestamp | null;   // "Later" → ask again after this moment (7 days)
  neverAsk: boolean;              // "Don't ask again"
}
```

**Key decisions**
- **Completed history** = tasks with `status: 'completed'`. `storage.ts` exposes
  `getCompletedTasks()`, so if we later want a separate table, only `storage.ts` changes.
- **Time spent** on a task is *not* stored on the task. It is calculated by adding up its
  `Session`s. One source of truth → no numbers that disagree.
- **Overdue** is not stored either: it's calculated (`deadline < today`).
- **originalPlannedDate** is filled in the first time a task gets a planned date (in the wizard,
  or later when scheduled from the pool) and is never changed after that. Rollover only moves
  `plannedDate`. The Excel "Planned date" column uses `originalPlannedDate`.
- **Restore**: a completed task can be put back (see `CompletedHistory`). Restoring sets
  `status: 'active'`, clears `completedAt`, and puts it on today's list. Its sessions and
  ticked sub-tasks are kept.
- The **Task Pool** shows every active task (scheduled or not); see Decision 1.
- **Deleted tasks** live in their own list (`focusflow:deletedTasks`, type `DeletedTask`), not in
  `tasks`. So the board, pool, counts, rollover and "All done" never see them, with no extra
  checks anywhere. Sessions keep pointing to the task by id, so restoring reconnects them.

---

## 3. Folder structure

```
focusflow/
├─ public/                    favicon etc.
├─ src/
│  ├─ main.tsx                starts React
│  ├─ App.tsx                 welcome screen OR header + current tab
│  ├─ types.ts                all shared types (section 2)
│  ├─ storage.ts              THE ONLY file that saves/loads data
│  ├─ fileBackup.ts           browser file helpers: download, read chosen file, auto-backup file
│  ├─ classifier.ts           Personal/Official keyword rules + learning
│  ├─ logic/                  pure functions, no React, fully unit-tested
│  │  ├─ dates.ts             todayLocal(), daysBetween(), week/month ranges, preview "pretend date"
│  │  ├─ tasks.ts             createTask, scheduleTask, completeTask, restoreTask
│  │  ├─ rollover.ts          move unfinished past tasks to today
│  │  ├─ priority.ts          High/Medium/Low, sort order, "urgent"/"asap" → High
│  │  ├─ timer.ts             start / pause / resume / stop / elapsed maths
│  │  ├─ board.ts             which tasks show today, ordering (priority first), overdue flag
│  │  ├─ selection.ts         which task is picked for Start, when a pick is cleared, "Switch to …?"
│  │  ├─ dailyPlant.ts        plantForDate(): which of the 7 board drawings to show today
│  │  ├─ hints.ts             showBoardHint(): the board hint only until the timer is used 3 times
│  │  ├─ colors.ts            card palette + "not same as neighbour" picker
│  │  ├─ habits.ts            streaks, completion %, week/month grids
│  │  ├─ productivity.ts      day summary, timeline blocks, weekly totals
│  │  ├─ quotes.ts            built-in quotes + quoteForDate()
│  │  ├─ backup.ts            check a backup file, file name, "Last backup: …", reminder rule,
│  │  │                       "Protect your tasks" popup rule
│  │  ├─ bin.ts               Recently deleted: 30 days, "Deleted 2 days ago", "Deletes in 28 days"
│  │  └─ *.test.ts            tests next to each file
│  ├─ sound/
│  │  └─ sounds.ts            Web Audio jingles per theme (levelUp, pop, chime, fanfare)
│  ├─ export/
│  │  └─ excel.ts             builds the Completed + Sessions sheets (lazy-loads xlsx)
│  ├─ state/
│  │  ├─ AppDataContext.tsx   loads everything from storage once, provides it to the app
│  │  ├─ useTasks.ts          add / update / complete / move tasks (calls storage)
│  │  ├─ useTimer.ts          timer actions + 1-second tick
│  │  ├─ useTaskSelection.ts  the picked task for the timer bar (cleared when it leaves today)
│  │  ├─ BackupProvider.tsx   last backup time, export/restore, reminder, auto-backup
│  │  ├─ useAutoBackup.ts     auto-backup to a file (debounced writes, pause/reconnect)
│  │  ├─ loadAppData.ts       loads everything on start (rollover, clears 30-day-old bin items)
│  │  ├─ useBinActions.ts     move to bin / restore / delete forever
│  │  ├─ NoticeProvider.tsx   the short message at the bottom ("Task deleted · Undo")
│  │  ├─ useHabits.ts        habit actions for the Habits tab (tick + chimes + "all done")
│  │  ├─ useHabitActions.ts  habit saving for AppDataProvider (add / edit, delete, tick)
│  │  └─ useSettings.ts
│  ├─ components/
│  │  ├─ common/              Button, Modal, Badge, ProgressBar, IconButton
│  │  ├─ layout/              Header, NavTabs, Logo
│  │  ├─ onboarding/          WelcomeScreen
│  │  ├─ pool/                TaskPoolButton, TaskPoolPanel, AddTaskWizard (+ step files)
│  │  ├─ today/               TodayPage, DayHeading, ModeToggle, BoardViewToggle, Board,
│  │  │                       BoardColumn, SortableTaskCard, TaskCard, TaskRow (+ small shared
│  │  │                       parts: SelectTaskButton, EditTaskButton, DragHandle, TaskTag,
│  │  │                       OverdueBadge)
│  │  ├─ task-detail/         TaskDetailModal, SubTaskChecklist, ColorPicker
│  │  ├─ timer/               TimerBar, TimerButtons, SubTaskPicker, StopTimerDialog
│  │  ├─ celebrations/        CelebrationPopup, AllDoneScreen
│  │  ├─ habits/              HabitsPage, TodayHabitList, HabitItem, HabitForm,
│  │  │                       HabitOverview, WeekGrid, MonthGrid, HabitCalendar, HabitStats
│  │  ├─ productivity/        ProductivityPage, DayPicker, DayTimeline, DaySummary,
│  │  │                       WeeklyBarChart, CompletedHistory
│  │  └─ settings/            SettingsPanel, SettingsCard, AppearanceSettings, SoundSettings,
│  │                          BackupSection, ImportBackupButton, AutoBackupSettings
│  └─ styles/
│     ├─ tokens.css           colours (Pastel + Vibrant blocks), radii, shadows, fonts
│     └─ global.css           page background, font, reset
├─ index.html
├─ vite.config.ts             also holds the Vitest config
├─ tsconfig.json
├─ package.json
├─ CLAUDE.md                  coding rules
├─ DESIGN.md                  this file
└─ requirements.md
```

---

## 4. Components

### Layout and app shell
| Component | What it does |
|---|---|
| `App` | Shows `WelcomeScreen` if no user yet; otherwise `Header`, the active tab, the `TimerBar` (always on Today; on other tabs only when a timer exists) and any open popups. Runs rollover on start. |
| `Header` | Logo, `NavTabs`, `HeaderQuote` (today's quote in a handwritten font, centred in the free space; hidden below 1200px), `TaskPoolButton`, "+ Add task" button (tooltip "Add task (shortcut: N)"), settings (⚙) button. Visible on every tab. |
| `NavTabs` | Today / Habits / Productivity switcher (pill style from mockup). The Today tab reads "Today · 30 Nov" (just "Today" under 480px). Active tab: deep purple fill, white text; inactive: darker semi-bold text (decision 74). |
| `WelcomeScreen` | First visit: asks the user's name and lets them add starting habits. Pastel gradient, blurred blobs and `SideDoodles` on both sides. **≥ 900px: a wide two-column card** (left: logo, title, text, name, Start, restore, note; right: `WelcomeIllustration` + compact `StartingHabits`) that fits without scrolling. Narrower: one column with a sticky Start button (decision 75). |

### Task pool and adding tasks
| Component | What it does |
|---|---|
| `TaskPoolButton` | "Task Pool" button with count badge; opens the pool panel. |
| `TaskPoolPanel` | Side panel listing pool tasks (unscheduled first, then by planned date); schedule a task, open its details. |
| `RecentlyDeleted` + `DeletedTaskRow` | "Recently deleted (N)" at the bottom of the pool (closed at first): Empty bin, and per task Restore / Delete forever (both "forever" actions ask first). |
| `AddTaskWizard` | Step-by-step popup titled **"Add task"**: name → planned date → deadline → category (only if classifier is unsure) → sub-tasks? Opened by "+ Add task", the floating "+" button (aria-label "Add task"), the Task Pool's "+ Add task", or the `N` key. |
| `SubTaskStep` | Inside the wizard: add sub-tasks one by one with "Add another" / "Done". |

### Today screen
| Component | What it does |
|---|---|
| `TodayPage` | **One sticky row** (about 64px, frosted white): `Greeting` on the left; on the right, as one group that wraps together: the compact timer box, `ModeToggle`, `BoardViewToggle`. Then the backup reminder (when due), the board and the hint line (only until the timer has been used 3 times). Phones: greeting, timer box, switches stacked. |
| `BoardViewToggle` | "Cards \| List" switch, last in the Today row (icons only on phones); saves `settings.boardView`. |
| `Greeting` | "Hi Bannishika Banerjee 👋" ("Hi" regular, the name in purple handwriting, decision 76): each word of the name capitalised (display only, `displayName` in `src/logic/names.ts`), at most 2 lines then "…", full text on hover. No date (it's in the Today tab) and no quote (it's on the All-done screen). |
| `ModeToggle` | "Official \| Personal" segmented button (Official first) with a count badge on each ("Official 3"), in the Today row; saves choice in settings. While a card is dragged, the other button is a drop target ("Drop to move"). |
| `Board` | Shows only the chosen list at full width, inside the `@dnd-kit` drag area (`useBoardDrag`), which also wraps the sticky row so the switch can take drops. Dropping a card on the other switch button changes its category (`finishDrop` in `logic/board.ts`). |
| `BoardColumn` | The one list: full width, coloured top border, title, task count, cards in a grid (or rows in a `<ul>` in List view), and the small daily drawing `BoardPlant` (7 pictures, one per day) in a reserved strip at the bottom-right. No side strip and no "IN FOCUS" pill any more. |
| `SortableTaskCard` | Connects a card / row to drag-and-drop and to the timer selection; draws `TaskCard` or `TaskRow` depending on the view. |
| `TaskCard` | Coloured card: label bar, priority, ✏️, ⠿, title, sub-task progress, "Due …", rolled-over / overdue badges, and a "Selected" / "Running" / "Paused" tag. **Click selects it** for the timer; ✏️ opens details. |
| `TaskRow` | List view: one slim full-width row (task colour as a left stripe): priority · title · due/overdue · "2/4" · rolled over · tag · ✏️ · ⠿. No category label. |
| `SelectTaskButton` | The task name as a real `<button aria-pressed>` ("Select …") whose invisible layer covers the whole card / row, so a click anywhere selects it and Tab + Enter/Space works. ✏️ and ⠿ sit above that layer. |
| `TaskDetailModal` | Opened by ✏️. Edit name, dates, category, colour, notes; sub-task checklist (shows "Running" on the timed sub-task, no ▶ buttons); delete task. |
| `SubTaskChecklist` | Tick, add, edit, reorder, delete sub-tasks. Asks "mark the task complete?" when the last one is ticked. |
| `ColorPicker` | 8 round sticky-note dots (Lemon … Sky), real radio buttons with the colour name for screen readers; the chosen one has a dark ring + ✓. Shades follow the theme. |

### Timer and celebrations
| Component | What it does |
|---|---|
| `TimerBar` | **Compact** dark box, 260–340px wide (full width on phones), not a full-width bar. Line 1: status dot · "Task › Sub-task" (cut with "…", full name on hover) · Official/Personal pill. Line 2: HH:MM:SS (18px mono) + "WORKING ON" / "PAUSED" / "SELECTED" (+ the "What to time" menu before Start). Right: `TimerButtons` — small Start (icon + word), or icon-only Pause/Resume and Stop (tooltip + aria-label, 44px). Idle: "Pick a task", 00:00:00, disabled Start. On Today it sits in the sticky row; on other tabs it shows only while a timer exists, sticky at the top right. |
| `SubTaskPicker` | Small "What to time" drop-down on line 2 of the timer box before Start: "Whole task" + the picked task's unfinished sub-tasks (its own line on phones). |
| `StopTimerDialog` | "Did you complete this task?" → Yes / Not yet. |
| `CelebrationPopup` | Confetti + "🎉 You completed '…' in 42 min!" + sound + mute icon. Re-used for sub-task / habit celebrations at smaller sizes. |
| `AllDoneScreen` | Full-screen "All done for today!" with fanfare, day stats and **today's motivational quote** (moved here from the Today screen). |

### Habits tab
| Component | What it does |
|---|---|
| `HabitsPage` | Today's habit list on top, overview below. |
| `TodayHabitList` / `HabitItem` | Click to tick/untick today; shows 🔥 streak. |
| `HabitForm` | Add / edit habit (name + emoji); delete. |
| `HabitOverview` | Week/Month switch with ‹ › arrows, the grid and the habit cards (no score line). |
| `WeekGrid` | Habits × Mon–Sun grid, today highlighted, past days clickable. |
| `MonthGrid` | Compact coloured squares for every day of the month. |
| `HabitCalendar` | Calendar for one habit (opened from the month view). |
| `HabitStats` | Habit cards in the habit's colour: Done (all time), Streak now, Best streak. |
| `HabitColorPicker` | Colour swatches in Add / Edit habit (same look as task colours). |
| `DayCheck` | One tickable day square (✓ in the habit's colour = done, red ✗ = missed, empty with ring = today, dashed = future). Used by `WeekGrid` and `HabitCalendar`. |
| `PeriodNav` | "‹ 30 Nov – 6 Dec ›" arrows (+ "This week" link) for the overview and the calendar. |
| `EmojiChoice` | Optional emoji in `HabitForm`: suggestions, "None", or type your own. |
| `StartingHabits` (onboarding/) | Welcome screen: tap habit ideas or type your own (optional). |

### Productivity tab
| Component | What it does |
|---|---|
| `ProductivityPage` | Day picker, timeline, summary, weekly chart, completed history. |
| `DayPicker` | Choose any past date (‹ today ›). |
| `DayTimeline` | Vertical 6 AM–12 AM timeline with blue/teal session blocks; gaps = untracked. |
| `DaySummary` | Total focus time, Official vs Personal, time per task, tasks done, habits done. |
| `WeeklyBarChart` | Focused hours per day for the week (simple CSS bars). |
| `CompletedHistory` | List of completed tasks (newest first) + "Download Excel". Each row has a **Restore** button that puts a task completed by mistake back on today's list (shows a short "Restored to Today" message). |

### Settings
| Component | What it does |
|---|---|
| `SettingsPanel` | Popup opened from ⚙ (light grey, 560px): three separate white `SettingsCard`s in order 🎨 Appearance, 🎉 Sounds, 💾 Backup, then the "data is saved only in this browser" note. |
| `SettingsCard` | One white card with rounded corners, soft border + shadow, 16–18px padding, icon + heading (`<section>` named by its heading). |
| `AppearanceSettings` | Pastel \| Vibrant segmented switch (radio buttons; each option shows 5 sticky-note dots in its own shades) and the "Sticky-note look" on/off switch. |
| `SoundSettings` | On/off, volume slider, then one thin 44px row per sound theme: radio · name · short description · small ▶ Preview. |
| `BackupSection` | "Last backup: …", Export backup (JSON download) and Import backup. |
| `ImportBackupButton` | File picker → checks the file → "Replace your current data…? (N tasks)" → "Backup restored". A button in Settings, a "Restore it" link on the welcome screen. |
| `AutoBackupSettings` | Chrome/Edge only: Turn on auto-backup / On · saving to … / Paused · Reconnect / Turn off. |
| `AutoBackupNudge` (today/) | "Protect your tasks 🛡️" popup: Turn on auto-backup / Later / Don't ask again. Waits until no other popup has been open for 1.5 s (`useOpenModalCount` from `common/modalStack.ts`). |
| `BackupReminder` (today/) | Pastel strip on the board: "Last backup: N days ago · Back up now" or "Auto-backup paused · Reconnect"; ✕ hides it for a day. |

### Shared
`Button`, `IconButton`, `Modal` (focus-trapped, closes on Esc), `Badge`, `ProgressBar`,
`CategoryToggle`, `PriorityPicker` (one-click High / Medium / Low, used in the wizard's
sub-tasks step and in Task details; each option shows the badge, the chosen one gets a dark ring
and ✓), `PriorityBadge` (cards, Task Pool, picker: solid red "▲ HIGH" one size bigger, yellow
bordered "● Medium", grey outline "▼ Low").

---

## 5. How `storage.ts` works

### The rule
Every read or write of app data goes through `src/storage.ts`. Components and logic files never
touch `localStorage`. Think of `storage.ts` as the app's "librarian": everyone asks it for data,
nobody walks into the shelves themselves.

### Shape of the API
All functions are `async`, even though localStorage answers instantly. This is the trick that
makes a database switch painless — a database is always async, so callers already `await`.

```ts
// Tasks
getTasks(): Promise<Task[]>                 // active + completed
getCompletedTasks(): Promise<Task[]>
saveTask(task: Task): Promise<void>         // insert or update by id
saveTasks(tasks: Task[]): Promise<void>     // bulk (rollover, drag-reorder)
deleteTask(id: Id): Promise<void>            // internal; the app uses moveTaskToBin

// Recently deleted
getDeletedTasks(): Promise<DeletedTask[]>
moveTaskToBin(id: Id, deletedAt: Timestamp): Promise<DeletedTask | null>
restoreTaskFromBin(id: Id): Promise<Task | null>   // back into tasks, exactly as it was
deleteFromBinForever(ids: Id[]): Promise<void>

// Habits
getHabits(): Promise<Habit[]>
saveHabit(habit: Habit): Promise<void>
deleteHabit(id: Id): Promise<void>          // also deletes its logs
getHabitLogs(from?: LocalDate, to?: LocalDate): Promise<HabitLog[]>   // no dates = every tick
setHabitDone(habitId: Id, date: LocalDate, done: boolean, tickedAt: Timestamp): Promise<void>

// Sessions & timer
getSessions(from: LocalDate, to: LocalDate): Promise<Session[]>
addSession(session: Session): Promise<void>
getActiveTimer(): Promise<ActiveTimer | null>
saveActiveTimer(timer: ActiveTimer | null): Promise<void>

// Settings, user, classifier
getSettings(): Promise<Settings>            // returns defaults if nothing saved
saveSettings(s: Settings): Promise<void>
getUser(): Promise<User | null>
saveUser(u: User): Promise<void>
getClassifierMemory(): Promise<ClassifierMemory>
saveClassifierMemory(m: ClassifierMemory): Promise<void>

// Backup
exportBackup(now: Timestamp): Promise<BackupFile>  // every focusflow:* item (real data only)
importBackup(file: BackupFile): Promise<void>      // replaces all data, then runs migrations
getLastBackupAt() / saveLastBackupAt(time)
getBackupReminderHiddenUntil() / saveBackupReminderHiddenUntil(time)
onDataChange(listener): () => void                  // auto-backup listens; returns "stop"
getAutoBackupHandle() / saveAutoBackupHandle(handle | null)   // IndexedDB
getAutoBackupNudge() / saveAutoBackupNudge(nudge)  // "Protect your tasks": Later / never
```

**Backups in detail**
- `exportBackup` copies every `focusflow:` item as-is into `data`, so Export → clear → Import
  gives back exactly the same data (a test checks this). Test-mode `focusflow-test:` items are
  never included in a real backup. `lastBackupAt`, `backupReminderHiddenUntil` and
  `schemaVersion` (and `autoBackupNudge`) are notes about *this browser*: they are not in `data`, an import leaves them
  alone, and changing them doesn't trigger an auto-backup.
- `importBackup` removes the current data, writes the backup's items, then calls `initStorage()`
  so older backups are upgraded. Check the file first with `parseBackup()` (`logic/backup.ts`).
- The auto-backup file handle can't go in localStorage, so `storage.ts` keeps it in
  **IndexedDB** (database `focusflow`, store `handles`). `fileBackup.ts` only talks to the
  browser's file features (download, `showSaveFilePicker`, permissions, writing); the text it
  writes always comes from `exportBackup`.

### Inside (localStorage version)
- One key per collection, all prefixed: `focusflow:tasks`, `focusflow:habits`,
  `focusflow:habitLogs`, `focusflow:sessions`, `focusflow:settings`, `focusflow:user`,
  `focusflow:classifier`, `focusflow:activeTimer`, `focusflow:schemaVersion`.
- Values are JSON. Two private helpers `readKey<T>(key, fallback)` and `writeKey(key, value)`
  do all `JSON.parse` / `JSON.stringify` work and catch errors (corrupt data → fallback,
  storage full → show a friendly message).
- **Schema version + migrations**: on start, if `schemaVersion` is older than the code's,
  run small upgrade functions, oldest first. **Version 2** (task priority): `migrateToV2()` gives
  every existing task `priority: 'medium'`; `readTasks()` also treats a missing priority as Medium.
  **Version 3** gives habits a colour. **Version 4** (decision 77) turns every task colour from a
  `{ bg, label }` hex pair into a name (`toTaskColor` in `logic/colors.ts`), in the task list and
  in "Recently deleted"; reading tasks also converts any leftover hex colour. Backups carry the
  version too, so old backups are upgraded the same way when imported.
- Size check: a year of heavy use is roughly 1–2 MB of JSON, well under the ~5 MB browser limit.

### How the app uses it
`AppDataContext` calls the `get…` functions once at start and keeps the data in React state.
Actions (in `useTasks`, `useHabits` …) update React state **and** call the matching `save…`
function. Screens never wait for storage to redraw.

### Switching to a database later (e.g. Supabase)
1. Create tables matching the types in section 2 (`tasks`, `sub_tasks` or a JSON column,
   `habits`, `habit_logs`, `sessions`, `settings`, `classifier_memory`), each with a `user_id`.
2. Add login (Supabase Auth).
3. Rewrite the **inside** of each `storage.ts` function to call Supabase instead of localStorage.
   Function names and types stay the same → **no component changes**.
4. Add a one-time "upload my browser data" step that calls `exportBackup()` from the old
   localStorage code and writes it to the database.

---

## 6. Core logic (pure functions, unit-tested)

- **Classifier (`classifier.ts`)** — `classify(title, memory)` → `{ category, confident }`.
  Splits the title into lowercase words, removes stop-words ("the", "to", "a" …), scores built-in
  keywords plus learned word counts. Only one side scores → confident; none or a tie → ask the user.
  `learn(title, category, memory)` → new memory with each meaningful word's count increased.
  Called when the user answers the question, changes a category, or drags a card across.
- **Tasks (`tasks.ts`)** — `createTask`, `scheduleTask` (sets `originalPlannedDate` only if it is
  still empty), `completeTask(task, now)`, `restoreTask(task, today)`.
- **Rollover (`rollover.ts`)** — `rollover(tasks, today)`: every active task (and unfinished
  sub-task) with `plannedDate < today` gets `plannedDate = today` and
  `rolloverCount += daysBetween(oldDate, today)`. `originalPlannedDate` is never touched. Running it twice on the same day changes
  nothing (safe to run on every app start and when the tab becomes visible after midnight).
- **Timer (`timer.ts`)** — `startTimer`, `pauseTimer`, `resumeTimer`, `stopTimer`, `elapsedMs`.
  Each takes `now` as a parameter. Pause/stop returns the finished `Session` to save.
  Elapsed time = sum of this run's saved sessions + (now − segmentStart if running).
  Because only timestamps are stored, a page refresh simply recalculates — nothing is lost.
- **Board (`board.ts`)** — which tasks show on a given day (`isOnDay`), sorted by `order`, with
  flags `isOverdue`, `isRolledOver`, `subTasksDone/Total`.
- **Selection (`selection.ts`)** — `checkSelection(selection, tasks, today)` clears a pick whose
  task was completed, deleted or moved off today (and falls back to the whole task when the
  picked sub-task is ticked); `clickTaskAction(activeTimer, taskId)` → select / nothing /
  ask "Switch to …?"; `pickableSubTasks(task)` for the timer bar.
- **Colours (`colors.ts`)** — `pickColor(neighbourColors)` returns a palette colour not equal to
  the card above/below.
- **Habits (`habits.ts`)** — `currentStreak`, `bestStreak`, `completionRate(from, to)`,
  `weekGrid`, `monthGrid`. Days before a habit was created don't count.
- **Productivity (`productivity.ts`)** — `daySummary(sessions, tasks, habitLogs, date)`,
  `timelineBlocks(sessions, date)`, `weeklyTotals(sessions, weekStart)`.
  Sessions crossing midnight are split between the two days.
- **Pretend date for testing (`dates.ts`)** — on Vercel **preview** links only, adding
  `?today=2026-12-02` to the address makes the app believe it is that day. This lets the owner
  test rollover, overdue badges, streaks and the daily quote in the browser without changing
  their computer's clock. The production link ignores it (checked with Vercel's
  `VITE_VERCEL_ENV` value).
- **Quotes (`quotes.ts`)** — `quoteForDate(date)` picks from a built-in list using the day number,
  so everyone sees the same quote all day and a new one tomorrow.

---

## 7. Design tokens (from the mockup)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F3F5F9` | Page background |
| `--surface` | `#FFFFFF` | Header, columns |
| `--border` | `#E2E8F0` | Header line |
| `--text` | `#0F172A` | Main text, timer bar background |
| `--text-muted` | `#475569` | Date line, hints |
| `--official` / `--official-hover` / `--official-soft` | `#4C1D95` / `#3B0764` / `#EDE9FE` | Deep purple: Official column, primary buttons, logo, focus outline. Light lavender: Official pill, chosen wizard options, popups (decision 70) |
| `--personal` / `--personal-soft` | `#0F766E` / `#CCFBF1` | Personal column |
| `--running` | `#34D399` (dot), `#A7F3D0`/`#065F46` (tag) | Running indicator |
| `--stop` | `#F43F5E` | Stop button |
| `--rolled-bg` / `--rolled-text` | `#FDE68A` / `#78350F` | Amber rolled-over badge |
| `--overdue` | `#DC2626` | Red border on overdue cards |
| `--overdue-badge-bg` / `-text` / `-border` | `#FFFFFF` / `#B91C1C` (6.5:1) / `#DC2626` | Outline "⏰ Overdue" badge with clock icon (never filled, so it differs from HIGH) |
| `--priority-high-bg` / `-text` | `#DC2626` / `#FFFFFF` (4.8:1) | Solid "▲ HIGH" badge (cards, Task Pool, pickers) |
| `--priority-medium-bg` / `-text` / `-border` | `#FEF3C7` / `#78350F` (8.1:1) / `#D97706` | "● Medium" badge |
| `--priority-low-text` / `-border` | `#475569` (6.2–7.6:1 on white and card colours) / `#94A3B8` | Outline "▼ Low" badge |

Badge contrast (priority and Overdue) is checked automatically by `src/styles/contrast.test.ts`.
| Fonts | Inter 400–700; JetBrains Mono 500–600; Caveat 500–600 (Google Fonts) | UI text; timer digits; the handwritten daily quote in the header |
| Radii | 16px columns/timer, 12px cards, 10px buttons, 999px pills | |
| Shadows | `0 1px 3px rgba(15,23,42,.06)`; hover `0 8px 18px rgba(15,23,42,.12)` + lift 2px | |
| Motion | column `flex-grow .35s ease`, card hover `.25s ease` | |

**Sticky-note task colours** (decision 77). Tasks save the colour NAME; `tokens.css` has
`--task-<name>` (paper) and `--task-<name>-label` (stripe, progress bar) for each theme, and
`[data-task-color='<name>']` in `global.css` turns them into `--task-bg` / `--task-label`.

| Name | Pastel paper / label | Vibrant paper / label |
|---|---|---|
| Lemon | `#FEF9C3` / `#CA8A04` | `#FDE047` / `#A16207` |
| Peach | `#FFEDD5` / `#EA580C` | `#FDBA74` / `#C2410C` |
| Pink | `#FCE7F3` / `#DB2777` | `#F9A8D4` / `#BE185D` |
| Rose | `#FFE4E6` / `#E11D48` | `#FDA4AF` / `#BE123C` |
| Lavender | `#EDE9FE` / `#7C3AED` | `#C4B5FD` / `#6D28D9` |
| Mint | `#DCFCE7` / `#16A34A` | `#86EFAC` / `#15803D` |
| Teal | `#CCFBF1` / `#0D9488` | `#5EEAD4` / `#0F766E` |
| Sky | `#E0F2FE` / `#0284C7` | `#7DD3FC` / `#0369A1` |

**Themes: Pastel (default) and Vibrant** (decision 77). `tokens.css` has three blocks: shared
tokens on `:root`; the Pastel colours on `:root, [data-theme='pastel']`; and the Vibrant
overrides on `[data-theme='vibrant']` (same names, stronger values). `useThemeAttributes` puts
`data-theme` (and `data-sticky-notes="on"`) on `<html>`, so switching is instant. In Vibrant:
soft pastels = the old strong shades (e.g. lilac `#C4B5FD`, lemon `#FDE047`), strong = one step
bolder (`#A78BFA`, `#FACC15` …), Official `#5B21B6` (hover `#4C1D95`, soft `#DDD6FE`),
Personal `#047857`, grey text `--text-muted` / `--priority-low-text` `#3F4757` (darker, to stay
readable on stronger colours), timer `#2E1065`. Every text/background pair is checked in both
themes by `contrast.test.ts`, which also fails if a big area (page backgrounds, Official /
Personal accents, timer box) is blue or navy.

**Pastel palette (visual refresh)**

Lighter versions of *vibrant* colours: bright, cheerful pastels. Never muted, greyish or dull.
Each colour has a soft shade (large areas) and a stronger accent (illustrations, small shapes).

| Token (soft / strong) | Soft | Strong accent | Name |
|---|---|---|---|
| `--pastel-lilac` / `--pastel-lilac-strong` | `#DDD6FE` | `#C4B5FD` | Lilac |
| `--pastel-mint` / `--pastel-mint-strong` | `#A7F3D0` | `#6EE7B7` | Mint |
| `--pastel-peach` / `--pastel-peach-strong` | `#FED7AA` | `#FDBA74` | Peach |
| `--pastel-pink` / `--pastel-pink-strong` | `#FBCFE8` | `#F9A8D4` | Soft pink |
| `--pastel-lemon` / `--pastel-lemon-strong` | `#FEF9C3` | `#FDE047` | Lemon (small highlights, pictures, and the Lemon habit colour) |
| `--pastel-sky` / `--pastel-sky-strong` | `#BAE6FD` | `#7DD3FC` | Sky blue (habit colour only, decision 77; never a big area) |

Where they go:
- **Welcome screen:** background gradient lilac → lemon → peach, with large blurred blobs in
  mint and pink behind the content. The card is up to 560px wide (full width on phones) and starts
  about 11% from the top instead of being centred. Illustrations are coloured with the **strong** accents so they pop.
  Blobs don't move when `prefers-reduced-motion` is on.
- **Welcome side pictures** (`SideDoodles`, drawn as inline SVG, no image files or icon packs):
  left = work (laptop, coffee mug, calendar, sticky notes, pen, small chart), right = personal
  (plant, headphones, book, dumbbell, shopping bag, heart). Strong accents, loosely scattered,
  slightly tilted, 80% opacity, gentle float (off for reduced motion). Shown only when the
  window is at least 1080px wide (the card is wider now), so they never overlap the card or name
  field. The old sky-blue parts are now lemon (work pictures) or lilac (the book).
- **Official mode background:** the same "glows on a light base" style as Personal, in lilac +
  lemon: lilac `#DDD6FE` glow top-left, lavender `#F3E8FF` glow top-right, lemon `#FEF3A0` glow
  bottom-right, on a light base `#F5F0FF` → `#FFFBEA`. No sky blue.
- **Personal mode background:** mint + peach, with a touch of pink. Built as soft "glows"
  (radial gradients) on a light base, because a straight mint → peach blend turns khaki in
  the middle.
- The mode background sits behind the whole app (all tabs) and cross-fades in 0.35s when the
  mode changes (tokens `--bg-official`, `--bg-personal`, `--bg-welcome`).
- **Lemon:** only small highlights (e.g. a sparkle, a highlighted word), never a big area.
- Header, columns and cards stay white / card-palette coloured on top of the pastel
  background, so cards remain easy to tell apart.

Rules:
- **Text stays dark everywhere**: `--text` `#0F172A` (9.7–16.6:1 on every pastel). The grey
  `--text-muted` `#475569` is fine on the soft shades (5.5–7.1:1) but **not** on lilac-strong
  or pink-strong (≈4.1:1), so strong accents are for shapes and illustrations, never behind text.
- **Brand colour is deep purple**: `--official` `#4C1D95` with white text (≈11:1; hover
  `#3B0764` is darker still). Purple text on the lavender fill `#EDE9FE` and on every colour of
  the Official background also passes AA.
- **Unchanged:** priority badges (High / Medium / Low), the overdue red (`--overdue`, overdue
  badge) and the amber rolled-over badge keep their exact colours.
- Pastel/text pairs are checked automatically in `src/styles/contrast.test.ts`.

**Responsive layout**
- Board order: **Official first** (left / top), Personal second, in both modes.
- Laptop: the focused list fills the width (`flex: 1`), cards in a grid
  (`repeat(auto-fill, minmax(240px, 1fr))`). **List view: two columns of rows when the window
  is at least 1100px wide**, one column below that and on phones. Only the chosen list is shown
  (no strip, decision 75); switching fades the cards in.
- < 768px: the chosen list fills the screen (one card per row). Header tabs become a bottom tab bar; "+ Add task" becomes a
  floating "+" button (aria-label "Add task"). List view rows are full width and wrap onto two
  lines (title on the first).
- Minimum tap target 44px. Max content width 1360px.

---

## 8. Sprint plan (follows the Build order)

### How every sprint works
The owner never installs anything or runs commands. All coding, `npm install`, tests and builds
happen in Claude's cloud session.
1. Claude builds the sprint on its own branch and runs `npm test` + `npm run build` in the cloud.
2. Claude pushes and opens a pull request. GitHub Actions re-runs the tests (✅ / ❌ on the PR).
3. Vercel posts a **preview link** on the pull request.
4. Claude writes a short "how to test" checklist on the PR: which link to open, what to click,
   what you should see (plus any `?today=…` pretend-date links).
5. The owner tests in the browser and comments on the PR, or clicks **Merge** when happy.
   Merging updates the live link.

**Sprint 0 — Project setup**
- *Claude (cloud):* Vite + React + TS scaffold, ESLint/Prettier, Vitest, `tokens.css`, fonts.
- *Claude:* `types.ts`, `storage.ts` skeleton (settings + user), `dates.ts` (incl. pretend date)
  with tests.
- *Claude:* app shell: `Header`, `NavTabs` (empty tabs), `WelcomeScreen` (name).
- *Claude:* GitHub Actions workflow that runs `npm ci`, `npm test`, `npm run build`.
- *Owner, once, in the browser only (~5 min):* sign in at vercel.com with GitHub →
  "Add New… → Project" → import `focusflow` → leave the Vite defaults → **Deploy**.
  Claude gives click-by-click steps at that moment.
- *Done when:* the PR shows a green ✅ and a Vercel preview link; opening it asks your name once
  and shows the three empty tabs; after merging, the live link does the same.

**Sprint 1 — Task pool + scheduling questions + classification**
- `classifier.ts` + tests (keywords, tie/no match → ask, learning).
- Task storage, `AddTaskWizard` (all steps incl. sub-tasks, date validation), `N` shortcut,
  floating "+", `TaskPoolButton` with badge, `TaskPoolPanel`, `colors.ts`.
- *Done when:* you can add "Prepare client report" and it's auto-labelled Official; an unclear
  task asks you, and next time a similar task is auto-labelled.

**Sprint 2 — Today screen + toggle + rollover**
- `rollover.ts` + tests, `board.ts` + tests.
- `TodayPage`, `DayHeading` (date only for now), `ModeToggle` with animation, `Board`,
  `BoardColumn`, `TaskCard` (badges, progress), drag & drop with `@dnd-kit`,
  `TaskDetailModal`, `SubTaskChecklist`, `ColorPicker`.
- *Done when:* the board matches the mockup's cards and colours with the focus layout below;
  opening the preview link with `?today=` set a few
  days ahead shows rolled-over and overdue badges correctly (and "First planned" keeps the old date); dragging a card to the other column changes its category.

**Sprint 3 — Timer + completion question + celebrations + session logging**
- `timer.ts` + tests (pause not counted, refresh-safe, one timer at a time).
- `TimerBar` on all tabs, timer on task or sub-task, `StopTimerDialog`, session saving.
- `sounds.ts` (4 sounds × 3 themes), `CelebrationPopup` with confetti + mute,
  sub-task "pop", "all sub-tasks done?" prompt. Sound settings in `SettingsPanel`.
- *Done when:* start → pause → refresh → resume → stop → "Yes" shows celebration with the correct
  time, and pause time isn't counted.

**Sprint 4 — Motivation messages + all-done celebration**
- `quotes.ts` + test, quote in `DayHeading`, `AllDoneScreen` + fanfare.
- *Done when:* quote changes by date; finishing the last task of the day shows the all-done screen.

**Mini-sprint — Backup & restore (done before Sprint 5)**
- `logic/backup.ts` + tests, storage export/import + round-trip test, `BackupSection`,
  `BackupReminder`, auto-backup to a file on Chrome/Edge (`useAutoBackup` + tests).
- *Done when:* Export → clear site data → Import brings everything back; the reminder shows
  after 7 days without a backup; auto-backup keeps a chosen file up to date.

**Mini-sprint — Auto-backup nudge + Recently deleted (done before Sprint 5)**
- `logic/bin.ts` + tests, bin storage + tests, `RecentlyDeleted`, "Task deleted · Undo"
  (`NoticeProvider`, `Toast` with an action), 30-day clean-up on open.
- `shouldShowAutoBackupNudge` + tests, `AutoBackupNudge` popup, `modalStack.ts`.
- *Done when:* a deleted task can be undone or restored exactly as it was; the bin empties itself
  after 30 days; Chrome/Edge users with tasks are asked once to turn on auto-backup.

**Sprint 5 — Habits tab**
- `habits.ts` + tests (streaks, %, grids, creation date), habit storage.
- `HabitsPage`, `TodayHabitList`, `HabitForm`, `HabitOverview`, `WeekGrid`, `MonthGrid`,
  `HabitCalendar`, `HabitStats`, chimes; welcome screen gets "add starting habits".
- *Done when:* ticking/unticking works for today and past days (not future); streaks and
  percentages are correct.

**Sprint 6 — Productivity tab**
- `productivity.ts` + tests (summaries, midnight split, weekly totals).
- `ProductivityPage`, `DayPicker`, `DayTimeline`, `DaySummary`, `WeeklyBarChart`.
- *Done when:* the timeline shows each work session as a coloured block with breaks as gaps.

**Sprint 7 — Completed history, Excel export**
- `CompletedHistory` with **Restore** button (`restoreTask` + tests), `excel.ts` (Completed
  sheet with a **Priority** column and sub-tasks under parents; Sessions sheet with Sub-task column).
  (Backup/import was built early, in the mini-sprint before Sprint 5.)
- *Done when:* the downloaded `.xlsx` opens in Excel with both sheets; Restore puts a completed
  task back on Today.

---

## 9. Decisions (accepted by the owner, 29 Nov 2026)

These started as open questions. The owner accepted every proposal, so the answer in *italics*
is now the rule we build.

**Task pool & adding tasks**
1. **What exactly is "the pool"?** The spec says the pool holds tasks "without a planned date",
   but also that every new task is asked for a planned date. Is the planned date optional
   (a "Not sure yet" option)? And does the pool show *all* unfinished tasks, or only unscheduled
   / future ones? (The mockup badge shows 7, which equals today's 3 + 4 tasks.)
   *Decision: planned date and deadline are both optional ("Skip"); pool shows all unfinished
   tasks, grouped "Unscheduled / Today / Upcoming"; badge = total unfinished.*
2. Can tasks be **deleted** (not completed)? Can a completed task be **un-completed**?
   *Decision: delete from the detail popup (with confirm); since the Recently-deleted mini-sprint,
   deleting moves the task to the bin for 30 days (decision 42). Un-complete with "Undo" on the
   celebration popup, or later with the **Restore** button in Completed history.*
3. Should **dragging a card to the other column** also teach the classifier? *Decision: yes.*
4. What counts as "important words" for learning? *Decision: all words of 3+ letters minus
   common filler words.*

**Sub-tasks**
5. If a sub-task is planned for a day **different from its parent**, should the parent card
   appear on *both* days? *Decision: yes; on the sub-task's day the card highlights that sub-task.*
6. When the timer runs on a **sub-task** and you press Stop, does "Did you complete this task?"
   refer to the sub-task? *Decision: yes — "Yes" ticks the sub-task (small "pop" celebration).*

**Timer**
7. The celebration says "completed in &lt;time&gt;" — **this session only, or total** time across
   all days? *Decision: total time from all sessions for that task.*
8. Clicking **Start on another task** while one is running? *Decision: ask "Stop current task and
   start this one?"* *(Replaced by decision 64: clicking another task asks "Switch to …?".)*
9. What happens to a timer left **running past midnight**? *Decision: keep running; the session is
   split across the two days in reports.*

**Rollover**
10. If the app isn't opened for 3 days, is a task "rolled over 1×" or "3×"?
    *Decision: 3× (counts days).*
11. Rollover can push a task's planned date past its deadline. *Decision: allowed — it just shows
    the red "Overdue" badge.*
    *In the Task details popup the "last day before planned day" check only runs on dates the
    user changes there; an overdue task shows a gentle note "This task is overdue. Change the
    last day?" and can still be saved.*
12. "Neighbouring cards" colour rule: only when created, or re-checked after drag-and-drop?
    *Decision: only at creation (re-colouring on drag would surprise the user).*

**Navigation & screens**
13. **Where do Settings and Completed history live?** They aren't in the 3 tabs.
    *Decision: a ⚙ Settings button in the header; Completed history + Download Excel at the bottom
    of the Productivity tab.*
14. On a **phone**, two lists side by side are too narrow to read. *Decision: stack the columns,
    focused one first, the other shown as a thin bar under it (see 28).*
15. The mockup shows "Due today" — what does a card with **no deadline** show? *Decision: nothing.*
16. In the mockup the focused column shows cards in a **2-column grid** and the small one in a
    single column. Is that intended? *Decision: yes.*

**Habits & productivity**
17. For habit %, does a habit created mid-month count the days **before it existed** as missed?
    *Decision: no.*
18. Deleting a habit — delete its history too? *Decision: yes, with a warning.*
19. Sessions **outside 6 AM–12 AM** (e.g. 1 AM)? *Decision: timeline grows to show them.*
20. Excel "Time spent" format? *Decision: `h:mm` (e.g. 1:25) plus a minutes column for sums.*

**Added during Sprint 2**
24. Test mode (`?today=…`) saves into **separate storage** (`focusflow-test:` keys), so pretend
    dates (which make rollover move tasks) never change real data.
25. Changing a task's planned day **by hand** clears its "rolled over" count (it's a fresh plan).

**Added for the visual refresh**
26. Colour direction: bright, cheerful **pastels** (lilac, mint, peach, pink, lemon; sky blue removed by decision 70) for
    the welcome screen and the Official / Personal mode backgrounds; text stays dark; buttons,
    priority badges and overdue red unchanged. Full palette in section 7.
26. One **Task details** popup (opened from the board or the Task Pool) edits everything; sub-task
    ticks save straight away, other changes need "Save changes".
27. Drag-and-drop: mouse drags the whole card, phones press-and-hold (250 ms), keyboard users use
    the ⠿ handle (Space to pick up, arrow keys, Space to drop). Dropping on the other column
    teaches the classifier.

28. **Focus layout (owner's change request, replaces the 65 / 35 split):** Official always first;
    the selected mode fills the board; the other list is a slim, quiet strip with only its name
    and count (no task names or badges). Click the strip to switch; drop a card on it to move the
    card there. On phones the strip is a thin bar under the focused list. *(The strip was removed
    in decision 75: the other list is reached with the Official | Personal switch.)*

29. **Task priority (owner's feature request):** High / Medium / Low, default Medium; one-click
    choice on the wizard's sub-tasks step; "urgent", "urgently", "asap", "important", "critical"
    pre-select High. Badges differ by shape, fill and icon (solid red "▲ HIGH", yellow bordered
    "● Medium", grey outline "▼ Low"), the same on cards, Task Pool and picker; WCAG AA checked
    by a test. Lists sort High → Medium → Low; drag-and-drop reorders within the same priority (a
    card dropped among another priority snaps back to its own group). Kept on rollover. Saved
    data version 2 (existing tasks become Medium). Excel export gets a Priority column (Sprint 7).

30. **Wizard default buttons:** "No, save task" is the main (filled) button on the sub-tasks
    question and "Done" on the "Added" screen; the wizard puts the cursor on them so Enter
    clicks them. "Yes, add sub-tasks" and "Add another task" are secondary.

**Added during Sprint 3**
31. **Stop saves first, then asks.** Pressing Stop saves the time straight away, then asks "Did you
    complete this task?". Closing the question (Esc / ✕) means "Not yet". Switching to another task
    ("Stop current task and start this one?") saves the time but doesn't ask about completion.
    *(Switching changed in decision 64: it now asks "Did you complete…?" like Stop.)*
32. *(Replaced by decisions 64–65: no Start / Resume / ▶ buttons on cards or sub-tasks any more.)*
    A paused task's card shows **Resume** instead of Start; the card being timed shows a green ring
    and a "Running" tag. Sub-tasks get a ▶ button in Task details to time just that sub-task.
    Pressing ▶ closes Task details (so the timer bar can be seen) and starts the timer exactly like
    Start on a card (so "Switch tasks?" is asked if another timer is running). With unsaved changes
    it first asks "Save changes before starting the timer?" (Save / Discard / Cancel). The running
    sub-task's row shows the same green "Running" label as the cards.
33. Ticking the last sub-task (in Task details, or by answering "Yes" after timing it) asks
    "All sub-tasks done — mark '…' as complete?". A task that was never timed celebrates without a time.
34. Sub-task celebrations are a small message at the bottom ("✓ 'Collect data' done in 25 min!")
    plus the "pop" sound; finishing a whole task gets the big popup, confetti and "level up" jingle.
35. Settings (⚙) has sound on/off, volume and theme with "Preview" (preview plays even when sound is
    off). Export/Import backup were added in the Backup mini-sprint; Name comes in Sprint 7.

**Added during Sprint 4**
36. **Daily quote** sits under the greeting on the Today screen (italic, with a soft lilac bar and
    the author's name). `quoteForDate` steps through the built-in list one quote per day, so every
    quote is shown once before any repeats. Test it with `?today=` preview links.
37. **All done for today!** appears when completing a task leaves today's board empty (both lists,
    including cards that are there only because of a sub-task). It **replaces** the normal "Task
    complete!" popup for that last task, so only one popup shows. It fills the screen with the
    pastel background, three bursts of confetti and the victory fanfare, and shows today's numbers
    (tasks done today, focused time today). Buttons: mute, **Undo** (task goes back on Today) and
    **See you tomorrow**. A day that had no tasks planned never shows it.

**Added for Backup & restore (mini-sprint before Sprint 5)**
38. A backup holds **every** `focusflow:*` item as stored (not a hand-picked list), so new kinds of
    data are backed up automatically. Real backups never contain test-mode data.
39. "Last backup" counts **calendar days** ("today", "yesterday", "9 days ago", "never"). The
    board reminder appears when there are tasks and the last backup is never or more than 7 days
    old; ✕ hides it for 24 hours; it is not shown while auto-backup is on.
40. **Auto-backup** (Chrome/Edge on a computer only, hidden elsewhere and in test mode) rewrites
    the chosen file ~3 s after the last change. If the browser forgets the permission, it shows
    "Auto-backup paused · Reconnect" — never an error. Its file imports with the normal Import.
41. **Restore from the welcome screen** ("Have a backup? Restore it", same import flow). After a
    restore, "Last backup" = the later of the backup's `exportedAt` and the last backup on record.
    The "Backup restored" message lives in `BackupProvider`, which wraps both the welcome screen
    and the board, so the message survives the switch.

**Added for Auto-backup nudge + Recently deleted (mini-sprint before Sprint 5)**
42. **Recently deleted** is a separate list (`deletedTasks`), not a flag on the task, so nothing
    else in the app has to filter it out. Saved data **version stays 2**: no existing data changed
    shape, and data/backups without the list simply have an empty bin (no migration needed).
    The bin is backed up like everything else. Items go after **30 calendar days** (checked when
    the app opens). The section only shows when the bin has something in it.
43. **Restore** keeps everything as it was (category, priority, order, dates, sub-tasks); rollover
    then runs on it, so a past planned day moves to today with the usual "rolled over" count.
44. The delete question's red button still says **Delete**; Undo is in the message for 6 s.
    Short messages at the bottom now go through one `NoticeProvider` (also "Backup restored").
45. **"Protect your tasks" popup** appears only in browsers that can auto-backup, with auto-backup
    Off, at least 1 task and no popup open for 1.5 s. Later (also ✕ / Esc, or Cancel in the save
    window) = ask again after 7 days; Don't ask again = never. Its memory is a note about this
    browser (not backed up). Test mode reads the real choice but saves its own copy, and only
    shows the popup once a "Later" has run out (turning on is disabled there).

**Added during Sprint 5 (Habits)**
46. **Counting days for habit stats:** only days from the habit's creation day up to today count.
    **Today counts only once it's ticked** (the day isn't over, so an unticked today is not a
    "miss" and the % doesn't drop every morning). Future days can't be ticked; days before the
    habit existed can't be ticked either (shown as "–").
47. **Streaks:** "current streak" counts days in a row ending today, or ending yesterday while
    today isn't ticked yet (so the streak isn't shown as broken in the morning). "Best streak"
    is the longest run ever.
48. **Weeks start on Monday.** The overview can't go past the current week/month (nothing to tick
    there); "This week" / "This month" jumps back.
49. **Where past days are ticked:** in the week grid (big squares) and in a habit's calendar
    (opened by clicking the habit in the month view). The month view's small squares are for
    looking only; on phones they wrap onto two rows instead of scrolling sideways.
50. **Sounds:** ticking a habit plays the soft `chime`; ticking the last of today's habits plays a
    new, bigger `bigChime` with one confetti burst and the message "🎉 All habits done for today,
    Priya!". Unticking is silent. Ticking a past day never triggers the "all done" celebration.
51. **Starting habits** on the welcome screen: five ideas to tap (💧 Drink 2L water, 🏃 Exercise
    20 min, 📚 Read 10 pages, 🧘 Meditate, 😴 Sleep before 11 PM) plus "type your own".
    Optional. Habits and ticks are new saved items (`habits`, `habitLogs`), so the data version
    stays 2 and they're included in backups automatically.

**Owner's change request for Sprint 5 (same PR)**
52. **Missed days are red:** a past day that wasn't ticked shows a red ✗ (week grid and habit
    calendar) or a light-red square with a red border and a red ✗ (month view, also in its colour
    key; the ✗ is 16px on laptops, 13px on phones), tokens `--missed-*`. Today stays an
    empty box until ticked; future and "before it was added" days are unchanged. The overall
    "You completed X%…" line and the "Completion %" on habit cards were removed.
53. **Habit cards count all time:** "Done" = days ticked / days since the habit was added up to
    today (today only once ticked), e.g. "10 / 12 days". Same numbers in Week and Month views.
54. **Habit colours:** each habit has its own pastel colour (lemon, lilac, mint, peach, pink;
    "Sky blue" was replaced by "Lemon" in decision 71). New habits get the least-used colour, so habits differ while
    colours are left. Used on the Today card (left stripe, soft fill when done), the habit card
    (soft fill) and done squares / ticks (strong shade with a dark ✓). Changeable in Edit habit.
    Text stays dark on every colour (checked in `contrast.test.ts`). **Data version 3:**
    `migrateToV3()` gives existing habits colours in the order they were added; older backups get
    colours on import. Colours are part of backups like everything else.

**Added during Sprint 6 (Productivity)**
55. **Day timeline:** one block per work session (soft blue = Official, soft teal = Personal, with a
    strong left edge and dark text), placed by clock time; breaks of 5 min or more get a quiet
    "Break · 15 min" label. Blocks too short to write in still show their colour; their full
    description ("Task, Official, 9:00 AM to 9:25 AM, 25 min") is in the tooltip and read out by
    screen readers. The usual range is 6 AM – 12 AM (Settings), stretched to whole hours when a
    session falls outside it.
56. **Work in progress counts:** while the timer is running, the current stretch shows as a live
    block ending "now" (dashed edge + "Running" tag) and is included in the totals and the chart.
    A paused timer adds nothing (pausing already saved the session).
57. **Day picker:** ‹ › arrows, a date box for any past day and a "Back to today" link; future days
    can't be picked. "Time per task" counts sub-task sessions under their main task and uses the
    task's current name (or the saved name if the task was deleted for good).
58. **Weekly focus chart:** the Monday–Sunday week of the chosen day, each bar stacked Official
    (purple, decision 70) + Personal (teal) with its hours written above it and a colour key below. Clicking a
    bar opens that day; future days are greyed out. The scale rounds up to whole hours.

**Owner's test of Sprint 6 (same PR)**
59. **Timeline sizing:** an hour is 120px (2px per minute), and the timeline **zooms to the hours
    that were worked, plus one hour either side** (an empty day shows only the friendly message;
    the 6 AM – 12 AM setting is used when there's nothing to zoom to). Every block is at least
    24px tall (the running one 44px) and two sessions always keep a 4px space, so 1-minute
    sessions never merge; blocks too short for their times line show the length next to the name
    ("Prepare client report · 1 min"). This replaces the "6 AM – 12 AM" part of decision 55.
60. **Running tag always shows:** it sits on the name line of the live block, which also has a
    dashed green outline.
61. **One rounding rule everywhere:** lengths of a minute or more are rounded to the **nearest**
    minute (1:14 → 1 min, 2:34 → 3 min, total 3:48 → 4 min), in the Productivity tab, timer
    messages and celebrations alike, so the parts add up to the total.
62. **Empty times read "0 min"** in both the Summary tiles and the weekly chart line
    ("0 min focused"). "Habits done" still shows "–" when there are no habits (it isn't a time).

**Owner's "Board layout update" (before Sprint 7, 30 Nov 2026)**
63. **"Add to pool" is now "Add task":** the header button "+ Add task" (shortcut `N` kept, tooltip
    "Add task (shortcut: N)"), the wizard's title "Add task", the phone's floating "+"
    (aria-label "Add task") and the Task Pool's "+ Add task" button. The **"Task Pool"** name
    itself stays everywhere else.
64. **One Start button.** No Start / Resume buttons on cards or rows, and no ▶ on sub-tasks in
    Task details. The timer bar is **always shown on the Today tab** ("Pick a task" + a disabled
    Start when nothing is picked; on other tabs it only shows while a timer exists, as before).
    **Clicking a card / row selects it** (dark ring + "Selected" tag; the timed one keeps the
    green ring + "Running", or the dark ring + "Paused") and its name appears on the bar; Start
    starts the timer on it. Cards / rows are real buttons for the keyboard (Tab, Enter / Space).
    While a timer is running **or paused**, clicking a **different** task asks "Switch to
    &lt;task&gt;? The current timer will stop." (Cancel / Switch). **Switch = Stop** (time saved,
    same "Did you complete…?" question), then the new task is selected (not started). Clicking
    the task that is being timed does nothing. *(Replaces decisions 8, 31's switching part and 32.)*
65. **Sub-tasks are picked on the timer bar:** after selecting a task, its unfinished sub-tasks
    show as small choices ("Whole task", "Collect data", …). Picking one shows "Task ›
    Sub-task"; sessions still save `subTaskId` and `subTaskTitle` exactly as before, so the
    Productivity tab is unchanged. The choices are hidden while a timer exists (Stop, pick, Start
    to time another sub-task). After Stop → "Not yet" the same task / sub-task stays selected.
66. **Selection is cleared** when its task is completed, deleted or moved off today (a ticked
    sub-task falls back to the whole task). It lives only in memory: after a refresh, a running /
    paused timer shows its own task again; with no timer, nothing is picked.
67. **✏️ opens Task details** (a small icon button on each card / row). Clicking the card itself
    no longer opens details.
68. **Cards | List view:** a small toggle at the top right of the board, saved as
    `settings.boardView` (default `'cards'`; older saved settings simply get the default, so
    **data version stays 3**) and therefore included in backups. List rows show, in order:
    priority badge · title · due / overdue · sub-task count "2/4" (only with sub-tasks) ·
    rolled-over info, plus the Selected / Running tag, ✏️ and ⠿. No "Official" / "Personal" in
    the row. Drag-and-drop works the same (reorder; drop on the strip to change category).
    Overdue rows keep the red border + "⏰ Overdue" badge. Rows are full width on phones. Many
    tasks → the page scrolls normally and the timer bar stays in view (sticky).

**Owner's review of the Board layout update (same PR, 30 Nov 2026)**
69. **More room for tasks on Today** (tasks used to start ~550px down; now the board starts about
    300px down on a normal laptop, a little more when the backup reminder or test-mode banner
    shows):
    - **Slim timer bar:** one line, about 56px: status dot · status word · task name (› sub-task)
      · Official/Personal pill · time · Pause · Stop. Clock digits kept but smaller (22px) and
      shown only while a timer exists. Still sticky. Idle: "Pick a task" + Start, same size.
      The sub-task choices (decision 65) become a small "What to time" drop-down on the bar.
    - **Smaller greeting** (21px) with the quote on one small line right under it.
    - **Date** ("MONDAY, 30 NOVEMBER") is bolder (800) and dark (`--text`).
    - **One toolbar row:** Official mode | Personal mode on the left, Cards | List on the right
      (placed right above the board, under the timer bar). On phones both still fit on one line
      ("Official" / "Personal", icon-only Cards | List; the full words stay for screen readers).
    - **List view in two columns** when the window is ≥ 1100px wide (rows fill left → right,
      then down), one column below that and on phones. Drag-and-drop uses the grid strategy for
      both views, so dragging works across the two columns.
    - **Hint line** ("Click a task to pick it…") is smaller (12px) and shown **only until the
      timer has been used 3 times** (`showBoardHint` in `src/logic/hints.ts`: each saved work
      session counts as one use, a running / paused timer as one more). Nothing new is saved.
      It will move into a help page later.
70. **New Official colours, no sky blue:** `--official` deep purple `#4C1D95` (hover
    `#3B0764`) replaces navy `#1E3A8A` everywhere it was used (Official buttons, column top
    border, "Official" heading, logo, tabs, focus outline, weekly chart). `--official-soft`
    light lavender `#EDE9FE` replaces light blue `#DBEAFE` (Official pill, chosen wizard
    options, "Did you complete…?" popup, etc.). Official background and welcome background
    as in section 7. The toast's "Undo" link is lemon, the backup popup's shield circle is
    lilac → lemon.
71. **The colour change covers the whole app** (owner's clarification: "don't change
    Productivity / Habits" means don't change how they *work*):
    - **Productivity:** Official timeline blocks, the Official summary tile / bar and the
      Official weekly-chart bars use `--official` / `--official-soft`, so they are deep purple
      and light lavender now.
    - **Habits:** everything that used `--official` (chosen emoji, today's outline, headings,
      arrows) is deep purple.
    - **Habit colour "Sky blue" is gone**, replaced by **"Lemon"** (`--pastel-lemon` soft,
      `--pastel-lemon-strong` `#FDE047` for done squares). Still 5 colours: lemon, lilac, mint,
      peach, pink. Habits saved as `'sky'` become `'lemon'` automatically: every read of the
      habits converts them, and app start / backup import rewrites the saved data
      (`renameSkyHabits` in `storage.ts`). The data version stays 3, so the backup format is
      unchanged and old backups still import.
    - `--pastel-sky` / `--pastel-sky-strong` were removed from `tokens.css`. *(Sky blue came back
      as a 6th habit colour in decision 77, and `renameSkyHabits` was removed.)*
    - **Rule (owner, 30 Nov 2026): blue is fine on cards, never on full-screen areas.** The
      task card palette keeps its "Sky" `#E0F2FE` and "Blue" `#DBEAFE` colours
      (`src/logic/colors.ts`), and blue is acceptable on habit cards too. Page backgrounds, the
      welcome screen and other full-screen areas must never use blue or sky.
72. **Welcome screen:** card max-width 560px (was 440px), full width on phones, and it starts
    about 11% from the top (24px on phones) instead of being centred vertically.
    Unchanged by this review: session data, Productivity, Habits and the backup format
    (data version stays 3).
73. **Date in the Today tab** (replaces the date part of decision 69): the long date line is
    removed from the greeting area. The header's Today tab reads **"Today · 30 Nov"** on one line
    (the date a little smaller, 13px, and lighter, weight 500, in the tab's own text colour so it
    is readable on the active and inactive tab). Same height as the other tabs. It uses the app's
    date, so a `?today=` test link shows the pretend date. Screen readers hear "Today, 30 Nov".
    Screens narrower than 480px (the phone bottom bar) show just "Today". The greeting is only
    **"Hi <name> 👋"**, at most 2 lines; the one-line quote stays under it. The Habits tab keeps
    its own date line.
74. **Final Today layout: ONE row** (owner, 30 Nov 2026; replaces the layout parts of decisions
    69 and 73 — the separate timer row and toggle row are gone):
    - A sticky row under the header, about 64px: **"Hi <Full Name> 👋"** on the left, flexible
      space, then on the right (10px gaps) **[compact timer box] [Official | Personal]
      [Cards | List]**. Frosted white background (`--toolbar-bg`) so cards scrolling underneath
      don't show through.
    - **Greeting:** each word of the name capitalised for display ("bannishika banerjee" →
      "Bannishika Banerjee"; the saved name is unchanged). At most 2 lines (wraps at spaces), then
      "…" (line-clamp 2); full text on hover. **No quote on Today**: the daily quote now shows on
      the "All done for today!" screen.
    - **Compact timer box** (260–340px): line 1 = dot · name (› sub-task) · Official/Personal
      pill; line 2 = time (18px mono) + status word. Pause / Stop are icon-only 44px buttons with
      a tooltip and aria-label; Start is a small icon + "Start" button. Idle: "Pick a task",
      00:00:00, disabled Start. Both lines have a fixed height, so the box stays the same size.
    - **Toggle labels** are just "Official" and "Personal".
    - **Header tabs:** active = deep purple fill + white text ("Today" and "· 2 Dec" both
      white); inactive = `--text-body`, semi-bold. "Today · 2 Dec" kept.
    - **Responsive:** the right group never splits; when the row is too narrow it moves to a second
      line as one unit, right-aligned (e.g. at 900px). Phones (< 768px): greeting, timer box
      (full width), switches stacked; no sideways scrolling (long names are cut with "…").
    - **Result** measured at 1366×768: the board starts **171px** from the top of the page with
      the real date (header 76px + row 66px + gaps), 206px with the test-mode banner, and about
      60px lower when the backup reminder shows. That is a little higher up than the 230–260px
      goal, so there is more room for tasks.
75. **Round 3 (owner, 30 Nov 2026):**
    - **Daily quote in the header**, centred in the free space between the tabs and Task Pool,
      in the free Google font **Caveat** (18px, soft purple-grey `--quote-text` `#5B4B7A`,
      7.9:1 on white). One line; long quotes end in "…"; full quote on hover. Hidden below
      1200px wide and on phones. It is not in the Today content any more; it is still on the
      "All done for today!" screen.
    - **No more side strip.** The board shows only the chosen list, full width. To move a task
      to the other category, drag it onto the **other button of the Official | Personal switch**:
      while dragging, that button gets a dashed outline, a soft fill and a "Drop to move" bubble
      (solid outline + slight zoom when the card is right over it); dropping moves the task to
      the end of that category. The keyboard-friendly way is the existing **Category: Personal |
      Official** switch in Task details (✏️). The "IN FOCUS" pill was removed (only one list is
      shown, so it said nothing).
    - **Count badges** on the switch: "Official 3" / "Personal 2" (screen readers hear
      "Official (3 tasks)").
    - **Plant drawing** (`BoardPlant`): an original potted plant with lilac / lemon / pink
      flowers and mint leaves, in the welcome doodles' style, bottom-right of the board, behind
      the cards, not clickable, hidden from screen readers. A very gentle sway (±2°, 7s) that
      stops with `prefers-reduced-motion`.
    - **Welcome screen without scrolling on a laptop:** from 900px wide the card is up to 880px
      wide with two columns (left: logo, title, text, name, Start, restore, note; right: picture
      and a compact habit grid of 150px+ columns, 13px chips). Page top padding 5vh, card padding
      24px, gaps 10px, title 22px. Measured: the card is 428px tall, so 1366×768 and 1280×720
      don't scroll. Below 900px: one column (intro, habits, then Start), and the Start button
      sticks to the bottom of the screen while scrolling. The page uses `overflow: clip` so that
      works. The disabled Start button is solid lavender (not see-through). The side doodles
      show from 1200px wide.
76. **Round 4 polish (owner, 30 Nov 2026):**
    - **Header quote: the full quote on up to 2 lines** (line-clamp 2, then "…"; full quote on
      hover). Same Caveat 18px; line-height 1.1, so 2 lines are about 40px and the header keeps
      its height (77px measured).
    - **Daily board drawing:** 7 original pastel doodles in the welcome style — tulip,
      succulent, sunflower, fern, small cactus, daisy, lavender — 64px, picked by the app's date
      (`plantForDate` in `src/logic/dailyPlant.ts`: day number since 1970, mod 7, like the
      quote). Same day = same picture, the next day = the next one, so any 7 days in a row show
      all 7; `?today=` shows that day's picture. The list keeps a 76px empty strip at its bottom
      for it, so it never overlaps the empty message, cards or rows (and it is still behind them,
      not clickable, hidden from screen readers). Gentle ±2° sway, off with reduced motion.
    - **Greeting like a card:** "Hi" in the normal font (regular weight), the name in Caveat
      31px (28px on phones), semi-bold, deep purple `--official` (11:1 on the white row, tested).
      Still at most 2 lines, then "…", full greeting on hover. Line-height 0.95 so even a
      2-line name keeps the row at 66px (measured).

**Data**
21. **Import backup**: replace everything, or merge? *Decision: replace, after a clear
    "This will overwrite your current data" confirmation.*
22. The `N` shortcut should be ignored while typing in a text box. *Assumed.*
23. Minor: requirements mention `mockup.png`, the repo has `Today screen@1x.png`.
    *Assumed to be the same file.*
77. **Sticky notes + Pastel / Vibrant theme + Settings tidy (owner, 30 Nov 2026):**
    - **Colour rule:** blue is **not** allowed for big areas (page backgrounds, the board,
      header, the Official accent, the timer box). Small things — task cards and habit
      colours — **may** be blue. `contrast.test.ts` checks the big-area tokens in both themes.
    - **8 sticky-note task colours** (`src/logic/colors.ts`): Lemon, Peach, Pink, Rose, Lavender,
      Mint, Teal, Sky. The darker "Blue" was removed so blues don't dominate. New tasks keep the
      old rule: a random colour that differs from the card above.
    - **Saved as a name** ("lemon"), not hex, so the theme can choose the shade. **Data version
      4** converts saved tasks, tasks in "Recently deleted" and imported old backups: Teal →
      Teal, Sky → Sky, Pink → Pink, Rose → Rose, Violet → Lavender, Green → Mint, Blue → Sky
      (anything unknown → Lemon).
    - **Colour picker** in Task details: 8 round dots (real radio buttons, named for screen
      readers, name on hover); the chosen one has a thick dark ring, a bigger dot and a ✓.
    - **List view:** each row is tinted with the task's colour like a slim sticky note, with a
      darker stripe on the left; text stays dark. Cards view: the whole card is tinted (as before).
      The Task Pool rows use the same colours.
    - **"Sticky-note look"** (Settings → Appearance, default off): cards tilt very slightly
      (−0.8°, +0.7°, −0.3° in turn) with a soft "lifted paper" shadow (`--shadow-paper`); they
      straighten when hovered or dragged. Uses the CSS `rotate` property so drag-and-drop still
      works. No tilt with `prefers-reduced-motion`.
    - **Habit colours:** "Sky blue" is back as the 6th colour (Lemon, Lilac, Mint, Peach, Pink,
      Sky blue), so 6 habits can each have their own. Existing habits keep their colours.
    - **Pastel / Vibrant theme** (Settings → Appearance, default Pastel = today's look; saved in
      settings, so it is in backups). Same colour names, different strength — e.g. Lemon is
      `#FEF9C3` in Pastel and `#FDE047` in Vibrant. It changes page backgrounds (Official lilac +
      lemon, Personal mint + peach + pink, welcome screen), task colours, habit colours,
      buttons / accents, the timer and the Productivity colours. Switching is instant.
    - **Timer box colour:** the old slate `#0F172A` counts as navy, so it is now a very dark plum
      `#241632` in Pastel (looks almost the same) and deep purple `#2E1065` in Vibrant.
    - **Settings layout:** three separate white cards with icon + heading and space between
      them, in this order: 🎨 Appearance (Pastel | Vibrant segmented switch with a small colour
      preview each, "Sticky-note look"), 🎉 Sounds (on/off, volume, then the 3 sound themes as
      thin 44px rows: radio · name · ▶ Preview — no big boxes), 💾 Backup (unchanged behaviour).
      The popup is light grey and 560px wide so the cards stand out; on a 1366×768 laptop the
      Appearance and Sounds cards are fully visible without scrolling. Phones: full-width cards,
      same order.
    - Unchanged: how tasks, the timer, habits, Productivity and backups work.
