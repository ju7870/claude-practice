# 말랑도감

귀여운 캐릭터·아이콘 무료 도감 사이트. 외부 의존성 없는 Node 정적 사이트 생성기로 만들었고 Cloudflare Pages에 배포합니다.

## Cloudflare Pages 설정

| 항목 | 값 |
| --- | --- |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 환경 변수 | `NODE_VERSION` = `20` (선택) |

## 로컬 실행

```bash
npm run dev     # 빌드 후 http://localhost:8788
npm run build   # dist/ 생성
```

## 폴더 구조

```
site.config.json        사이트 이름·도메인·문의 메일·애드센스 ID 등 전역 설정
build.mjs               빌더 (페이지 생성, 사이트맵, robots.txt, ads.txt)
src/layouts/base.html   공통 <head>(SEO·OG·JSON-LD)와 뼈대
src/partials/*.html     헤더·푸터 (페이지에서 {{> header}} 로 삽입)
src/pages/**/*.html     일반 페이지. 파일 경로가 곧 URL
src/templates/          데이터로 자동 생성되는 페이지 (icon.html, category.html)
src/icons/*.svg         캐릭터 원본 ({{body}}, {{accent}} 가 색상 토큰)
src/data/icons.json     캐릭터 이름·설명·태그·카테고리
src/static/**           그대로 복사 (_headers, favicon, 도구 등)
assets/css, assets/js   스타일과 스크립트 (페이지별 JS는 front matter 의 scripts 로 연결)
```

## 자주 하는 작업

**캐릭터 추가**: `src/icons/<id>.svg` 추가 (색 토큰 `{{body}}`/`{{accent}}` 사용) → `src/data/icons.json` 에 항목 추가 → 빌드.
상세 페이지·카테고리 페이지·사이트맵·스튜디오 목록에 자동 반영됩니다. 항목마다 `story`(2~3문장)를 직접 써 주세요. 페이지의 고유 텍스트가 SEO와 애드센스 심사에 도움이 됩니다.

**PNG 이미지 추가** (ChatGPT 등으로 만든 일러스트): `docs/adding-images.md` 와 `docs/chatgpt-prompts.md` 참고. 시트 한 장을 `tools/slice-sheet.py` 로 잘라 등록합니다.

**새 페이지(기능) 추가**: `src/pages/<이름>.html` 을 만들고 맨 위에 메타를 적습니다.

```html
---
title: 페이지 제목
description: 검색 결과에 보일 설명 (80~150자)
scripts: my-feature      # assets/js/my-feature.js 를 불러옴 (선택)
parent: /guide/|가이드    # 빵부스러기 상위 (선택)
noindex: true            # 검색 제외 (선택)
---
<div class="wrap">...</div>
```

헤더 메뉴는 `src/partials/header.html`, 푸터 링크는 `src/partials/footer.html` 에서 한 번만 고치면 전체에 반영됩니다.

**색상·디자인 변경**: `assets/css/base.css` 맨 위의 CSS 변수.

## 애드센스 연결

1. `site.config.json` 의 `url`, `contactEmail`, `operator` 를 실제 값으로 교체 (개인정보처리방침·소개·문의 페이지에 자동 반영)
2. 승인 후 `adsenseClient` (`ca-pub-0000000000000000`) 입력 → 모든 페이지에 광고 스크립트와 `ads.txt` 가 자동 생성됩니다.
3. 수동 광고 단위를 쓰려면 `adsenseSlot` 도 입력하세요. (홈·상세·카테고리 페이지의 `{{@ad}}` 위치에 출력)

## SEO 체크

- 페이지별 title/description/canonical/OG, JSON-LD(WebSite, BreadcrumbList, FAQPage, Article) 자동 생성
- `sitemap.xml`, `robots.txt` 자동 생성 (Search Console 과 네이버 서치어드바이저에 사이트맵 제출)
- 도메인을 연결한 뒤 `site.config.json` 의 `url` 을 바꾸고 다시 배포하세요.
