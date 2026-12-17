/**
 * A small calculator for the search field: `= 19 * 1,19`. Its own parser instead
 * of eval, so only arithmetic runs. Supports + − × ÷ (also * / :), ^, %,
 * parentheses, and both . and , as the decimal separator.
 */

/** The expression after a leading `=`, or null if the input is not a calculation. */
export function calcExpression(input: string): string | null {
  const match = /^\s*=(.*)$/s.exec(input);
  return match ? match[1] : null;
}

/** Result of an expression, or null if it isn't valid arithmetic or has no finite result. */
export function evaluate(source: string): number | null {
  const tokens = source.match(/\d+(?:[.,]\d*)?|[.,]\d+|[-+*/×÷:^%()−]|\S/g) ?? [];
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];

  // expr := term (('+' | '-') term)*
  function expr(): number {
    let value = term();
    while (peek() === '+' || peek() === '-' || peek() === '−') value = take() === '+' ? value + term() : value - term();
    return value;
  }
  // term := unary (('*' | '/' | ':' | '×' | '÷') unary)*
  function term(): number {
    let value = unary();
    while (peek() && '*/:×÷'.includes(peek()!)) value = '*×'.includes(take()!) ? value * unary() : value / unary();
    return value;
  }
  // unary := ('-' | '+') unary | power   (so -2^2 is -4, as in math)
  function unary(): number {
    const sign = peek();
    if (sign !== '-' && sign !== '−' && sign !== '+') return power();
    take();
    return sign === '+' ? unary() : -unary();
  }
  // power := postfix ('^' unary)?   (right-associative)
  function power(): number {
    const base = postfix();
    if (peek() !== '^') return base;
    take();
    return base ** unary();
  }
  // postfix := primary '%'*
  function postfix(): number {
    let value = primary();
    while (peek() === '%') {
      take();
      value /= 100;
    }
    return value;
  }
  // primary := number | '(' expr ')'
  function primary(): number {
    const token = take();
    if (token === '(') {
      const value = expr();
      if (take() !== ')') throw new Error('missing )');
      return value;
    }
    if (token && /^[\d.,]/.test(token)) return Number(token.replace(',', '.'));
    throw new Error('unexpected token');
  }

  if (!tokens.length) return null;
  try {
    const value = expr();
    if (pos !== tokens.length || !Number.isFinite(value)) return null;
    // Round away binary noise like 0.1 + 0.2 = 0.30000000000000004.
    return Number(value.toPrecision(12));
  } catch {
    return null;
  }
}
