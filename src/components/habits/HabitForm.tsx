import { useState, type FormEvent } from 'react';
import { MAX_HABIT_NAME_LENGTH, pickHabitColor, SUGGESTED_HABITS } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit, HabitColor } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { ConfirmDelete } from '../task-detail/ConfirmDelete';
import form from '../common/Form.module.css';
import { EmojiChoice } from './EmojiChoice';
import { HabitColorPicker } from './HabitColorPicker';

interface Props {
  /** null = add a new habit; otherwise edit this one. */
  habit: Habit | null;
  onClose: () => void;
}

/** Add or edit a habit (name + optional emoji). Editing also offers Delete. */
export function HabitForm({ habit, onClose }: Props) {
  const { habits, addHabit, updateHabit, deleteHabit } = useHabits();
  const [name, setName] = useState(habit?.name ?? '');
  const [emoji, setEmoji] = useState<string | null>(habit?.emoji ?? null);
  // New habits start with the least-used colour, so each habit looks different.
  const [color, setColor] = useState<HabitColor>(habit?.color ?? pickHabitColor(habits));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim();
  // Ideas the user doesn't have yet (only when adding).
  const ideas = habit ? [] : SUGGESTED_HABITS.filter((s) => !habits.some((h) => h.name === s.name));

  async function save(event: FormEvent) {
    event.preventDefault(); // stop the browser reloading the page
    if (!trimmed || busy) return;
    setBusy(true);
    if (habit) await updateHabit(habit.id, { name: trimmed, emoji, color });
    else await addHabit({ name: trimmed, emoji, color });
    onClose();
  }

  async function remove() {
    if (!habit) return;
    setBusy(true);
    await deleteHabit(habit.id);
    onClose();
  }

  if (habit && confirming) {
    return (
      <Modal title="Delete habit?" onClose={() => setConfirming(false)}>
        <ConfirmDelete
          message={`Delete "${habit.name}" and all its history (ticks and streaks)? This can't be undone.`}
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={() => void remove()}
        />
      </Modal>
    );
  }

  return (
    <Modal title={habit ? 'Edit habit' : 'Add a habit'} onClose={onClose}>
      <form className={form.step} onSubmit={save}>
        <div className={form.field}>
          <label htmlFor="habit-name" className={form.label}>
            Habit name
          </label>
          <input
            id="habit-name"
            className={form.input}
            value={name}
            maxLength={MAX_HABIT_NAME_LENGTH}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Drink 2L water"
          />
        </div>

        {ideas.length > 0 && (
          <div className={form.field}>
            <span className={form.hint}>Ideas:</span>
            <div className={form.chips}>
              {ideas.map((idea) => (
                <button
                  key={idea.name}
                  type="button"
                  className={form.chip}
                  onClick={() => {
                    setName(idea.name);
                    setEmoji(idea.emoji);
                  }}
                >
                  {idea.emoji} {idea.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <EmojiChoice value={emoji} onChange={setEmoji} />
        <HabitColorPicker value={color} onChange={setColor} />

        <div className={form.actions}>
          {habit ? (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              Delete habit
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!trimmed || busy}>
            {habit ? 'Save changes' : 'Add habit'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
