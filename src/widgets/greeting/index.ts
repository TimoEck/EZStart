import { HandHeart } from 'lucide';
import { defineWidget } from '../../core/types';
import { greetingFor } from './greeting';

/** Begrüßung nach Tageszeit mit eigenem Namen. Der Name lässt sich direkt anklicken und ändern. */
export default defineWidget({
  id: 'greeting',
  name: { de: 'Begrüßung', en: 'Greeting' },
  description: { de: 'Gruß nach Tageszeit, mit deinem Namen', en: 'Greeting by time of day, with your name' },
  icon: HandHeart,
  sizes: ['lg', 'md'],
  defaults: { name: '' },
  settings: [
    {
      key: 'name',
      type: 'text',
      label: { de: 'Name', en: 'Name' },
      placeholder: { de: 'Dein Name', en: 'Your name' },
      maxLength: 40,
    },
  ],

  mount(el, { config, setConfig, lang }) {
    const de = lang === 'de';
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
    name.setAttribute('aria-label', de ? 'Dein Name' : 'Your name');
    name.title = de ? 'Klicken, um den Namen zu ändern' : 'Click to change your name';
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
      greeting.textContent = `${greetingFor(new Date().getHours(), lang)}, `;
    }

    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  },
});
