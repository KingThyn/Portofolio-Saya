interface Deps {
  toggleTheme: () => void;
  copyText: (text: string, label?: string) => void;
  scrollToHash: (hash: string) => boolean;
}

export function initPalette({ toggleTheme, copyText }: Deps) {
  const dialog = document.getElementById('palette') as HTMLDialogElement | null;
  if (!dialog) return;
  const input = dialog.querySelector<HTMLInputElement>('[data-palette-input]')!;
  const items = [...dialog.querySelectorAll<HTMLElement>('[data-palette-item]')];
  const empty = dialog.querySelector<HTMLElement>('[data-palette-empty]')!;
  let index = 0;

  const visible = () => items.filter((i) => !i.hidden);
  const select = (i: number) => {
    const list = visible();
    if (!list.length) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    index = (i + list.length) % list.length;
    items.forEach((it) => it.setAttribute('aria-selected', 'false'));
    list[index].setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', list[index].id);
    list[index].scrollIntoView({ block: 'nearest' });
  };
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    items.forEach((it) => (it.hidden = !!q && !it.dataset.label!.includes(q)));
    empty.hidden = visible().length > 0;
    select(0);
  };
  const open = () => {
    if (dialog.open) return;
    input.value = '';
    filter();
    dialog.showModal();
    window.dispatchEvent(new Event('lenis:stop'));
    input.focus();
  };
  const close = () => {
    dialog.close();
    // Event 'close' datang belakangan; scroll harus aktif sebelum tautan dijalankan
    window.dispatchEvent(new Event('lenis:start'));
  };
  dialog.addEventListener('close', () => window.dispatchEvent(new Event('lenis:start')));

  const run = (item: HTMLElement) => {
    const el = item.firstElementChild as HTMLElement;
    const action = el.dataset.action;
    close();
    if (action === 'theme') toggleTheme();
    else if (action === 'copy-email') {
      const email = dialog.dataset.email;
      if (email) copyText(email, 'Email disalin');
    } else el.click();
  };

  document.querySelectorAll('[data-palette-open]').forEach((b) => b.addEventListener('click', open));
  dialog.querySelector('[data-palette-close]')?.addEventListener('click', close);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });
  input.addEventListener('input', filter);
  items.forEach((it) => {
    it.addEventListener('pointermove', () => select(visible().indexOf(it)));
    const el = it.firstElementChild as HTMLElement;
    if (el.tagName === 'BUTTON') el.addEventListener('click', () => run(it));
    else el.addEventListener('click', () => close());
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); select(index + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); select(index - 1); }
    else if (e.key === 'Enter' && e.target === input) {
      const cur = visible()[index];
      if (cur) { e.preventDefault(); run(cur); }
    }
  });
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      dialog.open ? close() : open();
    }
  });
}
