import { Link } from 'react-router-dom';
import type { Project } from '../types';

interface ProjectCardProps {
  project: Project;
  onDelete: (projectId: string) => void;
  canDelete: boolean;
}

const ProjectCard = ({ project, onDelete, canDelete }: ProjectCardProps) => {
  return (
    <article className="card project-card">
      <div>
        <h3>{project.name}</h3>
        <p>{project.description || 'No description provided.'}</p>
      </div>
      <div className="project-card__actions">
        <Link className="button" to={`/projects/${project._id}`} state={{ projectName: project.name }}>
          Open board
        </Link>
        {canDelete ? (
          <button className="button button--danger" type="button" onClick={() => onDelete(project._id)}>
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
};

export default ProjectCard;
