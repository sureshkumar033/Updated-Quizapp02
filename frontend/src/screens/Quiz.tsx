import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Brain, Check, X, Sparkles, Flame, Target, RotateCcw, LogOut, Trophy, ClipboardList, ArrowLeft, BookOpen } from "lucide-react";
import { QUESTIONS, type Question } from "@/lib/questions";
import { speakGirl, stopSpeech, estimateSpeechMs } from "@/lib/speech";

const CATEGORIES = ["Mixed", "History", "Science", "Geography", "Sports", "Arts & Literature", "Technology", "Culture"];
const MIN_NEXT_MS = 2500;

type ReviewItem = {
  question: string;
  category: string;
  difficulty: string;
  options: string[];
  correctIndex: number;
  chosenIndex: number;
  explanation: string;
};

function shuffleOptions(q: Question): Question {
  const correctAnswer = q.options[q.correctIndex];
  const shuffled = [...q.options];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { ...q, options: shuffled, correctIndex: shuffled.indexOf(correctAnswer) };
}

function pickQuestion(
  category: string,
  difficulty: "easy" | "medium" | "hard",
  asked: string[],
): { q: Question; exhausted: boolean } {
  let pool = QUESTIONS.filter(
    (q) => (category === "Mixed" || q.category === category) && q.difficulty === difficulty,
  );
  if (pool.length === 0) pool = QUESTIONS.filter((q) => category === "Mixed" || q.category === category);
  if (pool.length === 0) pool = QUESTIONS;

  const fresh = pool.filter((q) => !asked.includes(q.question));
  let exhausted = false;
  let finalPool = fresh;
  if (fresh.length === 0) {
    exhausted = true;
    finalPool = pool;
  }
  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  return { q: shuffleOptions(picked), exhausted };
}

