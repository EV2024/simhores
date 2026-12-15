export type FixedUpdateFn = (fixedDt: number) => void;
export type RenderUpdateFn = (renderDt: number) => void;

/**
 * Fixed-timestep physics accumulator + variable deltaTime render loop.
 * Uses GPU-sync fence pacing (afterDraw) on software WebGL so headless Chromium
 * stays responsive and never starves DOM/events.
 */
export class GameLoop {
  private readonly fixedDt = 1 / 60;
  private accumulator = 0;
  private lastTimestamp = 0;
  private running = false;
  private frameId = 0;
  private readonly onFixedUpdate: FixedUpdateFn;
  private readonly onRender: RenderUpdateFn;
  private readonly isSoftwareGl: boolean;
  private readonly getGlContext: () => WebGL2RenderingContext | WebGLRenderingContext;

  constructor(
    onFixedUpdate: FixedUpdateFn,
    onRender: RenderUpdateFn,
    isSoftwareGl: boolean,
    getGlContext: () => WebGL2RenderingContext | WebGLRenderingContext
  ) {
    this.onFixedUpdate = onFixedUpdate;
    this.onRender = onRender;
    this.isSoftwareGl = isSoftwareGl;
    this.getGlContext = getGlContext;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.accumulator = 0;
    this.frameId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private tick = (now?: number): void => {
    if (!this.running) return;

    const current = now ?? performance.now();
    const rawDt = (current - this.lastTimestamp) / 1000;
    this.lastTimestamp = current;

    // Clamp deltaTime so tab switches never cause giant leaps, while keeping software WebGL real-time
    const dt = Math.max(0.001, Math.min(0.14, rawDt));
    this.accumulator += dt;

    let substeps = 0;
    while (this.accumulator >= this.fixedDt && substeps < 8) {
      this.onFixedUpdate(this.fixedDt);
      this.accumulator -= this.fixedDt;
      substeps++;
    }

    this.onRender(dt);

    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (this.running) {
          this.frameId = requestAnimationFrame(this.tick);
        }
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.getGlContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!this.running) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }
}
