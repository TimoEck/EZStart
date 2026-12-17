import { Clock } from 'lucide';
import { defineWidget } from '../../core/types';

/** Example widget: time and (from MD up) date. Format and seconds via the settings. */
export default defineWidget({
  id: 'clock',
  name: { de: 'Uhr', en: 'Clock' },
  description: { de: 'Uhrzeit und Datum', en: 'Time and date' },
  icon: Clock,
  sizes: ['sm', 'md', 'lg'],
  defaults: { hour12: false, seconds: false },
  settings: [
    { key: 'hour12', type: 'toggle', label: { de: '12-Stunden-Format', en: '12-hour time' } },
    { key: 'seconds', type: 'toggle', label: { de: 'Sekunden anzeigen', en: 'Show seconds' } },
  ],

  mount(el, { size, config, locale }) {
    const { hour12, seconds } = config;

    el.className = 'flex size-full flex-col items-center justify-center gap-[4cqh]';

    const time = document.createElement('p');
    // With seconds the time is longer; the font size follows the width.
    time.className =
      'whitespace-nowrap font-light leading-none tracking-tight tabular-nums ' +
      (seconds ? 'text-[min(42cqh,17cqw)]' : 'text-[min(42cqh,28cqw)]');

    const date = document.createElement('p');
    date.className = 'text-[clamp(0.8125rem,min(9cqh,6cqw),1.375rem)] text-label-2';

    el.append(time);
    if (size !== 'sm') el.append(date);

    function update() {
      const now = new Date();
      const parts = new Intl.DateTimeFormat(locale, {
        hour: hour12 ? 'numeric' : '2-digit',
        minute: '2-digit',
        second: seconds ? '2-digit' : undefined,
        hour12,
      }).formatToParts(now);
      // AM/PM small beside it, so the time fits on one line even at SM.
      const period = document.createElement('span');
      period.className = 'ms-[0.12em] text-[0.35em] font-medium tracking-normal text-label-2';
      period.textContent = parts.find((p) => p.type === 'dayPeriod')?.value ?? '';
      time.replaceChildren(
        parts
          .filter(
            (p) =>
              p.type === 'hour' ||
              p.type === 'minute' ||
              p.type === 'second' ||
              (p.type === 'literal' && p.value === ':'),
          )
          .map((p) => p.value)
          .join(''),
        period,
      );
      date.textContent = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
    }

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  },
});
