import { test as plain } from '@playwright/test';
import { expect, test } from './fixtures';

test('the page is served with the security headers', async ({ page }) => {
  const response = await page.goto('/');
  const headers = response!.headers();
  expect(headers['content-security-policy']).toContain("script-src 'self'");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('no-referrer');
});

// Without the shared fixture: this test causes a violation on purpose.
plain('injected scripts are blocked', async ({ page }) => {
  await page.goto('/');
  // What an injected script would try: it must not run.
  const ran = await page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const script = document.createElement('script');
        script.textContent = 'window.__injected = true';
        document.body.append(script);
        setTimeout(() => resolve((window as { __injected?: boolean }).__injected === true), 100);
      }),
  );
  expect(ran).toBe(false);
});
