import { apiService } from './api';
import { publishPostChange } from '../hooks/usePostUpdates';

const GUEST_KEY = 'guestId';
const FLUSH_MS = 1000;

// Baghair login walon ko pehchanne ke liye is browser ki id, taake un ka bhi ek hi view gina jaye
const getGuestId = (): string => {
  let id = localStorage.getItem(GUEST_KEY);
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(GUEST_KEY, id);
  }
  return id;
};

const sent = new Set<string>();           // jo bheje ja chuke, dobara server ko tang na karo
const queue = new Map<string, string>();  // postId -> sent ki key
let timer: number | undefined;

const flush = async () => {
  timer = undefined;
  const batch = [...queue];
  queue.clear();
  try {
    const views = await apiService.recordViews(batch.map(([postId]) => postId), getGuestId());
    views.forEach((v) => publishPostChange(v.postId, { views: v.views }));
  } catch (error) {
    console.error('Error recording views:', error);
    batch.forEach(([, key]) => sent.delete(key)); // agli dafa phir koshish ho
  }
};

export const recordView = (postId: string, viewerId?: string) => {
  const key = `${viewerId ?? 'guest'}:${postId}`;
  if (sent.has(key)) return;
  sent.add(key);
  queue.set(String(postId), key);
  timer ??= window.setTimeout(flush, FLUSH_MS);
};
