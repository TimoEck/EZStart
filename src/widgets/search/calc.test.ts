import { describe, expect, it } from 'vitest';
import { calcExpression, evaluate } from './calc';

describe('calcExpression', () => {
  it('only treats input starting with = as a calculation', () => {
    expect(calcExpression('= 1 + 1')).toBe(' 1 + 1');
    expect(calcExpression('  =2')).toBe('2');
    expect(calcExpression('1 + 1')).toBeNull();
    expect(calcExpression('a = b')).toBeNull();
  });
});

describe('evaluate', () => {
  it('does the four basic operations with precedence', () => {
    expect(evaluate('1 + 2 * 3')).toBe(7);
    expect(evaluate('(1 + 2) * 3')).toBe(9);
    expect(evaluate('10 / 4')).toBe(2.5);
    expect(evaluate('10 : 4 − 1')).toBe(1.5);
    expect(evaluate('2 × 3 ÷ 4')).toBe(1.5);
  });

  it('reads both decimal separators', () => {
    expect(evaluate('19 * 1,19')).toBe(22.61);
    expect(evaluate('0.1 + 0.2')).toBe(0.3);
    expect(evaluate(',5 * 2')).toBe(1);
  });

  it('knows powers, percent and signs', () => {
    expect(evaluate('2^10')).toBe(1024);
    expect(evaluate('2^3^2')).toBe(512);
    expect(evaluate('-2^2')).toBe(-4);
    expect(evaluate('2^-1')).toBe(0.5);
    expect(evaluate('200 * 19%')).toBe(38);
    expect(evaluate('--3')).toBe(3);
  });

  it('rejects anything that is not arithmetic', () => {
    expect(evaluate('')).toBeNull();
    expect(evaluate('1 +')).toBeNull();
    expect(evaluate('(1 + 2')).toBeNull();
    expect(evaluate('1 / 0')).toBeNull();
    expect(evaluate('alert(1)')).toBeNull();
    expect(evaluate('2 2')).toBeNull();
  });
});
