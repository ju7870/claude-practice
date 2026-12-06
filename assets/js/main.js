// 모든 페이지 공통: 다크모드 · 모바일 메뉴 · 현재 메뉴 표시
const root = document.documentElement;
const themeBtn = document.querySelector('.theme-toggle');
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
function paintThemeBtn() {
  if (!themeBtn) return;
  themeBtn.textContent = isDark() ? '☀️' : '🌙';
  themeBtn.setAttribute('aria-label', isDark() ? '라이트 모드로 전환' : '다크 모드로 전환');
}
themeBtn?.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('md:theme', next); } catch {}
  paintThemeBtn();
});
paintThemeBtn();

const nav = document.getElementById('site-nav');
const toggle = document.querySelector('.nav-toggle');
toggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
});

const path = location.pathname;
nav?.querySelectorAll('a').forEach((a) => {
  const href = a.getAttribute('href');
  const on = href === '/' ? path === '/' || /^\/(icons|category)\//.test(path) : path.startsWith(href);
  if (on) a.setAttribute('aria-current', 'page');
});
