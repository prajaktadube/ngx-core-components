import { evaluateFormFormula } from './form-formula.util';

describe('evaluateFormFormula', () => {
  const state = {
    price: 25,
    qty: 4,
    discount: '10',
    active: true,
    disabled: false,
    empty: '',
    nested: { taxRate: 0.1 },
    items: [{ amount: 10 }, { amount: 20 }, { amount: 30 }],
    scores: [10, 20, '', null, 30],
    firstName: 'Ada',
    lastName: 'Lovelace',
  };

  it('handles empty expressions, arithmetic, unary operators, precedence, and divide-by-zero', () => {
    expect(evaluateFormFormula('   ', state)).toBe('');
    expect(evaluateFormFormula('price * qty - discount', state)).toBe(90);
    expect(evaluateFormFormula('(10 + 5) * 2 / 3', state)).toBe(10);
    expect(evaluateFormFormula('10 / 0', state)).toBe(0);
    expect(evaluateFormFormula('10 % 3', state)).toBe(1);
    expect(evaluateFormFormula('10 % 0', state)).toBe(0);
    expect(evaluateFormFormula('-price + +qty', state)).toBe(-21);
    expect(evaluateFormFormula('true + false', state)).toBe(1);
    expect(evaluateFormFormula('1 + unknownProp', state)).toBe(1);
  });

  it('supports nested paths, array length, missing paths, and string concatenation', () => {
    expect(evaluateFormFormula('nested.taxRate * 100', state)).toBe(10);
    expect(evaluateFormFormula('items.length', state)).toBe(3);
    expect(evaluateFormFormula('nested.missing.deep', state)).toBeUndefined();
    expect(evaluateFormFormula('missingRoot.child', state)).toBeUndefined();
    expect(evaluateFormFormula('"Hello \\" " + firstName + " " + lastName', state)).toBe('Hello " Ada Lovelace');
    expect(evaluateFormFormula("firstName + ' ' + lastName", state)).toBe('Ada Lovelace');
  });

  it('supports SUM, AVG, MIN, MAX, ROUND, COUNT, CONCAT, and unknown functions', () => {
    expect(evaluateFormFormula('SUM(scores, 5, "")', state)).toBe(65);
    expect(evaluateFormFormula('AVG(scores)', state)).toBe(20);
    expect(evaluateFormFormula('AVG()', state)).toBe(0);
    expect(evaluateFormFormula('MIN(scores)', state)).toBe(10);
    expect(evaluateFormFormula('MIN()', state)).toBe(0);
    expect(evaluateFormFormula('MAX(scores)', state)).toBe(30);
    expect(evaluateFormFormula('MAX()', state)).toBe(0);
    expect(evaluateFormFormula('ROUND(3.14159, 2)', state)).toBe(3.14);
    expect(evaluateFormFormula('ROUND(3.6)', state)).toBe(4);
    expect(evaluateFormFormula('COUNT(items)', state)).toBe(3);
    expect(evaluateFormFormula('COUNT("a", "", null, "b")', state)).toBe(2);
    expect(evaluateFormFormula('CONCAT(firstName, "-", qty, null)', state)).toBe('Ada-4');
    expect(evaluateFormFormula('UNKNOWN_FN(1, 2)', state)).toBe(0);
  });

  it('handles malformed tokens and non-numeric strings gracefully', () => {
    expect(evaluateFormFormula('1 @ 2', state)).toBe(1);
    expect(evaluateFormFormula('1 + )', state)).toBe(1);
    expect(evaluateFormFormula('SUM("notANum", true, false)', state)).toBe(1);
    expect(evaluateFormFormula('""', state)).toBe('');
    expect(evaluateFormFormula('1..2', state)).toBe(0);
  });
});
