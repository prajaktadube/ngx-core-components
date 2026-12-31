import { ChangeDetectionStrategy, Component, HostListener, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DemoAnalyticsService } from './demo-analytics.service';
import { DemoI18nService } from './demo-i18n.service';
import { SANDBOX_LIBRARY_VERSION } from './sandbox-launcher.service';

export type FeedbackKind = 'feature' | 'bug' | 'feedback';

const FEEDBACK_VOTES_KEY = 'ngx-core-feedback-votes-v1';
const GITHUB_ISSUES_NEW_URL = 'https://github.com/prajaktadube/ngx-core-components/issues/new';

const KIND_META: Record<FeedbackKind, { label: string; issueLabel: string; prefix: string; placeholder: string }> = {
  feature: {
    label: '✨ Feature Request',
    issueLabel: 'enhancement',
    prefix: '[Feature]',
    placeholder: 'Describe the feature or configuration you would like added...',
  },
  bug: {
    label: '🐛 Bug Report',
    issueLabel: 'bug',
    prefix: '[Bug]',
    placeholder: 'Steps to reproduce, expected behavior, and actual behavior...',
  },
  feedback: {
    label: '💬 General Feedback',
    issueLabel: 'feedback',
    prefix: '[Feedback]',
    placeholder: 'Share what worked well or what could be clearer in this demo...',
  },
};

