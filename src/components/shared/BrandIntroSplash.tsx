'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

const INTRO_STORAGE_KEY = 'bechedaw-intro-seen';
const HOLD_MS = 620;
const FLY_MS = 720;

type Phase = 'idle' | 'hold' | 'fly' | 'done';

/**
 * First-visit branded intro splash:
 * Shows Bechedaw.com centered over subtle concentric emerald orbital rings,
 * then flies the exact-size BrandLogo seamlessly into the live Navbar slot.
 * Runs once per browser tab session and respects prefers-reduced-motion.
 */
export function BrandIntroSplash() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [isDesktop, setIsDesktop] = useState(true);
  const [flight, setFlight] = useState({ dx: 0, dy: 0 });
  const [showRing, setShowRing] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Never block dashboards or auth routes, skip if already shown in this session,
    // and respect reduced motion preference.
    const path = window.location.pathname || '/';
    if (/^\/(dashboard|login|register)/.test(path)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
      if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === '1') return;
    } catch {
      // sessionStorage unavailable — still play gracefully once per full reload
    }

    const slot = document.querySelector<HTMLElement>('[data-navbar-brand-slot="true"]');
    if (!slot) return;

    const desktopNow = window.matchMedia('(min-width: 1024px)').matches;
    setIsDesktop(desktopNow);

    // Hide the real Navbar logo until the flying logo docks into place
    document.documentElement.classList.add('brand-intro-active');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    setPhase('hold');

    const measureAndFly = () => {
      // Pick the currently visible responsive BrandLogo child inside the Navbar slot
      const candidates = Array.from(slot.querySelectorAll<HTMLElement>('a, span')).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 40 && rect.height > 12;
      });
      const targetEl = candidates[0] || slot;
      const targetRect = targetEl.getBoundingClientRect();

      if (targetRect.width < 10 || targetRect.height < 10) {
        // Fallback if Navbar isn't visible
        finish();
        return;
      }

      // Source flying wrapper is centered at (vw/2, vh/2) with transform-origin center
      const sourceCx = window.innerWidth / 2;
      const sourceCy = window.innerHeight / 2;
      const targetCx = targetRect.left + targetRect.width / 2;
      const targetCy = targetRect.top + targetRect.height / 2;

      setFlight({
        dx: targetCx - sourceCx,
        dy: targetCy - sourceCy,
      });
      setShowRing(false);
      setPhase('fly');
    };

    const finish = () => {
      document.documentElement.classList.remove('brand-intro-active');
      document.body.style.overflow = prevOverflow;
      try {
        window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setPhase('done');
    };

    const tFly = window.setTimeout(measureAndFly, HOLD_MS);
    const tDone = window.setTimeout(finish, HOLD_MS + FLY_MS + 110);
    // Hard safety guard so the overlay can never remain stuck on screen
    const tSafety = window.setTimeout(finish, 2400);

    return () => {
      window.clearTimeout(tFly);
      window.clearTimeout(tDone);
      window.clearTimeout(tSafety);
      document.documentElement.classList.remove('brand-intro-active');
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (phase === 'idle' || phase === 'done') return null;

  const isFlying = phase === 'fly';
  const holdScale = isDesktop ? 2.05 : 1.65;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999]"
    >
      {/* Frosted emerald-tinted intro backdrop (fades away as logo flies to Navbar) */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isFlying ? 0 : 1 }}
        transition={{ duration: FLY_MS / 1000, ease: [0.4, 0, 0.2, 1] }}
        className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#F4FAF7] via-[#FFFFFF] to-[#E9F5EF] dark:from-[#07110E] dark:via-[#0B1714] dark:to-[#0E241E]"
      >
        {/* Subtle concentric orbital rings echoing the Hero globe */}
        <motion.svg
          initial={{ scale: 0.9, opacity: 0.55 }}
          animate={{ scale: isFlying ? 1.25 : 1.05, opacity: isFlying ? 0 : 0.75 }}
          transition={{ duration: isFlying ? FLY_MS / 1000 : HOLD_MS / 1000, ease: 'easeOut' }}
          viewBox="0 0 600 600"
          fill="none"
          className="h-[min(86vw,560px)] w-[min(86vw,560px)]"
        >
          <circle
            cx="300"
            cy="300"
            r="145"
            stroke="#0D4B3F"
            strokeOpacity="0.16"
            strokeWidth="1.2"
            strokeDasharray="6 8"
          />
          <circle
            cx="300"
            cy="300"
            r="210"
            stroke="#136656"
            strokeOpacity="0.12"
            strokeWidth="1"
          />
          <circle
            cx="300"
            cy="300"
            r="275"
            stroke="#F2B142"
            strokeOpacity="0.22"
            strokeWidth="1"
            strokeDasharray="4 10"
          />
        </motion.svg>
      </motion.div>

      {/* Centered exact-size BrandLogo that smoothly flies & locks into the Navbar slot */}
      <div className="fixed inset-0 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: holdScale * 0.88, x: 0, y: 0 }}
          animate={
            isFlying
              ? { opacity: 1, scale: 1, x: flight.dx, y: flight.dy }
              : { opacity: 1, scale: holdScale, x: 0, y: 0 }
          }
          transition={
            isFlying
              ? { duration: FLY_MS / 1000, ease: [0.76, 0, 0.24, 1] }
              : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
          }
          style={{ transformOrigin: 'center center' }}
          className="relative flex flex-col items-center justify-center will-change-transform"
        >
          {/* Ambient emerald-gold halo behind logo while centered */}
          <motion.span
            initial={{ opacity: 0.65, scale: 0.85 }}
            animate={{ opacity: showRing ? 0.55 : 0, scale: showRing ? 1.15 : 0.7 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(42,173,128,0.20)_0%,rgba(242,177,66,0.08)_45%,transparent_72%)]"
          />

          <BrandLogo
            size={isDesktop ? 'md' : 'sm'}
            href=""
            className="relative z-10"
          />

          {/* Compact tagline under logo only during center hold */}
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: showRing ? 1 : 0, y: showRing ? 0 : -4 }}
            transition={{ duration: 0.26 }}
            className="pointer-events-none absolute top-full mt-2 whitespace-nowrap text-[6.5px] font-extrabold uppercase tracking-[0.22em] text-[#0D4B3F]/70 dark:text-[#46D2B2]/80"
          >
            Verified Marketplace
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
