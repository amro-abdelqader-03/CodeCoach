import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const ease = [0.22, 1, 0.36, 1];
export const revealVariants = {
  hidden: { opacity: 0, y: 22 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
};

// All GSAP work is scoped to its component and reverted on unmount or preference changes.
export function useScene(scope, setup, dependencies = []) {
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => setup(scope.current), scope);
      return () => context.revert();
    });
    return () => media.revert();
    // Scene setup is intentionally controlled by the supplied dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
}

export { gsap, ScrollTrigger };
