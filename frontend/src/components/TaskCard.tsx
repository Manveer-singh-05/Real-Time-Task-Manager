import type { Task, TaskStatus } from '../types';

interface TaskCardProps {
  task: Task;
  onDelete: (taskId: string) => void;
  canDelete: boolean;
}

const statusColors: Record<TaskStatus, string> = {
  Todo: '#e8a838',
  'In Progress': '#3b82f6',
  Completed: '#22c55e',
};

const TaskCard = ({ task, onDelete, canDelete }: TaskCardProps) => {
  return (
    <article className="card task-card">
      <div className="task-card__header">
        <span
          className="task-card__status-badge"
          style={{ backgroundColor: statusColors[task.status] }}
        >
          {task.status}
        </span>
        {canDelete ? (
          <button
            className="task-card__delete-btn"
            type="button"
            title="Delete task"
            onClick={() => onDelete(task._id)}
          >
            ×
          </button>
        ) : null}
      </div>
      <h4>{task.title}</h4>
      {task.description && <p>{task.description}</p>}
      <div className="task-card__footer">
        {task.assignedTo && (
          <span>👤 {task.assignedTo.name}</span>
        )}
        {task.dueDate && (
          <span>📅 {new Date(task.dueDate).toLocaleDateString()}</span>
        )}
      </div>
    </article>
  );
};

export default TaskCard;
