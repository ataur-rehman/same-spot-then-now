# Architecture diagram — render note

**Source of truth:** `docs/architecture.svg` — a hand-written SVG (no
external fonts or scripts). `docs/architecture.png` (2400×1680) is rendered
from it and is the copy used in the submission PDF.

## Re-render the PNG (Windows, Microsoft Edge)

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --window-size=1200,840 --screenshot="$PWD\docs\architecture.png" "file:///$($PWD -replace '\\','/')/docs/architecture.svg"
```

After re-rendering, open the PNG and check every label is readable.
