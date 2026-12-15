import type { Transition, Variants } from "motion/react";

export const microSpring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const drawerSpring: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 34,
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
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: warmReveal },
  exit: { opacity: 0, y: 6, transition: { duration: 0.16 } },
};

export const adminCardMotion: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: adminTransition },
  exit: { opacity: 0, y: 6, transition: adminTransition },
};

export const backdropMotion: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const modalMotion: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: drawerSpring },
  exit: { opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.16 } },
};

export const drawerMotion: Variants = {
  hidden: { x: "100%" },
  visible: { x: 0, transition: drawerSpring },
  exit: { x: "100%", transition: { duration: 0.18 } },
};

export const stickyCartMotion: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: microSpring },
  exit: { opacity: 0, y: 18, transition: { duration: 0.16 } },
};

export const popMotion: Variants = {
  initial: { scale: 0.92 },
  animate: { scale: 1, transition: microSpring },
};
