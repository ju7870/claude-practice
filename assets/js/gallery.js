// 도감 메인: 검색 + 카테고리 필터 (서버에서 만든 카드 HTML을 그대로 숨기고 보여 주는 방식)
const input = document.getElementById('q');
const chips = [...document.querySelectorAll('#chips .chip')];
const cards = [...document.querySelectorAll('#grid .card')];
const info = document.getElementById('result-info');
const empty = document.getElementById('empty');
let cat = 'all';

const norm = (s) => s.toLowerCase().replace(/\s+/g, '');

function apply({ push = true } = {}) {
  const q = norm(input.value);
  let shown = 0;
  for (const c of cards) {
    const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || norm(c.dataset.search).includes(q));
    c.hidden = !ok;
    if (ok) shown++;
  }
  chips.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
  info.textContent = q || cat !== 'all' ? `${shown}개의 캐릭터를 찾았어요` : `전체 ${cards.length}개의 캐릭터`;
  empty.hidden = shown !== 0;
  if (push) {
    const p = new URLSearchParams();
    if (input.value.trim()) p.set('q', input.value.trim());
    if (cat !== 'all') p.set('cat', cat);
    history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
  }
}

input.addEventListener('input', () => apply());
chips.forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; apply(); }));
document.getElementById('reset')?.addEventListener('click', () => { input.value = ''; cat = 'all'; apply(); input.focus(); });

const params = new URLSearchParams(location.search);
input.value = params.get('q') || '';
if (chips.some((b) => b.dataset.cat === params.get('cat'))) cat = params.get('cat');
apply({ push: false });
