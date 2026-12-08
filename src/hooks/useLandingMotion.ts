import { useEffect, useRef } from 'react';

export function useLandingMotion(selector?: string) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const scenes = selector ? root.querySelectorAll(selector) : [root];
    if (!('IntersectionObserver' in window)) {
      for (const scene of scenes) scene.toggleAttribute('data-loop-visible', true);
      return;
    }

    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        const visible = intersectionRatio >= 0.2;
        target.toggleAttribute('data-loop-visible', visible);
        if (visible) target.toggleAttribute('data-in-view', true);
      }
    }, { threshold: 0.2 });

    for (const scene of scenes) observer.observe(scene);
    return () => observer.disconnect();
  }, [selector]);

  return ref;
}
