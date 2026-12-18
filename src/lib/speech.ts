// Shared helpers so every voice engine (cloud or browser) says "one half" instead of "one slash two".

const NUMBER_WORDS: Record<number, string> = {
  1: "one",
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
  7: "seven",
  8: "eight",
  9: "nine",
  10: "ten",
  11: "eleven",
  12: "twelve",
};

const DENOMINATOR_WORDS: Record<number, [string, string]> = {
  2: ["half", "halves"],
  3: ["third", "thirds"],
  4: ["fourth", "fourths"],
  5: ["fifth", "fifths"],
  6: ["sixth", "sixths"],
  7: ["seventh", "sevenths"],
  8: ["eighth", "eighths"],
  9: ["ninth", "ninths"],
  10: ["tenth", "tenths"],
  12: ["twelfth", "twelfths"],
};

export function normalizeMathForSpeech(text: string): string {
  return text
    .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1/$2")
    .replace(/\b(\d{1,2})\/(\d{1,2})\b/g, (match, nStr: string, dStr: string) => {
      const n = parseInt(nStr, 10);
      const d = parseInt(dStr, 10);
      const nWord = NUMBER_WORDS[n];
      const dWords = DENOMINATOR_WORDS[d];
      if (!nWord || !dWords) return match;
      return `${nWord} ${n === 1 ? dWords[0] : dWords[1]}`;
    })
    .replace(/\s*=\s*/g, " equals ")
    .replace(/\s\+\s/g, " plus ")
    .replace(/\s*×\s*/g, " times ")
    .replace(/\s*÷\s*/g, " divided by ");
}
