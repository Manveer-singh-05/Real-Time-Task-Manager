import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import ProjectCard from '../components/ProjectCard';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { createProject, deleteProject, getProjects } from '../services/projectService';
import { getTaskStats } from '../services/taskService';
import type { TaskStats } from '../services/taskService';
import type { Project } from '../types';

const DashboardPage = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [projectData, statsData] = await Promise.all([getProjects(), getTaskStats()]);
        setProjects(projectData);
        setStats(statsData);
      } catch {
        toast.error('Unable to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    void loadData();
  }, []);

  const handleCreateProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (user?.role !== 'admin') {
      toast.error('Only admins can create projects');
      return;
    }

    if (!name.trim()) { toast.error('Project name is required'); return; }
    try {
      const project = await createProject({ name, description });
      setProjects((current) => [project, ...current]);
      setName('');
      setDescription('');
      toast.success('Project created');
    } catch {
      toast.error('Could not create project');
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProject(projectId);
      setProjects((current) => current.filter((p) => p._id !== projectId));
      toast.success('Project deleted');
    } catch {
      toast.error('Could not delete project');
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <section className="card">
            <h1 className="welcome-title">Welcome back!</h1>
            <p className="welcome-sub">Manage your projects and tasks in real-time with role-based access control.</p>
          </section>

          <div className="stats-grid">
            <div className="card stat-card">
              <div className="stat-card__value">{projects.length}</div>
              <div className="stat-card__label">Projects</div>
            </div>
            <div className="card stat-card">
              <div className="stat-card__value">{stats?.total ?? '—'}</div>
              <div className="stat-card__label">Total tasks</div>
            </div>
            <div className="card stat-card">
              <div className="stat-card__value">{stats?.pending ?? '—'}</div>
              <div className="stat-card__label">Pending</div>
            </div>
            <div className="card stat-card">
              <div className="stat-card__value">{stats?.completed ?? '—'}</div>
              <div className="stat-card__label">Completed</div>
            </div>
          </div>

          {user?.role === 'admin' ? (
            <section className="card">
              <h2 className="section-heading">Create project</h2>
              <form className="stack" onSubmit={handleCreateProject}>
                <label htmlFor="project-name">Project name</label>
                <input
                  id="project-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <label htmlFor="project-description">Description</label>
                <textarea
                  id="project-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <button className="button" type="submit">Create project</button>
              </form>
            </section>
          ) : (
            <section className="card">
              <h2 className="section-heading">Create project</h2>
              <p className="muted">Only admins can create projects. Your current role is {user?.role}.</p>
            </section>
          )}

          <section className="analytics-grid">
            <article className="card">
              <h2 className="section-heading">Task Status Distribution</h2>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={stats?.statusDistribution ?? []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#c4541d"
                      label
                    />
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="card">
              <h2 className="section-heading">Completed Tasks Per Week</h2>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={stats?.completedPerWeek ?? []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed" fill="#22c55e" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <section>
            <h2 className="section-heading">Your projects</h2>
            {loading ? <p>Loading…</p> : null}
            {!loading && projects.length === 0 ? (
              <p className="muted">No projects yet. Create one above.</p>
            ) : null}
            <div className="grid">
              {projects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  onDelete={handleDeleteProject}
                  canDelete={user?.role === 'admin'}
                />
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;
