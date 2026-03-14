import { useState, useEffect } from 'react';
import { Users } from 'lucide-react';
import { io } from '../socket/socket';

interface PresenceUser {
  userId: string;
  userName: string;
}

interface UserPresenceProps {
  projectId: string;
}

export default function UserPresence({ projectId }: UserPresenceProps) {
  const [presentUsers, setPresentUsers] = useState<PresenceUser[]>([]);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const socket = io();

    socket.emit('joinProject', {
      projectId,
      userId: localStorage.getItem('userId'),
      userName: localStorage.getItem('userName'),
    });

    socket.on('projectPresence', (users: PresenceUser[]) => {
      setPresentUsers(users);
    });

    return () => {
      socket.emit('leaveProject', projectId);
      socket.off('projectPresence');
    };
  }, [projectId]);

  return (
    <div className="relative">
      <div
        className="flex items-center gap-2 cursor-pointer"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <Users size={20} className="text-gray-600 dark:text-gray-400" />
        <span className="text-sm text-gray-600 dark:text-gray-400">{presentUsers.length}</span>
      </div>

      {/* Tooltip with active users */}
      {showTooltip && presentUsers.length > 0 && (
        <div className="absolute left-0 mt-2 bg-gray-900 dark:bg-gray-800 text-white text-sm rounded-lg p-3 min-w-max z-50">
          <p className="font-semibold mb-2">Active Users</p>
          <div className="space-y-1">
            {presentUsers.map((user) => (
              <div key={user.userId} className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                <span>{user.userName}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
