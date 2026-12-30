# Playtest site

A static site with no build step. Every link is relative, so it works at a domain root or in a subfolder such as GitHub Pages.

| Page | File | Game files |
| --- | --- | --- |
| Front page | `index.html` | |
| Grave Nuisance | `grave-nuisance/index.html` | `grave-nuisance/play/` |
| Monster Maker | `monster-maker/index.html` | `monster-maker/play/` |
| Zombie Match | `zombie-match/index.html` | `zombie-match/campaign/`, `yard/`, `drive/` |

**Update a game:** replace the files in its folder. The games are copies of the prototypes. Monster Maker also has the feedback form added.

**Feedback:** `feedback.js` is the shared Send feedback form. It posts to the playtest Google Sheet. Monster Maker uses it, and the build number shown on the form is set when the game is packed.

**Add a Zombie Match version:** put it in a new folder in `zombie-match/`, then copy one `<article class="game">` in `zombie-match/index.html`.

**Publish with GitHub Pages:** Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

The four site pages ask search engines not to list them (`noindex`). Anyone with the link can still open them.
