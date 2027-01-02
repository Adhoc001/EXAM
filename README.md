# Rori

Personal practice app for three AWS exams: CloudOps Engineer – Associate (SOA-C03), AI Practitioner (AIF-C01), and Cloud Practitioner (CLF-C02). It has multiple-choice drills, timed mock exams, and progress by exam domain. Switch exams with the tabs at the top of the dashboard. Each exam has its own question file and its own practice history.

## Run locally

No build step or dependencies. Serve the folder with any static server:

```sh
python3 -m http.server 5173
```

Then open http://localhost:5173. Opening `index.html` directly from the file system won't work, because browsers block ES modules and `fetch` on `file://`.

## Modes

- **Drill**: 20 questions. You see the answer and explanation after each one.
- **Domain drill**: click a domain block on the dashboard to practise only that domain.
- **Reset stats**: on the dashboard, resets the mock exam stats at the top (mock accuracy, mock exams taken, highest score, days skipped) for the current exam only, starting from that day. Domain accuracy, the trend chart and recent sessions keep your full history. "Clear list" (under Recent sessions) only empties that list for the current exam; everything else keeps your full history.
- **Mock exam**: built to feel like exam day. It has a title bar with a countdown, "Question X of N", **Flag for Review**, Previous / Next, and a **Review Screen** (Review All / Incomplete / Flagged, End Review). You get no feedback until you end the exam. Then you see an estimated scaled score (100–1000, pass 720), "Meets Competencies" / "Needs Improvement" per section, and a full answer review. The timer uses the real exam length (130 minutes for SOA-C03, 90 for AIF-C01 and CLF-C02) and is scaled down if the bank has fewer questions than the real exam.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

Every push to `main` updates the site. Anyone with the link can open it and read the question files.

## Adding questions

Each exam has its own file:

- SOA-C03: `src/data/questions-soa-c03.json`
- AIF-C01: `src/data/questions-aif-c01.json`
- CLF-C02: `src/data/questions-clf-c02.json`

Add objects to the list in the right file. Separate them with a comma, and don't leave a comma after the last one.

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
| `examCode`    | string                       | `SOA-C03`, `AIF-C01`, or `CLF-C02`, matching the file        |
| `domainId`    | string                       | SOA-C03: `monitoring`, `reliability`, `deployment`, `security`, `networking`. AIF-C01: `ai-ml`, `genai`, `fm-apps`, `responsible-ai`, `security-gov`. CLF-C02: `cloud-concepts`, `security`, `technology`, `billing` |
| `question`    | string                       |                                                              |
| `choices`     | array of `{ id, text }`      | e.g. `a`–`d`. Shown in random order.                         |
| `answer`      | array of strings             | Choice ids. Two or more makes it a "choose N" question.      |
| `explanation` | string                       | Shown after answering                                        |

Questions with a wrong `domainId` or an `answer` that doesn't match a choice are skipped, with a warning in the browser console. If the whole file has a JSON mistake (like a missing comma), the dashboard shows the error.

## Project layout

- `src/data/questions-soa-c03.json` — SOA-C03 question bank
- `src/data/questions-aif-c01.json` — AIF-C01 question bank
- `src/data/questions-clf-c02.json` — CLF-C02 question bank
- `src/data/exams.js` — exam details, domain weightings, and which file each exam uses
- `src/lib/questions.js` — loads and checks questions
- `src/lib/store.js` — practice history (kept in this browser)
- `src/app.js` — dashboard
- `src/practice.js` — drill screens and results
- `src/exam-mode.js` — mock exam (exam-day style screen)

Verify the exam details and domain weightings against the official AWS exam guides. The AIF-C01 and CLF-C02 starter questions were written for this app; check them against the AWS documentation.