export default function Quiz({ onExit }: { onExit: () => void }) {
  const [user, setUser] = useState<string>("");
  const [category, setCategory] = useState("Mixed");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [question, setQuestion] = useState<Question | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [progress, setProgress] = useState(0);
  const [reviewLog, setReviewLog] = useState<ReviewItem[]>([]);
  const [showReview, setShowReview] = useState(false);
  const askedRef = useRef<string[]>([]);
  const autoNextRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const u = localStorage.getItem("brainwave:user");
    if (!u) { onExit(); return; }
    setUser(u);
    setScore(Number(localStorage.getItem(`bw:${u}:score`) ?? 0));
    setTotal(Number(localStorage.getItem(`bw:${u}:total`) ?? 0));
    setBestStreak(Number(localStorage.getItem(`bw:${u}:best`) ?? 0));

    const speak = () => {
      speakGirl(`Welcome to the quiz app, ${u}! Let's build your general knowledge. Good luck!`);
    };
    const t = window.setTimeout(speak, 400);

    // Browsers may block speech until a user gesture — retry on first interaction
    let spokenOnGesture = false;
    const onGesture = () => {
      if (spokenOnGesture) return;
      spokenOnGesture = true;
      if (!window.speechSynthesis?.speaking) speak();
      window.removeEventListener("pointerdown", onGesture);
    };
    window.addEventListener("pointerdown", onGesture);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", onGesture);
      stopSpeech();
    };
  }, [onExit]);

  const loadQuestion = useCallback(() => {
    setSelected(null);
    setProgress(0);
    const { q, exhausted } = pickQuestion(category, difficulty, askedRef.current);
    askedRef.current = exhausted ? [q.question] : [...askedRef.current, q.question];
    setQuestion(q);
  }, [category, difficulty]);

  useEffect(() => {
    if (user && !question) loadQuestion();
  }, [user, question, loadQuestion]);

  useEffect(() => { askedRef.current = []; }, [category, difficulty]);

  useEffect(() => () => {
    if (autoNextRef.current) clearTimeout(autoNextRef.current);
    if (progressRef.current) clearInterval(progressRef.current);
  }, []);

  const choose = (i: number) => {
    if (selected !== null || !question) return;
    setSelected(i);
    const correct = i === question.correctIndex;

    // Girl AI voice: verdict + correct answer + explanation.
    // The next question loads exactly when the voice finishes speaking.
    const line = `${correct ? "Correct!" : "Incorrect."} The right answer is ${question.options[question.correctIndex]}. ${question.explanation}`;
    const expected = Math.max(MIN_NEXT_MS, estimateSpeechMs(line));

    const advance = () => {
      if (autoNextRef.current) { clearTimeout(autoNextRef.current); autoNextRef.current = null; }
      if (progressRef.current) { clearInterval(progressRef.current); progressRef.current = null; }
      setProgress(100);
      loadQuestion();
    };

    speakGirl(line, true, advance);
    autoNextRef.current = setTimeout(advance, expected + 4000); // safety net

    setReviewLog((prev) => [
      ...prev,
      {
        question: question.question,
        category: question.category,
        difficulty: question.difficulty,
        options: question.options,
        correctIndex: question.correctIndex,
        chosenIndex: i,
        explanation: question.explanation,
      },
    ]);
    const newTotal = total + 1;
    setTotal(newTotal);
    localStorage.setItem(`bw:${user}:total`, String(newTotal));
    if (correct) {
      const nScore = score + 1;
      setScore(nScore);
      localStorage.setItem(`bw:${user}:score`, String(nScore));
      const nStreak = streak + 1;
      setStreak(nStreak);
      if (nStreak > bestStreak) {
        setBestStreak(nStreak);
        localStorage.setItem(`bw:${user}:best`, String(nStreak));
      }
    } else {
      setStreak(0);
    }

    const start = Date.now();
    progressRef.current = setInterval(() => {
      setProgress(Math.min(100, ((Date.now() - start) / expected) * 100));
    }, 30);
  };

  const reset = () => {
    if (!confirm("Reset your stats?")) return;
    setScore(0); setTotal(0); setStreak(0); setBestStreak(0);
    setReviewLog([]); setShowReview(false);
    localStorage.removeItem(`bw:${user}:score`);
    localStorage.removeItem(`bw:${user}:total`);
    localStorage.removeItem(`bw:${user}:best`);
  };

  const logout = () => {
    stopSpeech();
    localStorage.removeItem("brainwave:user");
    onExit();
  };

  const stopTimers = () => {
    if (autoNextRef.current) { clearTimeout(autoNextRef.current); autoNextRef.current = null; }
    if (progressRef.current) { clearInterval(progressRef.current); progressRef.current = null; }
    stopSpeech();
  };

  const openReview = () => { stopTimers(); setProgress(0); setShowReview(true); };
  const closeReview = () => { setShowReview(false); loadQuestion(); };
  const clearReview = () => { setReviewLog([]); setShowReview(false); loadQuestion(); };

  const reviewCorrect = reviewLog.filter((r) => r.chosenIndex === r.correctIndex).length;
  const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;
  const poolSize = useMemo(
    () => QUESTIONS.filter((q) => category === "Mixed" || q.category === category).length,
    [category],
  );
  const rank =
    bestStreak >= 25 ? "Polymath" :
    bestStreak >= 15 ? "Scholar" :
    bestStreak >= 8 ? "Curious" :
    bestStreak >= 3 ? "Apprentice" : "Novice";

  return (
    <main className="relative min-h-screen bg-hero">
      <div className="pointer-events-none absolute -left-40 top-40 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-20 h-96 w-96 rounded-full bg-accent/15 blur-3xl" />

      <div className="relative mx-auto max-w-3xl px-5 py-8">
        <header className="flex items-center justify-between">
          <button onClick={onExit} className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary shadow-glow">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-semibold">Brainwave</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground sm:inline-flex">
              <Trophy className="h-3 w-3 text-accent" />
              <span className="text-foreground font-medium">{user}</span>
              <span className="text-muted-foreground/60">·</span>
              <span className="text-accent">{rank}</span>
            </span>
            <button
              onClick={showReview ? closeReview : openReview}
              disabled={!showReview && reviewLog.length === 0}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition disabled:opacity-40 ${
                showReview
                  ? "border-primary bg-primary/15 text-primary-glow"
                  : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              {showReview ? "Back to quiz" : `Review${reviewLog.length ? ` (${reviewLog.length})` : ""}`}
            </button>
            <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </header>

        <section className="mt-8 grid grid-cols-3 gap-3">
          <StatCard icon={<Target className="h-4 w-4" />} label="Accuracy" value={`${accuracy}%`} />
          <StatCard icon={<Flame className="h-4 w-4" />} label="Streak" value={String(streak)} hint={`best ${bestStreak}`} />
          <StatCard icon={<Sparkles className="h-4 w-4" />} label="Answered" value={`${score}/${total}`} />
        </section>

        {!showReview && (
          <section className="mt-6 flex flex-wrap gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Category <span className="text-muted-foreground/60">· {poolSize} questions</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus:border-ring focus:outline-none"
              >
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Difficulty</label>
              <div className="mt-1 flex gap-1.5">
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm capitalize transition ${
                      difficulty === d
                        ? "border-primary bg-primary/15 text-primary-glow"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {showReview ? (
          <ReviewScreen items={reviewLog} correctCount={reviewCorrect} onBack={closeReview} onClear={clearReview} />
        ) : (
          <section className="relative mt-6">
            <div className="absolute inset-0 -z-10 rounded-3xl bg-gradient-primary opacity-20 blur-2xl" />
            <div key={question?.question} className="min-h-[420px] rounded-3xl border border-border bg-gradient-card p-7 shadow-card backdrop-blur-xl animate-fade-in">
              {question && (
                <>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <span className="rounded-md bg-primary/20 px-2 py-0.5 text-primary-glow">{question.category}</span>
                      <span className="capitalize">{question.difficulty}</span>
                    </span>
                    <span>Question {total + (selected === null ? 1 : 0)}</span>
                  </div>

                  <div className="mt-3 h-1 overflow-hidden rounded-full bg-background/40">
                    <div
                      className="h-full rounded-full bg-gradient-primary transition-[width] duration-75 ease-linear"
                      style={{ width: `${selected === null ? 0 : progress}%` }}
                    />
                  </div>

                  <h2 className="mt-5 font-display text-2xl font-semibold leading-snug sm:text-[26px]">
                    {question.question}
                  </h2>

                  <div className="mt-6 space-y-2.5">
                    {question.options.map((opt, i) => {
                      const isCorrect = i === question.correctIndex;
                      const isPicked = selected === i;
                      const showState = selected !== null;
                      let cls = "border-border bg-background/30 hover:border-primary/60 hover:bg-primary/10 hover:translate-x-0.5";
                      if (showState && isCorrect) cls = "border-success/70 bg-success/15 text-success animate-pop-correct";
                      else if (showState && isPicked && !isCorrect) cls = "border-destructive/70 bg-destructive/15 text-destructive animate-shake-wrong";
                      else if (showState) cls = "border-border bg-background/20 opacity-60";
                      return (
                        <button
                          key={i}
                          onClick={() => choose(i)}
                          disabled={selected !== null}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all duration-200 ${cls}`}
                        >
                          <span className="flex items-center gap-3">
                            <span className={`grid h-6 w-6 place-items-center rounded-md border text-xs ${
                              showState && isCorrect ? "border-success/60 bg-success/20 text-success" :
                              showState && isPicked && !isCorrect ? "border-destructive/60 bg-destructive/20 text-destructive" :
                              "border-border bg-background/40 text-muted-foreground"
                            }`}>
                              {String.fromCharCode(65 + i)}
                            </span>
                            {opt}
                          </span>
                          {showState && isCorrect && <Check className="h-4 w-4" />}
                          {showState && isPicked && !isCorrect && <X className="h-4 w-4" />}
                        </button>
                      );
                    })}
                  </div>

                  {selected !== null && (
                    <div className="mt-6 rounded-xl border border-border bg-background/40 p-4 text-sm animate-slide-up-in">
                      <div className="text-xs font-semibold uppercase tracking-wider text-accent">
                        {selected === question.correctIndex ? "✓ Correct" : "✗ Not quite"}
                      </div>
                      <p className="mt-1.5 text-muted-foreground">{question.explanation}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        <p className="mt-4 text-center text-xs text-muted-foreground">
          {QUESTIONS.length} curated questions across {CATEGORIES.length - 1} categories.
        </p>
      </div>
    </main>
  );
}

function ReviewScreen({
  items,
  correctCount,
  onBack,
  onClear,
}: {
  items: ReviewItem[];
  correctCount: number;
  onBack: () => void;
  onClear: () => void;
}) {
  const accuracy = items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0;

  return (
    <section className="relative mt-6 animate-fade-in">
      <div className="absolute inset-0 -z-10 rounded-3xl bg-gradient-primary opacity-20 blur-2xl" />
      <div className="rounded-3xl border border-border bg-gradient-card p-7 shadow-card backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-accent">
              <BookOpen className="h-3.5 w-3.5" /> Answer review
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold">
              {correctCount}/{items.length} correct · {accuracy}% this session
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every question you answered, with your choice and the reason behind the right answer.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-[1.03]">
              <ArrowLeft className="h-3.5 w-3.5" /> Keep playing
            </button>
            <button onClick={onClear} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            No answers yet — play a few questions and they'll show up here.
          </p>
        ) : (
          <ol className="mt-7 space-y-4">
            {[...items].reverse().map((r, idx) => {
              const wasCorrect = r.chosenIndex === r.correctIndex;
              const num = items.length - idx;
              return (
                <li
                  key={`${r.question}-${num}`}
                  className={`rounded-2xl border p-5 transition ${
                    wasCorrect ? "border-success/40 bg-success/5" : "border-destructive/40 bg-destructive/5"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <span className="rounded-md bg-primary/20 px-2 py-0.5 text-primary-glow">{r.category}</span>
                      <span className="capitalize">{r.difficulty}</span>
                    </span>
                    <span className={`inline-flex items-center gap-1 font-semibold ${wasCorrect ? "text-success" : "text-destructive"}`}>
                      {wasCorrect ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                      Q{num}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-semibold leading-snug">{r.question}</h3>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-success/50 bg-success/10 px-4 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-success">Correct answer</div>
                      <div className="mt-1 text-sm font-medium text-success">
                        {String.fromCharCode(65 + r.correctIndex)} · {r.options[r.correctIndex]}
                      </div>
                    </div>
                    <div className={`rounded-xl border px-4 py-3 ${wasCorrect ? "border-success/40 bg-success/5" : "border-destructive/50 bg-destructive/10"}`}>
                      <div className={`text-[10px] font-semibold uppercase tracking-wider ${wasCorrect ? "text-success" : "text-destructive"}`}>
                        Your choice
                      </div>
                      <div className={`mt-1 text-sm font-medium ${wasCorrect ? "text-success" : "text-destructive"}`}>
                        {String.fromCharCode(65 + r.chosenIndex)} · {r.options[r.chosenIndex]}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 rounded-xl bg-background/40 p-3 text-sm text-muted-foreground">
                    <span className="font-semibold text-accent">Why · </span>
                    {r.explanation}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card/50 p-4 backdrop-blur transition hover:border-primary/40">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="text-accent">{icon}</span>{label}
      </div>
      <div className="mt-1 font-display text-2xl font-semibold">{value}</div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}
