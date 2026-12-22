# Vojtech Lahola — Portfolio

A lightweight, dependency-free personal portfolio website for GitHub Pages.

## Local preview

Open `index.html` directly in a browser, or serve the folder with any static web server:

```bash
python -m http.server
```

- `index.html`, `style.css`, `script.js`: main page, styles and the CS/EN language switch
- `extras.js`: dot grid at the top, tech stack filter and the console
- `cat.html`, `cat.css`, `cat.js`: cat of the day, archive and favourites
- `cats.js`: the list of cat IDs; the date picks one, so every visitor sees the same cat
