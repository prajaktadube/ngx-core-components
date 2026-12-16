import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-home-hero-art',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hero-art" aria-hidden="true">
      <span class="art-orb orb-large"></span>
      <span class="art-orb orb-small"></span>
      <div class="dashboard-window">
        <div class="dashboard-rail">
          <span class="rail-logo">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M12 2.5 20.5 5.6 19.2 16.5 12 21.5 4.8 16.5 3.5 5.6 12 2.5Z" fill="#dd0031" />
              <path d="M12 5.4 7.7 15.6h1.9l.9-2.2h3l.9 2.2h1.9L12 5.4Zm0 3.7 1 2.6h-2l1-2.6Z" fill="#ffffff" />
            </svg>
          </span>
          <span></span><span></span><span></span><span></span><span></span>
        </div>
        <div class="dashboard-main">
          <div class="dashboard-toolbar"><span></span><span></span></div>
          <div class="dashboard-panels">
            <div class="chart-panel">
              <div class="panel-label"><span></span><span></span></div>
              <svg viewBox="0 0 310 96" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="heroAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#11bcae" stop-opacity="0.24" />
                    <stop offset="100%" stop-color="#11bcae" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <path class="chart-gridline" d="M0 22H310M0 48H310M0 74H310" />
                <path d="M4 71 48 53 89 60 132 34 174 49 218 22 262 36 306 11V94H4Z" fill="url(#heroAreaGrad)" />
                <path class="chart-line teal-line" d="M4 71 48 53 89 60 132 34 174 49 218 22 262 36 306 11" />
                <path class="chart-line blue-line" d="M4 83 48 70 89 78 132 57 174 65 218 49 262 57 306 42" />
                <circle cx="132" cy="34" r="3" />
                <circle cx="218" cy="22" r="3" />
                <circle cx="306" cy="11" r="3" />
              </svg>
            </div>
            <div class="donut-panel"><span class="donut-chart"></span><span></span><span></span></div>
          </div>
          <div class="dashboard-table">
            <div class="table-row"><i></i><span></span><span></span><span></span></div>
            <div class="table-row"><i class="dot-blue"></i><span></span><span></span><span></span></div>
            <div class="table-row"><i class="dot-amber"></i><span></span><span></span><span></span></div>
            <div class="table-row"><i></i><span></span><span></span><span></span></div>
          </div>
        </div>
      </div>
      <div class="floating-bars"><i></i><i></i><i></i><i></i><i></i></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        align-self: stretch;
      }

      .hero-art {
        position: relative;
        width: 100%;
        min-height: 244px;
      }

      .art-orb {
        position: absolute;
        display: block;
        border-radius: 50%;
        background: rgba(69, 217, 198, 0.17);
      }

      .orb-large {
        top: 40px;
        left: 3%;
        width: 185px;
        height: 185px;
      }

      .orb-small {
        top: 4px;
        right: 3%;
        width: 145px;
        height: 145px;
        background: rgba(56, 137, 255, 0.08);
      }

      .dashboard-window {
        position: absolute;
        inset: 10px 18px 10px 22px;
        display: grid;
        grid-template-columns: 48px minmax(0, 1fr);
        overflow: hidden;
        border: 1px solid var(--home-line);
        border-radius: 12px;
        background: var(--home-panel-bg);
        box-shadow: 0 15px 34px rgba(32, 63, 105, 0.16);
        transform: perspective(900px) rotateY(-5deg) rotateX(1deg);
      }

      .dashboard-rail {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 12px 0;
        background: #173253;
      }

      .dashboard-rail > span:not(.rail-logo) {
        width: 10px;
        height: 10px;
        border-radius: 3px;
        background: #54708f;
      }

      .dashboard-rail .rail-logo {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        margin-bottom: 2px;
      }

      .dashboard-rail .rail-logo svg {
        width: 22px;
        height: 22px;
      }

      .dashboard-main {
        min-width: 0;
        padding: 12px;
      }

      .dashboard-toolbar {
        display: flex;
        justify-content: space-between;
        margin-bottom: 10px;
      }

      .dashboard-toolbar span {
        width: 26%;
        height: 7px;
        border-radius: 8px;
        background: var(--home-muted-bar);
      }

      .dashboard-toolbar span:first-child {
        width: 43%;
        background: var(--home-line);
      }

      .dashboard-panels {
        display: grid;
        grid-template-columns: minmax(0, 1.7fr) minmax(75px, 0.8fr);
        gap: 8px;
      }

      .chart-panel,
      .donut-panel {
        min-width: 0;
        height: 98px;
        padding: 8px;
        border: 1px solid var(--home-panel-border);
        border-radius: 7px;
        background: var(--home-panel-bg);
      }

      .panel-label {
        display: flex;
        justify-content: space-between;
        margin-bottom: 4px;
      }

      .panel-label span {
        width: 30%;
        height: 5px;
        border-radius: 4px;
        background: var(--home-muted-bar);
      }

      .panel-label span:first-child {
        width: 44%;
      }

      .chart-panel svg {
        width: 100%;
        height: 68px;
        overflow: visible;
      }

      .chart-gridline {
        fill: none;
        stroke: var(--home-row-line);
        stroke-width: 1;
      }

      .chart-line {
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 2.5;
      }

      .teal-line {
        stroke: #11bcae;
      }

      .blue-line {
        stroke: #4386f7;
      }

      .chart-panel circle {
        fill: #11bcae;
        stroke: #ffffff;
        stroke-width: 1.5;
      }

      .donut-panel {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }

      .donut-chart {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: conic-gradient(#09b6aa 0 38%, #4386f7 38% 77%, #f3ae45 77% 89%, #dce6f3 89%);
        -webkit-mask: radial-gradient(circle, transparent 48%, #000 50%);
        mask: radial-gradient(circle, transparent 48%, #000 50%);
      }

      .donut-panel > span:not(.donut-chart) {
        width: 55%;
        height: 4px;
        border-radius: 4px;
        background: var(--home-muted-bar);
      }

      .dashboard-table {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 9px;
        padding: 8px;
        border: 1px solid var(--home-panel-border);
        border-radius: 7px;
        background: var(--home-panel-bg);
      }

      .table-row {
        display: grid;
        grid-template-columns: 10px 1.2fr 0.9fr 0.6fr;
        align-items: center;
        gap: 7px;
      }

      .table-row i {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #12bcae;
      }

      .table-row i.dot-blue {
        background: #4386f7;
      }

      .table-row i.dot-amber {
        background: #f3ae45;
      }

      .table-row span {
        height: 5px;
        border-radius: 4px;
        background: var(--home-muted-bar);
      }

      .floating-bars {
        position: absolute;
        right: 0;
        bottom: 16px;
        display: flex;
        align-items: end;
        gap: 8px;
        height: 62px;
        padding: 10px 14px;
        border: 1px solid var(--home-art-border);
        border-radius: 9px;
        background: var(--home-art-bg);
        box-shadow: 0 8px 20px rgba(30, 65, 110, 0.14);
      }

      .floating-bars i {
        width: 12px;
        height: 18px;
        border-radius: 3px 3px 0 0;
        background: #31c6bb;
      }

      .floating-bars i:nth-child(2) {
        height: 26px;
      }
      .floating-bars i:nth-child(3) {
        height: 33px;
      }
      .floating-bars i:nth-child(4) {
        height: 41px;
      }
      .floating-bars i:nth-child(5) {
        height: 47px;
      }

      :host-context(body.dark-theme) .dashboard-window {
        box-shadow: 0 18px 36px rgba(2, 6, 23, 0.55);
      }

      @media (max-width: 820px) {
        .hero-art {
          min-height: 210px;
          margin-top: 12px;
        }

        .dashboard-window {
          inset: 5px 24px 8px 18px;
        }

        .floating-bars {
          right: 6px;
        }
      }

      @media (max-width: 600px) {
        .hero-art {
          min-height: 174px;
        }

        .dashboard-window {
          inset: 3px 14px 5px 8px;
          grid-template-columns: 36px minmax(0, 1fr);
        }

        .dashboard-main {
          padding: 8px;
        }

        .chart-panel,
        .donut-panel {
          height: 78px;
        }

        .chart-panel svg {
          height: 50px;
        }

        .dashboard-table {
          margin-top: 6px;
          gap: 4px;
          padding: 5px;
        }

        .table-row {
          gap: 4px;
        }

        .floating-bars {
          right: 0;
          bottom: 5px;
          height: 48px;
          gap: 5px;
          padding: 7px 9px;
        }

        .floating-bars i {
          width: 8px;
        }
      }
    `,
  ],
})
export class HomeHeroArtComponent {}
