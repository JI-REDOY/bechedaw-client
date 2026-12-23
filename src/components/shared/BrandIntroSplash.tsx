'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const INTRO_STORAGE_KEY = 'bechedaw-intro-seen';
const HOLD_MS = 1850;
const FLY_MS = 820;
const REVEAL_MS = 450;

type Phase = 'idle' | 'hold' | 'fly' | 'reveal' | 'done';

/**
 * First-visit minimal icon-to-navbar intro splash:
 * 1) hold   — Shows B squircle icon + wordmark centered on solid clean backdrop
 * 2) fly    — Backdrop stays 100% solid while ONLY the B icon flies into the Navbar icon slot
 * 3) reveal — Once the icon docks in the Navbar, the solid backdrop fades out to reveal the webpage
 */
export function BrandIntroSplash() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [targetSize, setTargetSize] = useState({ w: 35, h: 35 });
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

    const getVisibleIcon = () =>
      Array.from(slot.querySelectorAll<HTMLElement>('[data-brand-logo-icon="true"]')).find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 12 && rect.height > 12;
      });

    const initialIcon = getVisibleIcon();
    if (initialIcon) {
      const r = initialIcon.getBoundingClientRect();
      setTargetSize({ w: r.width, h: r.height });
    } else {
      const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
      setTargetSize({ w: isDesktop ? 35 : 25, h: isDesktop ? 35 : 25 });
    }

    document.documentElement.classList.add('brand-intro-active');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    setPhase('hold');

    const finish = () => {
      document.documentElement.classList.remove('brand-intro-active', 'brand-intro-fly');
      document.body.style.overflow = prevOverflow;
      try {
        window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setPhase('done');
    };

    const measureAndFly = () => {
      const targetIcon = getVisibleIcon();
      if (!targetIcon) {
        finish();
        return;
      }

      const targetRect = targetIcon.getBoundingClientRect();
      const sourceCx = window.innerWidth / 2;
      const sourceCy = window.innerHeight / 2;
      const targetCx = targetRect.left + targetRect.width / 2;
      const targetCy = targetRect.top + targetRect.height / 2;

      setTargetSize({ w: targetRect.width, h: targetRect.height });
      setFlight({
        dx: targetCx - sourceCx,
        dy: targetCy - sourceCy,
      });

      setShowMeta(false);
      setPhase('fly');
    };

    const startReveal = () => {
      // Icon has landed — now reveal the real Navbar + fade out the solid curtain
      document.documentElement.classList.remove('brand-intro-active', 'brand-intro-fly');
      setPhase('reveal');
    };

    const tFly = window.setTimeout(measureAndFly, HOLD_MS);
    const tReveal = window.setTimeout(startReveal, HOLD_MS + FLY_MS);
    const tDone = window.setTimeout(finish, HOLD_MS + FLY_MS + REVEAL_MS + 40);
    // Hard safety guard so overlay can never remain stuck
    const tSafety = window.setTimeout(finish, 4800);

    return () => {
      window.clearTimeout(tFly);
      window.clearTimeout(tReveal);
      window.clearTimeout(tDone);
      window.clearTimeout(tSafety);
      document.documentElement.classList.remove('brand-intro-active', 'brand-intro-fly');
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (phase === 'idle' || phase === 'done') return null;

  const isFlyingOrLater = phase === 'fly' || phase === 'reveal';
  const isRevealing = phase === 'reveal';
  const holdScale = targetSize.w >= 32 ? 3.2 : 3.0;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999]">
      {/* Solid clean backdrop stays 100% opaque until the B icon has docked in the Navbar */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isRevealing ? 0 : 1 }}
        transition={{ duration: REVEAL_MS / 1000, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-[#F7FBF9] dark:bg-[#08120F]"
      />

      {/* ONLY the logo icon flies into the exact Navbar icon slot */}
      <div className="fixed inset-0 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: holdScale * 0.82, x: 0, y: 0 }}
          animate={
            isFlyingOrLater
              ? {
                  opacity: isRevealing ? 0 : 1,
                  scale: 1,
                  x: flight.dx,
                  y: flight.dy,
                }
              : { opacity: 1, scale: holdScale, x: 0, y: 0 }
          }
          transition={
            isRevealing
              ? { duration: 0.14, ease: 'easeOut' }
              : isFlyingOrLater
                ? { duration: FLY_MS / 1000, ease: [0.76, 0, 0.24, 1] }
                : { duration: 0.52, ease: [0.22, 1, 0.36, 1] }
          }
          style={{
            width: `${targetSize.w}px`,
            height: `${targetSize.h}px`,
            transformOrigin: 'center center',
          }}
          className="relative flex items-center justify-center will-change-transform"
        >
          {/* Ambient soft emerald glow during hold */}
          <motion.span
            initial={{ opacity: 0.4, scale: 0.9 }}
            animate={
              showMeta
                ? { opacity: [0.3, 0.65, 0.3], scale: [0.95, 1.15, 0.95] }
                : { opacity: 0, scale: 0.6 }
            }
            transition={
              showMeta
                ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.25 }
            }
            className="pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(42,173,128,0.22)_0%,rgba(242,177,66,0.08)_50%,transparent_75%)]"
          />

          <img
            src="/images/logo-mark.png"
            alt=""
            draggable={false}
            className="relative z-10 h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(13,75,63,0.16)]"
          />
        </motion.div>

        {/* Wordmark + tagline sits neatly BELOW the icon and fades away before the icon flies */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: showMeta ? 1 : 0, y: showMeta ? 0 : -6 }}
          transition={{ duration: showMeta ? 0.45 : 0.22, delay: showMeta ? 0.14 : 0 }}
          style={{
            marginTop: `${Math.round((targetSize.h * holdScale) / 2) + 42}px`,
          }}
          className="pointer-events-none fixed left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 whitespace-nowrap"
        >
          <span className="font-display inline-flex items-baseline text-[26px] font-extrabold leading-none tracking-[-0.035em] text-[#102521] dark:text-white sm:text-[30px]">
            Bechedaw
            <span className="text-[#F5A321]">.</span>
            <span className="text-[17px] font-bold text-[#219C73] dark:text-[#32C2A2] sm:text-[19px]">
              com
            </span>
          </span>
          <span className="text-[9.5px] font-extrabold uppercase tracking-[0.22em] text-[#0D4B3F]/65 dark:text-[#46D2B2]/75 sm:text-[10px]">
            Verified Marketplace
          </span>
        </motion.div>
      </div>
    </div>
  );
}
