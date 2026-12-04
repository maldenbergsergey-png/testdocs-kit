"""Make a local inspection copy of a design and a UI capture. Requires Pillow."""

import argparse
import math
from pathlib import Path


def read_panel(path, density, crop):
    from PIL import Image

    if not math.isfinite(density) or density <= 0:
        raise ValueError("Density must be a known positive scale, such as 1 or 2.")
    with Image.open(path) as source:
        width, height = (round(side / density) for side in source.size)
        if min(width, height) < 1:
            raise ValueError(f"Density leaves an empty image for {path}.")
        box = None
        if crop:
            x, y, w, h = crop
            if min(x, y) < 0 or min(w, h) < 1 or x + w > width or y + h > height:
                raise ValueError(f"Crop is outside {path} ({width} x {height} logical pixels).")
            # Map the same logical edges to each input before resampling.
            box = (x * source.width / width, y * source.height / height,
                   (x + w) * source.width / width, (y + h) * source.height / height)
            width, height = w, h
        rgba = source.convert("RGBA")
        if box is None and rgba.size == (width, height):
            return rgba
        return rgba.resize((width, height), Image.Resampling.LANCZOS, box=box)


def difference_panel(expected, actual):
    from PIL import Image, ImageChops

    if expected.size != actual.size:
        raise ValueError("Pixel differences need aligned regions of the same logical size.")
    # Premultiplication ignores hidden RGB values in fully transparent pixels.
    bands = ImageChops.difference(expected.convert("RGBa"), actual.convert("RGBa")).split()
    mask = bands[0]
    for band in bands[1:]:
        mask = ImageChops.lighter(mask, band)
    panel = Image.new("RGB", actual.size, "white")
    panel.paste("#b80060", (0, 0, *actual.size), mask.point(lambda delta: 255 if delta else 0))
    return panel


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("expected", type=Path, help="design export or approved baseline")
    parser.add_argument("actual", type=Path, help="implementation screenshot")
    parser.add_argument("output", type=Path, help="new PNG in the task workspace")
    parser.add_argument("--density", type=float, nargs=2, default=(1, 1),
                        metavar=("EXPECTED", "ACTUAL"), help="source pixels per logical unit")
    parser.add_argument("--crop", type=int, nargs=4, metavar=("X", "Y", "W", "H"),
                        help="same region in logical units from the top left")
    parser.add_argument("--diff", action="store_true", help="highlight changed pixels on aligned captures")
    args = parser.parse_args()
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        parser.exit(2, "Pillow is unavailable. Open the two originals and matching regions together.\n")

    try:
        expected = read_panel(args.expected, args.density[0], args.crop)
        actual = read_panel(args.actual, args.density[1], args.crop)
        panels = [("Expected", expected), ("Actual", actual)]
        if args.diff:
            panels.append(("Difference", difference_panel(expected, actual)))

        header, gap = 24, 8
        widths = [max(80, panel.width) for _, panel in panels]
        width = sum(widths) + (len(panels) - 1) * gap
        height = header + max(panel.height for _, panel in panels)
        sheet = Image.new("RGBA", (width, height), "#e3e6e9")
        draw = ImageDraw.Draw(sheet)
        left = 0
        for (label, panel), column_width in zip(panels, widths):
            draw.text((left + 3, 4), label, fill="#171717")
            sheet.paste(panel, (left, header))
            left += column_width + gap
        with args.output.open("xb") as output:
            try:
                sheet.save(output, format="PNG")
            except OSError:
                output.close()
                args.output.unlink()
                raise
    except (OSError, ValueError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
