# Rebrand in 10 Lines of CSS

`ngx-core-components` uses standard CSS custom properties (`--ngx-*`) and ships W3C DTCG tokens (`themes/design-tokens.json`) plus Tailwind v4 tokens (`themes/tailwind-v4.css`).

## 1. Override Tokens Globally (`styles.scss`)

```css
@import 'ngx-core-components/themes/theme.css';

:root {
  --ngx-color-primary: #0d9488;
  --ngx-color-primary-hover: #0f766e;
  --ngx-color-primary-light: #ccfbf1;
  --ngx-radius-lg: 0.5rem;
  --ngx-font-family: 'Inter', system-ui, sans-serif;
}
```

## 2. Configure at Bootstrap (`app.config.ts`)

```ts
import { provideNgxCore } from 'ngx-core-components';

export const appConfig = {
  providers: [
    provideNgxCore({
      theme: { theme: 'light', density: 'comfortable', highContrast: false },
      cspNonce: undefined, // pass server CSP nonce if using strict CSP
    }),
  ],
};
```

## 3. Verify Contrast Automatically

Run `node scripts/check-token-contrast.mjs` after changing semantic color tokens to ensure all light and dark pairs meet WCAG AA (`4.5:1`).
