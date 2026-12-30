import { TestBed } from '@angular/core/testing';
import { QueryBuilderComponent } from './query-builder.component';
import {
  queryToJsonLogic,
  queryToMongo,
  queryToOData,
  queryToSql,
  type QueryFieldDef,
  type QueryGroup,
} from './query-builder.util';

const FIELDS: QueryFieldDef[] = [
  { field: 'name', label: 'Customer', type: 'text' },
  { field: 'mrr', label: 'MRR ($)', type: 'number' },
  { field: 'active', label: 'Active', type: 'boolean' },
  {
    field: 'plan',
    label: 'Plan',
    type: 'select',
    options: [
      { label: 'Free', value: 'free' },
      { label: 'Enterprise', value: 'enterprise' },
    ],
  },
];

const SAMPLE_QUERY: QueryGroup = {
  id: 'root',
  kind: 'group',
  combinator: 'AND',
  items: [
    { id: 'r1', kind: 'rule', field: 'name', operator: 'contains', value: "O'Reilly" },
    {
      id: 'g1',
      kind: 'group',
      combinator: 'OR',
      items: [
        { id: 'r2', kind: 'rule', field: 'mrr', operator: 'gte', value: 1000 },
        { id: 'r3', kind: 'rule', field: 'plan', operator: 'equals', value: 'enterprise' },
      ],
    },
  ],
};

describe('QueryBuilderComponent & exporters', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QueryBuilderComponent],
    }).compileComponents();
  });

  it('exports SQL, MongoDB, OData, and JSON-Logic safely', () => {
    const sql = queryToSql(SAMPLE_QUERY);
    expect(sql).toContain("name LIKE '%O''Reilly%'");
    expect(sql).toContain("(mrr >= 1000 OR plan = 'enterprise')");

    const mongo = queryToMongo(SAMPLE_QUERY);
    expect(mongo).toEqual(
      jasmine.objectContaining({
        $and: jasmine.any(Array),
      })
    );

    const odata = queryToOData(SAMPLE_QUERY);
    expect(odata).toContain("contains(name, 'O''Reilly')");
    expect(odata).toContain("(mrr ge 1000 or plan eq 'enterprise')");

    const logic = queryToJsonLogic(SAMPLE_QUERY);
    expect(logic).toEqual(
      jasmine.objectContaining({
        and: jasmine.any(Array),
      })
    );
  });

  it('adds, mutates, removes rules and groups and updates live export preview', () => {
    const fixture = TestBed.createComponent(QueryBuilderComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('fields', FIELDS);
    fixture.componentRef.setInput('value', SAMPLE_QUERY);
    fixture.detectChanges();

    comp.addRule('root');
    expect(comp.rootGroup().items.length).toBe(3);

    comp.addGroup('root');
    expect(comp.rootGroup().items.length).toBe(4);

    comp.exportFormat.set('mongo');
    expect(comp.formattedOutput()).toContain('"$and"');

    comp.toggleGroupNot('root');
    expect(comp.rootGroup().not).toBeTrue();

    comp.clearAll();
    expect(comp.rootGroup().items.length).toBe(0);
    expect(comp.formattedOutput()).toBe('{}');
    comp.exportFormat.set('sql');
    expect(comp.formattedOutput()).toContain('empty');
  });

  it('handles in-list, startsWith/endsWith in JSON-Logic, number parsing, and duplicate rule', () => {
    const q: QueryGroup = {
      id: 'root',
      kind: 'group',
      combinator: 'AND',
      items: [
        { id: 'r1', kind: 'rule', field: 'name', operator: 'startsWith', value: 'Ac' },
        { id: 'r2', kind: 'rule', field: 'name', operator: 'endsWith', value: 'me' },
        { id: 'r3', kind: 'rule', field: 'plan', operator: 'in', value: 'growth, enterprise' },
      ],
    };
    expect(queryToSql(q)).toContain("plan IN ('growth', 'enterprise')");
    expect(queryToOData(q)).toContain("(plan eq 'growth' or plan eq 'enterprise')");
    expect(JSON.stringify(queryToMongo(q))).toContain('"$in":["growth","enterprise"]');
    const logic = JSON.stringify(queryToJsonLogic(q));
    expect(logic).toContain('"substr"');
    expect(logic).toContain('["growth","enterprise"]');

    const fixture = TestBed.createComponent(QueryBuilderComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('fields', FIELDS);
    fixture.componentRef.setInput('value', q);
    fixture.detectChanges();

    expect(comp.parseValue('mrr', '')).toBeNull();
    expect(comp.parseValue('mrr', '42')).toBe(42);

    const firstRule = comp.rootGroup().items[0];
    if (firstRule.kind === 'rule') {
      comp.duplicateRule('root', firstRule);
    }
    expect(comp.rootGroup().items.length).toBe(4);
  });
});
