# FocusFlow — Requirements (v1)

A personal to-do web app with a task pool, two focus lists (Personal / Official),
a focus timer with game-style celebrations, and automatic rollover.

## Tech decisions
- React + Vite + TypeScript, mobile-friendly but designed for laptop first
- Data stored in the browser (localStorage) — no login, no backend in v1
- ALL saving/loading code lives in ONE file: `src/storage.ts`
  (so it can later be replaced with a database like Supabase without changing the rest of the app)
- Write unit tests (Vitest) for: classification, rollover, timer logic
- Deploy on Vercel from GitHub

## 1. Task pool
- The pool list is NOT shown on the main screen — only a **"Task Pool"** button/label
  (optionally with a small count badge)
- Clicking "Task Pool" opens a panel showing all pool tasks
- Completed tasks disappear from the pool (and from the daily lists)
- An always-available **"Add task"** button (header "+ Add task"; also reachable while a timer is
  running, e.g. a floating "+" button or keyboard shortcut `N`). *(Was called "Add to pool" before
  the Board layout update; the "Task Pool" name itself is unchanged.)*
- When a task is added, the app asks:
  1. **When do you want to do this?** (planned date)
  2. **What is the last day to complete it?** (deadline; must be on/after planned date)
  3. **Category** — auto-detected (see section 2); ask only if unsure
  4. **Are there any sub-tasks?** (Yes / No) — the same step also has a one-click
     **Priority** choice (High / Medium / Low, pre-selected Medium; see section 1b)
     - If **Yes**, ask for each sub-task's details, one by one, with "Add another" and "Done" buttons:
       - Sub-task name (required)
       - When to do it (optional; defaults to the main task's planned date)
       - Last day to complete it (optional; cannot be after the main task's deadline)
     - Sub-tasks can also be added, edited, reordered or deleted later from the task's detail popup

### Sub-task rules
- A task card shows sub-task progress, e.g. "2 / 4 sub-tasks" with a small progress bar
- Opening the card's details (✏️) shows a checklist of sub-tasks; ticking one marks it done
- The timer can be started on the main task OR on a single sub-task (pick the sub-task on the
  timer bar, then Start); the timer bar then shows "Main task › Sub-task", and the session is
  logged with both names
- When the last sub-task is ticked, ask "All sub-tasks done — mark '<task>' as complete?"
  (Yes → celebration as in section 4)
- A sub-task with its own planned date appears on that day's board inside its parent card
- Unfinished sub-tasks roll over together with their parent task
- Excel export: Completed sheet lists sub-tasks under their parent; Sessions sheet has a Sub-task column
- Tasks without a planned date stay in the pool until scheduled
- The pool can be opened as a side panel to view/schedule unscheduled tasks

## 1b. Task priority
- Every task has a **priority: High, Medium or Low**. Default **Medium**.
- In the Add task wizard it's a **one-click choice on the category / sub-tasks step**
  (not a separate step), pre-selected **Medium**.
- Words like **"urgent", "asap", "important"** (also "urgently", "critical") in the task name
  pre-select **High**, with a short hint saying why. The user can change it.
- Cards show a **priority badge** that differs by **shape, fill and icon**, never colour alone:
  - **High:** solid red pill (`#DC2626`), white bold text, icon ▲, text "HIGH", one font size bigger
  - **Medium:** light yellow pill, dark brown text, thin border, icon ●, "Medium"
  - **Low:** grey outline pill (no fill), grey text, icon ▼, "Low"
  - The same badges are used on cards, in the Task Pool and in the priority picker
    (wizard and task details). All text meets WCAG AA contrast (4.5:1).
- In each list, cards are sorted **High first, then Medium, then Low**. Drag-and-drop reorders
  cards **within the same priority** (a card dropped among another priority snaps back into its
  own group).
- Priority can be changed in the task details popup, is **kept on rollover**, and is a column in
  the Excel export (section 8).
- Existing tasks saved before priorities existed become **Medium**.

## 2. Personal vs Official classification (simple version)
- Keyword rules, e.g.
  - Official: meeting, report, client, email, presentation, invoice, review, deadline, boss, office
  - Personal: gym, mom, dad, groceries, doctor, birthday, bills, family, home, shopping
- If no keyword matches, or both match → ask the user "Personal or Official?"
- Learn from answers: when the user picks a category, remember important words from that
  task so similar tasks are auto-classified next time
- User can always change a task's category later
- Keep this logic in its own file (`src/classifier.ts`) so it can be upgraded to AI later

## 3. Daily screen
- Shows tasks planned for today in **two lists: Official and Personal**. **Official always comes
  first** (left on laptops, top on phones), Personal second.
- A **toggle button** at the top: "Official mode / Personal mode" (Official first)
  - The selected mode's list **fills the whole board width**; its cards are laid out in a
    **grid**, as many per row as fit
  - The other list **collapses into a slim, quiet strip** on its side (about 56–64px wide)
    showing **only its name and task count**, written vertically, e.g. "Personal · 2", in muted
    colours. No task names and no badges, so it doesn't distract.
  - **Clicking the strip** switches to that mode
  - **Dragging a card onto the strip** moves it to that category (and teaches the classifier)
  - Smooth animation when switching
  - **On phones** the strip becomes a thin bar under the focused list: "Personal · 2 ▸"
- **Trello-style board look**:
  - Personal and Official are two **columns** (like Trello lists), with a coloured header
    (Official = deep purple, Personal = teal) and a task count
  - Each task is a **card** with rounded corners, soft shadow and hover lift
  - **Each task card has its own sticky-note colour** (8 colours: Lemon, Peach, Pink, Rose,
    Lavender, Mint, Teal, Sky): auto-assigned when created (no two neighbouring cards the same
    colour); user can change it with 8 round colour dots in Task details. In List view each row
    is tinted with its colour like a slim sticky note (text stays dark).
  - Optional **"Sticky-note look"** (Settings → Appearance, off by default): cards tilt very
    slightly with a soft paper shadow (no tilt when the device asks for less motion)
  - **Drag and drop** cards to reorder them, or drag a card onto the other list's strip to change
    its category (use the `@dnd-kit` library)
  - Clicking a card **selects** it for the timer (see section 4); a small **✏️ (edit)** button on
    each card opens the detail popup: edit name, dates, category, colour, notes
- Each task card shows: name, priority badge, deadline (no Start button: there is one Start
  button on the timer bar)
- **Cards | List view:** a small "Cards | List" toggle at the top of the board (remembered in
  settings and included in backups). **List** shows one slim, full-width row per task, in this
  order: priority badge · title · due/overdue info · sub-task count ("2/4", only if it has
  sub-tasks) · rolled-over info (if any). No "Official"/"Personal" label in the row (the board
  already shows one category). Drag-and-drop works the same (reorder, drop on the strip to change
  category), overdue rows keep the red overdue style, rows are full width on phones, and with many
  tasks the page scrolls normally while the timer bar stays in view (sticky).
- Cards in each list are sorted by priority (High, Medium, Low), then by the user's drag order

## 4. Focus timer
- **One Start button** (Board layout update): the timer bar is **always shown on the Today tab**.
  With nothing selected it says **"Pick a task"** and Start is disabled.
- **Clicking a task card / row selects it** (clear highlight + "Selected" tag) and its name
  appears on the timer bar; **Start** then starts the timer on it. Cards / rows are selectable
  with the keyboard (Tab, then Enter or Space).
- **Sub-tasks:** a selected task's unfinished sub-tasks appear as small choices on the timer bar
  ("Whole task", "Collect data", …); picking one shows "Task › Sub-task" and Start times just it.
- While a timer is running or paused, clicking a **different** task asks
  **"Switch to &lt;task&gt;? The current timer will stop."** (Cancel / Switch). Switch stops the
  current timer exactly like Stop (same "Did you complete…?" question), then selects the new task.
- The selection is cleared when the task is completed, deleted or moved off today.
- Shows the **current task name** and the running time
- Buttons: **Start**, **Pause / Resume**, **Stop** (all on the timer bar; on other tabs the bar
  only shows while a timer exists)
- Paused time is not counted
- Timer must survive a page refresh (save start time / state in storage)
- On **Stop**, ask: **"Did you complete this task?"**
  - **Yes** → mark done, record time spent, show a game-style celebration:
    "🎉 You completed '<task name>' in <time>!" (confetti, playful animation, maybe a sound)
  - **Not yet** → save time spent so far; task stays on today's list
- Only one task can run at a time

## 4a. Celebration sounds
- Every celebration plays a short, happy sound (1–3 seconds), game-style
- Generate the sounds in code with the browser's **Web Audio API** (simple synthesized jingles),
  OR use free **CC0 / royalty-free** sound files stored in the project (`public/sounds/`).
  Never use copyrighted music or songs.
- Different sounds for different moments:
  - Task completed → short "level up" jingle
  - Sub-task ticked → tiny "pop"/"ding"
  - Habit ticked → soft chime; all habits done → bigger chime
  - All of today's tasks done → longer victory fanfare (~3 s)
- Settings: sound **on/off**, **volume** slider, and choice of 2–3 sound themes
  (e.g. "Arcade", "Soft chimes", "Classic"), shown as thin one-line rows with a small ▶ Preview
- A mute icon on the celebration popup itself
- Sounds only play after a user click (browsers block autoplay otherwise)

## 5. Motivation
- A new motivational message each day, shown at the top of the daily screen
  (built-in list of quotes, picked by date so it changes daily)
- When ALL of today's tasks are completed → special "All done for today!" celebration screen

## 6. Automatic rollover
- When the app opens on a new day, unfinished tasks from previous days move to today
- Because each card has its own colour, status is shown with badges/borders:
  - Rolled-over tasks: an **amber badge "from yesterday"** (or "rolled over 3×") on the card
  - Tasks past their deadline: a **red border on the card + a red OUTLINE "⏰ Overdue" badge**
    (white background, red border and text, clock icon), so it can't be confused with the solid
    red "▲ HIGH" priority badge

## 7. Look & feel
- Professional, attractive palette:
  - Official: deep purple with lilac / lemon pastels (DESIGN.md decision 70)
  - Personal: teal / soft coral tones
  - Rolled-over: amber; Overdue: red
  - Clean neutral background, rounded cards, subtle shadows, modern font (e.g. Inter)
- **Colour rule (owner):** blue is **not** allowed for big areas (page backgrounds, the board,
  header, the Official accent). Small things like task cards and habit colours **may** be blue.
- **Two colour themes** (Settings → Appearance): **Pastel** (default, soft) and **Vibrant**
  (bright). Same colour names, different strength (e.g. Lemon = soft butter in Pastel, bright
  yellow in Vibrant). The theme changes the whole app: backgrounds, task and habit colours,
  buttons, timer and Productivity colours. Switching is instant, the choice is saved and is in
  backups. Text stays readable (WCAG AA) in both themes. No blue backgrounds or navy accents.
- **Settings page**: three separate cards, in order 🎨 Appearance, 🎉 Sounds, 💾 Backup
  (DESIGN.md decision 77).
- Light theme first; dark theme optional later

## App navigation (tabs)
- **Today** (daily screen with Personal/Official lists + timer) | **Habits** | **Productivity**
- The "Task Pool" button and the running timer stay visible on every tab

## 7a. Habits tab (habit tracker)
- User can add, edit, delete habits (name + optional emoji, e.g. "💧 Drink 2L water")
- Each habit has its own colour, from 6: Lemon, Lilac, Mint, Peach, Soft pink, Sky blue
  (so 6 habits can all look different)
- Every day shows the list of habits; clicking a habit puts a **tick ✓** on it for today
  (click again to untick)
- Habits reset each day — they do NOT roll over like tasks
- Show a **streak** for each habit (e.g. "🔥 5 days in a row")
- **Habit overview with Week / Month switch**:
  - **Weekly view**: grid with habits as rows and Mon–Sun as columns; ✓ for done, empty for missed,
    today highlighted; arrows to go to previous/next week
  - **Monthly view**: same grid for all days of the month (compact coloured squares), plus a
    calendar view per habit when a habit is clicked; arrows to change month
  - For each habit show: days completed / total days, **completion %**, current streak, best streak
  - Overall score for the week/month (e.g. "You completed 82% of your habits this month")
  - Past days can be ticked/unticked (in case the user forgot), future days cannot
- Small celebration when all of today's habits are ticked
- Habits are stored separately from tasks (in `src/storage.ts`)

## 7b. Productivity tab (time tracking)
- The timer records every **work session**: task, category, start time, end time
  - Pausing ends a session; resuming starts a new one (so breaks are visible)
- **Day timeline view**: a vertical timeline of the day (e.g. 6 AM – 12 AM) with coloured blocks
  showing "from what time to what time I did which task"
  - Official = purple blocks, Personal = teal blocks, gaps = untracked time
  - User can pick any past date to see that day
- **Day summary**: total focused time, Official vs Personal time, time per task,
  number of tasks completed, habits completed
- **Weekly view**: simple bar chart of focused hours per day
- Excel export (section 8) gets a second sheet: **Sessions** (Date | Task | Category | Start | End | Duration)

## 8. Completed history & Excel export
- Every completed task is moved to a **Completed history** (saved via `src/storage.ts`)
- A **"Download Excel"** button generates an .xlsx file (use the SheetJS / `xlsx` library) with columns:
  Task | Category | Priority | Planned date | Deadline | Completion date | Time spent
- Sorted by completion date, newest first
- (A browser app cannot auto-write to a file on the laptop; the user downloads the latest file when needed)

## 9. Data safety (backup & restore)
Why: all data lives only in the browser, so clearing "Cookies and other site data" deletes
everything. Backups are the safety net. They live in a **Backup** section in Settings.

**Manual export / import (all browsers)**
- **Export backup** downloads one JSON file named `focusflow-backup-YYYY-MM-DD.json` with ALL
  real FocusFlow data (every `focusflow:*` item: tasks, sub-tasks, sessions, timer, settings,
  classifier learning, user name, and anything added later such as habits) plus the app name, a
  format version, the data version and the export date/time. Test-mode (`?today=`) data is
  never included.
- **Import backup** opens a file picker and checks the file is a FocusFlow backup (friendly
  message if not, or if it was made by a newer version). Before replacing anything it asks
  "Replace your current data with this backup from &lt;date&gt;? (N tasks)" with Cancel /
  Replace. Replace swaps in the backup, reloads the app's data and shows "Backup restored".
  Older backups are upgraded on import (e.g. tasks without priority become Medium).
  After a restore, "Last backup" becomes the backup file's date (or stays at a newer backup
  already on record), so the reminder doesn't nag straight after restoring.
- The **welcome screen** has "Have a backup? **Restore it**", which opens the same import flow;
  after Replace the app goes straight to the board with the restored name.
- The time of the last successful backup (manual or auto) is saved. Settings shows
  "Last backup: today / yesterday / N days ago / never".
- **Reminder:** when there are tasks and the last backup is never or more than 7 days old, a
  small dismissible pastel strip on the Today board says "Last backup: N days ago · Back up now".
  ✕ hides it for 1 day. Not shown on the welcome screen, nor while auto-backup is on.

**Auto-save to a file (Chrome / Edge on a computer only)**
- Uses the browser's File System Access feature. Browsers without it (Safari, Firefox, phones)
  don't see the option at all. Test mode (`?today=`) never writes to the file.
- "Turn on auto-backup" → pick a file once (suggested `focusflow-autobackup.json`). The browser's
  link to that file is remembered (in IndexedDB).
- After any data change the app waits ~3 seconds of quiet, then rewrites the file in the same
  format as Export backup, and updates "Last backup".
- After a browser restart the permission may be gone: the board and Settings then show
  "Auto-backup paused · Reconnect" (Reconnect is a button, because the browser needs a click).
  Never a scary error.
- Settings shows "Auto-backup: On · saving to focusflow-autobackup.json" (or Off / Paused) with a
  "Turn off" button.
- The auto-backup file can be imported with the same Import backup button.

**"Protect your tasks 🛡️" popup (asks people to turn on auto-backup)**
- A friendly popup on the board, shown when ALL are true: the browser can auto-backup
  (Chrome/Edge on a computer; never phones, Safari, Firefox), auto-backup is Off, there is at
  least 1 task, and no other popup is open (wizard, celebration, "All done", restore, Settings …).
  Existing users see it too.
- Text: "Your tasks live only in this browser. Turn on auto-backup and FocusFlow will keep a copy
  in a file on your computer." Buttons: **Turn on auto-backup** (main), **Later**, and a small
  **Don't ask again** link.
- "Turn on auto-backup" starts the same flow as in Settings; pressing Cancel in the save window
  counts as Later. **Later** (also ✕ / Esc) asks again after 7 days. **Don't ask again** never asks
  again (auto-backup can still be turned on in Settings).
- Test mode (`?today=`) doesn't show it, except to test the 7-day Later rule: after a real
  "Later", a `?today=` link 7+ days later shows it (with turning on disabled in test mode).

## 9b. Recently deleted (tasks only)
- Deleting a task no longer erases it: it moves to **Recently deleted** with everything kept
  (sub-tasks, notes, colour, priority, dates, and the link to its focus sessions). The question
  is "Move this task to Recently deleted? You can restore it for 30 days."
- After deleting, a message "Task deleted · **Undo**" shows for about 6 seconds.
- Deleted tasks appear nowhere else: not on the board, in the Task Pool lists, in counts, in the
  "All done for today" check, or in rollover.
- The Task Pool has a **Recently deleted (N)** section (shown when the bin isn't empty), closed
  until clicked. Each item shows title, category, "Deleted 2 days ago" and "Deletes in 28 days",
  with **Restore** and **Delete forever**. An **Empty bin** button sits at the top.
- **Restore** puts the task back exactly as it was. If its planned day is now in the past, the
  normal rollover / overdue rules apply.
- **Delete forever** and **Empty bin** ask first ("This can't be undone.") in the app's own popup.
- Tasks that have been in the bin for 30 days are removed automatically when the app opens.
- The bin is included in Export backup / auto-backup, so restoring a backup brings it back.
  Older backup files (without a bin) still import fine, with an empty bin.

## Build order (do one phase at a time, test, then continue)
1. Task pool + scheduling questions + classification
2. Today screen with Personal/Official lists + toggle + rollover
3. Timer (start/pause/stop, completion question, celebrations) + session logging
4. Motivation messages + all-done celebration
5. Habits tab
6. Productivity tab (timeline, summaries, weekly chart)
7. Completed history, Excel export (backup/import was done early, before Sprint 5)

## Sharing with friends (v1)
- The app is hosted on one public Vercel link; each friend opens it in their own browser
- Because data is stored in each person's browser, every user automatically has their own
  separate, private tasks, habits and history — no login needed
- First-time welcome screen: ask the user's name (used in greetings and celebrations, e.g.
  "Great job, Priya!") and let them add their own starting habits
- Each user's keyword-learning for Personal/Official is separate
- Settings page shows a clear note: "Your data is saved only in this browser — use Export backup
  regularly"

## Later versions (NOT in v1)
- Login + database so tasks sync between laptop and phone
- AI-based Personal/Official detection (Claude API)
- Reminders/notifications, recurring tasks
- Stats: time spent per day, per category
