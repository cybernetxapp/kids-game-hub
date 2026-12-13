const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** How many numbers to type. */
export const GATE_LENGTH = 4;

export interface GateQuestion {
  /** e.g. "five - four - seven - six": written in words, so children who can't read yet can't copy it. */
  text: string;
  /** The same numbers as digits, e.g. "5476". */
  answer: string;
}

/** Four different numbers from 1 to 9, spelled out in words, to be typed as digits. */
export function createGateQuestion(random: () => number = Math.random): GateQuestion {
  const left = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const digits = Array.from({ length: GATE_LENGTH }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
  return { text: digits.map((d) => WORDS[d]).join(' - '), answer: digits.join('') };
}

export function checkGateAnswer(question: GateQuestion, input: string): boolean {
  return input.trim() === question.answer;
}
