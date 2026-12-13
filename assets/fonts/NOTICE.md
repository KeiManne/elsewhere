# Bonum: notice of changes

These files derive from **TeX Gyre Bonum** by the GUST e-foundry (B. Jackowski, J. M. Nowacki and others), itself based on URW++'s Bookman L. TeX Gyre Bonum is distributed under the GUST Font License, a copy of which sits beside this file (`GUST-FONT-LICENSE.txt`). The unmodified originals are at https://www.gust.org.pl/projects/e-foundry/tex-gyre/bonum and on CTAN (`fonts/tex-gyre/opentype/`).

What was done here, on 2026-10-09:

| File | Change |
|---|---|
| `texgyrebonum-{regular,italic,bold,bolditalic}.otf` | Unmodified originals, from CTAN |
| `texgyrebonum-*.woff2` | Converted to WOFF2 and subset to Latin (Basic, Latin-1, Latin Extended-A and common punctuation) with fontTools. Outlines unchanged. OpenType features kept |
| `bonum-sloped-{regular,bold}.otf` and `.woff2` | Derived: every outline slanted 11 degrees (a sloped roman, after the original Bookman Oldstyle italic and Bookmania's), italic angle and style bits set, renamed **"Bonum Sloped"** as the licence requests for derived work. Then subset to WOFF2 as above |

The production page ships the WOFF2 files under new names (`bonum-web-*`, `bonum-sloped-*`) together with this notice and the licence.
