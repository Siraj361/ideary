import { useEffect, useRef } from 'react';
import { recordView } from '../services/views';

const READ_MS = 2000;

// Post kholay baghair bhi view gino: card ka aadha hissa (ya aadhi screen) 2 second nazar aaye
export const useViewTracking = (postId: string, viewerId?: string) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let timer: number | undefined;

    const startReading = () => {
      timer = window.setTimeout(() => {
        // Tab peeche hai to koi parh nahi raha
        if (document.visibilityState !== 'visible') return startReading();
        recordView(postId, viewerId);
        observer.disconnect();
      }, READ_MS);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        const screenHeight = entry.rootBounds?.height ?? window.innerHeight;
        const isReadable =
          entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= screenHeight * 0.5;
        if (isReadable && timer === undefined) startReading();
        if (!isReadable) {
          clearTimeout(timer);
          timer = undefined;
        }
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1] }
    );
    observer.observe(element);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [postId, viewerId]);

  return ref;
};
