// Apply saved theme before first paint to avoid a flash. External file so the CSP can forbid inline scripts.
try {
  var t = JSON.parse(localStorage.getItem('trueotd-theme') || '{}');
  var d = document.documentElement;
  if (t.theme) d.dataset.theme = t.theme;
  d.dataset.mode = t.mode || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch (e) {}
