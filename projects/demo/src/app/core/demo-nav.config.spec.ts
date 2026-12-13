import { routes } from '../app.routes';
import { EXAMPLE_CARDS, FEATURED_COMPONENTS } from '../pages/home/home.data';
import { DEMO_NAV_GROUPS, getDemoNavItem, type DemoNavItem } from './demo-nav.config';

function collectItems(items: DemoNavItem[]): DemoNavItem[] {
  return items.flatMap(item => [item, ...(item.children ? collectItems(item.children) : [])]);
}

describe('demo component catalogue', () => {
  const items = DEMO_NAV_GROUPS.flatMap(group => collectItems(group.items));
  const routePaths = new Set(routes.map(route => route.path));

  it('uses unique navigation paths that resolve to configured lazy routes', () => {
    const paths = items.map(item => item.path);
    expect(new Set(paths).size).toBe(paths.length);

    for (const path of paths) {
      expect(getDemoNavItem(path)).toBeDefined();
      expect(routePaths.has(path.split('?')[0].replace(/^\//, ''))).toBeTrue();
    }
  });

  it('resolves every home showcase card through the navigation catalogue', () => {
    const cards = [...FEATURED_COMPONENTS, ...EXAMPLE_CARDS];
    for (const card of cards) {
      expect(getDemoNavItem(card.path)).toBeDefined();
      expect(items.some(item => item.path === card.path)).toBeTrue();
    }
  });
});
