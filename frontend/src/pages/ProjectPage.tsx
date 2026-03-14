import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import type { DropResult } from 'react-beautiful-dnd';
import { Link, useLocation, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import TaskCard from '../components/TaskCard';
import { useAuth } from '../context/AuthContext';
import { addProjectMember, getProjectActivities, getProjectById } from '../services/projectService';
import { getSocket } from '../socket/socket';
import { createTask, deleteTask, getTasksByProject, updateTask } from '../services/taskService';
import type { Activity, Task, TaskStatus, User } from '../types';

const COLUMNS: TaskStatus[] = ['Todo', 'In Progress', 'Completed'];

type PresenceUser = {
  userId: string;
  userName: string;
};

const ProjectPage = () => {
  const { user } = useAuth();
  const { projectId } = useParams<{ projectId: string }>();
  const location = useLocation();
  const projectName = (location.state as { projectName?: string } | null)?.projectName ?? 'Project Board';

  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [loading, setLoading] = useState(true);

  const canManageTasks = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    if (!projectId) return;

    const socket = getSocket();
    socket.emit('joinProject', {
      projectId,
      userId: user?._id,
      userName: user?.name,
    });

    const onTaskCreated = (task: Task) => {
      setTasks((current) => {
        if (current.some((item) => item._id === task._id)) return current;
        return [task, ...current];
      });
    };

    const onTaskUpdated = (task: Task) => {
      setTasks((current) => current.map((item) => (item._id === task._id ? task : item)));
    };

    const onTaskDeleted = (taskId: string) => {
      setTasks((current) => current.filter((item) => item._id !== taskId));
    };

    const onPresence = (users: PresenceUser[]) => {
      setPresence(users);
    };

    const onActivityCreated = (activity: { action: string; details: string; createdAt: string }) => {
      setActivities((current) => [
        {
          _id: `${Date.now()}`,
          action: activity.action,
          details: activity.details,
          createdAt: activity.createdAt,
          userId: {
            _id: user?._id || 'local',
            name: user?.name || 'System',
            email: user?.email || '',
            role: user?.role || 'member',
          },
        },
        ...current,
      ]);
    };

    socket.on('taskCreated', onTaskCreated);
    socket.on('taskUpdated', onTaskUpdated);
    socket.on('taskDeleted', onTaskDeleted);
    socket.on('projectPresence', onPresence);
    socket.on('activityCreated', onActivityCreated);

    return () => {
      socket.emit('leaveProject', projectId);
      socket.off('taskCreated', onTaskCreated);
      socket.off('taskUpdated', onTaskUpdated);
      socket.off('taskDeleted', onTaskDeleted);
      socket.off('projectPresence', onPresence);
      socket.off('activityCreated', onActivityCreated);
    };
  }, [projectId, user]);

  useEffect(() => {
    if (!projectId) return;
    const load = async () => {
      try {
        setLoading(true);
        const [taskData, projectData, activityData] = await Promise.all([
          getTasksByProject(projectId),
          getProjectById(projectId),
          getProjectActivities(projectId),
        ]);

        setTasks(taskData);
        setMembers(projectData.members || []);
        setActivities(activityData);
        setAssignedTo(projectData.members?.[0]?._id || '');
      } catch {
        toast.error('Failed to load tasks');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [projectId]);

  const grouped = useMemo(() =>
    COLUMNS.reduce<Record<TaskStatus, Task[]>>(
      (acc, status) => { acc[status] = tasks.filter((t) => t.status === status); return acc; },
      { Todo: [], 'In Progress': [], Completed: [] },
    ),
  [tasks]);

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId as TaskStatus;
    const oldStatus = source.droppableId as TaskStatus;

    setTasks((prev) => prev.map((t) => t._id === draggableId ? { ...t, status: newStatus } : t));

    if (!user) return;

    try {
      await updateTask(draggableId, { status: newStatus });
    } catch {
      setTasks((prev) => prev.map((t) => t._id === draggableId ? { ...t, status: oldStatus } : t));
      toast.error('Failed to update task status');
    }
  };

  const handleCreateTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canManageTasks) {
      toast.error('Only admin or manager can create and assign tasks');
      return;
    }

    if (!projectId || !title.trim()) { toast.error('Task title is required'); return; }
    try {
      await createTask({ title, description, projectId, assignedTo: assignedTo || undefined });
      setTitle('');
      setDescription('');
      toast.success('Task created');
    } catch {
      toast.error('Task creation failed');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      toast.success('Task deleted');
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleAddMember = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!projectId) return;

    if (!canManageTasks) {
      toast.error('Only admin or manager can add members');
      return;
    }

    try {
      const updated = await addProjectMember(projectId, memberEmail);
      setMembers(updated.members || []);
      setMemberEmail('');
      toast.success('Member added to project');
    } catch {
      toast.error('Failed to add member');
    }
  };

  if (!projectId) return <p>Invalid project id.</p>;

  return (
    <div className="page-shell">
      <Navbar />
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <div className="board-header card">
            <h1>{projectName}</h1>
            <p>Drag tasks between columns to update status in real-time across all browsers.</p>
            <div className="presence-list">
              {presence.map((viewer) => (
                <span className="presence-pill" key={`${viewer.userId}-${viewer.userName}`}>{viewer.userName} is viewing</span>
              ))}
            </div>
            <Link className="button button--ghost" to="/dashboard">← Back to dashboard</Link>
          </div>

          <div className="card">
            <h2 className="section-heading">Add task</h2>
            <form className="stack" onSubmit={handleCreateTask}>
              <label htmlFor="task-title">Title</label>
              <input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <label htmlFor="task-description">Description</label>
              <textarea id="task-description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />

              <label htmlFor="assigned-to">Assign to</label>
              <select
                id="assigned-to"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                disabled={!canManageTasks}
              >
                {members.map((member) => (
                  <option key={member._id} value={member._id}>{member.name} ({member.role})</option>
                ))}
              </select>

              <button className="button" type="submit">Add task</button>
            </form>
          </div>

          <div className="card">
            <h2 className="section-heading">Team members</h2>
            <div className="member-list">
              {members.map((member) => (
                <span className="member-pill" key={member._id}>{member.name} ({member.role})</span>
              ))}
            </div>
            <form className="stack" onSubmit={handleAddMember}>
              <label htmlFor="member-email">Add member by email</label>
              <input
                id="member-email"
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="teammate@example.com"
                disabled={!canManageTasks}
              />
              <button className="button" type="submit" disabled={!canManageTasks}>Add member</button>
            </form>
          </div>

          {loading ? <p>Loading tasks…</p> : null}

          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="board-grid">
              {COLUMNS.map((status) => (
                <div className="board-column" key={status}>
                  <h3 className="board-column__title">{status}</h3>
                  <Droppable droppableId={status}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`board-column__list${snapshot.isDraggingOver ? ' board-column__list--over' : ''}`}
                      >
                        {grouped[status].map((task, index) => (
                          <Draggable key={task._id} draggableId={task._id} index={index}>
                            {(drag) => (
                              <div
                                ref={drag.innerRef}
                                {...drag.draggableProps}
                                {...drag.dragHandleProps}
                              >
                                <TaskCard task={task} onDelete={handleDeleteTask} canDelete={canManageTasks} />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                        {grouped[status].length === 0 ? (
                          <p className="muted board-empty">No tasks here.</p>
                        ) : null}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </DragDropContext>

          <section className="card">
            <h2 className="section-heading">Activity Feed</h2>
            <ul className="activity-list">
              {activities.map((activity) => (
                <li key={activity._id}>
                  <strong>{activity.userId?.name || 'System'}</strong> {activity.details || activity.action}
                  <span className="activity-time">{new Date(activity.createdAt).toLocaleString()}</span>
                </li>
              ))}
              {activities.length === 0 ? <li className="muted">No activity yet.</li> : null}
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ProjectPage;
