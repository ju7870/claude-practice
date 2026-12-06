# 이미지(PNG) 추가 워크플로

SVG가 아닌 PNG 이미지(ChatGPT 등으로 만든 일러스트)도 도감에 올릴 수 있습니다. PNG 항목은 색상 변경 없이 원본 PNG 다운로드만 제공합니다.

1. ChatGPT에서 **한 장에 12개씩 격자로 담긴 시트**를 만든다 (`docs/chatgpt-prompts.md` 의 프롬프트 사용).
2. 시트 PNG를 `inbox/` 에 올린다. (GitHub 웹에서 Add file → Upload files)
3. 시트를 개별 PNG로 자른다 (배경 투명화 + 512×512 정사각형):

   ```bash
   python3 tools/slice-sheet.py inbox/sheet1.png --rows 3 --cols 4 --ids squirrel,deer,hedgehog,duck,sheep,koala,giraffe,elephant,tiger,lion,octopus,turtle
   ```

   결과: `src/static/images/<id>.png` (id 는 영문 소문자·숫자·하이픈). 배경이 덜 지워지면 `--tol 80`, 격자선이 보이면 `--trim-edge 8`.
4. `src/data/icons.json` 의 `icons` 배열에 항목을 추가한다 (`body`/`accent` 는 필요 없음):

   ```json
   { "id": "squirrel", "name": "다람 다람쥐", "category": "animals", "type": "image",
     "tags": ["다람쥐", "동물", "가을", "squirrel"],
     "story": "소개 문구 2~3문장 (페이지의 고유 텍스트가 됩니다)",
     "ideas": ["활용 아이디어 1", "활용 아이디어 2", "활용 아이디어 3"] }
   ```
5. `npm run build` 로 확인하고 커밋·푸시하면 상세 페이지, 카테고리, 사이트맵에 자동 반영됩니다.

## 참고
- 새 카테고리는 `icons.json` 의 `categories` 에 `{id, name, intro}` 를 추가합니다. 항목이 4개 미만인 카테고리는 내용이 빈약해 보일 수 있습니다.
- 스튜디오(배경화면 만들기)는 색 변경이 가능한 SVG 항목만 사용합니다.
- 화살표·선·프레임·말풍선처럼 단순한 도구류는 AI 이미지보다 SVG로 만드는 편이 선명하고 색 변경도 됩니다.
