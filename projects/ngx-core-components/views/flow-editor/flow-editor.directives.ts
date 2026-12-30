import {
  Directive,
  ElementRef,
  HostBinding,
  HostListener,
  NgZone,
  OnDestroy,
  inject,
  input,
  output,
} from '@angular/core';

/**
 * Low-level composable canvas directive (Foblex-style declarative API).
 * Provides pannable coordinate container context for `[ngxFlowNode]` children.
 */
@Directive({
  selector: '[ngxFlowCanvas]',
  standalone: true,
})
export class NgxFlowCanvasDirective {
  readonly zoom = input<number>(1);
  @HostBinding('style.position') readonly position = 'relative';
  @HostBinding('style.overflow') readonly overflow = 'hidden';
  @HostBinding('style.touch-action') readonly touchAction = 'none';
}

/**
 * Low-level composable node directive turning any element or Angular component
 * into a GPU-accelerated (`translate3d`) draggable flow node.
 */
@Directive({
  selector: '[ngxFlowNode]',
  standalone: true,
})
export class NgxFlowNodeDirective implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly ngZone = inject(NgZone);
  private readonly canvas = inject(NgxFlowCanvasDirective, { optional: true });

  readonly nodeId = input.required<string>({ alias: 'ngxFlowNode' });
  readonly x = input<number>(0);
  readonly y = input<number>(0);
  readonly locked = input<boolean>(false);

  readonly positionChange = output<{ id: string; x: number; y: number }>();

  private startX = 0;
  private startY = 0;
  private origX = 0;
  private origY = 0;
  private lastX = 0;
  private lastY = 0;
  private moved = false;
  private moveFn: ((e: PointerEvent) => void) | null = null;
  private upFn: (() => void) | null = null;

  @HostBinding('style.position') readonly position = 'absolute';
  @HostBinding('style.top.px') readonly top = 0;
  @HostBinding('style.left.px') readonly left = 0;
  @HostBinding('style.transform') get transform(): string {
    return `translate3d(${this.x()}px, ${this.y()}px, 0)`;
  }

  @HostListener('pointerdown', ['$event'])
  onPointerDown(event: PointerEvent): void {
    if (this.locked() || event.button !== 0) return;
    if ((event.target as HTMLElement | null)?.closest('[ngxFlowPort]')) return;
    event.stopPropagation();

    this.startX = event.clientX;
    this.startY = event.clientY;
    this.origX = this.x();
    this.origY = this.y();
    this.lastX = this.origX;
    this.lastY = this.origY;
    this.moved = false;

    this.ngZone.runOutsideAngular(() => {
      this.moveFn = (e: PointerEvent) => {
        const z = this.canvas?.zoom() ?? 1;
        this.lastX = Math.round(this.origX + (e.clientX - this.startX) / z);
        this.lastY = Math.round(this.origY + (e.clientY - this.startY) / z);
        this.moved = true;
        this.el.nativeElement.style.transform = `translate3d(${this.lastX}px, ${this.lastY}px, 0)`;
      };
      this.upFn = () => {
        this.cleanup();
        if (this.moved) {
          this.ngZone.run(() => this.positionChange.emit({ id: this.nodeId(), x: this.lastX, y: this.lastY }));
        }
      };
      window.addEventListener('pointermove', this.moveFn, { passive: true });
      window.addEventListener('pointerup', this.upFn);
    });
  }

  ngOnDestroy(): void {
    this.cleanup();
  }

  private cleanup(): void {
    if (this.moveFn) window.removeEventListener('pointermove', this.moveFn);
    if (this.upFn) window.removeEventListener('pointerup', this.upFn);
    this.moveFn = null;
    this.upFn = null;
  }
}

/**
 * Low-level composable port directive for custom `[ngxFlowNode]` markup.
 */
@Directive({
  selector: '[ngxFlowPort]',
  standalone: true,
})
export class NgxFlowPortDirective {
  readonly portId = input.required<string>({ alias: 'ngxFlowPort' });
  readonly portSide = input<'in' | 'out'>('out');
  readonly portConnect = output<{ portId: string; side: 'in' | 'out' }>();

  @HostBinding('attr.data-flow-port') get dataPort(): string {
    return this.portId();
  }
  @HostBinding('attr.data-flow-port-side') get dataSide(): string {
    return this.portSide();
  }

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    event.stopPropagation();
    this.portConnect.emit({ portId: this.portId(), side: this.portSide() });
  }
}
