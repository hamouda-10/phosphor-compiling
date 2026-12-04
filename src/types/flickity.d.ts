declare module 'flickity' {
  export interface FlickityOptions {
    watchCSS?: boolean;
    contain?: boolean;
    wrapAround?: boolean;
    dragThreshold?: number;
    prevNextButtons?: boolean;
    pageDots?: boolean;
    cellAlign?: 'left' | 'center' | 'right';
    selectedAttraction?: number;
    friction?: number;
    percentPosition?: boolean;
    initialIndex?: number;
  }

  export interface FlickitySlide {
    target: number;
    cells: Array<{ element: HTMLElement }>;
  }

  export default class Flickity {
    x: number;
    selectedIndex: number;
    slides: FlickitySlide[];
    constructor(element: Element | string, options?: FlickityOptions);
    on(eventName: string, listener: (...args: any[]) => void): void;
    off(eventName: string, listener: (...args: any[]) => void): void;
    select(index: number, isWrapped?: boolean, isInstant?: boolean): void;
    next(isWrapped?: boolean, isInstant?: boolean): void;
    previous(isWrapped?: boolean, isInstant?: boolean): void;
    resize(): void;
    destroy(): void;
  }
}
