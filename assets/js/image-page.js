// PNG 이미지 항목 상세 페이지: 공유 기능만 필요 (색상 변경은 SVG 항목 전용)
import { makeSay, setupShare } from './lib/share.js';

const $ = (id) => document.getElementById(id);
const say = makeSay($('status'));
setupShare({ name: document.querySelector('h1').textContent, say, copyBtn: $('share-copy'), nativeBtn: $('share-native') });
$('dl-png').addEventListener('click', () => say('PNG 파일을 저장했어요.'));
