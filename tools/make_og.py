#!/usr/bin/env python3
"""Generate assets/og.png (1200x630 social preview) in the AoC palette.

Dev-time tool:  pip install pillow
Fonts:          sudo apt install fonts-dejavu-core
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
BG, GREEN, TEXT, STAR, DIM, BORDER = (
    "#0f0f23", "#00cc00", "#cccccc", "#ffff66", "#666666", "#333340")
NAME = "Zaqar Hakobyan"
TAGLINE = "> developer tools · programming languages · open source"
LANGS = "C · C++ · Rust · Python · JavaScript"
HANDLE = "github.com/codewithzaqar"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--font-dir", default="/usr/share/fonts/truetype/dejavu")
    args = ap.parse_args()
    fdir = Path(args.font_dir)
    regular, bold = fdir / "DejaVuSansMono.ttf", fdir / "DejaVuSansMono-Bold.ttf"
    if not (regular.is_file() and bold.is_file()):
        sys.exit(f"error: DejaVu Sans Mono not found in {fdir}\n"
                 "Ubuntu/Debian: sudo apt install fonts-dejavu-core")

    def font(path, size):
        return ImageFont.truetype(str(path), size)

    img = Image.new("RGBA", (W, H), BG)

    # Soft green glow behind the name — the AoC title effect.
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((70, 215), NAME, font=font(bold, 92), fill=GREEN)
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(12)))

    d = ImageDraw.Draw(img)
    d.rectangle((24, 24, W - 25, H - 25), outline=BORDER, width=2)
    d.text((70, 70),  ".   *   .   ★   .   *   .", font=font(regular, 30), fill=STAR)
    d.text((70, 160), "const&", font=font(regular, 28), fill=DIM)
    d.text((70, 215), NAME, font=font(bold, 92), fill=GREEN)
    d.text((70, 355), TAGLINE, font=font(regular, 30), fill=TEXT)
    d.text((70, 405), LANGS, font=font(regular, 26), fill=DIM)
    d.text((70, 520), HANDLE, font=font(regular, 30), fill=GREEN)

    out = Path(__file__).resolve().parent.parent / "assets" / "og.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(out, optimize=True)
    print(f"saved {out} ({out.stat().st_size} bytes, {W}x{H})")


if __name__ == "__main__":
    main()
