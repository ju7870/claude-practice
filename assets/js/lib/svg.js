// SVG 템플릿({{body}}, {{accent}})을 다루는 공용 함수들
export const fillTpl = (tpl, body, accent) => tpl.replaceAll('{{body}}', body).replaceAll('{{accent}}', accent);

export const inlineSvg = (svg, label = '') =>
  svg.replace(' width="128" height="128"', '').replace('<svg ', label ? `<svg role="img" aria-label="${label.replace(/"/g, '')}" ` : '<svg aria-hidden="true" focusable="false" ');

export function loadSvgImage(text) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

export async function svgToPng(text, size, bg = null) {
  const img = await loadSvgImage(text);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size); }
  ctx.drawImage(img, 0, 0, size, size);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export function saveBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v);
