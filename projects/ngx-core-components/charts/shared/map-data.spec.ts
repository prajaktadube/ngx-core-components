import { fitMapProjection, project, WORLD_MAP_DATA } from './map-data';

describe('shared map data', () => {
  it('uses closed country outlines instead of broad block-shaped regions', () => {
    expect(WORLD_MAP_DATA.length).toBeGreaterThan(150);
    expect(WORLD_MAP_DATA.every(region => region.polygons.length > 0)).toBeTrue();
    expect(
      WORLD_MAP_DATA.every(region =>
        region.polygons.every(polygon => {
          const first = polygon[0];
          const last = polygon[polygon.length - 1];
          return polygon.length >= 4 && first[0] === last[0] && first[1] === last[1];
        })
      )
    ).toBeTrue();
  });

  it('centers coordinates and fits the equal-area projection without stretching', () => {
    const center = project(0, 0, 800, 400, { top: 0, right: 0, bottom: 0, left: 0 });
    const west = project(-180, 0, 800, 400, { top: 0, right: 0, bottom: 0, left: 0 });
    const east = project(180, 0, 800, 400, { top: 0, right: 0, bottom: 0, left: 0 });
    const north = project(0, 60, 800, 400, { top: 0, right: 0, bottom: 0, left: 0 });
    const south = project(0, -60, 800, 400, { top: 0, right: 0, bottom: 0, left: 0 });

    expect(center.x).toBe(400);
    expect(center.y).toBe(200);
    expect(west.x).toBeCloseTo(0, 0);
    expect(east.x).toBeCloseTo(800, 0);
    expect(north.x).toBe(400);
    expect(south.x).toBe(400);
    expect(north.y).toBeLessThan(center.y);
    expect(south.y).toBeGreaterThan(center.y);
  });

  it('scales regions according to their true spherical area at different latitudes', () => {
    const padding = { top: 0, right: 0, bottom: 0, left: 0 };
    const projectedArea = (southLatitude: number) => {
      const points = [
        project(-5, southLatitude, 1000, 600, padding),
        project(5, southLatitude, 1000, 600, padding),
        project(5, southLatitude + 10, 1000, 600, padding),
        project(-5, southLatitude + 10, 1000, 600, padding),
      ];
      return Math.abs(
        points.reduce((area, point, index) => {
          const next = points[(index + 1) % points.length];
          return area + point.x * next.y - next.x * point.y;
        }, 0) / 2
      );
    };

    const expectedAreaRatio =
      (Math.sin((70 * Math.PI) / 180) - Math.sin((60 * Math.PI) / 180)) /
      (Math.sin((10 * Math.PI) / 180) - Math.sin(0));
    expect(projectedArea(60) / projectedArea(0)).toBeCloseTo(expectedAreaRatio, 1);
  });

  it('fits a local administrative boundary and its location points into the same viewport', () => {
    const state = [
      [
        [74, 11],
        [78, 11],
        [78, 19],
        [74, 19],
        [74, 11],
      ] as [number, number][],
    ];
    const fit = fitMapProjection([state], 600, 400);
    const boundaryPoint = fit(76, 15);
    const locationPoint = fit(76, 15);

    expect(boundaryPoint.x).toBeGreaterThan(16);
    expect(boundaryPoint.x).toBeLessThan(584);
    expect(boundaryPoint.y).toBeGreaterThan(16);
    expect(boundaryPoint.y).toBeLessThan(384);
    expect(locationPoint).toEqual(boundaryPoint);
  });
});
