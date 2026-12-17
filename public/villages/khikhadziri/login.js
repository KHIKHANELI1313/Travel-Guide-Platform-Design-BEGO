const tabs = document.querySelectorAll('.auth-tab');
const forms = document.querySelectorAll('.auth-form');
const heading = document.querySelector('.auth-heading');
const sub = document.querySelector('.auth-sub');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;

    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    forms.forEach((f) => { f.hidden = f.dataset.panel !== target; });

    heading.textContent = heading.dataset[`heading${target[0].toUpperCase()}${target.slice(1)}`];
    sub.textContent = sub.dataset[`sub${target[0].toUpperCase()}${target.slice(1)}`];

    const firstInput = document.querySelector(`.auth-form[data-panel="${target}"] input`);
    if (firstInput) firstInput.focus();
  });
});

forms.forEach((form) => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = form.querySelector('.auth-note');

    if (form.dataset.panel === 'signup') {
      const password = form.querySelector('#signup-password').value;
      const confirm = form.querySelector('#signup-password-confirm').value;
      if (password !== confirm) {
        note.textContent = 'პაროლები არ ემთხვევა.';
        note.classList.add('show');
        return;
      }
    }

    note.textContent = 'ეს დემო-გვერდია — ავტორიზაციის სისტემა მალე დაემატება.';
    note.classList.add('show');
  });
});
