import type { Meta, StoryObj } from '@storybook/angular';
import { AppShellComponent, type AppShellNavItem } from './app-shell.component';

const navItems: AppShellNavItem[] = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  {
    id: 'workspace',
    label: 'Workspace',
    icon: '🗂️',
    badge: '4',
    children: [
      { id: 'grids', label: 'Data Grids' },
      { id: 'gantt', label: 'Gantt Timeline', badge: 'New' },
      { id: 'forms', label: 'Form Designer' },
    ],
  },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

const meta: Meta<AppShellComponent> = {
  title: 'Navigation/AppShell',
  component: AppShellComponent,
  tags: ['autodocs'],
  argTypes: {
    appTitle: { control: 'text' },
    collapsed: { control: 'boolean' },
    activeId: { control: 'text' },
    sidebarAriaLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<AppShellComponent>;

export const Default: Story = {
  render: args => ({
    props: args,
    template: `
      <div style="height:420px;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
        <ngx-app-shell
          [appTitle]="appTitle"
          [navItems]="navItems"
          [collapsed]="collapsed"
          [activeId]="activeId"
          [sidebarAriaLabel]="sidebarAriaLabel"
        >
          <span shell-header-left style="font-weight:600;">Enterprise Console</span>
          <div shell-header-actions style="display:flex;gap:8px;">
            <span style="font-size:12px;color:#64748b;">v0.4.0</span>
          </div>
          <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;">
            <h3 style="margin:0 0 8px;">Main Workspace Area</h3>
            <p style="margin:0;color:#475569;font-size:14px;">
              Includes skip-to-content navigation, collapsible rail mode, and nested navigation groups.
            </p>
          </div>
        </ngx-app-shell>
      </div>
    `,
  }),
  args: {
    appTitle: 'NGX Core',
    navItems,
    collapsed: false,
    activeId: 'grids',
    sidebarAriaLabel: 'Primary navigation',
  },
};

export const CollapsedRail: Story = {
  ...Default,
  args: {
    ...Default.args,
    collapsed: true,
  },
};
