import { Component, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import { TourOverlayComponent } from './tour-overlay.component';
import { TourService } from './tour.service';

@Component({
  selector: 'ngx-tour-story-host',
  standalone: true,
  template: `
    <div style="display:flex;flex-direction:column;gap:16px;padding:24px;font-family:system-ui,sans-serif;">
      <div style="display:flex;gap:12px;align-items:center;">
        <button
          id="sb-tour-btn"
          type="button"
          (click)="launch()"
          style="padding:10px 16px;border:0;border-radius:8px;background:#4f46e5;color:#fff;font-weight:600;cursor:pointer;"
        >
          Start Feature Tour
        </button>
        <span
          id="sb-tour-badge"
          style="padding:6px 12px;border-radius:999px;background:#eef2ff;color:#4338ca;font-size:13px;"
        >
          Interactive Spotlight Target
        </span>
      </div>
      <div id="sb-tour-panel" style="padding:16px;border:1px solid #cbd5e1;border-radius:12px;max-width:460px;">
        <strong>Dashboard Summary</strong>
        <p style="margin:6px 0 0;color:#475569;font-size:13px;">
          Click "Start Feature Tour" to walk through spotlight steps with Escape close &amp; focus restore.
        </p>
      </div>
    </div>
  `,
})
class TourStoryHostComponent {
  private readonly tour = inject(TourService);

  launch(): void {
    void this.tour.start([
      {
        id: 'step-1',
        target: '#sb-tour-btn',
        title: '1. Launch Trigger',
        content: 'TourService captures trigger focus and opens an accessible spotlight overlay.',
      },
      {
        id: 'step-2',
        target: '#sb-tour-badge',
        title: '2. Highlighted Element',
        content: 'Supports top, bottom, left, right, or auto placement around any DOM target.',
      },
      {
        id: 'step-3',
        target: '#sb-tour-panel',
        title: '3. Keyboard Accessible',
        content: 'Tab stays trapped inside the step dialog and restores focus on Finish or Escape.',
      },
    ]);
  }
}

const meta: Meta<TourOverlayComponent> = {
  title: 'Feedback & Notifications/FeatureTour',
  component: TourOverlayComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<TourOverlayComponent>;

export const InteractiveTourService: Story = {
  render: () => ({
    moduleMetadata: { imports: [TourStoryHostComponent] },
    template: `<ngx-tour-story-host />`,
  }),
};

export const StaticOverlayPreview: Story = {
  render: () => ({
    template: `
      <div style="position:relative;height:260px;border:1px dashed #cbd5e1;border-radius:12px;padding:16px;overflow:hidden;font-family:system-ui,sans-serif;">
        <button type="button" style="padding:8px 14px;border-radius:8px;border:1px solid #4f46e5;background:#eef2ff;">Sample Target</button>
        <p style="color:#64748b;font-size:13px;margin-top:12px;">Use <code>TourService.start(steps)</code> in InteractiveTourService above to preview the live overlay.</p>
      </div>
    `,
  }),
};
