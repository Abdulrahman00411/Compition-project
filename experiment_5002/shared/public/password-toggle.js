// Show/hide button for the password field. The button stays hidden when scripts are off.
const field = document.getElementById('password');
const toggle = document.getElementById('password-toggle');
toggle.hidden = false;
toggle.addEventListener('click', () => {
  const show = field.type === 'password';
  field.type = show ? 'text' : 'password';
  toggle.setAttribute('aria-pressed', String(show));
  toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  toggle.querySelector('[data-slash]').style.display = show ? '' : 'none';
});
