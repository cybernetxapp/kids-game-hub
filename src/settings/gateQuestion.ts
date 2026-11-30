const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

export interface GateQuestion {
  /** e.g. "What is seven times eight?" — written in words so pre-readers can't guess it. */
  text: string;
  answer: number;
}

/** A multiplication question with factors 6–12, spelled out in words. */
export function createGateQuestion(random: () => number = Math.random): GateQuestion {
  const pick = () => 6 + Math.floor(random() * 7);
  const a = pick();
  const b = pick();
  return { text: `What is ${WORDS[a]} times ${WORDS[b]}?`, answer: a * b };
}

export function checkGateAnswer(question: GateQuestion, input: string): boolean {
  return input.trim() !== '' && Number(input) === question.answer;
}
