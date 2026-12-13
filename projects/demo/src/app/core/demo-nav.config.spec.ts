import { routes } from '../app.routes';
import { BUILD_CARDS, EXPLORE_CARDS, INTEGRATE_CARDS } from '../pages/home/home.data';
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

  it('resolves every home journey card through the navigation catalogue', () => {
    const cards = [...BUILD_CARDS, ...EXPLORE_CARDS, ...INTEGRATE_CARDS];
    for (const card of cards) {
      expect(getDemoNavItem(card.catalogId)).toBeDefined();
      expect(items.some(item => item.path === card.catalogId)).toBeTrue();
    }
  });
});
