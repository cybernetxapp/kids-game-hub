import { Sound } from './Sound';

/** Just enough of an audio engine to see when it is asked to run. */
class FakeContext {
  static last: FakeContext;
  state = 'suspended';
  currentTime = 0;
  sampleRate = 8;
  destination = {};
  resume = vi.fn(async () => void (this.state = 'running'));
  suspend = vi.fn(async () => void (this.state = 'suspended'));
  close = vi.fn(async () => {});
  constructor() {
    FakeContext.last = this;
  }
  private node = () => {
    const n: Record<string, unknown> = { gain: { value: 0, setTargetAtTime() {} }, threshold: {}, ratio: {}, start() {} };
    n.connect = (d: unknown) => d ?? n;
    return n;
  };
  createDynamicsCompressor = this.node;
  createGain = this.node;
  createBufferSource = this.node;
  createBuffer = () => ({ getChannelData: () => new Float32Array(8) });
}

describe('Bug Brawl sound', () => {
  beforeEach(() => vi.stubGlobal('AudioContext', FakeContext));
  afterEach(() => vi.unstubAllGlobals());

  it('rests the audio engine when sound and music are both off', async () => {
    const s = new Sound();
    s.setEnabled(true, false);
    s.unlock();
    await Promise.resolve();
    expect(FakeContext.last.state).toBe('running');
    s.setEnabled(false, false);
    expect(FakeContext.last.state).toBe('suspended');
    s.setPaused(true);
    s.setPaused(false);
    expect(FakeContext.last.state).toBe('suspended');
    s.setEnabled(true, false);
    expect(FakeContext.last.state).toBe('running');
    s.dispose();
  });

  it('comes back after a phone call interrupted it', () => {
    const s = new Sound();
    s.setEnabled(true, false);
    s.unlock();
    FakeContext.last.state = 'interrupted';
    s.unlock();
    expect(FakeContext.last.state).toBe('running');
    s.dispose();
  });

  it('stays quiet while paused, even when tapped', () => {
    const s = new Sound();
    s.setEnabled(true, true);
    s.setPaused(true);
    s.unlock();
    expect(FakeContext.last.state).toBe('suspended');
    s.dispose();
  });
});
