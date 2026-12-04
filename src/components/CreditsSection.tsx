import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Flickity from 'flickity';
import { MARQUEE_ITEMS, MEDIA, POSTER_CARDS } from '../constants/media';
import { decodeElement, prefersReducedMotion, splitScrambleElement } from '../utils/scramble';

gsap.registerPlugin(ScrollTrigger);

interface CreditsSectionProps {
  onDragStateChange: (dragging: boolean) => void;
}

function mapPiecewise(x: number, W: number, outNeg: number, outZero: number, outPos: number): number {
  if (x <= -W) return outNeg;
  if (x >= W) return outPos;
  if (x < 0) {
    const t = (x + W) / W;
    return outNeg + (outZero - outNeg) * t;
  }
  const t = x / W;
  return outZero + (outPos - outZero) * t;
}

export const CreditsSection: React.FC<CreditsSectionProps> = ({
  onDragStateChange,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const marqueeWrapRef = useRef<HTMLDivElement>(null);
  const marqueeStripRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const titleEl = titleRef.current;
    const marqueeWrap = marqueeWrapRef.current;
    const marqueeStrip = marqueeStripRef.current;
    const carouselEl = carouselRef.current;
    if (!section || !titleEl || !marqueeWrap || !marqueeStrip || !carouselEl) return;

    const cleanups: Array<() => void> = [];

    // 1. Decode heading on scroll (stagger 0.06)
    splitScrambleElement(titleEl);
    const titleST = ScrollTrigger.create({
      trigger: titleEl,
      start: '0% 90%',
      once: true,
      onEnter: () => decodeElement(titleEl, { stagger: 0.06 }),
    });
    cleanups.push(() => titleST.kill());

    // 2. Direction-flipping Marquee + Scrubbed horizontal shift
    const copies = Array.from(
      marqueeStrip.querySelectorAll<HTMLElement>('.marquee-content'),
    );

    let marqueeTween: gsap.core.Tween | null = null;
    const buildMarquee = () => {
      marqueeTween?.kill();
      if (prefersReducedMotion()) return;
      const contentW = copies[0]?.offsetWidth || 1000;
      const winW = window.innerWidth || 1440;
      let dur = (22 * contentW) / winW;
      if (winW <= 540) dur *= 0.25;
      else if (winW <= 1024) dur *= 0.5;

      gsap.set(copies, { xPercent: 50 });
      marqueeTween = gsap.to(copies, {
        xPercent: -100,
        duration: Math.max(4, dur),
        ease: 'none',
        repeat: -1,
      });
      marqueeTween.totalProgress(0.5);
      marqueeTween.pause();
    };

    buildMarquee();

    const marqueeVisST = ScrollTrigger.create({
      trigger: marqueeWrap,
      start: 'top bottom',
      end: 'bottom top',
      onEnter: () => marqueeTween?.play(),
      onEnterBack: () => marqueeTween?.play(),
      onLeave: () => marqueeTween?.pause(),
      onLeaveBack: () => marqueeTween?.pause(),
      onUpdate: (self) => {
        if (!marqueeTween) return;
        const dir = self.direction; // 1 down, -1 up
        if (dir === 1 || dir === -1) {
          gsap.to(marqueeTween, {
            timeScale: dir,
            duration: 0.25,
            overwrite: true,
          });
        }
      },
    });
    cleanups.push(() => {
      marqueeVisST.kill();
      marqueeTween?.kill();
    });

    const scrubTween = gsap.fromTo(
      marqueeStrip,
      { x: '10vw' },
      {
        x: '-10vw',
        ease: 'none',
        scrollTrigger: {
          trigger: marqueeWrap,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0,
        },
      },
    );
    cleanups.push(() => {
      scrubTween.scrollTrigger?.kill();
      scrubTween.kill();
    });

    const onResizeMarquee = () => buildMarquee();
    window.addEventListener('resize', onResizeMarquee);
    cleanups.push(() => window.removeEventListener('resize', onResizeMarquee));

    // 3. Flickity 3D Poster Carousel
    const flkty = new Flickity(carouselEl, {
      watchCSS: true,
      contain: false,
      wrapAround: false,
      dragThreshold: 10,
      prevNextButtons: false,
      pageDots: false,
      cellAlign: 'center',
      selectedAttraction: 0.015,
      friction: 0.25,
      percentPosition: true,
      initialIndex: 1,
    });

    const applyTransforms = () => {
      const W = window.innerWidth || 1440;
      if (!flkty.slides) return;
      for (const slide of flkty.slides) {
        const el = slide.cells[0]?.element;
        if (!el) continue;
        const x =
          flkty.x < 0
            ? slide.target - Math.abs(flkty.x)
            : slide.target + flkty.x;
        const s = mapPiecewise(x, W, 0.5, 1, 0.5);
        const r = mapPiecewise(x, W, -45, 0, 45);
        el.style.transform = `scale(${s.toFixed(4)}) perspective(${W}px) rotateY(${r.toFixed(2)}deg)`;
      }
    };

    flkty.on('scroll', applyTransforms);
    flkty.on('dragStart', () => onDragStateChange(true));
    flkty.on('dragEnd', () => onDragStateChange(false));
    flkty.on('staticClick', (_e: Event, _pointer: Event, _cellElem: HTMLElement, cellIndex: number) => {
      if (typeof cellIndex === 'number' && cellIndex !== flkty.selectedIndex) {
        flkty.select(cellIndex);
      }
    });

    const onResizeCarousel = () => {
      flkty.resize();
      applyTransforms();
    };
    window.addEventListener('resize', onResizeCarousel);
    requestAnimationFrame(applyTransforms);

    // 4. Wheel over posters: max 1 step / 0.5s with 1 queued gesture, passthrough at ends
    let lastStepMs = 0;
    let queuedDir: -1 | 0 | 1 = 0;
    let queueTimer: number | null = null;

    const performStep = (dir: -1 | 1): boolean => {
      const idx = flkty.selectedIndex;
      const maxIdx = POSTER_CARDS.length - 1;
      if (dir > 0 && idx >= maxIdx) return false;
      if (dir < 0 && idx <= 0) return false;
      if (dir > 0) flkty.next();
      else flkty.previous();
      lastStepMs = performance.now();
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      const dy = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(dy) < 4) return;
      const dir: -1 | 1 = dy > 0 ? 1 : -1;
      const idx = flkty.selectedIndex;
      const maxIdx = POSTER_CARDS.length - 1;

      // Pass through to page scroll at either end
      if ((dir > 0 && idx >= maxIdx) || (dir < 0 && idx <= 0)) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      const elapsed = now - lastStepMs;
      if (elapsed >= 500) {
        performStep(dir);
      } else if (queuedDir === 0) {
        queuedDir = dir;
        queueTimer = window.setTimeout(() => {
          const d = queuedDir;
          queuedDir = 0;
          if (d !== 0) performStep(d);
        }, 500 - elapsed);
      }
    };

    carouselEl.addEventListener('wheel', onWheel, { passive: false });

    cleanups.push(() => {
      carouselEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResizeCarousel);
      if (queueTimer !== null) clearTimeout(queueTimer);
      onDragStateChange(false);
      flkty.destroy();
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [onDragStateChange]);

  return (
    <section ref={sectionRef} className="credits" id="credits">
      <h2 ref={titleRef} className="credits-title" data-stagger="0.06">
        SOURCE CREDITS
      </h2>

      <div ref={marqueeWrapRef} className="marquee-wrap" aria-label="Featured creative collectives">
        <div ref={marqueeStripRef} className="marquee-strip">
          {[0, 1].map((copyIdx) => (
            <div key={copyIdx} className="marquee-content" aria-hidden={copyIdx === 1}>
              {MARQUEE_ITEMS.map((item) => (
                <span key={`${copyIdx}-${item}`} className="marquee-item">
                  <span>{item}</span>
                  <span className="marquee-slash">/</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="carousel-wrap" data-cursor-bubble-text="DRAG">
        <div ref={carouselRef} className="flickity-carousel">
          {POSTER_CARDS.map((card, idx) => (
            <div key={`${card.title}-${idx}`} className="poster-cell">
              <div
                className="poster-art"
                style={{
                  backgroundImage: `url("${MEDIA.posterSheet}")`,
                  backgroundPosition: card.pos,
                }}
                role="img"
                aria-label={`${card.title} poster`}
              />
              <div className="poster-meta">
                <span>{card.title}</span>
                <span>{card.crew}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
