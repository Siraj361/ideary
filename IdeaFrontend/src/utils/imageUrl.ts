// ─── Image URL Helper ─────────────────────────────────────────────────────────
// Backend uploads ko:  http://localhost:3001/uploads/profiles/avatar.png
// Frontend .env mein:  VITE_API_BASE_URL=http://localhost:3001/api
//
// Problem: agar VITE_API_BASE_URL se base banao toh /api extra lag jaata hai
// Fix: /api strip karke sirf origin use karo for static files

export const getImageUrl = (imagePath: string | null | undefined): string => {
  if (!imagePath) return '';

  // Already absolute URL hai — waise hi return karo
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  // VITE_API_BASE_URL se /api hata ke sirf origin lo
  // e.g. http://localhost:3001/api → http://localhost:3001
  const apiBase =
    (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:3001/api';

  const origin = apiBase.replace(/\/api\/?$/, '');

  // Path clean karo — backslashes forward mein, leading slash hata
  const cleanPath = imagePath.replace(/\\/g, '/').replace(/^\/+/, '');

  return `${origin}/${cleanPath}`;
};

// Share ka link backend se jata hai, taake WhatsApp par photo aur title wala preview aaye.
// Banda link kholay to seedha post par pohanchta hai
export const getShareUrl = (postId: string): string => getImageUrl(`share/${postId}`);
