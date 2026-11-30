// The "Add task" popup (opened by "+ Add task", the floating "+" or the N key). Asks the questions from requirements section 1, one at a time:
// name → when? → last day? → Personal/Official (only if unsure) → sub-tasks? → added!
import { useEffect, useRef, useState } from 'react';
import { classify } from '../../classifier';
import { detectPriority } from '../../logic/priority';
import { addDays, formatShortDate, todayLocal } from '../../logic/dates';
import { validateTaskDates, type SubTaskDraft } from '../../logic/tasks';
import { useTasks } from '../../state/useTasks';
import type { Category, LocalDate, Priority, Task } from '../../types';
import { Modal } from '../common/Modal';
import { CategoryStep } from './CategoryStep';
import { DateStep } from './DateStep';
import { DoneStep } from './DoneStep';
import { NameStep } from './NameStep';
import { SubTaskQuestionStep } from './SubTaskQuestionStep';
import { SubTaskStep } from './SubTaskStep';
import styles from '../common/Form.module.css';

type Step = 'name' | 'planned' | 'deadline' | 'category' | 'hasSubTasks' | 'subTasks' | 'done';

interface Draft {
  title: string;
  plannedDate: LocalDate | null;
  deadline: LocalDate | null;
  category: Category | null;
  guess: Category | null;
  /** true = the user picked or switched the category, so we learn from it. */
  userChoseCategory: boolean;
  priority: Priority;
  /** The word that pre-selected High ("urgent", "asap", …), or null. */
  priorityWord: string | null;
  subTasks: SubTaskDraft[];
}

const EMPTY: Draft = {
  title: '',
  plannedDate: null,
  deadline: null,
  category: null,
  guess: null,
  userChoseCategory: false,
  priority: 'medium',
  priorityWord: null,
  subTasks: [],
};

export function AddTaskWizard({ onClose }: { onClose: () => void }) {
  const { classifierMemory, addTask, rememberCategory } = useTasks();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [history, setHistory] = useState<Step[]>(['name']);
  const [saved, setSaved] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);
  const step = history[history.length - 1]!;
  const today = todayLocal();
  const stepRef = useRef<HTMLDivElement>(null);

  // Every time the step changes, put the cursor where the user will act next,
  // so the user can type straight away — including after "Add another task".
  useEffect(() => {
    const box = stepRef.current;
    if (!box) return;
    // First choice: a text box. Otherwise the step's default button (marked data-default),
    // so pressing Enter clicks it. Otherwise the step itself.
    const target =
      box.querySelector<HTMLElement>('input, textarea') ??
      box.querySelector<HTMLElement>('[data-default]') ??
      box;
    target.focus();
  }, [step]);

  const update = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));
  const goTo = (next: Step) => setHistory((h) => [...h, next]);
  const back = () => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));

  /** After the dates: ask "Personal or Official?" only if we don't know the category yet. */
  const afterDates = () => goTo(draft.category ? 'hasSubTasks' : 'category');

  async function save(subTasks: SubTaskDraft[]) {
    const category = draft.category!;
    try {
      if (draft.userChoseCategory) await rememberCategory(draft.title, category);
      const task = await addTask({ ...draft, category, subTasks });
      setSaved(task);
      goTo('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong while saving.');
    }
  }

  function restart() {
    setDraft(EMPTY);
    setHistory(['name']);
    setSaved(null);
    setError(null);
  }

  const name = draft.title;
  return (
    <Modal title="Add task" onClose={onClose}>
      <div ref={stepRef} tabIndex={-1} className={styles.stepFocus}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {step === 'name' && (
          <NameStep
            initial={draft.title}
            onNext={(title) => {
              const result = classify(title, classifierMemory);
              // Re-classify only if the name changed (keeps the user's own choice when going Back).
              if (title !== draft.title) {
                update({
                  title,
                  category: result.confident ? result.category : null,
                  guess: result.category,
                  userChoseCategory: false,
                  priority: detectPriority(title).priority, // High for "urgent", "asap", …
                  priorityWord: detectPriority(title).word,
                });
              }
              goTo('planned');
            }}
          />
        )}

        {step === 'planned' && (
          <DateStep
            key="planned"
            taskName={name}
            question="When do you want to do this?"
            initial={draft.plannedDate ?? today}
            quickPicks={[
              { label: 'Today', value: today },
              { label: 'Tomorrow', value: addDays(today, 1) },
            ]}
            skipLabel="Not sure yet"
            onBack={back}
            onNext={(plannedDate) => {
              const deadlineStillOk = !validateTaskDates(plannedDate, draft.deadline);
              update({ plannedDate, deadline: deadlineStillOk ? draft.deadline : null });
              goTo('deadline');
            }}
          />
        )}

        {step === 'deadline' && (
          <DateStep
            key="deadline"
            taskName={name}
            question="What is the last day to complete it?"
            hint={
              draft.plannedDate ? `On or after ${formatShortDate(draft.plannedDate)}.` : undefined
            }
            initial={draft.deadline}
            min={draft.plannedDate ?? undefined}
            quickPicks={draft.plannedDate ? [{ label: 'Same day', value: draft.plannedDate }] : []}
            skipLabel="No deadline"
            validate={(deadline) => validateTaskDates(draft.plannedDate, deadline)}
            onBack={back}
            onNext={(deadline) => {
              update({ deadline });
              afterDates();
            }}
          />
        )}

        {step === 'category' && (
          <CategoryStep
            taskName={name}
            guess={draft.guess}
            onBack={back}
            onChoose={(category) => {
              update({ category, userChoseCategory: true });
              goTo('hasSubTasks');
            }}
          />
        )}

        {step === 'hasSubTasks' && draft.category && (
          <SubTaskQuestionStep
            taskName={name}
            category={draft.category}
            priority={draft.priority}
            priorityWord={draft.priorityWord}
            onPriorityChange={(priority) => update({ priority })}
            autoDetected={!draft.userChoseCategory}
            onSwitchCategory={() =>
              update({
                category: draft.category === 'personal' ? 'official' : 'personal',
                userChoseCategory: true,
              })
            }
            onBack={back}
            onAnswer={(hasSubTasks) => (hasSubTasks ? goTo('subTasks') : save([]))}
          />
        )}

        {step === 'subTasks' && (
          <SubTaskStep
            taskName={name}
            parentPlanned={draft.plannedDate}
            parentDeadline={draft.deadline}
            subTasks={draft.subTasks}
            onChange={(subTasks) => update({ subTasks })}
            onBack={back}
            onDone={(subTasks) => {
              update({ subTasks });
              save(subTasks);
            }}
          />
        )}

        {step === 'done' && saved && (
          <DoneStep task={saved} onAddAnother={restart} onClose={onClose} />
        )}
      </div>
    </Modal>
  );
}
