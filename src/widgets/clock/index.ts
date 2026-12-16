import './style.css';
import { defineWidget } from '../../core/types';

/** Beispiel-Widget: Uhrzeit und (ab MD) Datum. Klick schaltet zwischen 24 und 12 Stunden um. */
export default defineWidget({
  id: 'clock',
  name: 'Uhr',
  description: 'Uhrzeit und Datum',
  icon: '🕒',
  sizes: ['sm', 'md', 'lg'],
  defaults: { hour12: false },

  mount(el, { size, config, setConfig }) {
    let hour12 = config.hour12;

    const time = document.createElement('button');
    time.type = 'button';
    time.className = 'clock-time';
    time.title = 'Klicken: 12 oder 24 Stunden';
    time.addEventListener('click', () => {
      hour12 = !hour12;
      setConfig({ hour12 });
      update();
    });

    const date = document.createElement('p');
    date.className = 'clock-date';

    el.classList.add('clock');
    el.append(time);
    if (size !== 'sm') el.append(date);

    function update() {
      const now = new Date();
      time.textContent = now.toLocaleTimeString('de-DE', { hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit', hour12 });
      date.textContent = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    }

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  },
});
