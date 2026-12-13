import { useState } from 'react';
import { checkGateAnswer, createGateQuestion, GATE_LENGTH } from './gateQuestion';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { uiSounds } from '../launcher/uiSounds';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

/** A simple grown-up check: type the spelled-out numbers on a keypad. */
export function ParentGate({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [question, setQuestion] = useState(() => createGateQuestion());
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);

  const press = (key: (typeof KEYS)[number]) => {
    uiSounds.tap();
    setWrong(false);
    if (key === 'clear') setInput('');
    else if (key === 'back') setInput((v) => v.slice(0, -1));
    else setInput((v) => (v.length >= GATE_LENGTH ? v : v + key));
  };

  const submit = () => {
    if (checkGateAnswer(question, input)) {
      uiSounds.success();
      onPass();
    } else {
      uiSounds.nope();
      setWrong(true);
      setInput('');
      setQuestion(createGateQuestion());
    }
  };

  return (
    <div className="gate">
      <div className="gate__card">
        <div className="gate__badge" aria-hidden="true">
          <Icon name="lock" size={34} />
        </div>
        <h1 className="gate__title">Grown-ups only</h1>
        <p className="gate__hint">Type these numbers:</p>
        <p className="gate__question" aria-live="polite">
          {question.text}
        </p>
        <output className={`gate__display${wrong ? ' is-wrong' : ''}`} aria-label="Your answer">
          {input || <span className="gate__placeholder">?</span>}
        </output>
        {wrong && (
          <p className="gate__wrong" role="alert">
            Not quite — here's a new one.
          </p>
        )}
        <div className="keypad" role="group" aria-label="Number keypad">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className={`keypad__key${k === 'clear' || k === 'back' ? ' keypad__key--fn' : ''}`}
              onClick={() => press(k)}
              aria-label={k === 'back' ? 'Delete' : k === 'clear' ? 'Clear' : k}
            >
              {k === 'back' ? <Icon name="back" /> : k === 'clear' ? 'C' : k}
            </button>
          ))}
        </div>
        <div className="gate__actions">
          <Button variant="ghost" onClick={onCancel}>
            Back to games
          </Button>
          <Button variant="primary" icon="check" onClick={submit} disabled={!input} sound={false}>
            Enter
          </Button>
        </div>
      </div>
    </div>
  );
}
