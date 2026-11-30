import { checkGateAnswer, createGateQuestion } from './gateQuestion';

describe('parental gate', () => {
  it('asks a spelled-out multiplication with factors from 6 to 12', () => {
    expect(createGateQuestion(() => 0)).toEqual({ text: 'What is six times six?', answer: 36 });
    expect(createGateQuestion(() => 0.999)).toEqual({ text: 'What is twelve times twelve?', answer: 144 });
  });

  it('checks answers', () => {
    const q = { text: '', answer: 42 };
    expect(checkGateAnswer(q, '42')).toBe(true);
    expect(checkGateAnswer(q, '24')).toBe(false);
    expect(checkGateAnswer(q, '')).toBe(false);
  });
});
