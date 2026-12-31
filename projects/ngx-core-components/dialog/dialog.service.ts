import {
  Injectable,
  ApplicationRef,
  createComponent,
  EnvironmentInjector,
  inject,
  reflectComponentType,
  signal,
  Type,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { DialogContainerComponent } from './dialog-container.component';
import { NgxOverlayService } from './overlay.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogOptions,
  PromptDialogComponent,
  PromptDialogOptions,
} from './confirm-prompt-dialog.component';

export interface DialogConfig<D = unknown> {
  /** Data passed to the dialog content component via the `dialogData` input. */
  data?: D;
  /** Whether clicking the backdrop closes the dialog. Defaults to true. */
  closeOnBackdrop?: boolean;
  /** Additional CSS class(es) to apply to the dialog panel. */
  panelClass?: string | string[];
  /** ARIA label for the dialog (for screen readers). */
  ariaLabel?: string;
  /** Max width of the dialog panel (CSS value). Defaults to '560px'. */
  maxWidth?: string;
}

export interface DialogRef<R = unknown> {
  /** Emits the result value and removes the dialog from the DOM. */
  close(result?: R): void;
  /** Signal that resolves with the result once the dialog closes. */
  readonly closed: ReturnType<typeof signal<R | undefined>>;
}

/**
 * DialogService — programmatically opens Angular components inside a floating
 * overlay without requiring NgModule or z-index hacks.
 *
 * Usage:
 * ```ts
 * const ref = this.dialog.open(MyFormComponent, { data: { id: 42 } });
 * ref.closed(); // reactive signal — undefined until dialog closes
 * ```
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private appRef = inject(ApplicationRef);
  private injector = inject(EnvironmentInjector);
  private platformId = inject(PLATFORM_ID);
  private i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private overlay = inject(NgxOverlayService);

  open<C, D = unknown, R = unknown>(component: Type<C>, config?: DialogConfig<D>): DialogRef<R> {
    const closedSignal = signal<R | undefined>(undefined);
    let remove: () => void = () => undefined;
    let isClosed = false;

    const previouslyFocused = isPlatformBrowser(this.platformId) ? (document.activeElement as HTMLElement) : null;

    const dialogRef: DialogRef<R> = {
      closed: closedSignal,
      close: (result?: R) => {
        if (isClosed) return;
        isClosed = true;
        closedSignal.set(result);
        if (isPlatformBrowser(this.platformId)) {
          remove();
        }
      },
    };

    if (!isPlatformBrowser(this.platformId)) {
      return dialogRef;
    }

    const cfg: Required<DialogConfig<D>> = {
      data: config?.data as D,
      closeOnBackdrop: config?.closeOnBackdrop ?? true,
      panelClass: config?.panelClass ?? [],
      ariaLabel: config?.ariaLabel ?? this.i18n.dialog.close,
      maxWidth: config?.maxWidth ?? '560px',
    };

    const overlayEntry = this.overlay.register({
      close: () => {
        if (cfg.closeOnBackdrop) dialogRef.close();
      },
      closeOnEscape: cfg.closeOnBackdrop,
    });

    // Create a host element appended to <body>
    const hostEl = document.createElement('ngx-dialog-host');
    document.body.appendChild(hostEl);

    // Create the container component
    const containerRef = createComponent(DialogContainerComponent, {
      environmentInjector: this.injector,
      hostElement: hostEl,
    });

    const container = containerRef.instance;
    container.ariaLabel = cfg.ariaLabel;
    container.maxWidth = cfg.maxWidth;
    container.zIndex = overlayEntry.zIndex;
    container.overlayId = overlayEntry.id;
    container.panelClass = Array.isArray(cfg.panelClass) ? cfg.panelClass.join(' ') : cfg.panelClass;

    container.backdropClick = () => {
      if (cfg.closeOnBackdrop) dialogRef.close();
    };

    // Create the content component and project it into the container
    const contentRef = createComponent(component as Type<unknown>, {
      environmentInjector: this.injector,
      projectableNodes: [],
    });

    // Always assign common integration properties so dynamic dialog content
    // can close itself even when these are plain class fields (not @Input).
    const instance = contentRef.instance as Record<string, unknown>;
    instance['dialogData'] = cfg.data;
    instance['dialogRef'] = dialogRef;

    // Only call setInput when the component actually declares the input so Angular
    // never logs noisy NG0303 console errors for plain class fields.
    if (typeof contentRef.setInput === 'function') {
      const mirror = reflectComponentType(component);
      const declaredInputs = new Set(mirror?.inputs.map(i => i.templateName) ?? []);
      if (declaredInputs.has('dialogData')) {
        contentRef.setInput('dialogData', cfg.data);
      }
      if (declaredInputs.has('dialogRef')) {
        contentRef.setInput('dialogRef', dialogRef);
      }
    }

    container.attachContent(contentRef.hostView);
    this.appRef.attachView(containerRef.hostView);

    // Ensure the content template sees injected properties immediately.
    contentRef.changeDetectorRef.detectChanges();

    containerRef.changeDetectorRef.detectChanges();

    remove = () => {
      this.overlay.unregister(overlayEntry.id);
      this.appRef.detachView(containerRef.hostView);
      contentRef.destroy();
      containerRef.destroy();
      if (document.body.contains(hostEl)) {
        document.body.removeChild(hostEl);
      }
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };

    return dialogRef;
  }

  /** Open a standard confirmation dialog and resolve to `true` when confirmed or `false` when cancelled. */
  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>(resolve => {
      const ref = this.open<ConfirmDialogComponent, ConfirmDialogOptions, boolean>(ConfirmDialogComponent, {
        data: options,
        ariaLabel: options.title,
        maxWidth: '440px',
        closeOnBackdrop: options.closeOnBackdrop ?? true,
      });
      const origClose = ref.close;
      ref.close = (result?: boolean) => {
        origClose(result);
        resolve(result === true);
      };
    });
  }

  /** Open a prompt dialog with a text input and resolve to the entered string or `null` on cancel. */
  prompt(options: PromptDialogOptions): Promise<string | null> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.resolve(null);
    }
    return new Promise<string | null>(resolve => {
      const ref = this.open<PromptDialogComponent, PromptDialogOptions, string | null>(PromptDialogComponent, {
        data: options,
        ariaLabel: options.title,
        maxWidth: '460px',
        closeOnBackdrop: options.closeOnBackdrop ?? true,
      });
      const origClose = ref.close;
      ref.close = (result?: string | null) => {
        origClose(result);
        resolve(result ?? null);
      };
    });
  }
}
