import { Component, input } from '@angular/core';

export type HomeNewPreviewKind = 'flow' | 'query' | 'sheet' | 'pdf';

@Component({
  selector: 'app-home-new-preview',
  standalone: true,
  template: `
    @if (kind() === 'flow') {
      <svg class="mini-flow" viewBox="0 0 240 84" preserveAspectRatio="xMidYMid meet">
        <path d="M68 24 C100 24 94 58 124 58" class="mf-edge mf-edge-teal" />
        <path d="M68 24 C100 24 96 22 124 22" class="mf-edge mf-edge-blue" />
        <path d="M178 22 C192 22 194 40 202 40" class="mf-edge mf-edge-purple" />
        <path d="M178 58 C192 58 194 40 202 40" class="mf-edge mf-edge-teal" />
        <rect x="8" y="10" width="60" height="28" rx="6" class="mf-node" />
        <rect x="8" y="10" width="5" height="28" rx="3" fill="#10b981" />
        <rect x="19" y="20" width="38" height="4" rx="2" class="mf-bar" />
        <rect x="19" y="28" width="24" height="3" rx="1.5" class="mf-bar-muted" />
        <rect x="124" y="8" width="54" height="28" rx="6" class="mf-node" />
        <rect x="124" y="8" width="5" height="28" rx="3" fill="#3b82f6" />
        <rect x="135" y="18" width="34" height="4" rx="2" class="mf-bar" />
        <rect x="135" y="26" width="22" height="3" rx="1.5" class="mf-bar-muted" />
        <rect x="124" y="44" width="54" height="28" rx="6" class="mf-node" />
        <rect x="124" y="44" width="5" height="28" rx="3" fill="#7c3aed" />
        <rect x="135" y="54" width="32" height="4" rx="2" class="mf-bar" />
        <rect x="135" y="62" width="20" height="3" rx="1.5" class="mf-bar-muted" />
        <circle cx="214" cy="40" r="14" class="mf-node" />
        <circle cx="214" cy="40" r="5" fill="#0db5a8" />
      </svg>
    } @else if (kind() === 'query') {
      <div class="mini-query">
        <div class="mq-row">
          <span class="mq-comb">AND</span>
          <span class="mq-chip">tier</span>
          <span class="mq-op">=</span>
          <span class="mq-val">enterprise</span>
        </div>
        <div class="mq-row mq-indent">
          <span class="mq-comb mq-or">OR</span>
          <span class="mq-chip">arr</span>
          <span class="mq-op">&ge;</span>
          <span class="mq-val">25000</span>
        </div>
        <div class="mq-sql">WHERE tier = 'enterprise'</div>
      </div>
    } @else if (kind() === 'sheet') {
      <div class="mini-sheet">
        <div class="ms-row ms-head"><span></span><span>A</span><span>B</span><span>C</span></div>
        <div class="ms-row"><span class="ms-idx">1</span><span>Q1</span><span>120</span><span>140</span></div>
        <div class="ms-row">
          <span class="ms-idx">2</span><span>Q2</span><span class="ms-sel">185</span><span>210</span>
        </div>
        <div class="ms-fx">fx =SUM(B1:B2)</div>
      </div>
    } @else {
      <div class="mini-pdf">
        <div class="mp-thumb"><i></i><i></i><i></i></div>
        <div class="mp-page">
          <div class="mp-line mp-title"></div>
          <div class="mp-line"></div>
          <div class="mp-line mp-hl"></div>
          <div class="mp-line mp-short"></div>
        </div>
        <span class="mp-note" aria-hidden="true"></span>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .mini-flow {
        width: 100%;
        height: 100%;
        padding: 4px 6px;
      }

      .mf-edge {
        fill: none;
        stroke-width: 1.8;
        stroke-linecap: round;
      }

      .mf-edge-teal {
        stroke: #0db5a8;
      }
      .mf-edge-blue {
        stroke: #3b82f6;
      }
      .mf-edge-purple {
        stroke: #7c3aed;
      }

      .mf-node {
        fill: var(--home-panel-bg);
        stroke: var(--home-line);
        stroke-width: 1.1;
      }

      .mf-bar {
        fill: var(--home-ink);
        opacity: 0.55;
      }

      .mf-bar-muted {
        fill: var(--home-muted);
        opacity: 0.35;
      }

      .mini-query {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        height: 100%;
        padding: 8px 10px;
      }

      .mq-row {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 8px;
        white-space: nowrap;
        overflow: hidden;
      }

      .mq-indent {
        margin-left: 12px;
      }

      .mq-comb {
        padding: 2px 5px;
        border-radius: 4px;
        background: #0db5a8;
        color: #fff;
        font-weight: 800;
      }

      .mq-or {
        background: #7c3aed;
      }

      .mq-chip,
      .mq-val {
        padding: 2px 5px;
        border: 1px solid var(--home-line);
        border-radius: 4px;
        background: var(--home-panel-bg);
        color: var(--home-ink);
        font-weight: 600;
      }

      .mq-op {
        color: var(--home-muted);
        font-weight: 800;
      }

      .mq-sql {
        margin-top: 2px;
        padding: 3px 6px;
        border-radius: 4px;
        background: var(--home-soft);
        color: var(--home-chip-fg);
        font-family: 'SFMono-Regular', Consolas, monospace;
        font-size: 7.5px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .mini-sheet {
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 5px 7px;
        gap: 1px;
      }

      .ms-row {
        display: grid;
        grid-template-columns: 20px repeat(3, minmax(0, 1fr));
        font-size: 8px;
        color: var(--home-muted);
      }

      .ms-row > span {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 19px;
        border: 1px solid var(--home-row-line);
        background: var(--home-panel-bg);
      }

      .ms-head > span,
      .ms-idx {
        background: var(--home-soft) !important;
        color: var(--home-ink);
        font-weight: 700;
      }

      .ms-sel {
        border-color: #0db5a8 !important;
        box-shadow: inset 0 0 0 1px #0db5a8;
        color: var(--home-ink);
        font-weight: 700;
      }

      .ms-fx {
        margin-top: auto;
        padding: 2px 5px;
        border-radius: 4px;
        background: var(--home-soft);
        color: var(--home-chip-fg);
        font-family: 'SFMono-Regular', Consolas, monospace;
        font-size: 7.5px;
        font-weight: 600;
      }

      .mini-pdf {
        position: relative;
        display: grid;
        grid-template-columns: 28px minmax(0, 1fr);
        gap: 8px;
        height: 100%;
        padding: 9px 12px;
        align-items: center;
      }

      .mp-thumb {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .mp-thumb i {
        display: block;
        height: 18px;
        border: 1px solid var(--home-line);
        border-radius: 3px;
        background: var(--home-panel-bg);
      }

      .mp-thumb i:first-child {
        border-color: #3b82f6;
      }

      .mp-page {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        height: 100%;
        padding: 8px 10px;
        border: 1px solid var(--home-line);
        border-radius: 4px;
        background: var(--home-panel-bg);
      }

      .mp-line {
        height: 5px;
        border-radius: 3px;
        background: var(--home-muted-bar);
      }

      .mp-title {
        width: 55%;
        height: 7px;
        background: var(--home-ink);
        opacity: 0.45;
      }

      .mp-hl {
        width: 82%;
        background: rgba(250, 204, 21, 0.55);
      }

      .mp-short {
        width: 44%;
      }

      .mp-note {
        position: absolute;
        top: 16px;
        right: 18px;
        width: 10px;
        height: 10px;
        border-radius: 2px;
        background: #f59e0b;
        box-shadow: 0 2px 5px rgba(245, 158, 11, 0.4);
      }
    `,
  ],
})
export class HomeNewPreviewComponent {
  readonly kind = input.required<HomeNewPreviewKind>();
}
