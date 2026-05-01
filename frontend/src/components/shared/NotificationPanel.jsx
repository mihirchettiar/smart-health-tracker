import { useEffect, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { timeAgo } from '../../utils/helpers';

export default function NotificationPanel({ onClose }) {
  const { user, updateUser } = useAuth();
  const [notifications, setNotifications] = useState(user?.notifications || []);

  const markAllRead = async () => {
    try {
      await api.put('/users/notifications/read-all');
      const updated = notifications.map(n => ({ ...n, read: true }));
      setNotifications(updated);
      updateUser({ notifications: updated });
    } catch (err) {}
  };

  const typeColors = {
    success: 'text-green-400 bg-green-500/10',
    warning: 'text-yellow-400 bg-yellow-500/10',
    danger: 'text-red-400 bg-red-500/10',
    info: 'text-blue-400 bg-blue-500/10'
  };

  const sorted = [...notifications].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <div className="absolute right-0 top-12 w-80 bg-[#1a1a24] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between p-4 border-b border-white/5">
        <h3 className="font-semibold text-white text-sm flex items-center gap-2">
          <Bell className="w-4 h-4 text-green-400" /> Notifications
        </h3>
        <button onClick={markAllRead} className="text-xs text-white/40 hover:text-green-400 flex items-center gap-1">
          <CheckCheck className="w-3 h-3" /> Mark all read
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="p-6 text-center text-white/30 text-sm">No notifications yet</div>
        ) : (
          sorted.slice(0, 15).map((n, i) => (
            <div key={i} className={`p-4 border-b border-white/5 hover:bg-white/3 transition-colors ${!n.read ? 'bg-white/3' : ''}`}>
              <div className="flex items-start gap-3">
                <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[n.type] || typeColors.info}`}>
                  {n.type}
                </span>
                {!n.read && <div className="w-1.5 h-1.5 bg-green-400 rounded-full mt-1.5 flex-shrink-0" />}
              </div>
              <p className="text-white/70 text-xs mt-2 leading-relaxed">{n.message}</p>
              <p className="text-white/25 text-xs mt-1">{timeAgo(n.createdAt)}</p>
            </div>
          ))
        )}
      </div>

      <div className="p-3 border-t border-white/5">
        <button onClick={onClose} className="w-full text-xs text-white/30 hover:text-white/50 py-1">Close</button>
      </div>
    </div>
  );
}
