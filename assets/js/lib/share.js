// 상세 페이지 공통: 알림 문구 · 링크 복사 · 기기 공유
export function makeSay(statusEl) {
  let t;
  return (msg) => { statusEl.textContent = msg; clearTimeout(t); t = setTimeout(() => (statusEl.textContent = ''), 3500); };
}

export function setupShare({ name, say, copyBtn, nativeBtn }) {
  async function copyLink() {
    try { await navigator.clipboard.writeText(location.href); say('링크를 복사했어요.'); }
    catch { prompt('아래 링크를 복사해 주세요', location.href); }
  }
  copyBtn.addEventListener('click', copyLink);
  nativeBtn.addEventListener('click', async () => {
    if (!navigator.share) return copyLink();
    try { await navigator.share({ title: `${name} - 말랑도감`, text: '귀여운 캐릭터를 만나 보세요!', url: location.href }); }
    catch { /* 사용자가 취소 */ }
  });
}
