#!/usr/bin/env python3
"""ChatGPT 등으로 만든 '스프라이트 시트'(여러 이미지가 격자로 들어 있는 한 장)를 개별 PNG로 자릅니다.

  - 격자(rows x cols)대로 셀을 자르고
  - 셀 가장자리와 이어진 배경색(흰색 등)을 투명으로 바꾸고 (캐릭터 안쪽의 흰색은 보존)
  - 여백을 잘라 정사각형 512x512 로 맞춰 저장합니다.

사용 예 (프로젝트 루트에서):
  python3 tools/slice-sheet.py inbox/sheet1.png --rows 3 --cols 4 \
      --ids arrow-right,arrow-curve,line-wave,star-doodle,...
  (ids 개수가 칸 수보다 적으면 남는 칸은 건너뜁니다. 왼쪽 위 → 오른쪽, 위 → 아래 순서)

결과는 src/static/images/<id>.png 에 저장됩니다. 이후 src/data/icons.json 에 "type": "image" 항목을 추가하세요.
필요: Pillow (pip install pillow)
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def remove_background(cell: Image.Image, tol: int) -> Image.Image:
    """셀의 네 모서리에서 시작해 배경과 비슷한 색을 투명하게 만든다."""
    cell = cell.convert("RGBA")
    w, h = cell.size
    # 이미 투명 배경이면 그대로 사용
    if cell.getchannel("A").getextrema()[0] < 250:
        return cell
    seeds = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    for seed in seeds:
        px = cell.getpixel(seed)
        if px[3] == 0:
            continue
        ImageDraw.floodfill(cell, seed, (0, 0, 0, 0), thresh=tol)
    return cell


def to_square(img: Image.Image, size: int, pad_ratio: float) -> Image.Image:
    bbox = img.getchannel("A").getbbox()
    if not bbox:
        return None
    img = img.crop(bbox)
    side = max(img.size)
    inner = int(size * (1 - pad_ratio * 2))
    scale = inner / side
    img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(img, ((size - img.width) // 2, (size - img.height) // 2), img)
    return canvas


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sheet", help="시트 이미지 경로")
    ap.add_argument("--rows", type=int, required=True)
    ap.add_argument("--cols", type=int, required=True)
    ap.add_argument("--ids", required=True, help="쉼표로 구분한 파일 id 목록 (영문 소문자·숫자·하이픈)")
    ap.add_argument("--out", default="src/static/images", help="저장 폴더")
    ap.add_argument("--size", type=int, default=512, help="출력 정사각형 크기(px)")
    ap.add_argument("--tol", type=int, default=60, help="배경 제거 허용 오차 (클수록 더 많이 지움)")
    ap.add_argument("--pad", type=float, default=0.06, help="가장자리 여백 비율")
    ap.add_argument("--trim-edge", type=int, default=0, help="셀 가장자리를 이 픽셀만큼 안쪽으로 깎고 시작 (격자선이 보일 때)")
    args = ap.parse_args()

    ids = [i.strip() for i in args.ids.split(",") if i.strip()]
    for i in ids:
        if not all(c.islower() or c.isdigit() or c == "-" for c in i):
            sys.exit(f"id는 영문 소문자·숫자·하이픈만 쓸 수 있어요: {i}")
    if len(ids) > args.rows * args.cols:
        sys.exit(f"id가 칸 수({args.rows * args.cols})보다 많아요.")

    sheet = Image.open(args.sheet).convert("RGBA")
    cw, ch = sheet.width / args.cols, sheet.height / args.rows
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    saved = 0
    for n, name in enumerate(ids):
        r, c = divmod(n, args.cols)
        t = args.trim_edge
        box = (round(c * cw) + t, round(r * ch) + t, round((c + 1) * cw) - t, round((r + 1) * ch) - t)
        cell = remove_background(sheet.crop(box), args.tol)
        result = to_square(cell, args.size, args.pad)
        if result is None:
            print(f"  건너뜀 (빈 칸): {name}")
            continue
        result.save(out / f"{name}.png", optimize=True)
        saved += 1
        print(f"  저장: {out / (name + '.png')}")
    print(f"완료: {saved}개")


if __name__ == "__main__":
    main()
