import { SAMPLE_QUESTIONS } from "../data/questions.sample.js";

/**
 * The one place the app gets questions from.
 * When the Firestore bank is ready, replace the body with a query like:
 *   const snap = await getDocs(query(collection(db, "questions"), where("examCode", "==", examCode)));
 *   return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(isValid(exam));
 */
export async function getQuestions(exam) {
  return SAMPLE_QUESTIONS.filter((q) => q.examCode === exam.code && isValid(exam)(q));
}

/** Skips (and logs) questions that would break a session, e.g. typos in a manual upload. */
const isValid = (exam) => (q) => {
  const problems = [];
  if (!exam.domains.some((d) => d.id === q.domainId)) problems.push(`unknown domainId "${q.domainId}"`);
  if (!q.question) problems.push("missing question text");
  if (!Array.isArray(q.choices) || q.choices.length < 2) problems.push("needs at least 2 choices");
  const ids = new Set((q.choices ?? []).map((c) => c.id));
  if (!Array.isArray(q.answer) || !q.answer.length) problems.push("missing answer");
  else if (!q.answer.every((a) => ids.has(a))) problems.push("answer doesn't match a choice id");
  if (problems.length) console.warn(`Skipped question ${q.id ?? "(no id)"}: ${problems.join(", ")}`);
  return problems.length === 0;
};

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * mode "domain": only that domain.
 * mode "mock":   random, up to the real exam length.
 * mode "drill":  domains picked by exam weight × weakness, so weak, heavily-weighted domains come up most.
 */
export function pickQuestions(pool, { mode, domainId, count, mastery }) {
  if (mode === "domain") return shuffle(pool.filter((q) => q.domainId === domainId)).slice(0, count);
  if (mode === "mock") return shuffle(pool).slice(0, count);

  const buckets = Object.fromEntries(mastery.map((d) => [d.id, shuffle(pool.filter((q) => q.domainId === d.id))]));
  const weightOf = (d) => d.weight * (d.accuracy === null ? 0.8 : 1.2 - d.accuracy);
  const picked = [];
  while (picked.length < count) {
    const open = mastery.filter((d) => buckets[d.id].length);
    if (!open.length) break;
    let r = Math.random() * open.reduce((s, d) => s + weightOf(d), 0);
    const d = open.find((x) => (r -= weightOf(x)) <= 0) ?? open[open.length - 1];
    picked.push(buckets[d.id].pop());
  }
  return picked;
}
