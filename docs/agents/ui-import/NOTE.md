# UI-IMPORT (task, branch claude/ui-import-mp)
Mana Pool link import removed (a pasted Mana Pool link now gets the Export guidance). After an import in the Commander format with no commander
marked, `cmdrPrompt` (app.js, next to `finishImport`) opens a pop-up: refused list -> buttons for the legendary creatures / "can be your commander"
cards (single copy, found in the text); a guessed commander -> names it and offers the others. A pick tags the line `*CMDR*` and reloads.
Test: tests/ui/import-deck.ui.js. Screenshots: popup-no-commander.png, popup-guessed.png.
