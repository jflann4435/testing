# Playtest site

A static site with no build step. Every link is relative, so it works at a domain root or in a subfolder such as GitHub Pages.

| Page | File | Game files |
| --- | --- | --- |
| Front page | `index.html` | |
| Grave Nuisance | `grave-nuisance/index.html` | `grave-nuisance/play/` |
| Monster Maker | `monster-maker/index.html` | `monster-maker/play/` |
| Zombie Match | `zombie-match/index.html` | `zombie-match/campaign/`, `yard/`, `drive/` |
| Dark Banner | `dark-banner/index.html` | `dark-banner/play/` |

**Update a game:** replace the files in its folder. The games are copies of the prototypes with the feedback form added, so a fresh copy needs the form added again (see below). Raise its build number at the same time.

**Feedback:** `feedback.js` is the shared Send feedback form. It posts to the playtest Google Sheet. Every game loads it, sets `window.PLAYTEST = { game, build, notes }`, and opens it with `Playtest.open()`. `notes` is a function that returns a text summary of the player's game. The sheet accepts only these names for `game`: `Monster Maker`, `Zombie Match`, `Grave Nuisance`, `Dark Banner`.

| Game | Where `PLAYTEST` is set | Where the button is |
| --- | --- | --- |
| Grave Nuisance | end of `play/index.html` | lair, Help, Testing and end screens |
| Monster Maker | end of `play/index.html` | foot of the page |
| Zombie Match | `campaign/playtest.js`, `drive/boot.js`, end of `yard/index.html` | first, Pause and end screens |
| Dark Banner | `play/app.js` | Chronicle and the last page |

`DB/` is an earlier copy of Dark Banner. Nothing links to it.

**Add a Zombie Match version:** put it in a new folder in `zombie-match/`, then copy one `<article class="game">` in `zombie-match/index.html`.

**Publish with GitHub Pages:** Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

The five site pages ask search engines not to list them (`noindex`). Anyone with the link can still open them.
