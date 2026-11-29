// The "Sub-tasks" part of the Task details popup, connected to the focus timer.
import { useAppData } from '../../state/useAppData';
import { useTimerFlow } from '../../state/useTimerFlow';
import type { Id, LocalDate } from '../../types';
import form from '../common/Form.module.css';
import { SubTaskEditor, type EditableSubTask } from './SubTaskEditor';

interface Props {
  taskId: Id;
  subTasks: EditableSubTask[];
  parentDeadline: LocalDate | null;
  onChange: (subTasks: EditableSubTask[]) => void;
  onTick: (subTaskId: Id, done: boolean) => void;
}

export function SubTasksField({ taskId, subTasks, parentDeadline, onChange, onTick }: Props) {
  const { activeTimer } = useAppData();
  const { requestStart } = useTimerFlow();
  const doneCount = subTasks.filter((s) => s.done).length;
  const running = activeTimer?.taskId === taskId && activeTimer.status === 'running';

  return (
    <div className={form.field}>
      <span className={form.label}>
        Sub-tasks{' '}
        {subTasks.length > 0 && (
          <span className={form.optional}>
            ({doneCount} / {subTasks.length} done · ticks are saved straight away)
          </span>
        )}
      </span>
      <SubTaskEditor
        subTasks={subTasks}
        parentDeadline={parentDeadline}
        onChange={onChange}
        onTick={onTick}
        onStart={(id) => requestStart(taskId, id)}
        runningSubTaskId={running ? activeTimer.subTaskId : null}
      />
    </div>
  );
}
