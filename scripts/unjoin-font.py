# Prompt 395: takes the joined letters ("fi", "fl", "ff"...) out of Pixelify Sans, because this font draws them like a
# capital A: "final" read as something else. Every other glyph and the kerning stay as they are (OFL, no reserved name).
#   python -I scripts/unjoin-font.py <in.woff2> <out.woff2>      (needs: pip install fonttools brotli)
# Made public/fonts/pixelify-sans-latin-2.woff2 from Google Fonts' pixelify-sans-latin.woff2 (latin-ext has none); the new name gets past browsers' caches.
import sys
from fontTools.ttLib import TTFont

font = TTFont(sys.argv[1])
if "GSUB" in font:
    gsub = font["GSUB"].table
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag in ("liga", "dlig", "clig"):
            print("removed", record.FeatureTag, record.Feature.LookupListIndex)
            record.Feature.LookupListIndex = []
            record.Feature.LookupCount = 0
font.flavor = "woff2"
font.save(sys.argv[2])
