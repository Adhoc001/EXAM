# Drillbook

Personal practice app for AWS certification exams: multiple-choice drills, timed mock exams, and progress by exam domain.

## Run locally

No build step or dependencies. Serve the folder with any static server, for example:

```sh
python3 -m http.server 5173
```

Then open http://localhost:5173. Opening `index.html` directly from the file system won't work, because browsers block ES modules on `file://`.

## Project layout

- `src/data/exams.js` — exams and domain weightings
- `src/data/questions.sample.js` — sample question bank and the question format
- `src/lib/questions.js` — loads questions (swap in Firestore here)
- `src/lib/store.js` — progress saved in the browser (localStorage)
- `src/app.js` — dashboard
- `src/practice.js` — practice and results screens

Sample questions are for trying the app. Verify domain weightings against the official AWS exam guides.
