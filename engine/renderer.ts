import { projectEdge } from '#geometry';
import type { Mesh4, Vec4 } from '#geometry';

export class WireRenderer {
  ctx: CanvasRenderingContext2D;
  width = 0;
  height = 0;
  scale = 1;
  yaw = 0.52;
  pitch = 0.43;
  eyeW = 12;
  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D unavailable');
    this.ctx = context;
  }
  resize(): void {
    const canvas = this.ctx.canvas;
    const {width, height} = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.width = width;
    this.height = height;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  screen([x,y,z]: Vec4): [number,number] {
    const across = x*Math.cos(this.yaw) - z*Math.sin(this.yaw);
    const depth = x*Math.sin(this.yaw) + z*Math.cos(this.yaw);
    return [this.width/2 + across*this.scale, this.height/2 + (depth*Math.sin(this.pitch) - y*Math.cos(this.pitch))*this.scale];
  }
  line(a: Vec4, b: Vec4, color: string, weight = 1): void {
    const pts = projectEdge(a, b, this.eyeW);
    if (!pts.length) return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(...this.screen(pts[0]));
    ctx.lineTo(...this.screen(pts[1]));
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  mesh(mesh: Mesh4, transform: (v: Vec4) => Vec4, color: string, weight = 1): void {
    const verts = mesh.vertices.map(transform);
    for (const [a,b] of mesh.edges) this.line(verts[a], verts[b], color, weight);
  }
}
