/**
 * Keeps slow-moving scenery (walls, floor, sky, furniture) as a picture that is redrawn a few times
 * a second instead of on every frame. Clouds, fish and pendulums still move; the phone does a
 * fraction of the work, so it stays smooth and cool.
 */
export class Backdrop {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private key = '';
  private drawnAt = -Infinity;

  constructor(private readonly perSecond = 12) {}

  /** Copies the picture onto `c`, redrawing it first if it is old or `key` has changed. */
  paint(c: CanvasRenderingContext2D, W: number, H: number, dpr: number, t: number, key: string, draw: (c: CanvasRenderingContext2D) => void) {
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
    }
    const { canvas, ctx } = this;
    if (!ctx) return draw(c);
    const w = Math.round(W * dpr);
    const h = Math.round(H * dpr);
    const resized = canvas.width !== w || canvas.height !== h;
    if (resized) {
      canvas.width = w;
      canvas.height = h;
    }
    if (resized || key !== this.key || t < this.drawnAt || t - this.drawnAt >= 1 / this.perSecond) {
      this.key = key;
      this.drawnAt = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      draw(ctx);
    }
    c.drawImage(canvas, 0, 0, W, H);
  }

  /** Lets the memory go at once (iPhones are slow to free canvases). */
  dispose() {
    if (this.canvas) this.canvas.width = this.canvas.height = 0;
    this.canvas = this.ctx = null;
  }
}
