import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from 'react-beautiful-dnd';
import type { Task, TaskStatus } from '../types/task';
import TaskCard from './TaskCard';
import { taskService } from '../services/taskService';

const STATUSES: TaskStatus[] = ['Todo', 'In Progress', 'Completed'];

interface KanbanBoardProps {
  projectId: string;
  tasks: Task[];
  onTaskUpdate: (task: Task) => void;
  onTaskReorder: (tasks: Task[]) => void;
}

export default function KanbanBoard({ tasks, onTaskUpdate }: KanbanBoardProps) {
  const [groupedTasks, setGroupedTasks] = useState<Record<TaskStatus, Task[]>>({
    'Todo': [],
    'In Progress': [],
    'Completed': [],
  });

  useEffect(() => {
    const grouped = STATUSES.reduce((acc, status) => {
      acc[status] = tasks.filter((task) => task.status === status).sort((a, b) => (a.order || 0) - (b.order || 0));
      return acc;
    }, {} as Record<TaskStatus, Task[]>);
    setGroupedTasks(grouped);
  }, [tasks]);

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;

    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const destStatus = destination.droppableId as TaskStatus;
    const taskId = draggableId;

    try {
      await taskService.updateTask(taskId, {
        status: destStatus,
        order: destination.index,
      });

      const updatedTask = tasks.find((t) => t._id === taskId);
      if (updatedTask) {
        updatedTask.status = destStatus;
        updatedTask.order = destination.index;
        onTaskUpdate(updatedTask);
      }
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-6 overflow-x-auto pb-4">
        {STATUSES.map((status) => (
          <Droppable key={status} droppableId={status}>
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={`flex-shrink-0 w-80 rounded-lg p-4 dark:bg-gray-700 ${
                  snapshot.isDraggingOver ? 'bg-blue-50 dark:bg-gray-600' : 'bg-gray-100'
                }`}
              >
                <h3 className="font-semibold mb-4 text-gray-900 dark:text-white">{status}</h3>
                <div className="space-y-2">
                  {groupedTasks[status].map((task, index) => (
                    <Draggable key={task._id} draggableId={task._id} index={index}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`rounded-lg p-3 bg-white dark:bg-gray-800 shadow ${
                            snapshot.isDragging ? 'shadow-lg' : 'shadow-sm'
                          }`}
                        >
                          <TaskCard task={task} onDelete={() => {}} canDelete={false} />
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
}