@Component({
  selector: 'app-feedback-widget',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="feedback-bar" aria-label="Component demo feedback">
      <div class="feedback-left">
        @if (activeVote(); as vote) {
          <span class="feedback-thanks">
            {{ vote === 'up' ? '👍' : '👎' }} Thanks for rating <strong>{{ componentLabel() }}</strong
            >!
          </span>
        } @else {
          <span class="feedback-prompt">Was this demo helpful?</span>
          <div class="vote-group">
            <button
              type="button"
              class="fb-btn vote-btn"
              (click)="submitVote('up')"
              aria-label="Mark this demo helpful"
            >
              👍 Helpful
            </button>
            <button
              type="button"
              class="fb-btn vote-btn"
              (click)="submitVote('down')"
              aria-label="Mark this demo needs work"
            >
              👎 Needs work
            </button>
          </div>
        }
      </div>

      <div class="feedback-right">
        <button type="button" class="fb-btn" (click)="openModal('bug')">🐛 Report Bug</button>
        <button type="button" class="fb-btn fb-primary" (click)="openModal('feature')">✨ Request Feature</button>
      </div>
    </footer>

    @if (modalOpen()) {
      <div class="fb-backdrop" role="presentation" (click)="closeModal()">
        <div
          class="fb-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fb-modal-title"
          tabindex="-1"
          (click)="$event.stopPropagation()"
          (keydown.escape)="closeModal()"
        >
          <div class="fb-modal-head">
            <div>
              <h3 id="fb-modal-title">Send Feedback — {{ componentLabel() }}</h3>
              <p class="fb-modal-sub">
                Opens a pre-filled GitHub Issue with route, version (<code>v{{ libraryVersion }}</code
                >), locale, and direction attached. No free text is sent to Google Analytics.
              </p>
            </div>
            <button type="button" class="fb-close" (click)="closeModal()" aria-label="Close feedback dialog">✕</button>
          </div>

          <div class="fb-kind-pills" role="group" aria-label="Feedback category">
            @for (item of kinds; track item) {
              <button type="button" class="fb-kind-pill" [class.active]="kind() === item" (click)="kind.set(item)">
                {{ meta(item).label }}
              </button>
            }
          </div>

          <label class="fb-field">
            <span>Title</span>
            <input
              type="text"
              class="fb-input"
              [value]="title()"
              (input)="title.set($any($event.target).value)"
              [placeholder]="defaultTitlePlaceholder()"
            />
          </label>

          <label class="fb-field">
            <span>Details</span>
            <textarea
              rows="4"
              class="fb-textarea"
              [value]="details()"
              (input)="details.set($any($event.target).value)"
              [placeholder]="meta(kind()).placeholder"
            ></textarea>
          </label>

          <div class="fb-context-note">
            Attached automatically: <code>{{ cleanRoute() }}</code> · <code>v{{ libraryVersion }}</code> ·
            <code>{{ demoI18n.locale().toUpperCase() }}</code> · <code>{{ demoI18n.dir().toUpperCase() }}</code>
          </div>

          <div class="fb-modal-actions">
            <button type="button" class="fb-btn" (click)="closeModal()">Cancel</button>
            <button type="button" class="fb-btn fb-primary" (click)="submitToGitHub()">
              Open pre-filled GitHub Issue →
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .feedback-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px 16px;
        margin-top: 28px;
        padding: 12px 16px;
        border-radius: 12px;
        border: 1px solid var(--ngx-border, #e2e8f0);
        background: var(--ngx-surface, #ffffff);
      }
      .feedback-left,
      .feedback-right,
      .vote-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .feedback-prompt,
      .feedback-thanks {
        font-size: 13px;
        font-weight: 600;
        color: #475569;
      }
      .fb-btn {
        min-height: 32px;
        padding: 5px 11px;
        border-radius: 8px;
        border: 1px solid var(--ngx-border, #cbd5e1);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition:
          border-color 0.12s,
          background 0.12s;
      }
      .fb-btn:hover {
        border-color: var(--primary-color, #0d9488);
        background: color-mix(in srgb, var(--primary-color, #0d9488) 8%, transparent);
      }
      .fb-primary {
        background: var(--primary-color, #0d9488);
        border-color: var(--primary-color, #0d9488);
        color: #ffffff;
      }
      .fb-primary:hover {
        background: var(--primary-hover, #0f766e);
      }
      .fb-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1200;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(15, 23, 42, 0.5);
      }
      .fb-modal {
        width: 100%;
        max-width: 540px;
        padding: 20px;
        border-radius: 14px;
        border: 1px solid #e2e8f0;
        background: #ffffff;
        color: #0f172a;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .fb-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .fb-modal-head h3 {
        margin: 0 0 4px;
        font-size: 16px;
        font-weight: 700;
      }
      .fb-modal-sub {
        margin: 0;
        font-size: 12px;
        color: #64748b;
        line-height: 1.45;
      }
      .fb-close {
        border: none;
        background: transparent;
        color: #64748b;
        font-size: 16px;
        cursor: pointer;
        padding: 2px 6px;
      }
      .fb-kind-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .fb-kind-pill {
        padding: 5px 10px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .fb-kind-pill.active {
        background: color-mix(in srgb, var(--primary-color, #0d9488) 12%, transparent);
        border-color: var(--primary-color, #0d9488);
        color: var(--primary-color, #0d9488);
      }
      .fb-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
        font-weight: 600;
        color: #334155;
      }
      .fb-input,
      .fb-textarea {
        width: 100%;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        font: inherit;
        font-size: 13px;
        resize: vertical;
      }
      .fb-context-note {
        font-size: 11px;
        color: #64748b;
        padding: 6px 10px;
        border-radius: 8px;
        background: #f1f5f9;
      }
      .fb-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .feedback-bar,
        .fb-modal {
          background: #111827;
          border-color: #374151;
          color: #f3f4f6;
        }
        .feedback-prompt,
        .feedback-thanks,
        .fb-field,
        .fb-modal-sub {
          color: #cbd5e1;
        }
        .fb-input,
        .fb-textarea,
        .fb-context-note {
          background: #0f172a;
          border-color: #334155;
          color: #f8fafc;
        }
      }
    `,
  ],
})
export class FeedbackWidgetComponent {
  private readonly analytics = inject(DemoAnalyticsService);
  protected readonly demoI18n = inject(DemoI18nService);

  readonly routePath = input<string>('/home');

  readonly kinds: FeedbackKind[] = ['feature', 'bug', 'feedback'];
  readonly libraryVersion = SANDBOX_LIBRARY_VERSION.replace(/^\^/, '');

  readonly modalOpen = signal(false);
  readonly kind = signal<FeedbackKind>('feature');
  readonly title = signal('');
  readonly details = signal('');
  private readonly votesMap = signal<Record<string, 'up' | 'down'>>(this.loadVotes());

  readonly cleanRoute = computed(() => this.routePath().split('?')[0] || '/home');

  readonly componentLabel = computed(() => {
    const slug = this.cleanRoute().replace(/^\//, '') || 'home';
    return slug
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  });

  readonly activeVote = computed<'up' | 'down' | null>(() => this.votesMap()[this.cleanRoute()] ?? null);

  readonly defaultTitlePlaceholder = computed(
    () => `${this.meta(this.kind()).prefix} ${this.componentLabel()}: short summary`
  );

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalOpen()) {
      this.closeModal();
    }
  }

  meta(kind: FeedbackKind): (typeof KIND_META)[FeedbackKind] {
    return KIND_META[kind];
  }

  submitVote(vote: 'up' | 'down'): void {
    const route = this.cleanRoute();
    this.votesMap.update(map => {
      const next = { ...map, [route]: vote };
      this.saveVotes(next);
      return next;
    });
    this.analytics.track('feedback_rating', {
      route,
      helpful: vote === 'up',
      rating: vote === 'up' ? 5 : 1,
    });
  }

  openModal(kind: FeedbackKind): void {
    this.kind.set(kind);
    this.title.set('');
    this.details.set('');
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  buildGitHubIssueUrl(): string {
    const selectedKind = this.kind();
    const meta = KIND_META[selectedKind];
    const route = this.cleanRoute();
    const summary = this.title().trim() || `${this.componentLabel()} ${selectedKind}`;
    const issueTitle = `${meta.prefix} ${this.componentLabel()}: ${summary}`;
    const body = [
      `### ${meta.label}`,
      '',
      this.details().trim() || '_Please describe your request or issue here._',
      '',
      '---',
      `**Demo route:** \`${route}\``,
      `**Library version:** \`v${this.libraryVersion}\``,
      `**Locale / Direction:** \`${this.demoI18n.locale()}\` / \`${this.demoI18n.dir().toUpperCase()}\``,
    ].join('\n');

    const params = new URLSearchParams({
      labels: meta.issueLabel,
      title: issueTitle,
      body,
    });
    return `${GITHUB_ISSUES_NEW_URL}?${params.toString()}`;
  }

  submitToGitHub(): void {
    const url = this.buildGitHubIssueUrl();
    this.analytics.track('feedback_intent', {
      route: this.cleanRoute(),
      kind: this.kind(),
    });
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    this.closeModal();
  }

  private loadVotes(): Record<string, 'up' | 'down'> {
    try {
      if (typeof localStorage === 'undefined') return {};
      const raw = localStorage.getItem(FEEDBACK_VOTES_KEY);
      return raw ? (JSON.parse(raw) as Record<string, 'up' | 'down'>) : {};
    } catch {
      return {};
    }
  }

  private saveVotes(votes: Record<string, 'up' | 'down'>): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(FEEDBACK_VOTES_KEY, JSON.stringify(votes));
    } catch {
      // Ignore storage errors in private browsing or SSR
    }
  }
}
