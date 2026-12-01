"use client";

import {
  Children,
  isValidElement,
  useCallback,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionStyle,
} from "motion/react";

export type ScrollRevealDirection =
  | "up"
  | "down"
  | "left"
  | "right"
  | "fade"
  | "scale";

interface ScrollRevealProps {
  children: ReactNode;
  direction?: ScrollRevealDirection;
  /** Sets scroll distance; reveals never run on a timer independent of scrolling. */
  duration?: number;
  delay?: number;
  distance?: number;
  threshold?: number;
  /** Retained for compatibility; scroll reveals always follow current position. */
  once?: boolean;
  stagger?: number;
  className?: string;
  id?: string;
  "aria-labelledby"?: string;
  as?: "div" | "article" | "li" | "aside" | "section" | "header";
}

interface RevealMotionOptions {
  direction: ScrollRevealDirection;
  distance: number;
  duration: number;
  delay: number;
  threshold: number;
  staggerOffset?: number;
}

type RevealOffsets = ["start 95%", `start ${number}%`];
const STATIC_REVEAL_STYLE: MotionStyle = {
  opacity: 1,
  transform: "none",
};
let reducedMotionQuery: MediaQueryList | null = null;
const reducedMotionSubscribers = new Set<() => void>();

function getReducedMotionQuery() {
  if (!reducedMotionQuery) {
    reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  }
  return reducedMotionQuery;
}

function notifyReducedMotionSubscribers() {
  reducedMotionSubscribers.forEach((subscriber) => subscriber());
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getRevealOffsets(duration: number): RevealOffsets {
  const range = clamp(duration / 24, 20, 30);
  return ["start 95%", `start ${95 - range}%`];
}

function subscribeToReducedMotion(callback: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};

  const mediaQuery = getReducedMotionQuery();
  reducedMotionSubscribers.add(callback);

  if (reducedMotionSubscribers.size === 1) {
    mediaQuery.addEventListener("change", notifyReducedMotionSubscribers);
  }

  return () => {
    reducedMotionSubscribers.delete(callback);

    if (reducedMotionSubscribers.size === 0) {
      mediaQuery.removeEventListener("change", notifyReducedMotionSubscribers);
    }
  };
}

function getReducedMotionSnapshot() {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
    ? getReducedMotionQuery().matches
    : false;
}

function useRevealStyle(
  target: RefObject<HTMLElement | null>,
  {
    direction,
    distance,
    duration,
    delay,
    threshold,
    staggerOffset = 0,
  }: RevealMotionOptions
) {
  const { scrollYProgress } = useScroll({
    target,
    offset: getRevealOffsets(duration),
  });
  const startProgress = clamp(
    clamp(threshold, 0, 1) * 0.25 +
      (Math.max(0, delay) + Math.max(0, staggerOffset)) / 2000,
    0,
    0.35
  );
  const progress = useTransform(scrollYProgress, [startProgress, 1], [0, 1]);

  return {
    opacity: useTransform(progress, [0, 1], [0, 1]),
    x: useTransform(
      progress,
      [0, 1],
      [direction === "left" ? distance : direction === "right" ? -distance : 0, 0]
    ),
    y: useTransform(
      progress,
      [0, 1],
      [direction === "up" ? distance : direction === "down" ? -distance : 0, 0]
    ),
    scale: useTransform(
      progress,
      [0, 1],
      [direction === "scale" ? 0.98 : 1, 1]
    ),
  };
}

function useMotionReady() {
  const prefersReducedMotion = useReducedMotion();
  const devicePrefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => true
  );

  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") {
    return prefersReducedMotion === false;
  }
  return !devicePrefersReducedMotion;
}

function StaggeredRevealItem({
  children,
  direction,
  distance,
  duration,
  delay,
  threshold,
  staggerOffset,
  motionReady,
}: RevealMotionOptions & {
  children: ReactNode;
  motionReady: boolean;
}) {
  const target = useRef<HTMLDivElement | null>(null);
  const revealStyle = useRevealStyle(target, {
    direction,
    distance,
    duration,
    delay,
    threshold,
    staggerOffset,
  });

  return (
    <motion.div
      ref={target}
      className="scroll-reveal scroll-reveal-stagger-item"
      style={motionReady ? revealStyle : STATIC_REVEAL_STYLE}
    >
      {children}
    </motion.div>
  );
}

export default function ScrollReveal({
  children,
  direction = "up",
  duration = 600,
  delay = 0,
  distance = 24,
  threshold = 0.12,
  stagger,
  className = "",
  id,
  "aria-labelledby": ariaLabelledBy,
  as: Tag = "div",
}: ScrollRevealProps) {
  const target = useRef<HTMLElement | null>(null);
  const motionReady = useMotionReady();
  const setTarget = useCallback((element: HTMLElement | null) => {
    target.current = element;
  }, []);
  const revealStyle = useRevealStyle(target, {
    direction,
    distance,
    duration,
    delay,
    threshold,
  });
  const MotionTag =
    Tag === "article"
      ? motion.article
      : Tag === "li"
        ? motion.li
        : Tag === "aside"
          ? motion.aside
          : Tag === "section"
            ? motion.section
            : Tag === "header"
              ? motion.header
            : motion.div;
  const staggeredChildren =
    typeof stagger === "number"
      ? Children.map(children, (child, index) => {
          if (!isValidElement(child)) return child;
          return (
            <StaggeredRevealItem
              key={child.key ?? index}
              direction={direction}
              distance={distance}
              duration={duration}
              delay={delay}
              threshold={threshold}
              staggerOffset={index * stagger}
              motionReady={motionReady}
            >
              {child}
            </StaggeredRevealItem>
          );
        })
      : children;

  return (
    <MotionTag
      ref={setTarget}
      className={`scroll-reveal${typeof stagger === "number" ? " scroll-reveal-stagger" : ""}${className ? ` ${className}` : ""}`}
      id={id}
      aria-labelledby={ariaLabelledBy}
      style={
        typeof stagger === "number"
          ? undefined
          : motionReady
            ? (revealStyle as MotionStyle)
            : STATIC_REVEAL_STYLE
      }
    >
      {staggeredChildren}
    </MotionTag>
  );
}
