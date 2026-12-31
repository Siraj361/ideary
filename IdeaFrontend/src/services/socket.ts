import { useSyncExternalStore } from 'react';
import { io } from 'socket.io-client';
import { getToken } from './api';

const API_URL =
  (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:3001/api';
const SOCKET_URL = API_URL.replace(/\/api\/?$/, '');
const RETRY_MS = 3000;

// Poori app ka ek hi socket. App.tsx isay login par connect aur logout par disconnect karta hai.
// Components sirf socket.on / socket.off use karte hain.
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  // Function hai, is liye har reconnect par taaza token jata hai
  auth: (cb) => cb({ token: getToken() }),
});

let retryTimer: ReturnType<typeof setTimeout> | undefined;

export const connectSocket = () => {
  clearTimeout(retryTimer);
  socket.connect();
};

export const disconnectSocket = () => {
  clearTimeout(retryTimer);
  socket.disconnect();
};

// Session khatam hone par callback chalta hai. Cleanup function return karta hai.
export const onSessionExpired = (callback: () => void) => {
  const handleConnectError = (err: Error) => {
    if (err.message === 'unauthorized') callback();
  };
  socket.on('session:expired', callback);
  socket.on('connect_error', handleConnectError);
  return () => {
    socket.off('session:expired', callback);
    socket.off('connect_error', handleConnectError);
  };
};

// Server khud connection reject kare (maslan DB band) to socket.io dobara koshish nahi karta
socket.on('connect_error', (err) => {
  if (socket.active || err.message === 'unauthorized') return;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => socket.connect(), RETRY_MS);
});

// ─── Online users ───────────────────────────────────────────
// null = socket connected nahi, is liye live status maloom nahi
let onlineUsers: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();

const setOnlineUsers = (next: ReadonlySet<string> | null) => {
  onlineUsers = next;
  listeners.forEach((listener) => listener());
};

socket.on('users:online', (ids: string[]) => setOnlineUsers(new Set(ids.map(String))));
socket.on('disconnect', () => setOnlineUsers(null));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

// Live status. Socket na ho to API wala fallback use hota hai.
export const useIsOnline = (userId?: string | number, fallback = false): boolean => {
  const online = useSyncExternalStore(subscribe, () => onlineUsers);
  if (userId === undefined || !online) return fallback;
  return online.has(String(userId));
};
