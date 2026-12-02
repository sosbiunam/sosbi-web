document.addEventListener('DOMContentLoaded', function () {
  const menu = document.getElementById('navbarNav');
  if (menu) menu.addEventListener('click', function (event) {
    const link = event.target.closest('a');
    if (!link || link.matches('[data-bs-toggle="dropdown"]') || window.innerWidth >= 1200) return;
    if (window.bootstrap) bootstrap.Collapse.getOrCreateInstance(menu, { toggle: false }).hide();
  });
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js-reveal');
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { if (entry.isIntersecting) { entry.target.classList.add('active'); observer.unobserve(entry.target); } });
  }, { threshold: 0.05 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
});
