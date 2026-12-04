import gsap from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';

gsap.registerPlugin(ScrambleTextPlugin);

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function easeInOutQuart(x: number): number {
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export function splitScrambleElement(el: HTMLElement): HTMLElement[] {
  if (el.dataset.splitDone === '1') {
    return Array.from(el.querySelectorAll<HTMLElement>('span.c'));
  }

  const processNode = (node: Node): DocumentFragment | Node => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      if (!text) return node;
      const frag = document.createDocumentFragment();
      // Split preserving whitespace sequences and words
      const tokens = text.split(/(\s+)/);
      for (const token of tokens) {
        if (!token) continue;
        if (/^\s+$/.test(token)) {
          // Collapse newlines/indent whitespace to a single space
          const sp = document.createElement('span');
          sp.className = 'c';
          sp.dataset.o = ' ';
          sp.textContent = ' ';
          frag.appendChild(sp);
        } else {
          const wordSpan = document.createElement('span');
          wordSpan.className = 'w';
          for (const ch of token) {
            const charSpan = document.createElement('span');
            charSpan.className = 'c';
            charSpan.dataset.o = ch;
            charSpan.textContent = ch;
            wordSpan.appendChild(charSpan);
          }
          frag.appendChild(wordSpan);
        }
      }
      return frag;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const elem = node as HTMLElement;
      const tag = elem.tagName.toLowerCase();
      if (tag === 'svg' || tag === 'br') {
        return elem;
      }
      const children = Array.from(elem.childNodes);
      for (const child of children) {
        const replacement = processNode(child);
        if (replacement !== child) {
          elem.replaceChild(replacement, child);
        }
      }
      return elem;
    }

    return node;
  };

  const children = Array.from(el.childNodes);
  for (const child of children) {
    const replacement = processNode(child);
    if (replacement !== child) {
      el.replaceChild(replacement, child);
    }
  }

  el.dataset.splitDone = '1';
  const chars = Array.from(el.querySelectorAll<HTMLElement>('span.c'));
  if (!prefersReducedMotion()) {
    gsap.set(chars, { opacity: 0 });
  } else {
    gsap.set(chars, { opacity: 1 });
  }
  return chars;
}

export function decodeElement(
  el: HTMLElement,
  opts?: {
    duration?: number;
    stagger?: number;
    revealDelay?: number;
    immediate?: boolean;
  },
): void {
  const chars = splitScrambleElement(el);
  if (!chars.length) return;

  if (prefersReducedMotion() || opts?.immediate) {
    gsap.killTweensOf(chars);
    for (const c of chars) {
      if (c.dataset.o !== undefined) c.textContent = c.dataset.o;
    }
    gsap.set(chars, { opacity: 1 });
    return;
  }

  const stagger =
    opts?.stagger ?? parseFloat(el.dataset.stagger ?? '0.03');
  const duration = opts?.duration ?? 0.3;
  const revealDelay = opts?.revealDelay ?? 0.2;

  gsap.killTweensOf(chars);
  gsap.set(chars, { opacity: 0 });
  gsap.set(chars, { opacity: 1, stagger });
  gsap.to(chars, {
    duration,
    stagger,
    scrambleText: {
      text: '{original}',
      speed: 0,
      chars: '01',
      tweenLength: false,
      revealDelay,
    },
  });
}

export function triggerHoverScramble(el: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const chars = splitScrambleElement(el);
  chars.forEach((c, idx) => {
    const orig = c.dataset.o ?? c.textContent ?? '';
    if (orig === ' ') return;
    window.setTimeout(() => {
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
    }, 20 * idx);
  });
}
