import type { Transition, Variants } from "motion/react";

export const microSpring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 40,
  mass: 0.8,
};

export const quickEaseOut: Transition = {
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1],
};

export const warmReveal: Transition = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1],
};

export const adminTransition: Transition = {
  duration: 0.18,
  ease: [0.22, 1, 0.36, 1],
};

export const heroStagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.075, delayChildren: 0.04 },
  },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: warmReveal },
};

export const cardMotion: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: quickEaseOut },
  exit: { opacity: 0, y: 4, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } },
};

export const adminCardMotion: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: adminTransition },
  exit: { opacity: 0, y: 6, transition: adminTransition },
};

export const backdropMotion: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, transition: { duration: 0.12, ease: [0.22, 1, 0.36, 1] } },
};

export const modalMotion: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: quickEaseOut },
  exit: { opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } },
};

export const drawerMotion: Variants = {
  hidden: { x: "100%" },
  visible: { x: 0, transition: { ...quickEaseOut, duration: 0.24 } },
  exit: { x: "100%", transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } },
};

export const sheetMotion: Variants = {
  hidden: { y: "100%" },
  visible: { y: 0, transition: { ...quickEaseOut, duration: 0.24 } },
  exit: { y: "100%", transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } },
};

export const stickyCartMotion: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { ...quickEaseOut, duration: 0.2 } },
  exit: { opacity: 0, y: 18, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } },
};
