import { SPRITE_MANIFEST, type ClipDef, type SpriteSheetDef } from './data/spriteManifest';

export class SpriteAnimator {
  private sheet: SpriteSheetDef;
  private clip: ClipDef;
  private clipName: string;
  private frameIndex: number;
  private timer = 0;
  private finished = false;
  private nextClip: { sheetId: string; clipName: string } | null = null;

  constructor(sheetId: string, clipName: string) {
    this.sheet = SPRITE_MANIFEST[sheetId];
    this.clip = this.sheet.clips[clipName];
    this.clipName = clipName;
    this.frameIndex = this.clip.start;
  }

  play(sheetId: string, clipName: string, then?: { sheetId: string; clipName: string }) {
    if (this.sheet.id === sheetId && this.clipName === clipName && !this.finished) return;
    this.sheet = SPRITE_MANIFEST[sheetId];
    this.clip = this.sheet.clips[clipName];
    this.clipName = clipName;
    this.frameIndex = this.clip.start;
    this.timer = 0;
    this.finished = false;
    this.nextClip = then ?? null;
  }

  update(dt: number) {
    if (this.finished) return;
    this.timer += dt;
    const frameDur = 1 / this.clip.fps;

    while (this.timer >= frameDur) {
      this.timer -= frameDur;
      if (this.frameIndex < this.clip.end) {
        this.frameIndex++;
      } else if (this.clip.loop) {
        this.frameIndex = this.clip.start;
      } else if (this.nextClip) {
        const next = this.nextClip;
        this.nextClip = null;
        this.play(next.sheetId, next.clipName);
        break;
      } else {
        this.finished = true;
        break;
      }
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    images: Record<string, HTMLImageElement>,
    x: number,
    groundY: number,
    scale = 0.55
  ) {
    const img = images[this.sheet.id];
    if (!img) return;
    const { frameWidth: fw, frameHeight: fh, pivot } = this.sheet;
    const sx = this.frameIndex * fw;
    const dw = fw * scale;
    const dh = fh * scale;
    const dx = x - dw / 2;
    const dy = pivot === 'center' ? groundY - dh / 2 : groundY - dh;
    ctx.drawImage(img, sx, 0, fw, fh, dx, dy, dw, dh);
  }
}