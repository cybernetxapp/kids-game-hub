import { checkGateAnswer, createGateQuestion } from './gateQuestion';

describe('parental gate', () => {
  it('spells out four numbers to type', () => {
    expect(createGateQuestion(() => 0)).toEqual({ text: 'one - two - three - four', answer: '1234' });
    expect(createGateQuestion(() => 0.999)).toEqual({ text: 'nine - eight - seven - six', answer: '9876' });
  });

  it('always uses four different numbers from 1 to 9', () => {
    for (let i = 0; i < 200; i++) {
      const { answer } = createGateQuestion();
      expect(answer).toMatch(/^[1-9]{4}$/);
      expect(new Set(answer).size).toBe(4);
    }
  });

  it('checks answers', () => {
    const q = { text: 'five - four - seven - six', answer: '5476' };
    expect(checkGateAnswer(q, '5476')).toBe(true);
    expect(checkGateAnswer(q, '6745')).toBe(false);
    expect(checkGateAnswer(q, '547')).toBe(false);
    expect(checkGateAnswer(q, '')).toBe(false);
  });
});
