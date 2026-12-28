import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { AlertComponent } from '../feedback/alert/alert.component';
import { PaginatorComponent } from '../navigation/paginator/paginator.component';
import { NGX_I18N_LOCALES, provideNgxLocale, type NgxSupportedLocale } from './locales/locales';

const meta: Meta = {
  title: 'Internationalization/LocalePresetsAndRTL',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [PaginatorComponent, AlertComponent] })],
  argTypes: {
    locale: { control: 'select', options: ['en', 'es', 'fr', 'de', 'ja', 'ar'] },
  },
};

export default meta;
type Story = StoryObj<{ locale: NgxSupportedLocale }>;

export const EnglishLtr: Story = {
  decorators: [moduleMetadata({ providers: [provideNgxLocale('en')] })],
  render: args => ({
    props: { ...args, dir: NGX_I18N_LOCALES[args.locale]?.dir ?? 'ltr' },
    template: `
      <div [attr.dir]="dir" style="display:flex;flex-direction:column;gap:14px;padding:16px;border:1px solid #e2e8f0;border-radius:12px;">
        <ngx-alert variant="info" [title]="'Locale: ' + locale.toUpperCase()" [message]="'Direction metadata: ' + dir" />
        <ngx-paginator [total]="150" [page]="2" [pageSize]="10" />
      </div>
    `,
  }),
  args: { locale: 'en' },
};

export const SpanishEs: Story = {
  ...EnglishLtr,
  decorators: [moduleMetadata({ providers: [provideNgxLocale('es')] })],
  args: { locale: 'es' },
};

export const JapaneseJa: Story = {
  ...EnglishLtr,
  decorators: [moduleMetadata({ providers: [provideNgxLocale('ja')] })],
  args: { locale: 'ja' },
};

export const ArabicRtl: Story = {
  ...EnglishLtr,
  decorators: [moduleMetadata({ providers: [provideNgxLocale('ar')] })],
  args: { locale: 'ar' },
};
