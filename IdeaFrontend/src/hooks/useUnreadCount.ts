import { useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { socket } from '../services/socket';

// In events par ginti badal sakti hai, to server se dobara poochho
const SOURCES = {
  messages: {
    fetch: apiService.getUnreadCount,
    events: ['connect', 'message:receive', 'conversation:read', 'message:deleted'],
  },
  notifications: {
    fetch: apiService.getUnreadNotifications,
    events: ['connect', 'notifications:changed', 'notifications:read'],
  },
};

export const useUnreadCount = (source: keyof typeof SOURCES, userId?: string): number => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    if (!userId) return;

    const { fetch, events } = SOURCES[source];
    let latest = 0;
    const refresh = async () => {
      const request = ++latest;
      try {
        const unread = await fetch();
        if (request === latest) setCount(unread); // purana jawab ignore
      } catch (err) {
        console.error('Unread count error:', err);
      }
    };

    refresh();
    events.forEach((event) => socket.on(event, refresh));
    return () => {
      latest = -1;
      events.forEach((event) => socket.off(event, refresh));
    };
  }, [source, userId]);

  return count;
};
