import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EXAMPLE_CARDS, FEATURED_COMPONENTS } from './home.data';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="home-page">
      <section class="hero-panel" aria-labelledby="home-heading">
        <div class="hero-copy">
          <span class="hero-eyebrow">Angular 19–21 UI Library</span>
          <h1 id="home-heading">Build complex Angular applications faster</h1>
          <p>Enterprise UI components, data grids, native SVG charts, and workflow building blocks.</p>

          <div class="install-command">
            <span class="command-prompt" aria-hidden="true">&gt;_</span>
            <code>npm install ngx-core-components</code>
            <button type="button" class="copy-command" (click)="copyInstallCommand()">
              {{ copyState() === 'copied' ? 'Copied ✓' : copyState() === 'error' ? 'Failed' : 'Copy' }}
            </button>
          </div>
          <span class="copy-status" aria-live="polite">
            @if (copyState() === 'copied') {
              Install command copied to clipboard.
            } @else if (copyState() === 'error') {
              Could not copy automatically. Select the command to copy it.
            }
          </span>

          <div class="hero-actions">
            <a
              class="button button-primary"
              routerLink="/home"
              fragment="featured-components"
              (click)="scrollToSection('featured-components')"
            >
              Explore components <span aria-hidden="true">→</span>
            </a>
            <a class="button button-secondary" routerLink="/getting-started">Get started</a>
          </div>
        </div>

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
      </section>

      <section class="featured-section" id="featured-components" aria-labelledby="featured-heading">
        <div class="section-heading">
          <div>
            <h2 id="featured-heading">Featured Components</h2>
            <p>Start with the building blocks developers reach for most.</p>
          </div>
          <a
            routerLink="/home"
            fragment="explore-examples"
            class="text-link"
            (click)="scrollToSection('explore-examples')"
          >
            Browse examples <span aria-hidden="true">→</span>
          </a>
        </div>

        <div class="featured-grid">
          @for (card of featuredComponents; track card.path) {
            <a class="feature-card" [routerLink]="card.path">
              <div class="feature-title">
                <span class="feature-icon" aria-hidden="true">{{ card.icon }}</span>
                <div>
                  <h3>{{ card.title }}</h3>
                  <p>{{ card.description }}</p>
                </div>
                <span class="feature-arrow" aria-hidden="true">→</span>
              </div>

              <div class="component-preview" [class]="'preview-' + card.preview" aria-hidden="true">
                @if (card.preview === 'grid') {
                  <div class="mini-grid">
                    <div class="mini-grid-row mini-grid-head">
                      <span>Name</span><span>Status</span><span>Priority</span><span>Date</span>
                    </div>
                    <div class="mini-grid-row">
                      <span>Project Alpha</span>
                      <span><i class="status-dot dot-green"></i>Active</span>
                      <span>High</span>
                      <span>Apr 24</span>
                    </div>
                    <div class="mini-grid-row">
                      <span>Project Beta</span>
                      <span><i class="status-dot dot-blue"></i>In Progress</span>
                      <span>Medium</span>
                      <span>Apr 22</span>
                    </div>
                    <div class="mini-grid-row">
                      <span>Project Gamma</span>
                      <span><i class="status-dot dot-slate"></i>Completed</span>
                      <span>Low</span>
                      <span>Apr 20</span>
                    </div>
                  </div>
                } @else if (card.preview === 'timeline') {
                  <div class="mini-timeline">
                    <div class="timeline-row">
                      <span class="timeline-task">Planning</span>
                      <div class="timeline-track"><i class="timeline-bar bar-one"></i></div>
                    </div>
                    <div class="timeline-row">
                      <span class="timeline-task">Development</span>
                      <div class="timeline-track"><i class="timeline-bar bar-two"></i></div>
                    </div>
                    <div class="timeline-row">
                      <span class="timeline-task">Testing</span>
                      <div class="timeline-track"><i class="timeline-bar bar-three"></i></div>
                    </div>
                    <div class="timeline-row">
                      <span class="timeline-task">Deployment</span>
                      <div class="timeline-track"><i class="timeline-bar bar-four"></i></div>
                    </div>
                  </div>
                } @else if (card.preview === 'chart') {
                  <div class="mini-chart-wrap">
                    <div class="mini-chart-y"><span>50</span><span>40</span><span>30</span><span>20</span></div>
                    <svg class="mini-chart" viewBox="0 0 240 68" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="miniAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#0db5a8" stop-opacity="0.22" />
                          <stop offset="100%" stop-color="#0db5a8" stop-opacity="0" />
                        </linearGradient>
                      </defs>
                      <path d="M0 14H240M0 32H240M0 50H240" />
                      <polygon
                        points="4,54 36,42 68,47 104,22 140,33 176,14 210,25 236,9 236,66 4,66"
                        fill="url(#miniAreaGrad)"
                      />
                      <polyline class="mini-chart-teal" points="4,54 36,42 68,47 104,22 140,33 176,14 210,25 236,9" />
                      <polyline class="mini-chart-blue" points="4,61 36,53 68,57 104,44 140,49 176,36 210,43 236,31" />
                      <circle cx="104" cy="22" r="2.8" />
                      <circle cx="176" cy="14" r="2.8" />
                      <circle cx="236" cy="9" r="2.8" />
                    </svg>
                  </div>
                } @else {
                  <div class="mini-form">
                    <span class="mini-form-label">Full Name <em>*</em></span>
                    <div class="mini-form-input">Enter your name</div>
                    <span class="mini-form-label">Email Address <em>*</em></span>
                    <div class="mini-form-input">you&#64;example.com</div>
                  </div>
                }
              </div>
            </a>
          }
        </div>
      </section>

      <section class="examples-section" id="explore-examples" aria-label="Explore use cases">
        @for (card of exampleCards; track card.path) {
          <a class="example-card" [class]="'example-' + card.kind" [routerLink]="card.path">
            <div class="example-copy">
              <span class="example-icon" aria-hidden="true">{{ card.icon }}</span>
              <h3>{{ card.title }}</h3>
              <p>{{ card.description }}</p>
              <span class="example-link">{{ card.ctaLabel }} <span aria-hidden="true">→</span></span>
            </div>
            <div class="example-art" aria-hidden="true">
              @if (card.kind === 'dashboard') {
                <div class="art-map"><i></i><i></i><i></i><i></i><i></i><i></i></div>
                <div class="art-donut"></div>
                <div class="art-sparkline"><i></i><i></i><i></i><i></i><i></i></div>
              } @else if (card.kind === 'project') {
                <div class="art-project-rows"><i></i><i></i><i></i><i></i></div>
                <div class="art-project-bars"><i></i><i></i><i></i><i></i></div>
              } @else {
                <div class="art-chat-header">
                  <span class="bot-avatar">🤖</span>
                  <span class="bot-bar"></span>
                </div>
                <div class="art-chat-bubble bubble-one"></div>
                <div class="art-chat-bubble bubble-two"></div>
                <div class="art-chat-bubble bubble-three"></div>
              }
            </div>
          </a>
        }
      </section>

      <footer class="proof-strip" aria-label="Library highlights">
        <div><span class="proof-angular" aria-hidden="true">A</span><span>Angular 19–21 Compatibility</span></div>
        <div><span class="proof-standalone" aria-hidden="true">✦</span><span>Accessibility Ready</span></div>
        <div><span class="proof-tree" aria-hidden="true">♧</span><span>Tree-Shaking Optimized</span></div>
        <div><span class="proof-license" aria-hidden="true">⚖</span><span>MIT License</span></div>
      </footer>
    </main>
  `,
  styles: [
    `
      :host {
        --home-ink: #11264b;
        --home-muted: #405675;
        --home-line: #dce6f2;
        --home-surface: #ffffff;
        --home-soft: #f3f7fc;
        --home-preview-bg: #f8fafd;
        --home-preview-border: #e7edf5;
        --home-panel-bg: #ffffff;
        --home-panel-border: #ebf0f7;
        --home-muted-bar: #e5ecf5;
        --home-row-line: #edf1f7;
        --home-chip-bg: #e7f8f6;
        --home-chip-fg: #079a95;
        --home-arrow-bg: #edf4ff;
        --home-arrow-fg: #315a9a;
        --home-ex-1: linear-gradient(105deg, #eff7ff 0%, #f6f8ff 62%, #e8f2ff 100%);
        --home-ex-2: linear-gradient(105deg, #f3efff 0%, #faf8ff 58%, #ede7ff 100%);
        --home-ex-3: linear-gradient(105deg, #f1f7ff 0%, #f7f9ff 60%, #e5edff 100%);
        --home-art-bg: rgba(255, 255, 255, 0.9);
        --home-art-border: #dce6f1;
        --home-teal: #08aaa0;
        --home-blue: #377df3;
        display: block;
        min-height: 100%;
      }

      .home-page {
        display: flex;
        flex-direction: column;
        gap: 22px;
        width: min(100%, 1500px);
        margin: 0 auto;
        padding: 24px 28px 26px;
        color: var(--home-ink);
      }

      .hero-panel {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
        align-items: center;
        min-height: 290px;
        padding: 28px 26px 28px 32px;
        overflow: hidden;
        border: 1px solid #e6edf7;
        border-radius: 16px;
        background:
          radial-gradient(ellipse at 83% 85%, rgba(12, 191, 176, 0.14), transparent 36%),
          linear-gradient(110deg, #ffffff 12%, #f8fbff 65%, #eff7ff 100%);
      }

      .hero-copy {
        position: relative;
        z-index: 1;
        max-width: 480px;
      }

      .hero-eyebrow {
        display: inline-flex;
        margin-bottom: 10px;
        color: #078e89;
        font-size: 11.5px;
        font-weight: 750;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      h1,
      h2,
      h3,
      p {
        margin-top: 0;
      }

      h1 {
        max-width: 520px;
        margin-bottom: 12px;
        color: var(--home-ink);
        font-family: var(--ngx-heading-font-family);
        font-size: clamp(2.15rem, 3.35vw, 3.15rem);
        font-weight: 800;
        letter-spacing: -0.045em;
        line-height: 1.05;
      }

      .hero-copy > p {
        max-width: 430px;
        margin-bottom: 18px;
        color: var(--home-muted);
        font-size: 15px;
        line-height: 1.5;
      }

      .install-command {
        display: flex;
        align-items: center;
        gap: 12px;
        width: min(100%, 408px);
        min-height: 44px;
        padding: 0 10px 0 14px;
        border: 1px solid #d5e0ef;
        border-radius: 9px;
        background: #10294d;
        box-shadow: 0 7px 18px rgba(18, 42, 75, 0.12);
        color: #f6f9ff;
      }

      .command-prompt {
        color: #68d5cb;
        font-size: 12.5px;
        font-weight: 800;
      }

      .install-command code {
        flex: 1;
        overflow: hidden;
        font-family: 'SFMono-Regular', Consolas, monospace;
        font-size: 12.5px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .copy-command {
        min-width: 48px;
        padding: 5px 9px;
        border: 0;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.08);
        color: #e2ecf8;
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s ease;
      }

      .copy-command:hover,
      .copy-command:focus-visible {
        outline: none;
        background: rgba(255, 255, 255, 0.2);
      }

      .copy-status {
        display: block;
        min-height: 18px;
        margin-top: 4px;
        color: #078e89;
        font-size: 11.5px;
      }

      .hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 8px;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 40px;
        padding: 0 18px;
        border: 1px solid transparent;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
        transition:
          transform 0.18s ease,
          box-shadow 0.18s ease,
          background 0.18s ease;
      }

      .button:hover {
        transform: translateY(-1px);
      }

      .button:focus-visible,
      .feature-card:focus-visible,
      .example-card:focus-visible,
      .text-link:focus-visible {
        outline: 3px solid rgba(8, 170, 160, 0.4);
        outline-offset: 3px;
      }

      .button-primary {
        background: linear-gradient(115deg, #06ad9e, #0ab89e);
        box-shadow: 0 5px 14px rgba(8, 169, 158, 0.22);
        color: #ffffff;
      }

      .button-primary:hover {
        box-shadow: 0 7px 18px rgba(8, 169, 158, 0.32);
      }

      .button-secondary {
        border-color: #9aacc4;
        background: rgba(255, 255, 255, 0.85);
        color: #172d50;
      }

      .hero-art {
        position: relative;
        align-self: stretch;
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

      .featured-section {
        display: flex;
        flex-direction: column;
        gap: 14px;
        scroll-margin-top: 18px;
      }

      .section-heading {
        display: flex;
        align-items: end;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--home-line);
      }

      .section-heading h2 {
        margin-bottom: 4px;
        color: var(--home-ink);
        font-family: var(--ngx-heading-font-family);
        font-size: 21px;
        font-weight: 780;
        letter-spacing: -0.025em;
      }

      .section-heading p {
        margin-bottom: 0;
        color: var(--home-muted);
        font-size: 13px;
      }

      .text-link {
        flex-shrink: 0;
        color: #087f82;
        font-size: 12.5px;
        font-weight: 700;
        text-decoration: none;
      }

      .text-link:hover {
        color: #065e63;
      }

      .featured-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
      }

      .feature-card {
        min-width: 0;
        padding: 15px;
        border: 1px solid var(--home-line);
        border-radius: 12px;
        background: var(--home-surface);
        box-shadow: 0 2px 6px rgba(25, 56, 96, 0.04);
        color: inherit;
        text-decoration: none;
        transition:
          transform 0.18s ease,
          border-color 0.18s ease,
          box-shadow 0.18s ease;
      }

      .feature-card:hover {
        transform: translateY(-2px);
        border-color: rgba(8, 169, 158, 0.55);
        box-shadow: 0 8px 20px rgba(25, 56, 96, 0.1);
      }

      .feature-title {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        min-height: 54px;
      }

      .feature-icon {
        display: inline-flex;
        width: 34px;
        height: 34px;
        flex: 0 0 34px;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        background: var(--home-chip-bg);
        color: var(--home-chip-fg);
        font-size: 18px;
        font-weight: 800;
      }

      .feature-title > div {
        min-width: 0;
        flex: 1;
      }

      .feature-title h3 {
        margin: 0 0 3px;
        color: var(--home-ink);
        font-size: 14px;
        font-weight: 750;
      }

      .feature-title p {
        display: -webkit-box;
        overflow: hidden;
        margin: 0;
        color: var(--home-muted);
        font-size: 12px;
        line-height: 1.4;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }

      .feature-arrow {
        display: inline-flex;
        width: 24px;
        height: 24px;
        flex: 0 0 24px;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: var(--home-arrow-bg);
        color: var(--home-arrow-fg);
        font-size: 12px;
      }

      .component-preview {
        position: relative;
        height: 92px;
        margin-top: 12px;
        overflow: hidden;
        border: 1px solid var(--home-preview-border);
        border-radius: 8px;
        background: var(--home-preview-bg);
      }

      .mini-grid {
        display: flex;
        flex-direction: column;
        padding: 4px 8px;
      }

      .mini-grid-row {
        display: grid;
        grid-template-columns: 1.35fr 1.25fr 0.85fr 0.75fr;
        align-items: center;
        gap: 6px;
        min-height: 20px;
        border-bottom: 1px solid var(--home-row-line);
        color: var(--home-muted);
        font-size: 8.5px;
        white-space: nowrap;
      }

      .mini-grid-row > span {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .mini-grid-head {
        min-height: 18px;
        background: var(--home-soft);
        border-radius: 4px 4px 0 0;
        color: var(--home-ink);
        font-weight: 700;
        padding: 0 4px;
      }

      .mini-grid-row:last-child {
        border-bottom: none;
      }

      .mini-grid-row > span:nth-child(2) {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .status-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        flex-shrink: 0;
      }

      .dot-green {
        background: #10b981;
      }
      .dot-blue {
        background: #3b82f6;
      }
      .dot-slate {
        background: #94a3b8;
      }

      .mini-timeline {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        height: 100%;
        padding: 6px 8px;
      }

      .timeline-row {
        display: grid;
        grid-template-columns: 56px minmax(0, 1fr);
        align-items: center;
        gap: 6px;
        flex: 1;
        border-bottom: 1px solid var(--home-row-line);
      }

      .timeline-row:last-child {
        border-bottom: none;
      }

      .timeline-task {
        color: var(--home-muted);
        font-size: 8.5px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .timeline-track {
        position: relative;
        height: 10px;
        background: repeating-linear-gradient(90deg, transparent 0 24px, var(--home-row-line) 25px 26px);
      }

      .timeline-bar {
        position: absolute;
        top: 2px;
        height: 6px;
        border-radius: 4px;
        background: #31c4b8;
      }

      .bar-one {
        left: 6%;
        width: 34%;
      }
      .bar-two {
        left: 26%;
        width: 48%;
        background: #5597f5;
      }
      .bar-three {
        left: 52%;
        width: 32%;
        background: #9b79ea;
      }
      .bar-four {
        left: 72%;
        width: 24%;
        background: #45c797;
      }

      .mini-chart-wrap {
        display: grid;
        grid-template-columns: 18px minmax(0, 1fr);
        align-items: stretch;
        height: 100%;
        padding: 8px 8px 6px 6px;
      }

      .mini-chart-y {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        color: var(--home-muted);
        font-size: 7.5px;
        text-align: right;
        padding-right: 4px;
      }

      .mini-chart {
        width: 100%;
        height: 100%;
      }

      .mini-chart path {
        fill: none;
        stroke: var(--home-row-line);
        stroke-width: 1;
      }

      .mini-chart polyline {
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 2.3;
      }

      .mini-chart-teal {
        stroke: #0db5a8;
      }
      .mini-chart-blue {
        stroke: #4a87f1;
      }

      .mini-chart circle {
        fill: #0db5a8;
        stroke: #ffffff;
        stroke-width: 1.2;
      }

      .mini-form {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 3px;
        height: 100%;
        padding: 6px 10px;
      }

      .mini-form-label {
        color: var(--home-muted);
        font-size: 8.5px;
        font-weight: 600;
      }

      .mini-form-label em {
        font-style: normal;
        color: #ef4444;
      }

      .mini-form-input {
        display: flex;
        align-items: center;
        height: 20px;
        padding: 0 7px;
        border: 1px solid var(--home-line);
        border-radius: 5px;
        background: var(--home-panel-bg);
        color: var(--home-muted);
        font-size: 8.5px;
      }

      .examples-section {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        scroll-margin-top: 18px;
      }

      .example-card {
        position: relative;
        display: flex;
        min-height: 136px;
        overflow: hidden;
        padding: 16px;
        border: 1px solid var(--home-line);
        border-radius: 12px;
        background: var(--home-ex-1);
        color: inherit;
        text-decoration: none;
        transition:
          transform 0.18s ease,
          box-shadow 0.18s ease;
      }

      .example-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(25, 56, 96, 0.1);
      }

      .example-project {
        background: var(--home-ex-2);
      }

      .example-ai {
        background: var(--home-ex-3);
      }

      .example-copy {
        position: relative;
        z-index: 1;
        width: 58%;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }

      .example-icon {
        display: inline-flex;
        width: 26px;
        height: 26px;
        align-items: center;
        justify-content: center;
        margin-bottom: 7px;
        border-radius: 7px;
        background: #d9f5f0;
        color: #079a95;
        font-size: 14px;
        font-weight: 800;
      }

      .example-project .example-icon {
        background: #e8e0ff;
        color: #7657d8;
      }

      .example-ai .example-icon {
        background: #dfe9ff;
        color: #365fc2;
      }

      .example-copy h3 {
        margin: 0 0 4px;
        color: var(--home-ink);
        font-size: 14px;
        font-weight: 750;
      }

      .example-copy p {
        max-width: 215px;
        margin: 0 0 10px;
        color: var(--home-muted);
        font-size: 12px;
        line-height: 1.4;
      }

      .example-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: auto;
        padding: 6px 11px;
        border-radius: 6px;
        background: #07aa9e;
        color: #ffffff;
        font-size: 11.5px;
        font-weight: 700;
      }

      .example-project .example-link {
        background: #795ce0;
      }
      .example-ai .example-link {
        background: #2f61bd;
      }

      .example-art {
        position: absolute;
        top: 14px;
        right: 12px;
        bottom: 12px;
        width: 38%;
        opacity: 0.96;
      }

      .art-map,
      .art-project-rows,
      .art-chat-header,
      .art-chat-bubble,
      .art-sparkline,
      .art-donut {
        border-color: var(--home-art-border);
        background: var(--home-art-bg);
      }

      .art-map {
        position: absolute;
        inset: 6px 16px 10px 2px;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 3px;
        padding: 6px;
        border: 1px solid var(--home-art-border);
        border-radius: 7px;
        transform: rotate(-3deg);
      }

      .art-map i {
        border-radius: 4px;
        background: var(--home-muted-bar);
      }

      .art-map i:nth-child(2),
      .art-map i:nth-child(4) {
        background: #bbebe4;
      }

      .art-donut {
        position: absolute;
        top: 6px;
        right: 0;
        width: 38px;
        height: 38px;
        border: 7px solid #4285f4;
        border-right-color: #f0ad43;
        border-bottom-color: #16b6aa;
        border-radius: 50%;
      }

      .art-sparkline {
        position: absolute;
        right: 0;
        bottom: 6px;
        display: flex;
        align-items: end;
        gap: 3px;
        height: 34px;
        padding: 5px;
        border-radius: 5px;
        box-shadow: 0 3px 8px rgba(15, 23, 42, 0.08);
      }

      .art-sparkline i {
        width: 6px;
        height: 10px;
        border-radius: 2px 2px 0 0;
        background: #2fc2b6;
      }

      .art-sparkline i:nth-child(2) {
        height: 15px;
      }
      .art-sparkline i:nth-child(3) {
        height: 22px;
      }
      .art-sparkline i:nth-child(4) {
        height: 17px;
      }
      .art-sparkline i:nth-child(5) {
        height: 26px;
      }

      .art-project-rows {
        position: absolute;
        inset: 4px 0 4px 2px;
        display: flex;
        flex-direction: column;
        justify-content: space-around;
        padding: 6px;
        border: 1px solid var(--home-art-border);
        border-radius: 7px;
      }

      .art-project-rows i {
        width: 100%;
        height: 1px;
        background: var(--home-row-line);
      }

      .art-project-bars {
        position: absolute;
        inset: 10px 6px 10px 14px;
      }

      .art-project-bars i {
        position: absolute;
        width: 38%;
        height: 7px;
        border-radius: 4px;
        background: #21bdb0;
      }

      .art-project-bars i:nth-child(1) {
        top: 6px;
        left: 16%;
      }
      .art-project-bars i:nth-child(2) {
        top: 24px;
        left: 38%;
        background: #5592ef;
      }
      .art-project-bars i:nth-child(3) {
        top: 42px;
        left: 10%;
        background: #9876e8;
      }
      .art-project-bars i:nth-child(4) {
        top: 60px;
        left: 48%;
        background: #48c58f;
      }

      .art-chat-header {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 26px;
        padding: 4px 7px;
        border-radius: 7px 7px 0 0;
      }

      .bot-avatar {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #e2ecff;
        font-size: 11px;
      }

      .bot-bar {
        width: 50%;
        height: 5px;
        border-radius: 4px;
        background: var(--home-muted-bar);
      }

      .art-chat-bubble {
        position: absolute;
        height: 11px;
        border-radius: 6px;
      }

      .bubble-one {
        top: 34px;
        left: 4px;
        width: 66%;
      }
      .bubble-two {
        top: 52px;
        right: 3px;
        width: 62%;
        background: #cfe0ff;
      }
      .bubble-three {
        top: 70px;
        left: 4px;
        width: 52%;
      }

      .proof-strip {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        align-items: center;
        min-height: 48px;
        border: 1px solid var(--home-line);
        border-radius: 10px;
        background: var(--home-surface);
      }

      .proof-strip > div {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-width: 0;
        padding: 10px 12px;
        color: var(--home-muted);
        font-size: 12.5px;
        font-weight: 650;
      }

      .proof-strip > div + div {
        border-left: 1px solid var(--home-line);
      }

      .proof-angular,
      .proof-standalone,
      .proof-tree,
      .proof-license {
        font-size: 16px;
        font-weight: 800;
      }

      .proof-angular {
        color: #dc3152;
      }
      .proof-standalone {
        color: #337df1;
      }
      .proof-tree {
        color: #26894d;
      }
      .proof-license {
        color: #475569;
      }

      :host-context(body.dark-theme) {
        --home-ink: #f1f5f9;
        --home-muted: #94a3b8;
        --home-line: #23324a;
        --home-surface: #131f33;
        --home-soft: #1a2940;
        --home-preview-bg: #0f1829;
        --home-preview-border: #23324a;
        --home-panel-bg: #142238;
        --home-panel-border: #23324a;
        --home-muted-bar: #263854;
        --home-row-line: #1f2e45;
        --home-chip-bg: rgba(20, 184, 166, 0.16);
        --home-chip-fg: #2dd4bf;
        --home-arrow-bg: #1b2c47;
        --home-arrow-fg: #93c5fd;
        --home-ex-1: linear-gradient(105deg, #112435 0%, #142135 62%, #12293e 100%);
        --home-ex-2: linear-gradient(105deg, #1c1936 0%, #171b30 58%, #221d42 100%);
        --home-ex-3: linear-gradient(105deg, #13213b 0%, #142034 60%, #172a4c 100%);
        --home-art-bg: rgba(19, 31, 51, 0.92);
        --home-art-border: #2a3b56;

        .hero-panel {
          border-color: var(--home-line);
          background:
            radial-gradient(ellipse at 83% 85%, rgba(12, 191, 176, 0.14), transparent 36%),
            linear-gradient(110deg, #101a2c 12%, #142136 65%, #17273f 100%);
        }

        .hero-eyebrow,
        .copy-status,
        .text-link {
          color: #2dd4bf;
        }

        .button-secondary {
          border-color: #334663;
          background: rgba(30, 41, 59, 0.75);
          color: #e2e8f0;
        }

        .dashboard-window {
          box-shadow: 0 18px 36px rgba(2, 6, 23, 0.55);
        }

        .art-map i:nth-child(2),
        .art-map i:nth-child(4) {
          background: #134e4a;
        }

        .bubble-two {
          background: #1e3a6d;
        }

        .proof-license {
          color: #94a3b8;
        }
      }

      @media (max-width: 1120px) {
        .hero-panel {
          grid-template-columns: minmax(0, 1fr) minmax(300px, 0.9fr);
        }

        .featured-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 820px) {
        .home-page {
          gap: 16px;
          padding: 18px 18px 22px;
        }

        .hero-panel {
          grid-template-columns: 1fr;
          padding: 24px;
        }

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
        .home-page {
          padding: 14px 12px 20px;
        }

        .hero-panel {
          padding: 20px 16px 14px;
        }

        h1 {
          font-size: clamp(1.9rem, 9vw, 2.5rem);
        }

        .hero-copy > p {
          font-size: 13.5px;
        }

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

        .featured-grid,
        .examples-section {
          grid-template-columns: 1fr;
        }

        .section-heading {
          align-items: flex-start;
        }

        .section-heading h2 {
          font-size: 18px;
        }

        .text-link {
          padding-top: 4px;
          white-space: nowrap;
        }

        .feature-card {
          padding: 13px;
        }

        .examples-section {
          gap: 10px;
        }

        .example-card {
          min-height: 124px;
        }

        .proof-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .proof-strip > div:nth-child(3) {
          border-left: 0;
        }

        .proof-strip > div:nth-child(n + 3) {
          border-top: 1px solid var(--home-line);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          scroll-behavior: auto !important;
          transition-duration: 0.01ms !important;
        }
      }
    `,
  ],
})
export class HomeComponent {
  readonly featuredComponents = FEATURED_COMPONENTS;
  readonly exampleCards = EXAMPLE_CARDS;
  readonly copyState = signal<'idle' | 'copied' | 'error'>('idle');

  scrollToSection(sectionId: string): void {
    if (typeof document === 'undefined') return;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async copyInstallCommand(): Promise<void> {
    const command = 'npm install ngx-core-components';
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(command);
      } else {
        this.copyWithFallback(command);
      }
      this.copyState.set('copied');
    } catch {
      try {
        this.copyWithFallback(command);
        this.copyState.set('copied');
      } catch {
        this.copyState.set('error');
      }
    }

    if (this.copyState() === 'copied' && typeof window !== 'undefined') {
      window.setTimeout(() => this.copyState.set('idle'), 1800);
    }
  }

  private copyWithFallback(command: string): void {
    const field = document.createElement('textarea');
    field.value = command;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(field);
    if (!copied) {
      throw new Error('Clipboard copy was declined by the browser.');
    }
  }
}
