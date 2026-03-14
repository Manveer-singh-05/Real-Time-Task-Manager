import { useState, useEffect } from 'react';
import type { Activity } from '../types/other';
import { projectService } from '../services/projectService';

interface ActivityFeedProps {
  projectId: string;
}

const formatDate = (date: string) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
};

export default function ActivityFeed({ projectId }: ActivityFeedProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [projectId]);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const data = await projectService.getActivities(projectId);
      setActivities(data);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (action: string) => {
    switch (action) {
      case 'Task Created':
        return '✨';
      case 'Task Updated':
        return '✏️';
      case 'Task Completed':
        return '✅';
      case 'Task Deleted':
        return '🗑️';
      case 'Comment Added':
        return '💬';
      case 'File Attached':
        return '📎';
      default:
        return '📝';
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading activities...</div>;
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6">
        <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Recent Activity</h2>
        <div className="space-y-4">
          {activities.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">No activities yet</p>
          ) : (
            activities.map((activity) => (
              <div key={activity._id} className="flex items-start gap-3 pb-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
                <span className="text-2xl">{getActivityIcon(activity.action)}</span>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">{activity.action}</p>
                  {activity.details && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">{activity.details}</p>
                  )}
                  {activity.userId && (
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      By {typeof activity.userId === 'string' ? activity.userId : activity.userId.name}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    {formatDate(activity.createdAt)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
