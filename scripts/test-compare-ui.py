"""Offline checks for the optional UI comparison helper. Run with Python and Pillow."""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw


HELPER = Path(__file__).resolve().parents[1] / "skills/execute-task-testing/scripts/compare_ui.py"


class ComparisonTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.design = self.folder / "design.png"
        self.actual = self.folder / "actual.png"
        self.output = self.folder / "pair.png"
        design = Image.new("RGB", (360, 128), "white")
        ImageDraw.Draw(design).rectangle((104, 60, 118, 70), fill="#536779")
        design.save(self.design)
        screen = design.resize((180, 64), Image.Resampling.LANCZOS)
        screen.putpixel((36, 23), (12, 34, 56))
        screen.save(self.actual)

    def compare(self, *options, output=None):
        return subprocess.run([sys.executable, HELPER, self.design, self.actual,
                               output or self.output, *options], text=True, capture_output=True)

    def test_same_logical_crop_reveals_one_changed_pixel(self):
        result = self.compare("--density", "2", "1", "--crop", "30", "20", "100", "24", "--diff")
        self.assertEqual(result.returncode, 0, result.stderr)
        with Image.open(self.output) as sheet:
            y = sheet.height - 24
            middle = (sheet.width - 100) // 2
            actual_panel = sheet.crop((middle, y, middle + 100, sheet.height)).convert("RGB")
            diff = sheet.crop((sheet.width - 100, y, sheet.width, sheet.height)).convert("RGB")
        with Image.open(self.actual) as actual:
            self.assertEqual(actual_panel.tobytes(), actual.crop((30, 20, 130, 44)).tobytes())
        background = Image.new("RGB", diff.size, diff.getpixel((0, 0)))
        self.assertEqual(ImageChops.difference(diff, background).getbbox(), (6, 3, 7, 4))

    def test_invalid_comparisons_preserve_sources(self):
        before = self.design.read_bytes()
        for options in [("--diff",), ("--density", "0", "1"), ("--crop", "179", "0", "2", "4")]:
            with self.subTest(options=options):
                self.assertNotEqual(self.compare(*options).returncode, 0)
                self.assertFalse(self.output.exists())
        self.assertNotEqual(self.compare(output=self.design).returncode, 0)
        self.assertEqual(self.design.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
