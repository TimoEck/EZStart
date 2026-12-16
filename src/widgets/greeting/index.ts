import { HandHeart } from 'lucide';
import { defineWidget } from '../../core/types';
import { greetingFor } from './greeting';

/** Begrüßung nach Tageszeit mit eigenem Namen. Der Name lässt sich direkt anklicken und ändern. */
export default defineWidget({
  id: 'greeting',
  name: 'Begrüßung',
  description: 'Gruß nach Tageszeit, mit deinem Namen',
  icon: HandHeart,
  sizes: ['lg', 'md'],
  defaults: { name: '' },
  settings: [{ key: 'name', type: 'text', label: 'Name', placeholder: 'Dein Name', maxLength: 40 }],

  mount(el, { config, setConfig }) {
    el.className = 'flex size-full items-center justify-center px-[5cqw]';

    const line = document.createElement('p');
    line.className = 'text-center text-[min(24cqh,9cqw)] font-semibold leading-tight tracking-tight text-balance';

    const greeting = document.createElement('span');

    const name = document.createElement('span');
    name.contentEditable = 'plaintext-only';
    name.spellcheck = false;
    name.textContent = config.name;
    name.dataset.placeholder = 'Name';
    name.setAttribute('role', 'textbox');
    name.setAttribute('aria-label', 'Dein Name');
    name.title = 'Klicken, um den Namen zu ändern';
    name.className =
      'rounded-control px-[0.1em] outline-none focus-visible:bg-fill ' +
      'empty:before:text-label-2 empty:before:content-[attr(data-placeholder)]';

    name.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        name.blur();
      }
    });
    name.addEventListener('blur', () => {
      const value = (name.textContent ?? '').trim();
      name.textContent = value; // leert auch Reste wie <br>, damit der Platzhalter erscheint
      setConfig({ name: value });
    });

    line.append(greeting, name);
    el.append(line);

    function update() {
      greeting.textContent = `${greetingFor(new Date().getHours())}, `;
    }

    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  },
});
