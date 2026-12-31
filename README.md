# Drillbook

Personal practice app for the AWS Certified CloudOps Engineer – Associate (SOA-C03) exam: multiple-choice drills, timed mock exams, and progress by exam domain. Questions are stored in `src/data/questions.json`.

## Run locally

No build step or dependencies. Serve the folder with any static server:

```sh
python3 -m http.server 5173
```

Then open http://localhost:5173. Opening `index.html` directly from the file system won't work, because browsers block ES modules and `fetch` on `file://`.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

Every push to `main` updates the site. Anyone with the link can open it and read `questions.json`.

## Adding questions

Add objects to the list in `src/data/questions.json`. Separate them with a comma, and don't leave a comma after the last one.

```json
{
  "id": "soa-monitoring-002",
  "examCode": "SOA-C03",
  "domainId": "monitoring",
  "question": "…",
  "choices": [
    { "id": "a", "text": "…" },
    { "id": "b", "text": "…" },
    { "id": "c", "text": "…" },
    { "id": "d", "text": "…" }
  ],
  "answer": ["b"],
  "explanation": "…"
}
```

| Field         | Type                         | Notes                                                        |
| ------------- | ---------------------------- | ------------------------------------------------------------ |
| `id`          | string                       | Unique, e.g. `soa-monitoring-002`                            |
| `examCode`    | string                       | `SOA-C03`                                                    |
| `domainId`    | string                       | `monitoring`, `reliability`, `deployment`, `security`, `networking` |
| `question`    | string                       |                                                              |
| `choices`     | array of `{ id, text }`      | e.g. `a`–`d`. Shown in random order.                         |
| `answer`      | array of strings             | Choice ids. Two or more makes it a "choose N" question.      |
| `explanation` | string                       | Shown after answering                                        |

Questions with a wrong `domainId` or an `answer` that doesn't match a choice are skipped, with a warning in the browser console. If the whole file has a JSON mistake (like a missing comma), the dashboard shows the error.

## Project layout

- `src/data/questions.json` — the question bank
- `src/data/exams.js` — exam details and domain weightings
- `src/lib/questions.js` — loads and checks questions
- `src/lib/store.js` — practice history (kept in this browser)
- `src/app.js` — dashboard
- `src/practice.js` — practice and results screens

Verify the domain weightings against the official AWS exam guide.
