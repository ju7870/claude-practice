// 캐릭터 상세: 색상 변경 미리보기 · PNG/SVG 다운로드 · 공유
import { fillTpl, inlineSvg, svgToPng, saveBlob, isHex } from './lib/svg.js';

const icon = JSON.parse(document.getElementById('icon-data').textContent);
const $ = (id) => document.getElementById(id);
const preview = $('preview'), body = $('c-body'), accent = $('c-accent'), status = $('status');

const SWATCHES = ['#FFB3C7', '#FFD9A8', '#FFE066', '#A8E6A3', '#9AD7F5', '#C4B5F5', '#F3EEFF', '#FFFFFF', '#D9A47A', '#4A3B3B'];
const params = new URLSearchParams(location.search);
const fromUrl = (k, d) => { const v = '#' + (params.get(k) || '').replace('#', ''); return isHex(v) ? v : d; };
body.value = fromUrl('body', icon.body);
accent.value = fromUrl('accent', icon.accent);

const currentSvg = () => fillTpl(icon.svg, body.value, accent.value);
function paint() {
  preview.innerHTML = inlineSvg(currentSvg(), icon.name);
  const p = new URLSearchParams();
  if (body.value.toLowerCase() !== icon.body.toLowerCase()) p.set('body', body.value.slice(1));
  if (accent.value.toLowerCase() !== icon.accent.toLowerCase()) p.set('accent', accent.value.slice(1));
  history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
}
const say = (msg) => { status.textContent = msg; clearTimeout(say.t); say.t = setTimeout(() => (status.textContent = ''), 3500); };

[body, accent].forEach((el) => el.addEventListener('input', paint));
$('c-reset').addEventListener('click', () => { body.value = icon.body; accent.value = icon.accent; paint(); });
$('swatches').append(...SWATCHES.map((c) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'swatch', title: c });
  b.style.background = c;
  b.setAttribute('aria-label', `몸·바탕색을 ${c}로`);
  b.addEventListener('click', () => { body.value = c; paint(); });
  return b;
}));

$('dl-svg').addEventListener('click', () => {
  saveBlob(new Blob([currentSvg()], { type: 'image/svg+xml' }), `malrang-${icon.id}.svg`);
  say('SVG 파일을 저장했어요.');
});
$('dl-png').addEventListener('click', async () => {
  const size = Number($('png-size').value);
  try {
    const blob = await svgToPng(currentSvg(), size, $('png-bg').checked ? '#ffffff' : null);
    saveBlob(blob, `malrang-${icon.id}-${size}.png`);
    say(`PNG(${size}×${size})를 저장했어요.`);
  } catch { say('PNG 변환에 실패했어요. SVG로 받아 주세요.'); }
});

async function copyLink() {
  try { await navigator.clipboard.writeText(location.href); say('링크를 복사했어요.'); }
  catch { prompt('아래 링크를 복사해 주세요', location.href); }
}
$('share-copy').addEventListener('click', copyLink);
$('share-native').addEventListener('click', async () => {
  if (!navigator.share) return copyLink();
  try { await navigator.share({ title: `${icon.name} - 말랑도감`, text: '귀여운 캐릭터를 만나 보세요!', url: location.href }); }
  catch { /* 사용자가 취소 */ }
});

paint();
