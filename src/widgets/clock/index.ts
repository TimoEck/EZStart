import { Clock } from 'lucide';
import { defineWidget } from '../../core/types';

/** Beispiel-Widget: Uhrzeit und (ab MD) Datum. Klick schaltet zwischen 24 und 12 Stunden um. */
export default defineWidget({
  id: 'clock',
  name: 'Uhr',
  description: 'Uhrzeit und Datum',
  icon: Clock,
  sizes: ['sm', 'md', 'lg'],
  defaults: { hour12: false },

  mount(el, { size, config, setConfig }) {
    let hour12 = config.hour12;

    el.className = 'flex size-full flex-col items-center justify-center gap-[4cqh]';

    const time = document.createElement('button');
    time.type = 'button';
    time.className =
      'whitespace-nowrap rounded-control text-[min(42cqh,28cqw)] font-light leading-none tracking-tight tabular-nums';
    time.title = 'Zwischen 24 und 12 Stunden wechseln';
    time.addEventListener('click', () => {
      hour12 = !hour12;
      setConfig({ hour12 });
      update();
    });

    const date = document.createElement('p');
    date.className = 'text-[clamp(0.8125rem,min(9cqh,6cqw),1.375rem)] text-label-2';

    el.append(time);
    if (size !== 'sm') el.append(date);

    function update() {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('de-DE', {
        hour: hour12 ? 'numeric' : '2-digit',
        minute: '2-digit',
        hour12,
      }).formatToParts(now);
      // AM/PM klein daneben, damit die Uhrzeit auch in SM in eine Zeile passt.
      const period = document.createElement('span');
      period.className = 'ms-[0.12em] text-[0.35em] font-medium tracking-normal text-label-2';
      period.textContent = parts.find((p) => p.type === 'dayPeriod')?.value ?? '';
      time.replaceChildren(
        parts.filter((p) => p.type === 'hour' || p.type === 'minute' || p.type === 'literal' && p.value === ':')
          .map((p) => p.value).join(''),
        period,
      );
      date.textContent = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    }

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  },
});
