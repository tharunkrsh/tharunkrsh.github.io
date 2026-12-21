# tharunkrsh.github.io

Personal site of Tharun Krishnakumar. Plain HTML and one CSS file: no framework, no build step,
no JavaScript, no trackers.

| File | What it is |
|---|---|
| `index.html` | The whole site: intro, triage demo, timeline, pastimes (piano, gym or git, travelling) |
| `site.css` | All styles |
| `js/` | `globe.js` (trip globe), `postcards.js` (trip photos on the globe), `scratch-map.js` (world map), `gym-git.js` (quiz), `motion.js` (scroll reveals), `clip-demo.js` (clip-style phone) |
| `img/`, `media/` | Photos, triage report picture, triage demo video (voiced, 2:48) + poster + `triage-demo.vtt` captions (off by default, CC button), piano video + poster |
| `fonts/`, `vendor/` | Self-hosted fonts (OFL) and d3-geo / topojson / Natural Earth map data (ISC / public domain) |
| `404.html` | Page GitHub Pages shows for unknown addresses |
| `mockups/` | Local working copy and build scripts (git-ignored, never published) |

## Preview locally

Double-click `index.html`, or open it in any browser. Nothing needs installing.

## Add your CV

1. Export your CV as a PDF and name it exactly `cv.pdf`.
2. Put it in this folder, next to `index.html`.
3. Commit it: `git add cv.pdf` then `git commit -m "Add CV"`.

The CV section is commented out in `index.html`; uncomment it once `cv.pdf` is in place. Remove any phone number or home address from the PDF first: the file is public.

## Publish on GitHub Pages

1. On GitHub, create a new **public** repository named exactly `tharunkrsh.github.io`
   (no README, licence or .gitignore, so the first push is clean).
2. In this folder, connect it and push:

   ```bash
   git remote add origin https://github.com/tharunkrsh/tharunkrsh.github.io.git
   git branch -M main
   git push -u origin main
   ```

3. On the repository page go to **Settings → Pages**. Under **Build and deployment**, set
   **Source** to "Deploy from a branch", branch `main`, folder `/ (root)`, then **Save**.
4. After a minute or two the site is live at https://tharunkrsh.github.io/.

To update later: edit the files, commit, `git push`. Pages redeploys on its own.

## Notes

- ZScreen is commented out in `index.html` because its repository is empty. Uncomment that
  entry once the repo has a README.
- `preview.png` is a local layout screenshot. It is in `.gitignore`, so it never gets published.
