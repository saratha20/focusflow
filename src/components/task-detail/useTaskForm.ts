// Holds what the user has typed in the task popup, and checks it.
// Kept apart from TaskDetailModal so that file only has to draw the screen.
import { useState } from 'react';
import { sameTaskEdits, toTaskEdits, validateTaskEdits, type TaskEdits } from '../../logic/tasks';
import type { TaskColor, Category, Priority, Task } from '../../types';
import type { EditableSubTask } from './SubTaskEditor';

export function useTaskForm(task: Task) {
  // The values when the popup opened: dates are only checked if they're changed from these.
  const [start] = useState(() => toTaskEdits(task));
  const [title, setTitle] = useState(start.title);
  const [category, setCategory] = useState<Category>(start.category);
  const [priority, setPriority] = useState<Priority>(start.priority);
  const [plannedDate, setPlannedDate] = useState(start.plannedDate ?? '');
  const [deadline, setDeadline] = useState(start.deadline ?? '');
  const [color, setColor] = useState<TaskColor>(start.color);
  const [notes, setNotes] = useState(start.notes);
  const [subTasks, setSubTasks] = useState<EditableSubTask[]>(() =>
    start.subTasks.map((s) => ({
      ...s,
      key: s.id!,
      done: task.subTasks.find((t) => t.id === s.id)?.done ?? false,
    })),
  );
  /** true after the first "Save changes" click: from then on, problems are shown (and cleared) live. */
  const [triedToSave, setTriedToSave] = useState(false);

  const edits: TaskEdits = {
    title,
    category,
    priority,
    color,
    notes,
    plannedDate: plannedDate || null,
    deadline: deadline || null,
    subTasks: subTasks.map(({ id, title, plannedDate, deadline }) => ({
      id,
      title,
      plannedDate,
      deadline,
    })),
  };

  return {
    values: { title, category, priority, plannedDate, deadline, color, notes, subTasks },
    set: {
      setTitle,
      setCategory,
      setPriority,
      setPlannedDate,
      setDeadline,
      setColor,
      setNotes,
      setSubTasks,
    },
    edits,
    /** true when something was changed in the popup and not saved yet. */
    isDirty: !sameTaskEdits(edits, start),
    /** Checked on every change, so the red message disappears as soon as the dates are fixed. */
    problem: triedToSave ? validateTaskEdits(edits, start) : null,
    /** Call when "Save changes" is clicked. Returns true if everything is valid. */
    trySave: () => {
      setTriedToSave(true);
      return validateTaskEdits(edits, start) === null;
    },
  };
}
