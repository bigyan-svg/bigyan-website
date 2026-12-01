"use client";

import { useEffect, useState } from "react";
import {
  HOMEPAGE_AVAILABILITY_TEXT,
  HOMEPAGE_PRIMARY_TEXT,
  HOMEPAGE_SUBTITLE_TEXT,
  HOMEPAGE_TYPEWRITER_TIMING,
} from "@/lib/homepage-typewriter";

export default function HomepageHeroTypewriter() {
  const [primaryText, setPrimaryText] = useState("");
  const [subtitleText, setSubtitleText] = useState("");
  const [showAvailability, setShowAvailability] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const shouldReduceMotion = mediaQuery.matches;
    queueMicrotask(() => setReduceMotion(shouldReduceMotion));

    if (shouldReduceMotion) {
      queueMicrotask(() => {
        setPrimaryText(HOMEPAGE_PRIMARY_TEXT);
        setSubtitleText(HOMEPAGE_SUBTITLE_TEXT);
        setShowAvailability(true);
      });
      return;
    }

    const timers: number[] = [];
    const primaryStart = window.setTimeout(() => {
      for (let index = 1; index <= HOMEPAGE_PRIMARY_TEXT.length; index += 1) {
        const timer = window.setTimeout(() => {
          setPrimaryText(HOMEPAGE_PRIMARY_TEXT.slice(0, index));
        }, (index - 1) * HOMEPAGE_TYPEWRITER_TIMING.primaryCharacterMs);
        timers.push(timer);
      }
    }, HOMEPAGE_TYPEWRITER_TIMING.primaryDelayMs);
    timers.push(primaryStart);

    const subtitleStart = window.setTimeout(() => {
      for (let index = 1; index <= HOMEPAGE_SUBTITLE_TEXT.length; index += 1) {
        const timer = window.setTimeout(() => {
          setSubtitleText(HOMEPAGE_SUBTITLE_TEXT.slice(0, index));
        }, (index - 1) * HOMEPAGE_TYPEWRITER_TIMING.subtitleCharacterMs);
        timers.push(timer);
      }
    }, HOMEPAGE_TYPEWRITER_TIMING.primaryDelayMs
      + HOMEPAGE_PRIMARY_TEXT.length * HOMEPAGE_TYPEWRITER_TIMING.primaryCharacterMs
      + HOMEPAGE_TYPEWRITER_TIMING.subtitleDelayMs);
    timers.push(subtitleStart);

    const availabilityStart = window.setTimeout(() => {
      setShowAvailability(true);
    }, HOMEPAGE_TYPEWRITER_TIMING.primaryDelayMs
      + HOMEPAGE_PRIMARY_TEXT.length * HOMEPAGE_TYPEWRITER_TIMING.primaryCharacterMs
      + HOMEPAGE_TYPEWRITER_TIMING.subtitleDelayMs
      + HOMEPAGE_SUBTITLE_TEXT.length * HOMEPAGE_TYPEWRITER_TIMING.subtitleCharacterMs
      + HOMEPAGE_TYPEWRITER_TIMING.availabilityDelayMs);
    timers.push(availabilityStart);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      timers.forEach((timer) => window.clearTimeout(timer));
      setPrimaryText(HOMEPAGE_PRIMARY_TEXT);
      setSubtitleText(HOMEPAGE_SUBTITLE_TEXT);
      setShowAvailability(true);
    };
    mediaQuery.addEventListener("change", handleMotionChange);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      mediaQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <h1
      id="hero-heading"
      className="homepage-typewriter mt-6 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
    >
      <span className="sr-only">
        {HOMEPAGE_PRIMARY_TEXT} — {HOMEPAGE_SUBTITLE_TEXT} — {HOMEPAGE_AVAILABILITY_TEXT}
      </span>
      <span aria-hidden="true" className="block min-h-[1.08em] text-cyan-400">
        {primaryText}
        {!reduceMotion && !primaryText && <span className="homepage-typewriter-cursor" />}
        {!reduceMotion && primaryText && primaryText !== HOMEPAGE_PRIMARY_TEXT && (
          <span className="homepage-typewriter-cursor" />
        )}
      </span>
      <span aria-hidden="true" className="mt-2 block min-h-[1.08em]">
        {subtitleText}
        {!reduceMotion && primaryText === HOMEPAGE_PRIMARY_TEXT && subtitleText !== HOMEPAGE_SUBTITLE_TEXT && (
          <span className="homepage-typewriter-cursor" />
        )}
      </span>
      <span
        aria-hidden="true"
        className={`homepage-availability text-gradient-premium mt-1 block min-h-[1.08em] text-2xl sm:text-3xl lg:text-[2.25rem] ${
          showAvailability ? "is-visible" : ""
        }`}
      >
        {showAvailability ? HOMEPAGE_AVAILABILITY_TEXT : ""}
      </span>
    </h1>
  );
}
