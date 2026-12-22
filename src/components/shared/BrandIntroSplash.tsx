'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

const INTRO_STORAGE_KEY = 'bechedaw-intro-seen';
const HOLD_MS = 1850;
const FLY_MS = 820;

type Phase = 'idle' | 'hold' | 'fly' | 'done';

/**
 * First-visit minimal logo-to-navbar intro splash:
 * Displays ONLY the Bechedaw.com logo (with subtle tagline underneath) centered
 * on a clean frosted surface, holds gracefully, then flies the exact-size BrandLogo
 * seamlessly into the live Navbar slot.
 */
export function BrandIntroSplash() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [isDesktop, setIsDesktop] = useState(true);
  const [flight, setFlight] = useState({ dx: 0, dy: 0 });
  const [showMeta, setShowMeta] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const path = window.location.pathname || '/';
    if (/^\/(dashboard|login|register)/.test(path)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
      if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === '1') return;
    } catch {
      // sessionStorage unavailable — play once per full reload
    }

    const slot = document.querySelector<HTMLElement>('[data-navbar-brand-slot="true"]');
    if (!slot) return;

    const desktopNow = window.matchMedia('(min-width: 1024px)').matches;
    setIsDesktop(desktopNow);

    document.documentElement.classList.add('brand-intro-active');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    setPhase('hold');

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

    const measureAndFly = () => {
      const candidates = Array.from(slot.querySelectorAll<HTMLElement>('a, span')).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 40 && rect.height > 12;
      });
      const targetEl = candidates[0] || slot;
      const targetRect = targetEl.getBoundingClientRect();

      if (targetRect.width < 10 || targetRect.height < 10) {
        finish();
        return;
      }

      const sourceCx = window.innerWidth / 2;
      const sourceCy = window.innerHeight / 2;
      const targetCx = targetRect.left + targetRect.width / 2;
      const targetCy = targetRect.top + targetRect.height / 2;

      setFlight({
        dx: targetCx - sourceCx,
        dy: targetCy - sourceCy,
      });
      setShowMeta(false);
      setPhase('fly');
    };

    const tFly = window.setTimeout(measureAndFly, HOLD_MS);
    const tDone = window.setTimeout(finish, HOLD_MS + FLY_MS + 110);
    // Hard safety guard so overlay can never remain stuck
    const tSafety = window.setTimeout(finish, 4200);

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
  const holdScale = isDesktop ? 2.2 : 1.75;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999]">
      {/* Clean minimal backdrop (no rings or extra clutter) */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isFlying ? 0 : 1 }}
        transition={{ duration: FLY_MS / 1000, ease: [0.4, 0, 0.2, 1] }}
        className="absolute inset-0 bg-[#F7FBF9] dark:bg-[#08120F]"
      />

      {/* Centered exact-size BrandLogo that breathes softly, then glides into the Navbar slot */}
      <div className="fixed inset-0 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: holdScale * 0.86, x: 0, y: 0 }}
          animate={
            isFlying
              ? { opacity: 1, scale: 1, x: flight.dx, y: flight.dy }
              : { opacity: 1, scale: holdScale, x: 0, y: 0 }
          }
          transition={
            isFlying
              ? { duration: FLY_MS / 1000, ease: [0.76, 0, 0.24, 1] }
              : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
          }
          style={{ transformOrigin: 'center center' }}
          className="relative flex flex-col items-center justify-center will-change-transform"
        >
          {/* Gentle ambient emerald glow during hold */}
          <motion.span
            initial={{ opacity: 0.45, scale: 0.9 }}
            animate={
              showMeta
                ? { opacity: [0.35, 0.65, 0.35], scale: [0.95, 1.08, 0.95] }
                : { opacity: 0, scale: 0.7 }
            }
            transition={
              showMeta
                ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.3 }
            }
            className="pointer-events-none absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(42,173,128,0.18)_0%,rgba(242,177,66,0.06)_48%,transparent_72%)]"
          />

          <BrandLogo
            size={isDesktop ? 'md' : 'sm'}
            href=""
            className="relative z-10"
          />

          {/* Clean minimal text right below the logo during hold */}
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: showMeta ? 1 : 0, y: showMeta ? 0 : -4 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute top-full mt-2 whitespace-nowrap text-[6px] font-extrabold uppercase tracking-[0.24em] text-[#0D4B3F]/70 dark:text-[#46D2B2]/80"
          >
            Verified Marketplace · Bangladesh
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
