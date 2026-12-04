import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import Lenis from 'lenis';
import { MEDIA, OFFER_PANELS, USER_PORTRAITS } from './constants/media';
import {
  decodeElement,
  easeInOutQuart,
  prefersReducedMotion,
  splitScrambleElement,
  triggerHoverScramble,
} from './utils/scramble';
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ChatBubbleIcon,
  PixelFaceIcon,
  VideoPlayIcon,
  XLogoIcon,
} from './components/Icons';
import { ThreePCScene } from './components/ThreePCScene';
import { CreditsSection } from './components/CreditsSection';

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);

type HeroState = 'loading' | 'idle' | 'diving' | 'stage' | 'returning';

const BOOT_LINES = [
  '> booting creative tools...',
  '> loading community...',
  '> ready.',
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(v: number): number {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
}

export default function App() {
  // Personal CRT Portrait Design Showcase state
  const [activePortraitIdx, setActivePortraitIdx] = useState(0);
  const [phosphorTint, setPhosphorTint] = useState(true);
  const [portraitGlitching, setPortraitGlitching] = useState(false);

  // Navigation menu state
  const [menuOpen, setMenuOpen] = useState(false);

  // CRT Boot typing state
  const [bootTextLines, setBootTextLines] = useState<string[]>(['']);
  const [bootActive, setBootActive] = useState(false);

  // Refs for DOM elements
  const loaderRef = useRef<HTMLDivElement>(null);
  const loaderBoxRef = useRef<HTMLDivElement>(null);
  const loaderPctRef = useRef<HTMLSpanElement>(null);
  const loaderStatusRef = useRef<HTMLDivElement>(null);
  const loaderBarRef = useRef<HTMLDivElement>(null);

  const heroHeaderRef = useRef<HTMLElement>(null);
  const loopWrapRef = useRef<HTMLDivElement>(null);
  const loopVideoRef = useRef<HTMLVideoElement>(null);
  const diveWrapperRef = useRef<HTMLDivElement>(null);
  const diveVideoRef = useRef<HTMLVideoElement>(null);
  const returnVideoRef = useRef<HTMLVideoElement>(null);
  const diveShadeRef = useRef<HTMLDivElement>(null);
  const crtBootRef = useRef<HTMLDivElement>(null);
  const clickLayerRef = useRef<HTMLButtonElement>(null);
  const heroLine1Ref = useRef<HTMLSpanElement>(null);
  const heroLine2Ref = useRef<HTMLSpanElement>(null);
  const heroCornerRef = useRef<HTMLDivElement>(null);
  const heroSkipRef = useRef<HTMLButtonElement>(null);
  const heroHairlineRef = useRef<HTMLDivElement>(null);

  const aboutLayerRef = useRef<HTMLDivElement>(null);
  const aboutStatementRef = useRef<HTMLParagraphElement>(null);
  const portraitCardRef = useRef<HTMLDivElement>(null);
  const scene3dRef = useRef<HTMLDivElement>(null);
  const howWrapperRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const mobileTrackShellRef = useRef<HTMLDivElement>(null);
  const mobileTrackRailRef = useRef<HTMLDivElement>(null);

  const cursorBubbleRef = useRef<HTMLDivElement>(null);
  const cursorBubbleTextRef = useRef<HTMLSpanElement>(null);
  const menuDropdownRef = useRef<HTMLDivElement>(null);

  // Mutable runtime state refs
  const lenisRef = useRef<Lenis | null>(null);
  const heroStateRef = useRef<HeroState>('loading');
  const stageUnlockedAtRef = useRef<number>(0);
  const bootGenRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const isDraggingCarouselRef = useRef<boolean>(false);
  const diveRevealedRef = useRef<boolean>(false);

  const addTimer = useCallback((fn: () => void, ms: number): number => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Switch portrait with authentic CRT horizontal glitch flash
  const selectPortrait = useCallback((idx: number) => {
    setActivePortraitIdx(idx);
    setPortraitGlitching(true);
    window.setTimeout(() => setPortraitGlitching(false), 180);
  }, []);

  const cyclePortrait = useCallback(() => {
    setActivePortraitIdx((prev) => (prev + 1) % USER_PORTRAITS.length);
    setPortraitGlitching(true);
    window.setTimeout(() => setPortraitGlitching(false), 180);
  }, []);

  // Start CRT boot typing loop with generation token so old loops stop cleanly
  const startBootTyping = useCallback(() => {
    const gen = ++bootGenRef.current;
    setBootActive(true);
    if (prefersReducedMotion()) {
      setBootTextLines([...BOOT_LINES]);
      return;
    }

    setBootTextLines(['']);
    let lineIdx = 0;
    let charIdx = 0;

    const step = () => {
      if (bootGenRef.current !== gen) return;
      const line = BOOT_LINES[lineIdx];
      charIdx += 1;
      setBootTextLines((prev) => {
        const next = [...prev];
        next[lineIdx] = line.slice(0, charIdx);
        return next;
      });

      if (charIdx < line.length) {
        window.setTimeout(step, 34);
      } else if (lineIdx < BOOT_LINES.length - 1) {
        lineIdx += 1;
        charIdx = 0;
        setBootTextLines((prev) => [...prev, '']);
        window.setTimeout(step, 260);
      }
    };

    window.setTimeout(step, 34);
  }, []);

  // Position CRT boot text directly onto the 1920x1080 video's CRT rectangle
  const positionCrtBoot = useCallback(() => {
    const el = crtBootRef.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.max(vw / 1920, vh / 1080);
    const ox = (vw - 1920 * s) / 2;
    const oy = (vh - 1080 * s) / 2;
    el.style.left = `${ox + (790 + 30) * s}px`;
    el.style.top = `${oy + (368 + 40) * s}px`;
    el.style.fontSize = `${Math.max(7, 19 * s)}px`;
  }, []);

  // Reveal about statement & portrait design and fade out hero overlay
  const finishDiveReveal = useCallback(
    (fastForward: boolean) => {
      if (diveRevealedRef.current) return;
      diveRevealedRef.current = true;

      const aboutStmt = aboutStatementRef.current;
      const portraitCard = portraitCardRef.current;
      const heroEl = heroHeaderRef.current;

      if (aboutStmt) {
        if (fastForward || prefersReducedMotion()) {
          decodeElement(aboutStmt, { immediate: true });
        } else {
          decodeElement(aboutStmt, {
            duration: 0.15,
            stagger: 0.015,
            revealDelay: 0.15,
          });
        }
      }

      if (portraitCard) {
        gsap.killTweensOf(portraitCard);
        gsap.fromTo(
          portraitCard,
          { autoAlpha: 0, scale: 0.96 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: fastForward ? 0.5 : 0.85,
            ease: 'power2.out',
          },
        );
      }

      if (heroEl) {
        gsap.killTweensOf(heroEl);
        gsap.to(heroEl, {
          opacity: 0,
          duration: fastForward ? 0.8 : 2.0,
          delay: fastForward ? 0 : 0.5,
          ease: fastForward ? 'power2.inOut' : 'none',
          onComplete: () => {
            heroEl.style.display = 'none';
            diveVideoRef.current?.pause();
            heroStateRef.current = 'stage';
          },
        });
      }

      const startDelay = fastForward ? 250 : 1500;
      addTimer(() => {
        lenisRef.current?.start();
        heroStateRef.current = 'stage';
        stageUnlockedAtRef.current = performance.now();
        ScrollTrigger.refresh();
      }, startDelay);
    },
    [addTimer],
  );

  // Enter / Dive into CRT screen
  const startDive = useCallback(() => {
    if (heroStateRef.current !== 'idle') return;
    heroStateRef.current = 'diving';
    diveRevealedRef.current = false;
    clearScheduledTimers();

    const clickLayer = clickLayerRef.current;
    const cursorBubble = cursorBubbleRef.current;
    const aboutStmt = aboutStatementRef.current;
    const portraitCard = portraitCardRef.current;
    const heroEl = heroHeaderRef.current;
    const diveWrap = diveWrapperRef.current;
    const diveVid = diveVideoRef.current;
    const retVid = returnVideoRef.current;
    const shade = diveShadeRef.current;
    const loopWrap = loopWrapRef.current;
    const loopVid = loopVideoRef.current;

    if (clickLayer) clickLayer.style.display = 'none';
    if (cursorBubble) {
      cursorBubble.classList.remove('is-visible');
      gsap.to(cursorBubble, {
        scale: 0.8,
        opacity: 0,
        duration: 0.5,
        ease: 'power4.inOut',
      });
    }

    if (aboutStmt) {
      const chars = splitScrambleElement(aboutStmt);
      gsap.set(chars, { opacity: 0 });
    }
    if (portraitCard) {
      gsap.set(portraitCard, { autoAlpha: 0 });
    }

    // Reduced motion: skip dive video
    if (prefersReducedMotion()) {
      if (aboutStmt) decodeElement(aboutStmt, { immediate: true });
      if (portraitCard) gsap.set(portraitCard, { autoAlpha: 1, scale: 1 });
      if (heroEl) {
        gsap.to(heroEl, {
          opacity: 0,
          duration: 0.6,
          onComplete: () => {
            heroEl.style.display = 'none';
            loopVid?.pause();
            lenisRef.current?.start();
            heroStateRef.current = 'stage';
            stageUnlockedAtRef.current = performance.now();
            ScrollTrigger.refresh();
          },
        });
      }
      return;
    }

    if (retVid) {
      retVid.pause();
      retVid.style.display = 'none';
    }
    if (diveVid) {
      diveVid.style.display = 'block';
      diveVid.currentTime = 0;
      diveVid.play().catch(() => {});
    }
    if (shade) gsap.set(shade, { opacity: 1 });

    if (diveWrap) {
      gsap.killTweensOf(diveWrap);
      gsap.fromTo(
        diveWrap,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.45,
          ease: 'sine.inOut',
          onComplete: () => {
            addTimer(() => {
              if (heroStateRef.current !== 'diving') return;
              if (loopWrap) loopWrap.style.visibility = 'hidden';
              loopVid?.pause();
            }, 600);
          },
        },
      );
    }

    if (shade) {
      gsap.to(shade, {
        opacity: 0,
        duration: 1.8,
        delay: 0.35,
        ease: 'sine.inOut',
      });
    }

    if (crtBootRef.current) {
      gsap.to(crtBootRef.current, { opacity: 0, duration: 0.35 });
    }

    if (heroLine1Ref.current) {
      gsap.to(heroLine1Ref.current, {
        xPercent: -100,
        duration: 1.5,
        ease: 'power4.in',
      });
    }
    if (heroLine2Ref.current) {
      gsap.to(heroLine2Ref.current, {
        xPercent: 100,
        duration: 1.5,
        ease: 'power4.in',
      });
    }

    const fadeEls = [
      heroCornerRef.current,
      heroHairlineRef.current,
      heroSkipRef.current,
    ].filter(Boolean);
    gsap.to(fadeEls, {
      autoAlpha: 0,
      duration: 1.5,
      ease: 'power4.in',
    });

    const dur =
      diveVid && Number.isFinite(diveVid.duration) && diveVid.duration > 2
        ? diveVid.duration
        : 6.16;
    const revealAtMs = Math.max(1200, (dur - 1.0) * 1000);
    addTimer(() => finishDiveReveal(false), revealAtMs);
  }, [addTimer, clearScheduledTimers, finishDiveReveal]);

  // Skip Intro directly to CRT stage
  const skipIntro = useCallback(() => {
    if (heroStateRef.current !== 'idle' && heroStateRef.current !== 'diving') return;
    heroStateRef.current = 'stage';
    diveRevealedRef.current = true;
    clearScheduledTimers();

    lenisRef.current?.start();
    stageUnlockedAtRef.current = performance.now();

    const heroEl = heroHeaderRef.current;
    const clickLayer = clickLayerRef.current;
    const aboutStmt = aboutStatementRef.current;
    const portraitCard = portraitCardRef.current;

    if (clickLayer) clickLayer.style.display = 'none';
    diveVideoRef.current?.pause();

    const targets = [
      loopWrapRef.current,
      diveWrapperRef.current,
      crtBootRef.current,
      heroLine1Ref.current,
      heroLine2Ref.current,
      heroCornerRef.current,
      heroSkipRef.current,
      heroHairlineRef.current,
      cursorBubbleRef.current,
    ].filter(Boolean);

    gsap.to(targets, {
      autoAlpha: 0,
      duration: 1,
      ease: 'power4.inOut',
    });

    if (aboutStmt) {
      decodeElement(aboutStmt, { immediate: true });
      gsap.fromTo(
        aboutStmt,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 1, ease: 'power4.inOut' },
      );
    }

    if (portraitCard) {
      gsap.fromTo(
        portraitCard,
        { autoAlpha: 0, scale: 0.96 },
        { autoAlpha: 1, scale: 1, duration: 1, ease: 'power4.inOut' },
      );
    }

    addTimer(() => {
      if (heroEl) heroEl.style.display = 'none';
      loopVideoRef.current?.pause();
      ScrollTrigger.refresh();
    }, 1000);
  }, [addTimer, clearScheduledTimers]);

  // Reverse zoom-out back to looping hero
  const returnToHero = useCallback(() => {
    if (heroStateRef.current !== 'stage') return;
    if (performance.now() - stageUnlockedAtRef.current < 700) return;

    heroStateRef.current = 'returning';
    clearScheduledTimers();

    lenisRef.current?.stop();
    window.scrollTo(0, 0);

    const heroEl = heroHeaderRef.current;
    const loopWrap = loopWrapRef.current;
    const loopVid = loopVideoRef.current;
    const diveWrap = diveWrapperRef.current;
    const diveVid = diveVideoRef.current;
    const retVid = returnVideoRef.current;
    const shade = diveShadeRef.current;
    const clickLayer = clickLayerRef.current;
    const cursorBubble = cursorBubbleRef.current;

    if (!heroEl) return;

    // Reset cursor bubble visibility opacity/scale
    if (cursorBubble) {
      gsap.set(cursorBubble, { scale: 1, opacity: 1 });
    }

    heroEl.style.display = 'block';
    gsap.killTweensOf(heroEl);

    if (loopWrap) {
      loopWrap.style.visibility = 'visible';
      gsap.set(loopWrap, { autoAlpha: 1 });
    }
    if (loopVid) {
      loopVid.pause();
      loopVid.currentTime = 0;
    }

    // Reduced motion return
    if (prefersReducedMotion()) {
      if (diveWrap) gsap.set(diveWrap, { opacity: 0 });
      if (heroLine1Ref.current) gsap.set(heroLine1Ref.current, { xPercent: 0, autoAlpha: 1 });
      if (heroLine2Ref.current) gsap.set(heroLine2Ref.current, { xPercent: 0, autoAlpha: 1 });
      gsap.set(
        [heroCornerRef.current, heroSkipRef.current, heroHairlineRef.current, crtBootRef.current].filter(Boolean),
        { autoAlpha: 1 },
      );
      if (clickLayer) clickLayer.style.display = 'block';
      gsap.fromTo(
        heroEl,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.6,
          onComplete: () => {
            heroStateRef.current = 'idle';
          },
        },
      );
      return;
    }

    // Prepare return state
    if (heroLine1Ref.current) gsap.set(heroLine1Ref.current, { xPercent: -100, autoAlpha: 1 });
    if (heroLine2Ref.current) gsap.set(heroLine2Ref.current, { xPercent: 100, autoAlpha: 1 });
    gsap.set(
      [heroCornerRef.current, heroSkipRef.current, heroHairlineRef.current, crtBootRef.current].filter(Boolean),
      { autoAlpha: 0 },
    );

    if (diveVid) {
      diveVid.pause();
      diveVid.style.display = 'none';
    }
    if (retVid) {
      retVid.style.display = 'block';
      retVid.currentTime = 1.0;
      retVid.playbackRate = 1.4;
      retVid.play().catch(() => {});
    }
    if (diveWrap) gsap.set(diveWrap, { autoAlpha: 1, opacity: 1 });
    if (shade) gsap.set(shade, { opacity: 0 });

    gsap.fromTo(
      heroEl,
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: 'sine.inOut' },
    );

    const rawDur =
      retVid && Number.isFinite(retVid.duration) && retVid.duration > 2
        ? retVid.duration
        : 6.16;
    const rd = (rawDur - 1.0) / 1.4; // ~3.68s

    // Shade eases back in at rd - 1.7s
    addTimer(() => {
      if (shade) {
        gsap.to(shade, { opacity: 1, duration: 1.6, ease: 'sine.inOut' });
      }
    }, Math.max(0, (rd - 1.7) * 1000));

    // Hero lands at rd - 0.55s
    addTimer(() => {
      loopVid?.play().catch(() => {});
      if (heroLine1Ref.current) {
        gsap.to(heroLine1Ref.current, {
          xPercent: 0,
          duration: 1.5,
          ease: 'power4.out',
        });
      }
      if (heroLine2Ref.current) {
        gsap.to(heroLine2Ref.current, {
          xPercent: 0,
          duration: 1.5,
          ease: 'power4.out',
        });
      }
      gsap.to(
        [heroCornerRef.current, heroSkipRef.current, heroHairlineRef.current].filter(Boolean),
        { autoAlpha: 1, duration: 0.8, ease: 'power2.out' },
      );
      if (heroCornerRef.current) {
        decodeElement(heroCornerRef.current, { stagger: 0.0125 });
      }
      if (crtBootRef.current) {
        gsap.to(crtBootRef.current, { autoAlpha: 1, duration: 0.6 });
      }
      startBootTyping();
      if (clickLayer) clickLayer.style.display = 'block';
      heroStateRef.current = 'idle';
    }, Math.max(200, (rd - 0.55) * 1000));

    // Wrapper fades out at rd - 0.45s
    addTimer(() => {
      if (diveWrap) {
        gsap.to(diveWrap, {
          opacity: 0,
          duration: 0.45,
          ease: 'sine.inOut',
          onComplete: () => {
            retVid?.pause();
          },
        });
      }
    }, Math.max(300, (rd - 0.45) * 1000));
  }, [addTimer, clearScheduledTimers, startBootTyping]);

  // Smooth anchor scroll helper
  const scrollToTarget = useCallback(
    (target: 'home' | 'offer' | 'credits' | number) => {
      setMenuOpen(false);

      const performScroll = () => {
        const lenis = lenisRef.current;
        if (target === 'home') {
          if (window.scrollY <= 4 && heroStateRef.current === 'stage') {
            returnToHero();
            return;
          }
          if (lenis) {
            lenis.scrollTo(0, {
              duration: 1,
              easing: easeInOutQuart,
              force: true,
              onComplete: () => {
                returnToHero();
              },
            });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }

        let y = 0;
        if (typeof target === 'number') {
          y = target;
        } else if (target === 'offer') {
          const howEl = howWrapperRef.current;
          if (howEl) {
            const howTop = howEl.getBoundingClientRect().top + window.scrollY;
            y = howTop + window.innerHeight;
          }
        } else if (target === 'credits') {
          const creditsEl = document.getElementById('credits');
          if (creditsEl) {
            y = creditsEl.getBoundingClientRect().top + window.scrollY;
          }
        }

        if (lenis) {
          lenis.scrollTo(y, {
            duration: 1,
            easing: easeInOutQuart,
            force: true,
          });
        } else {
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      };

      if (heroStateRef.current === 'idle' || heroStateRef.current === 'diving') {
        if (target === 'home') return;
        skipIntro();
        window.setTimeout(performScroll, 120);
      } else {
        performScroll();
      }
    },
    [returnToHero, skipIntro],
  );

  // Scroll to next panel from panel's "SCROLL DOWN" button
  const scrollToNextStep = useCallback((panelIdx: number) => {
    const lenis = lenisRef.current;
    if (panelIdx >= 3) {
      const creditsEl = document.getElementById('credits');
      if (creditsEl && lenis) {
        lenis.scrollTo(creditsEl, {
          duration: 1,
          easing: easeInOutQuart,
          force: true,
        });
      }
      return;
    }

    const howEl = howWrapperRef.current;
    if (!howEl || !lenis) return;
    const howTop = howEl.getBoundingClientRect().top + window.scrollY;
    // Step 1 is 200vh, so panel 01 settles at howTop + 1vh, panel 02 at howTop + 2vh, panel 03 at howTop + 3vh, panel 04 at howTop + 4vh
    const nextY = howTop + (panelIdx + 2) * window.innerHeight;
    lenis.scrollTo(nextY, {
      duration: 1,
      easing: easeInOutQuart,
      force: true,
    });
  }, []);

  // Menu dropdown scramble animation when opened
  useEffect(() => {
    const dd = menuDropdownRef.current;
    if (!dd) return;
    const rows = Array.from(dd.querySelectorAll<HTMLElement>('.nav-dd-row'));
    const allChars: HTMLElement[] = [];
    rows.forEach((row) => {
      allChars.push(...splitScrambleElement(row));
    });

    if (!menuOpen) return;

    if (prefersReducedMotion()) {
      gsap.set(allChars, { opacity: 1 });
      return;
    }

    gsap.killTweensOf(allChars);
    gsap.set(allChars, { opacity: 0 });
    const outerId = window.setTimeout(() => {
      allChars.forEach((c, idx) => {
        const orig = c.dataset.o ?? c.textContent ?? '';
        window.setTimeout(() => {
          gsap.set(c, { opacity: 1 });
          if (orig !== ' ') {
            gsap.to(c, {
              duration: 0.3,
              scrambleText: {
                text: orig,
                speed: 0,
                chars: '01',
                tweenLength: false,
                revealDelay: 0.2,
              },
            });
          }
        }, 20 * idx);
      });
    }, 400);

    return () => clearTimeout(outerId);
  }, [menuOpen]);

  // Esc closes menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Main mount effect: --vh, Lenis, Loader, Hover scramble, Custom cursor, Hero wheel/touch/keys, Stage matchMedia
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    const setVh = () => {
      document.documentElement.style.setProperty(
        '--vh',
        `${window.innerHeight * 0.01}px`,
      );
      positionCrtBoot();
    };
    setVh();
    window.addEventListener('resize', setVh);

    // Pre-split all scramble elements
    const transitionEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-transition-scramble]'),
    );
    transitionEls.forEach((el) => splitScrambleElement(el));

    if (aboutStatementRef.current) {
      splitScrambleElement(aboutStatementRef.current);
    }

    // Bind hover re-decode on [data-hover-scramble]
    const hoverEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-hover-scramble]'),
    );
    const hoverHandlers: Array<{ el: HTMLElement; fn: () => void }> = [];
    hoverEls.forEach((el) => {
      splitScrambleElement(el);
      const fn = () => triggerHoverScramble(el);
      el.addEventListener('mouseenter', fn);
      hoverHandlers.push({ el, fn });
    });

    // Lenis smooth scroll driven by GSAP ticker
    const lenis = new Lenis({ duration: 1 });
    lenisRef.current = lenis;
    lenis.stop();
    lenis.on('scroll', ScrollTrigger.update);

    const onLenisTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onLenisTick);
    gsap.ticker.lagSmoothing(0);

    // Custom cursor bubble lerp
    const bubble = cursorBubbleRef.current;
    const bubbleTextEl = cursorBubbleTextRef.current;
    const mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    const pos = { x: mouse.x, y: mouse.y };
    let currentBubbleText = '';
    let isOverBubbleZone = false;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!bubble || !bubbleTextEl) return;

      const target = e.target as HTMLElement | null;
      const zone = target?.closest<HTMLElement>('[data-cursor-bubble-text]');
      if (zone && window.innerWidth >= 991) {
        const txt = zone.dataset.cursorBubbleText || '';
        if (!isOverBubbleZone || txt !== currentBubbleText) {
          currentBubbleText = txt;
          isOverBubbleZone = true;
          gsap.killTweensOf(bubble);
          gsap.set(bubble, { autoAlpha: 1, scale: 1 });
          bubble.classList.add('is-visible');
          if (prefersReducedMotion()) {
            bubbleTextEl.textContent = txt;
          } else {
            bubbleTextEl.textContent = txt;
            gsap.killTweensOf(bubbleTextEl);
            gsap.to(bubbleTextEl, {
              duration: 0.8,
              delay: 0.4,
              scrambleText: {
                text: txt,
                speed: 0.8,
                chars: '01',
              },
            });
          }
        }
      } else if (isOverBubbleZone) {
        isOverBubbleZone = false;
        bubble.classList.remove('is-visible');
      }
    };

    const onCursorTick = () => {
      if (!bubble) return;
      const speed = isDraggingCarouselRef.current ? 0.75 : 0.15;
      const dt = 1 - Math.pow(1 - speed, gsap.ticker.deltaRatio());
      pos.x += (mouse.x - pos.x) * dt;
      pos.y += (mouse.y - pos.y) * dt;
      bubble.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
    };

    window.addEventListener('pointermove', onPointerMove);
    gsap.ticker.add(onCursorTick);

    // Loader timeline
    const loader = loaderRef.current;
    const loaderBox = loaderBoxRef.current;
    const loaderPct = loaderPctRef.current;
    const loaderStatus = loaderStatusRef.current;
    const loaderSegs = loaderBarRef.current
      ? Array.from(loaderBarRef.current.children)
      : [];

    const reduced = prefersReducedMotion();
    const loaderTl = gsap.timeline();

    if (reduced) {
      if (loaderBox) gsap.set(loaderBox, { opacity: 1 });
      if (loaderPct) loaderPct.textContent = '100%';
      gsap.set(loaderSegs, { opacity: 1 });
      if (loaderStatus) loaderStatus.textContent = 'BOOTING CREATIVE WEB ...';
      loaderTl.to(loader, {
        autoAlpha: 0,
        duration: 0.2,
        delay: 0.2,
        onComplete: () => {
          window.scrollTo(0, 0);
          heroStateRef.current = 'idle';
          transitionEls.forEach((el) => decodeElement(el, { immediate: true }));
          startBootTyping();
        },
      });
    } else {
      const counter = { val: 0 };
      loaderTl.to(loaderBox, { opacity: 1, duration: 0.5 }, 0);
      loaderTl.to(
        counter,
        {
          val: 100,
          duration: 2.2,
          ease: 'none',
          snap: { val: 1 },
          onUpdate: () => {
            if (loaderPct) loaderPct.textContent = `${Math.round(counter.val)}%`;
          },
        },
        0.3,
      );
      loaderTl.set(loaderSegs, { opacity: 1, stagger: 0.075 }, 0.6);
      if (loaderStatus) {
        loaderTl.to(
          loaderStatus,
          {
            duration: 0.8,
            scrambleText: {
              text: 'Booting creative web ...',
              speed: 0.8,
            },
          },
          1.6,
        );
      }
      loaderTl.to(
        loaderBox,
        { scale: 0.5, duration: 1.4, ease: 'power4.in' },
        2.6,
      );
      loaderTl.to(
        loader,
        {
          autoAlpha: 0,
          duration: 0.8,
          ease: 'power2.inOut',
          onStart: () => {
            window.scrollTo(0, 0);
            heroStateRef.current = 'idle';
            loopVideoRef.current?.play().catch(() => {});

            // 0.5s after 3.0s => 3.5s: decode hero chrome
            addTimer(() => {
              transitionEls.forEach((el) => decodeElement(el));
            }, 500);

            // 0.7s later => 4.2s: CRT boot typing
            addTimer(() => {
              startBootTyping();
            }, 1200);

            // Auto-dive 4.3s after page enter if still idle
            addTimer(() => {
              if (heroStateRef.current === 'idle') {
                startDive();
              }
            }, 4300);
          },
        },
        3.0,
      );
    }

    // Section 2: Stage + What We Offer (Desktop vs Mobile via gsap.matchMedia)
    const mm = gsap.matchMedia();

    // Panel text scroll decode (desktop)
    const decodePanel = (panel: HTMLElement) => {
      if (panel.dataset.decoded === '1') return;
      panel.dataset.decoded = '1';
      const items = panel.querySelectorAll<HTMLElement>('[data-panel-scramble]');
      items.forEach((item) => decodeElement(item));
    };

    // Pre-split all panel scramble texts
    panelRefs.current.forEach((panel) => {
      if (!panel) return;
      panel
        .querySelectorAll<HTMLElement>('[data-panel-scramble]')
        .forEach((el) => splitScrambleElement(el));
    });

    // Desktop >= 991px
    mm.add('(min-width: 991px)', () => {
      const howEl = howWrapperRef.current;
      const aboutLayer = aboutLayerRef.current;
      const scene3d = scene3dRef.current;
      const panel1 = panelRefs.current[0];

      // Ensure all panels live in their step containers
      panelRefs.current.forEach((panel, i) => {
        const step = stepRefs.current[i];
        if (panel && step && panel.parentElement !== step) {
          step.appendChild(panel);
        }
      });

      if (howEl && aboutLayer && scene3d && panel1) {
        gsap.set(panel1, { xPercent: 110 });
        gsap.set(scene3d, { xPercent: -100 });
        gsap.set(aboutLayer, { autoAlpha: 1, filter: 'blur(0em)', scale: 1 });

        const entryTl = gsap.timeline({
          scrollTrigger: {
            trigger: howEl,
            start: '0% 0%',
            end: '0% -100%',
            scrub: 0,
          },
        });

        entryTl.to(panel1, { xPercent: 0, ease: 'power1.out', duration: 1 }, 0);
        entryTl.to(
          aboutLayer,
          {
            autoAlpha: 0,
            filter: 'blur(0.5em)',
            scale: 0.8,
            ease: 'none',
            duration: 0.75,
          },
          0,
        );
        entryTl.to(scene3d, { xPercent: 0, ease: 'power1.out', duration: 1 }, 0);
      }

      // Decode each panel's texts once when reaching 90% viewport
      const triggers: ScrollTrigger[] = [];
      panelRefs.current.forEach((panel) => {
        if (!panel) return;
        const items = panel.querySelectorAll<HTMLElement>('[data-panel-scramble]');
        items.forEach((item) => {
          triggers.push(
            ScrollTrigger.create({
              trigger: item,
              start: '0% 90%',
              once: true,
              onEnter: () => decodeElement(item),
            }),
          );
        });
      });

      return () => {
        triggers.forEach((t) => t.kill());
      };
    });

    // Mobile & Tablet <= 990px
    mm.add('(max-width: 990px)', () => {
      const howEl = howWrapperRef.current;
      const aboutLayer = aboutLayerRef.current;
      const scene3d = scene3dRef.current;
      const trackShell = mobileTrackShellRef.current;
      const trackRail = mobileTrackRailRef.current;

      // Move all 4 panels into mobileTrackRail
      panelRefs.current.forEach((panel) => {
        if (panel && trackRail) {
          gsap.set(panel, { clearProps: 'transform' });
          trackRail.appendChild(panel);
        }
      });

      if (howEl && aboutLayer && scene3d && trackShell) {
        gsap.set(trackShell, { yPercent: 100 });
        gsap.set(scene3d, { xPercent: -100 });
        gsap.set(aboutLayer, { autoAlpha: 1, filter: 'blur(0em)', scale: 1 });

        const entryTl = gsap.timeline({
          scrollTrigger: {
            trigger: howEl,
            start: '0% 0%',
            end: '0% -100%',
            scrub: 0,
          },
        });

        entryTl.to(trackShell, { yPercent: 0, ease: 'power1.out', duration: 1 }, 0);
        entryTl.to(
          aboutLayer,
          {
            autoAlpha: 0,
            filter: 'blur(0.5em)',
            scale: 0.8,
            ease: 'none',
            duration: 0.75,
          },
          0,
        );
        entryTl.to(scene3d, { xPercent: 0, ease: 'power1.out', duration: 1 }, 0);
      }

      // Smoothly slide bottom track horizontally per viewport of scroll
      let currentPos = 0;
      let lastMs = performance.now();
      let lastDecodedIdx = -1;

      const onMobileTick = () => {
        if (!howEl || !trackRail) return;
        const now = performance.now();
        const dt = Math.min(64, Math.max(1, now - lastMs));
        lastMs = now;

        const P = -howEl.getBoundingClientRect().top / Math.max(1, window.innerHeight);
        const shifted = Math.max(0, Math.min(3, P - 1));
        const seg = Math.min(2, Math.floor(shifted));
        const frac = shifted - seg;
        const target =
          shifted >= 3
            ? 3
            : seg + smoothstep01(clamp01((frac - 0.18) / 0.64));

        const k = 1 - Math.pow(0.88, dt / 16.7);
        currentPos += (target - currentPos) * k;
        trackRail.style.transform = `translate3d(${(-currentPos * 100).toFixed(3)}%, 0, 0)`;

        if (P >= 0.65) {
          const activeIdx = Math.max(0, Math.min(3, Math.round(currentPos)));
          if (activeIdx !== lastDecodedIdx) {
            lastDecodedIdx = activeIdx;
            const p = panelRefs.current[activeIdx];
            if (p) decodePanel(p);
          }
        }
      };

      gsap.ticker.add(onMobileTick);

      return () => {
        gsap.ticker.remove(onMobileTick);
        // Restore panels back to their original step containers
        panelRefs.current.forEach((panel, i) => {
          const step = stepRefs.current[i];
          if (panel && step) {
            step.appendChild(panel);
          }
        });
      };
    });

    // Global wheel, touch, and keyboard handlers for Hero dive / fast-forward / reversible return
    let touchStartY = 0;

    const handleWheelIntent = (e: WheelEvent) => {
      const state = heroStateRef.current;
      if (state === 'idle') {
        if (e.deltaY > 4) {
          e.preventDefault();
          startDive();
        }
      } else if (state === 'diving') {
        const diveVid = diveVideoRef.current;
        if (diveVid && diveVid.currentTime >= 3.2) {
          finishDiveReveal(true);
        }
      } else if (state === 'stage') {
        if (window.scrollY <= 4 && e.deltaY < -6) {
          returnToHero();
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchStartY;
      const dy = y - touchStartY;
      const state = heroStateRef.current;
      if (state === 'idle' && dy < -24) {
        startDive();
      } else if (state === 'diving' && Math.abs(dy) > 20) {
        const diveVid = diveVideoRef.current;
        if (diveVid && diveVid.currentTime >= 3.2) {
          finishDiveReveal(true);
        }
      } else if (state === 'stage' && window.scrollY <= 4 && dy > 28) {
        returnToHero();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const state = heroStateRef.current;
      if (state === 'idle' && (e.key === 'Enter' || e.key === ' ')) {
        // Don't hijack focused nav buttons
        if (document.activeElement?.closest('.nav')) return;
        e.preventDefault();
        startDive();
      } else if (
        state === 'stage' &&
        window.scrollY <= 4 &&
        (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home')
      ) {
        returnToHero();
      }
    };

    window.addEventListener('wheel', handleWheelIntent, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearScheduledTimers();
      loaderTl.kill();
      mm.revert();
      gsap.ticker.remove(onLenisTick);
      gsap.ticker.remove(onCursorTick);
      lenis.destroy();
      window.removeEventListener('resize', setVh);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('wheel', handleWheelIntent);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      hoverHandlers.forEach(({ el, fn }) => el.removeEventListener('mouseenter', fn));
    };
  }, [
    addTimer,
    clearScheduledTimers,
    finishDiveReveal,
    positionCrtBoot,
    returnToHero,
    startBootTyping,
    startDive,
  ]);

  const activePortrait = USER_PORTRAITS[activePortraitIdx] ?? USER_PORTRAITS[0];

  return (
    <>
      {/* ==================== LOADER ==================== */}
      <div ref={loaderRef} className="loader" aria-live="polite">
        <div ref={loaderBoxRef} className="loader-box">
          <div className="loader-row">
            <span className="loader-brand">PHOSPHOR</span>
            <span ref={loaderPctRef} className="loader-pct">
              0%
            </span>
          </div>
          <div ref={loaderBarRef} className="loader-bar" aria-hidden="true">
            {Array.from({ length: 25 }).map((_, i) => (
              <div key={i} className="loader-seg" />
            ))}
          </div>
          <div ref={loaderStatusRef} className="loader-status">
            BOOTING ...
          </div>
        </div>
      </div>

      {/* ==================== FIXED CHROME: NAV ==================== */}
      <header className="nav">
        <div className="nav-left">
          <a
            href="#top"
            className="nav-logo"
            data-transition-scramble=""
            data-stagger="0.04"
            data-hover-scramble=""
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget('home');
            }}
          >
            PHOSPHOR
          </a>
          <div
            className="nav-powered"
            data-transition-scramble=""
            data-stagger="0.0125"
          >
            POWERED BY
            <br />
            THE OPEN CREATIVE WEB
          </div>
        </div>

        <div
          className={`nav-menu-wrap ${menuOpen ? 'is-open' : ''}`}
          onMouseEnter={() => setMenuOpen(true)}
          onMouseLeave={() => setMenuOpen(false)}
        >
          <button
            type="button"
            className="nav-menu-tab"
            aria-expanded={menuOpen}
            aria-controls="phosphor-menu-dropdown"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="burger" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span data-transition-scramble="" data-stagger="0.04">
              MENU
            </span>
          </button>

          <nav
            id="phosphor-menu-dropdown"
            ref={menuDropdownRef}
            className="nav-dropdown"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              className="nav-dd-row"
              onClick={() => scrollToTarget('home')}
            >
              <span>/ HOME</span>
              <span>00</span>
            </button>
            <button
              type="button"
              className="nav-dd-row"
              onClick={() => scrollToTarget('offer')}
            >
              <span>/ WHAT WE OFFER</span>
              <span>01</span>
            </button>
            <button
              type="button"
              className="nav-dd-row"
              onClick={() => scrollToTarget('credits')}
            >
              <span>/ SOURCE CREDITS</span>
              <span>02</span>
            </button>
          </nav>
        </div>

        <a
          href="#offer"
          className="nav-explore"
          data-hover-scramble=""
          onClick={(e) => {
            e.preventDefault();
            scrollToTarget('offer');
          }}
        >
          <span
            className="nav-explore-label"
            data-transition-scramble=""
            data-stagger="0.03"
          >
            EXPLORE
          </span>
          <ArrowRightIcon />
        </a>
      </header>

      {/* ==================== COMMUNITY PILL ==================== */}
      <aside className="community-pill" aria-label="Community channels">
        <span
          className="community-label"
          data-transition-scramble=""
          data-stagger="0.0125"
        >
          JOIN OUR COMMUNITY:
        </span>
        <div className="community-links">
          <a
            href="#credits"
            className="community-link"
            aria-label="PHOSPHOR on X"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget('credits');
            }}
          >
            <XLogoIcon />
          </a>
          <a
            href="#offer"
            className="community-link"
            aria-label="PHOSPHOR showcase videos"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget('offer');
            }}
          >
            <VideoPlayIcon />
          </a>
          <a
            href="#credits"
            className="community-link"
            aria-label="PHOSPHOR community chat"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget('credits');
            }}
          >
            <ChatBubbleIcon />
          </a>
        </div>
      </aside>

      {/* ==================== CUSTOM CURSOR BUBBLE ==================== */}
      <div ref={cursorBubbleRef} className="cursor-bubble" aria-hidden="true">
        <div className="cursor-bubble-inner">
          <span className="cursor-dot" />
          <span ref={cursorBubbleTextRef}>CLICK TO ENTER</span>
        </div>
      </div>

      {/* ==================== SECTION 1: HERO ==================== */}
      <section ref={heroHeaderRef} className="home-header" id="top">
        {/* Layer 1: Loop video + gradient overlay + grain */}
        <div ref={loopWrapRef} className="hero-loop-wrap">
          <video
            ref={loopVideoRef}
            className="hero-video"
            src={MEDIA.heroLoopVideo}
            poster={MEDIA.heroPosterStill}
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
          />
        </div>
        <div className="hero-grain" aria-hidden="true" />

        {/* Layer 2: CRT Boot text pinned to video CRT screen */}
        <div ref={crtBootRef} className="crt-boot" aria-hidden="true">
          {bootActive &&
            bootTextLines.map((line, i) => {
              const hasPrompt = line.startsWith('>');
              const isLast = i === bootTextLines.length - 1;
              return (
                <div key={i}>
                  {hasPrompt ? (
                    <>
                      <span className="crt-boot-prompt">&gt;</span>
                      {line.slice(1)}
                    </>
                  ) : (
                    line
                  )}
                  {isLast && <span className="crt-boot-caret">_</span>}
                </div>
              );
            })}
        </div>

        {/* Layer 3: Full-screen Click Layer */}
        <button
          ref={clickLayerRef}
          type="button"
          className="hero-click-layer"
          data-cursor-bubble-text="CLICK TO ENTER"
          aria-label="Enter CRT screen"
          onClick={startDive}
        />

        {/* Layer 7: Dive wrapper (z-index 5) */}
        <div ref={diveWrapperRef} className="dive-wrapper" aria-hidden="true">
          <video
            ref={diveVideoRef}
            className="hero-video"
            src={MEDIA.diveVideo}
            muted
            playsInline
            preload="auto"
          />
          <video
            ref={returnVideoRef}
            className="hero-video"
            src={MEDIA.returnVideo}
            muted
            playsInline
            preload="auto"
            style={{ display: 'none' }}
          />
          <div ref={diveShadeRef} className="dive-shade" />
        </div>

        {/* Layers 4, 5, 6: Foreground Headline, Corner Copy, Skip Intro (z-index 6) */}
        <div className="hero-foreground">
          <h1 className="hero-h1">
            <span
              ref={heroLine1Ref}
              className="hero-line"
              data-transition-scramble=""
              data-stagger="0.075"
            >
              COMPILING
            </span>
            <span
              ref={heroLine2Ref}
              className="hero-line"
              data-transition-scramble=""
              data-stagger="0.075"
            >
              CULTURE
            </span>
          </h1>

          <div
            ref={heroCornerRef}
            className="hero-corner"
            data-transition-scramble=""
            data-stagger="0.0125"
          >
            A CREATIVE COMMUNITY BUILDING
            <br />
            TOMORROW&apos;S WORLDS WITH
            <br />
            OPEN TOOLS AND SHARED KNOWLEDGE.
          </div>

          <button
            ref={heroSkipRef}
            type="button"
            className="hero-skip"
            data-hover-scramble=""
            onClick={skipIntro}
          >
            <span data-transition-scramble="" data-stagger="0.03">
              SKIP INTRO
            </span>
            <ArrowRightIcon />
          </button>

          <div ref={heroHairlineRef} className="hero-hairline" />
        </div>
      </section>

      {/* ==================== SECTION 2: CRT STAGE ==================== */}
      <main>
        <section className="stage-wrap">
          <div className="stage">
            <div
              className="crt-bg"
              style={{ backgroundImage: `url("${MEDIA.crtStill}")` }}
              aria-hidden="true"
            />
            <div className="crt-flicker" aria-hidden="true" />

            {/* CRT Screen Personal Showcase Design + About Statement */}
            <div ref={aboutLayerRef} className="about-stage-layer">
              <div className="about-grid">
                {/* Custom Phosphor Portrait Design inside the CRT TV Screen */}
                <div ref={portraitCardRef} className="crt-portrait-card">
                  <div
                    className={`crt-portrait-frame ${phosphorTint ? 'is-phosphor' : ''} ${
                      portraitGlitching ? 'is-glitching' : ''
                    }`}
                  >
                    <img
                      src={activePortrait.src}
                      alt={`${activePortrait.label} portrait inside CRT phosphor display`}
                      className="crt-portrait-img"
                      style={{ objectPosition: activePortrait.objectPosition }}
                    />
                    <div className="crt-portrait-tint" aria-hidden="true" />
                    <div className="crt-portrait-scanlines" aria-hidden="true" />
                    <div className="crt-portrait-glitch" aria-hidden="true" />
                    <span className="vf-corner vf-tl" aria-hidden="true" />
                    <span className="vf-corner vf-tr" aria-hidden="true" />
                    <span className="vf-corner vf-bl" aria-hidden="true" />
                    <span className="vf-corner vf-br" aria-hidden="true" />

                    <div className="crt-portrait-caption">
                      <div>
                        <div style={{ fontWeight: 700, color: '#ffb36b' }}>
                          {activePortrait.label}
                        </div>
                        <div style={{ opacity: 0.8, marginTop: 2 }}>
                          {activePortrait.sublabel}
                        </div>
                      </div>
                      <span style={{ color: '#ffb36b', fontWeight: 700 }}>
                        {activePortrait.channel}
                      </span>
                    </div>
                  </div>

                  {/* Interactive Channel & CRT Tint Switcher */}
                  <div className="crt-portrait-controls">
                    <div className="crt-channel-group" role="tablist" aria-label="Creator portrait channels">
                      {USER_PORTRAITS.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          role="tab"
                          aria-selected={activePortraitIdx === idx}
                          className={`crt-channel-btn ${activePortraitIdx === idx ? 'is-active' : ''}`}
                          onClick={() => selectPortrait(idx)}
                        >
                          {p.id}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className={`crt-channel-btn ${phosphorTint ? 'is-active' : ''}`}
                      onClick={() => setPhosphorTint((v) => !v)}
                    >
                      {phosphorTint ? 'PHOSPHOR' : 'NATURAL'}
                    </button>
                  </div>
                </div>

                {/* Iconic PHOSPHOR Statement */}
                <div className="about-copy-col">
                  <div className="about-kicker">
                    <span>CRT SIGNAL LOCKED</span>
                    <span aria-hidden="true">·</span>
                    <span>CREATOR SHOWCASE</span>
                  </div>

                  <p ref={aboutStatementRef} className="about-statement">
                    <span className="about-brand">PHOSPHOR</span> <ArrowRightIcon />{' '}
                    TURNS OPEN <PixelFaceIcon /> CREATIVE TOOLS <ArrowRightIcon />{' '}
                    INTO WORLDS ANYONE CAN BUILD.
                  </p>

                  <div className="about-meta-row">
                    <span>OPEN CREATIVE WEB · EDITION 01</span>
                    <button
                      type="button"
                      className="about-scroll-cta"
                      onClick={() => scrollToTarget('offer')}
                    >
                      <span>INSPECT 3D CRT</span>
                      <ArrowDownIcon />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 3D Retro Computer Scene (left half on desktop, top 50% on mobile) */}
            <div ref={scene3dRef} className="scene-3d">
              <ThreePCScene
                howWrapperRef={howWrapperRef}
                activePortraitIndex={activePortraitIdx}
                phosphorTint={phosphorTint}
                onCyclePortrait={cyclePortrait}
              />
            </div>

            {/* Mobile Fixed Bottom Track (<= 990px) */}
            <div ref={mobileTrackShellRef} className="mobile-track-shell">
              <div ref={mobileTrackRailRef} className="mobile-track-rail" />
            </div>
          </div>

          {/* Scroll Overlay */}
          <div className="stage-scroll">
            <div className="about-spacer" />

            <div ref={howWrapperRef} className="how-wrapper" id="offer">
              {OFFER_PANELS.map((panel, idx) => (
                <div
                  key={panel.num}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  className={`how-step ${idx === 0 ? 'step-1' : ''}`}
                >
                  <div
                    ref={(el) => {
                      panelRefs.current[idx] = el;
                    }}
                    className="offer-panel"
                  >
                    <div
                      className="panel-eyebrow"
                      data-panel-scramble=""
                      data-stagger="0.0125"
                    >
                      / WHAT WE OFFER
                    </div>

                    <div className="panel-rule-row">
                      <div
                        className="slash-indicator"
                        aria-label={`Step ${idx + 1} of 4`}
                      >
                        {[1, 2, 3, 4].map((n) => (
                          <span
                            key={n}
                            className={`slash-bar ${n <= panel.filled ? 'is-filled' : ''}`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="panel-scroll-btn"
                      data-hover-scramble=""
                      onClick={() => scrollToNextStep(idx)}
                    >
                      <span>SCROLL DOWN</span>
                      <ArrowDownIcon />
                    </button>

                    <div className="panel-subrule" />

                    <div className="panel-body-grid">
                      <div className="panel-num">{panel.num}</div>
                      <div>
                        <div
                          className="panel-word"
                          data-panel-scramble=""
                          data-stagger="0.1"
                        >
                          {panel.word}
                        </div>
                        <p
                          className="panel-copy"
                          data-panel-scramble=""
                          data-stagger="0.0125"
                        >
                          {panel.copyLines[0]}
                          <br />
                          {panel.copyLines[1]}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== SECTION 3: SOURCE CREDITS ==================== */}
        <CreditsSection
          onDragStateChange={(dragging) => {
            isDraggingCarouselRef.current = dragging;
          }}
        />
      </main>
    </>
  );
}
