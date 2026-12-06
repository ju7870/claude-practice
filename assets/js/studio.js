// 스튜디오: 캐릭터로 배경화면 · 프로필 이미지를 만들어 PNG로 저장
import { fillTpl, inlineSvg, loadSvgImage, saveBlob } from './lib/svg.js';

const SIZES = { phone: [1080, 2340], desktop: [1920, 1080], profile: [1024, 1024] };
const $ = (id) => document.getElementById(id);
const form = $('studio-form'), canvas = $('canvas'), ctx = canvas.getContext('2d');
const picker = $('picker'), status = $('status');
let icons = [];
const imgCache = new Map();

const val = (name) => form.elements[name].value;
const get = () => ({
  icon: icons.find((i) => i.id === val('icon')) || icons[0],
  size: val('size'), bg: val('bg'), layout: val('layout'),
  c1: $('c1').value, c2: $('c2').value, scale: Number($('scale').value) / 100,
  custom: $('custom').checked, body: $('c-body').value, accent: $('c-accent').value, round: $('round').checked,
});

async function iconImage(s) {
  const text = s.custom ? fillTpl(s.icon.svg, s.body, s.accent) : fillTpl(s.icon.svg, s.icon.body, s.icon.accent);
  if (!imgCache.has(text)) imgCache.set(text, await loadSvgImage(text));
  return imgCache.get(text);
}

function paintBackground(s, W, H) {
  ctx.fillStyle = s.c1;
  ctx.fillRect(0, 0, W, H);
  if (s.bg === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, s.c1); g.addColorStop(1, s.c2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (s.bg === 'dots') {
    const step = Math.min(W, H) / 14;
    ctx.fillStyle = s.c2; ctx.globalAlpha = 0.45;
    for (let y = step / 2, r = 0; y < H + step; y += step, r++)
      for (let x = (r % 2 ? step : step / 2); x < W + step; x += step * 2) { ctx.beginPath(); ctx.arc(x, y, step * 0.16, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  } else if (s.bg === 'stripes') {
    const step = Math.min(W, H) / 9;
    ctx.save(); ctx.fillStyle = s.c2; ctx.globalAlpha = 0.35;
    ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 4);
    const span = Math.hypot(W, H);
    for (let x = -span; x < span; x += step * 2) ctx.fillRect(x, -span, step, span * 2);
    ctx.restore();
  }
}

let drawing = false, again = false;
async function draw() {
  if (drawing) { again = true; return; }
  drawing = true;
  const s = get();
  const [W, H] = SIZES[s.size];
  canvas.width = W; canvas.height = H;
  const img = await iconImage(s);
  ctx.save();
  if (s.round && s.size === 'profile') { ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); ctx.clip(); }
  paintBackground(s, W, H);
  const short = Math.min(W, H);
  if (s.layout === 'single') {
    const d = short * s.scale;
    ctx.drawImage(img, (W - d) / 2, (H - d) / 2, d, d);
  } else {
    const d = short * s.scale * 0.35, gap = d * 1.45;
    for (let y = gap / 2, r = 0; y < H + gap; y += gap, r++)
      for (let x = (r % 2 ? gap : gap / 2) - gap; x < W + gap; x += gap * 1) ctx.drawImage(img, x - d / 2, y - d / 2, d, d);
  }
  ctx.restore();
  $('size-label').textContent = `${W} × ${H}px`;
  drawing = false;
  if (again) { again = false; draw(); }
}

async function init() {
  const res = await fetch('/assets/data/icons.json');
  icons = (await res.json()).icons.filter((i) => i.type !== 'image'); // 스튜디오는 색 변경이 가능한 SVG 항목만 사용
  const want = new URLSearchParams(location.search).get('icon');
  picker.innerHTML = icons.map((i, n) =>
    `<label title="${i.name}"><input type="radio" name="icon" value="${i.id}" aria-label="${i.name}" ${(want ? want === i.id : n === 0) ? 'checked' : ''}><span>${inlineSvg(fillTpl(i.svg, i.body, i.accent))}</span></label>`).join('');
  form.addEventListener('input', () => {
    $('c-body').disabled = $('c-accent').disabled = !$('custom').checked;
    $('round-wrap').hidden = val('size') !== 'profile';
    $('c2-wrap').hidden = val('bg') === 'solid';
    draw();
  });
  $('custom').dispatchEvent(new Event('input', { bubbles: true }));
  $('download').addEventListener('click', () => canvas.toBlob((b) => {
    saveBlob(b, `malrang-${get().icon.id}-${val('size')}.png`);
    status.textContent = '이미지를 저장했어요.'; setTimeout(() => (status.textContent = ''), 3000);
  }, 'image/png'));
}
init();
