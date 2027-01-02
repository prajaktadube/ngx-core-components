import { TestBed } from '@angular/core/testing';
import { QueryBuilderComponent } from './query-builder.component';
import {
  QUERY_AST_VERSION,
  migrateQueryAst,
  queryToJsonLogic,
  queryToMongo,
  queryToOData,
  queryToSql,
  queryToSqlParameterized,
  validateQueryAst,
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

  it('respects readonly, maxDepth, and escapes SQL/OData injection attempts safely', () => {
    const hostile: QueryGroup = {
      id: 'root',
      kind: 'group',
      combinator: 'AND',
      items: [{ id: 'r1', kind: 'rule', field: 'name', operator: 'equals', value: "admin' OR '1'='1" }],
    };
    const sql = queryToSql(hostile);
    expect(sql).toContain("name = 'admin'' OR ''1''=''1'");
    const odata = queryToOData(hostile);
    expect(odata).toContain("name eq 'admin'' OR ''1''=''1'");

    const fixture = TestBed.createComponent(QueryBuilderComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('fields', FIELDS);
    fixture.componentRef.setInput('value', hostile);
    fixture.componentRef.setInput('readonly', true);
    fixture.componentRef.setInput('maxDepth', 1);
    fixture.detectChanges();

    expect(comp.readonly()).toBeTrue();
    expect(comp.maxDepth()).toBe(1);
    const controls = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.qb-seg-btn, .qb-input')) as (
      HTMLInputElement | HTMLSelectElement | HTMLButtonElement
    )[];
    expect(controls.length).toBeGreaterThan(0);
    expect(controls.every(el => el.disabled)).toBeTrue();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.qb-group-actions, .qb-rule-actions').length).toBe(
      0
    );
  });

  it('compiles parameterized SQL across dialects so injection strings never enter SQL text', () => {
    const hostile: QueryGroup = {
      id: 'root',
      kind: 'group',
      version: QUERY_AST_VERSION,
      combinator: 'AND',
      items: [
        { id: 'r1', kind: 'rule', field: 'name', operator: 'equals', value: "admin'; DROP TABLE users;--" },
        { id: 'r2', kind: 'rule', field: 'mrr', operator: 'gte', value: 500 },
        { id: 'r3', kind: 'rule', field: 'plan', operator: 'in', value: 'free, enterprise' },
      ],
    };

    const pg = queryToSqlParameterized(hostile, { dialect: 'postgres' });
    expect(pg.text).toBe('(name = $1 AND mrr >= $2 AND plan IN ($3, $4))');
    expect(pg.text).not.toContain('DROP TABLE');
    expect(pg.params).toEqual(["admin'; DROP TABLE users;--", 500, 'free', 'enterprise']);

    const mysql = queryToSqlParameterized(hostile, { dialect: 'mysql' });
    expect(mysql.text).toBe('(name = ? AND mrr >= ? AND plan IN (?, ?))');

    const mssql = queryToSqlParameterized(hostile, { dialect: 'mssql' });
    expect(mssql.text).toBe('(name = @p1 AND mrr >= @p2 AND plan IN (@p3, @p4))');
  });

  it('validates AST rules with structured paths and migrates or rejects schema versions', () => {
    const fields: QueryFieldDef[] = [
      { field: 'name', label: 'Name', type: 'text', allowedOperators: ['equals', 'contains'], nullable: false },
      { field: 'secret', label: 'Secret', type: 'text', permission: 'admin:read' },
      { field: 'computed', label: 'Computed', type: 'number', filterable: false },
    ];
    const invalidAst: QueryGroup = {
      id: 'root',
      kind: 'group',
      version: QUERY_AST_VERSION,
      combinator: 'AND',
      items: [
        { id: 'r1', kind: 'rule', field: 'unknown', operator: 'equals', value: 'x' },
        { id: 'r2', kind: 'rule', field: 'name', operator: 'gt', value: null },
        { id: 'r3', kind: 'rule', field: 'secret', operator: 'equals', value: 'a' },
        { id: 'r4', kind: 'rule', field: 'computed', operator: 'equals', value: 1 },
      ],
    };
    const result = validateQueryAst(invalidAst, fields, { grantedPermissions: [] });
    expect(result.valid).toBeFalse();
    const codes = result.issues.map(i => i.code);
    expect(codes).toContain('UNKNOWN_FIELD');
    expect(codes).toContain('DISALLOWED_OPERATOR');
    expect(codes).toContain('INVALID_VALUE');
    expect(codes).toContain('PERMISSION_DENIED');
    expect(codes).toContain('NOT_FILTERABLE');
    expect(result.issues[0].path).toBe('$.items[0]');

    const migrated = migrateQueryAst({ id: 'legacy', kind: 'group', combinator: 'OR', items: [] });
    expect(migrated.ok).toBeTrue();
    if (migrated.ok) expect(migrated.ast.version).toBe(QUERY_AST_VERSION);

    const rejected = migrateQueryAst({ id: 'future', kind: 'group', version: 99, combinator: 'AND', items: [] });
    expect(rejected.ok).toBeFalse();

    const fixture = TestBed.createComponent(QueryBuilderComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('fields', fields);
    fixture.componentRef.setInput('value', invalidAst);
    fixture.componentRef.setInput('sqlDialect', 'postgres');
    fixture.detectChanges();

    expect(comp.validation().valid).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).querySelector('.qb-validation-banner')?.textContent).toContain(
      'validation issue(s)'
    );
    comp.exportFormat.set('sql-params');
    expect(comp.formattedOutput()).toContain('"dialect": "postgres"');
    expect(comp.formattedOutput()).toContain('"params"');
  });
});
