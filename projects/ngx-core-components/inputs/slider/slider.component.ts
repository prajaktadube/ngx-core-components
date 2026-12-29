import { ChangeDetectionStrategy, Component, OnInit, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'ngx-slider',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-slider" [class.disabled]="disabled()">
      @if (label() || showValue()) {
        <div class="slider-header">
          @if (label()) {
            <label class="slider-label" [attr.for]="!range() ? sliderId : null">{{ label() }}</label>
          } @else {
            <span></span>
          }
          @if (showValue()) {
            <span class="slider-value-pill">{{ range() ? low() + ' – ' + high() : value() }}</span>
          }
        </div>
      }

      <div class="slider-track-wrap">
        <div class="slider-rail" aria-hidden="true"></div>
        @if (!range()) {
          <div class="slider-fill" [style.width.%]="pct()" aria-hidden="true"></div>
          <input
            type="range"
            class="slider-input"
            [id]="sliderId"
            [min]="min()"
            [max]="max()"
            [step]="step()"
            [value]="value()"
            [disabled]="disabled()"
            [attr.aria-label]="label() || 'Slider value'"
            (input)="onInput($event)"
          />
        } @else {
          <div class="slider-fill-range" [style.left.%]="lowPct()" [style.right.%]="highPct()" aria-hidden="true"></div>
          <input
            type="range"
            class="slider-input slider-thumb-only slider-low"
            [min]="min()"
            [max]="max()"
            [step]="step()"
            [value]="low()"
            [disabled]="disabled()"
            [attr.aria-label]="(label() || 'Range') + ' minimum'"
            (input)="onLow($event)"
          />
          <input
            type="range"
            class="slider-input slider-thumb-only slider-high"
            [min]="min()"
            [max]="max()"
            [step]="step()"
            [value]="high()"
            [disabled]="disabled()"
            [attr.aria-label]="(label() || 'Range') + ' maximum'"
            (input)="onHigh($event)"
          />
        }
      </div>

      @if (showTicks()) {
        <div class="slider-ticks" aria-hidden="true">
          <span>{{ min() }}</span>
          <span>{{ midpoint() }}</span>
          <span>{{ max() }}</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .ngx-slider {
        width: 100%;
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-slider.disabled {
        opacity: 0.55;
      }
      .slider-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
      }
      .slider-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
      }
      .slider-value-pill {
        font-size: 11px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-slider-thumb, var(--ngx-color-primary, #4f46e5));
      }
      .slider-track-wrap {
        position: relative;
        height: 28px;
        display: flex;
        align-items: center;
      }
      .slider-rail {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        transform: translateY(-50%);
        height: 6px;
        border-radius: 999px;
        background: var(--ngx-slider-track, var(--ngx-color-border, #e2e8f0));
        pointer-events: none;
        z-index: 1;
      }
      .slider-fill {
        position: absolute;
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        height: 6px;
        border-radius: 999px;
        background: var(--ngx-slider-thumb, var(--ngx-color-primary, #4f46e5));
        pointer-events: none;
        z-index: 2;
      }
      .slider-fill-range {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        height: 6px;
        border-radius: 999px;
        background: var(--ngx-slider-thumb, var(--ngx-color-primary, #4f46e5));
        pointer-events: none;
        z-index: 2;
      }
      .slider-input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 28px;
        margin: 0;
        -webkit-appearance: none;
        appearance: none;
        background: transparent;
        outline: none;
        cursor: pointer;
        z-index: 4;
      }
      .slider-thumb-only {
        pointer-events: none;
      }
      .slider-input::-webkit-slider-runnable-track {
        height: 6px;
        background: transparent;
        border: none;
      }
      .slider-input::-moz-range-track {
        height: 6px;
        background: transparent;
        border: none;
      }
      .slider-input::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 18px;
        height: 18px;
        margin-top: -6px;
        border-radius: 50%;
        background: #ffffff;
        border: 2.5px solid var(--ngx-slider-thumb, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.16);
        cursor: grab;
        pointer-events: auto;
        transition:
          transform 0.14s ease,
          box-shadow 0.14s ease;
      }
      .slider-input::-webkit-slider-thumb:hover {
        transform: scale(1.12);
        box-shadow: 0 0 0 5px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.18));
      }
      .slider-input:focus-visible::-webkit-slider-thumb {
        box-shadow: 0 0 0 6px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.25));
      }
      .slider-input::-webkit-slider-thumb:active {
        cursor: grabbing;
        transform: scale(1.06);
      }
      .slider-input::-moz-range-thumb {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #ffffff;
        border: 2.5px solid var(--ngx-slider-thumb, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.16);
        cursor: grab;
        pointer-events: auto;
        transition:
          transform 0.14s ease,
          box-shadow 0.14s ease;
      }
      .slider-input::-moz-range-thumb:hover {
        transform: scale(1.12);
        box-shadow: 0 0 0 5px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.18));
      }
      .slider-input:focus-visible::-moz-range-thumb {
        box-shadow: 0 0 0 6px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.25));
      }
      .slider-input:disabled {
        cursor: not-allowed;
      }
      .slider-input:disabled::-webkit-slider-thumb {
        cursor: not-allowed;
        box-shadow: none;
      }
      .slider-input.slider-low {
        z-index: 5;
      }
      .slider-input.slider-high {
        z-index: 4;
      }
      .slider-ticks {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--ngx-color-text-secondary, #94a3b8);
        margin-top: 2px;
      }
    `,
  ],
})
export class SliderComponent implements OnInit {
  private static nextId = 0;
  readonly sliderId = `ngx-slider-${SliderComponent.nextId++}`;
  label = input('');
  min = input(0);
  max = input(100);
  step = input(1);
  range = input(false);
  disabled = input(false);
  showValue = input(true);
  showTicks = input(false);

  /** Initial value for single-handle mode. */
  initialValue = input<number>(0);
  /** Initial low value for range mode. */
  initialLow = input<number>(20);
  /** Initial high value for range mode. */
  initialHigh = input<number>(80);

  value = signal(0);
  low = signal(20);
  high = signal(80);
  valueChange = output<number>();
  rangeChange = output<[number, number]>();

  ngOnInit(): void {
    this.value.set(this.clamp(this.initialValue(), this.min(), this.max()));
    this.low.set(this.clamp(this.initialLow(), this.min(), this.max()));
    this.high.set(this.clamp(this.initialHigh(), this.min(), this.max()));
  }

  midpoint = computed(() => Math.round((this.min() + this.max()) / 2));

  pct = computed(() => {
    const min = this.min();
    const max = this.max();
    const denom = Math.max(1, max - min);
    return ((this.clamp(this.value(), min, max) - min) / denom) * 100;
  });

  lowPct = computed(() => {
    const min = this.min();
    const max = this.max();
    const denom = Math.max(1, max - min);
    return ((this.clamp(this.low(), min, max) - min) / denom) * 100;
  });

  highPct = computed(() => {
    const min = this.min();
    const max = this.max();
    const denom = Math.max(1, max - min);
    return 100 - ((this.clamp(this.high(), min, max) - min) / denom) * 100;
  });

  private clamp(v: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, v));
  }

  private stepSize(): number {
    const step = this.step();
    return Number.isFinite(step) && step > 0 ? step : 1;
  }

  onInput(e: Event): void {
    const target = e.target as HTMLInputElement;
    const next = this.clamp(+target.value, this.min(), this.max());
    target.value = String(next);
    this.value.set(next);
    this.valueChange.emit(next);
  }

  onLow(e: Event): void {
    const target = e.target as HTMLInputElement;
    const min = this.min();
    const max = this.max();
    const step = this.stepSize();
    const currentHigh = this.clamp(this.high(), min, max);
    const upperBound = this.clamp(currentHigh - step, min, max);
    const nextLow = this.clamp(+target.value, min, upperBound);

    target.value = String(nextLow);
    this.low.set(nextLow);

    if (currentHigh !== this.high()) {
      this.high.set(currentHigh);
    }

    this.rangeChange.emit([nextLow, currentHigh]);
  }

  onHigh(e: Event): void {
    const target = e.target as HTMLInputElement;
    const min = this.min();
    const max = this.max();
    const step = this.stepSize();
    const currentLow = this.clamp(this.low(), min, max);
    const lowerBound = this.clamp(currentLow + step, min, max);
    const nextHigh = this.clamp(+target.value, lowerBound, max);

    target.value = String(nextHigh);
    this.high.set(nextHigh);

    if (currentLow !== this.low()) {
      this.low.set(currentLow);
    }

    this.rangeChange.emit([currentLow, nextHigh]);
  }
}
