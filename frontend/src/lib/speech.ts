// Simple speech helper that prefers a female (girl) voice.

const FEMALE_HINTS = [
  "samantha", "victoria", "karen", "moira", "tessa", "fiona", "serena",
  "zira", "hazel", "susan", "google uk english female",
  "google us english", "female", "woman", "aria", "jenny", "amelia",
];

let cached: SpeechSynthesisVoice | null = null;

function pickFemaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  if (cached) return cached;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const en = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
  const pool = en.length ? en : voices;
  const match =
    pool.find((v) => FEMALE_HINTS.some((h) => v.name.toLowerCase().includes(h))) ??
    pool[0] ??
    null;
  cached = match;
  return match;
}

/** Rough spoken duration in ms (~165 words per minute) — used to sync UI timing. */
export function estimateSpeechMs(text: string) {
  const words = (text.match(/\S+/g) ?? []).length;
  return Math.max(2500, Math.round((words / 165) * 60_000) + 600);
}

/**
 * Speak text in a girl/female AI voice.
 * `onEnd` fires when speech finishes (or immediately if speech is unavailable).
 */
export function speakGirl(text: string, interrupt = true, onEnd?: () => void) {
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd?.();
  };
  try {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!synth) { finish(); return; }
    if (interrupt) synth.cancel();

    const say = () => {
      const utter = new SpeechSynthesisUtterance(text);
      const voice = pickFemaleVoice();
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang ?? "en-US";
      utter.rate = 1;
      utter.pitch = 1.35; // brighter, girl-like tone
      utter.volume = 1;
      utter.onend = finish;
      utter.onerror = finish;
      synth.speak(utter);
    };

    if (!synth.getVoices().length) {
      // Voices load asynchronously on some browsers
      const once = () => {
        synth.removeEventListener("voiceschanged", once);
        say();
      };
      synth.addEventListener("voiceschanged", once);
      window.setTimeout(say, 350);
      return;
    }
    say();
  } catch {
    finish();
  }
}

export function stopSpeech() {
  try {
    window.speechSynthesis?.cancel();
  } catch { /* noop */ }
}
