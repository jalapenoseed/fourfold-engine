import { boxMesh, planes, rotate } from '#geometry';
import type { Vec4 } from '#geometry';
import { WireRenderer } from '#renderer';
import { FixedClock } from '#world';
import type { Box4 } from '#world';
import { Relay, rooms } from '#relay';

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing element ' + id);
  return node as T;
}
const view = new WireRenderer(el<HTMLCanvasElement>('view'));
const relay = new Relay(), clock = new FixedClock();
const unit = boxMesh([1,1,1,1]);
const keys = ['KeyA','KeyD','KeyF','KeyR','KeyS','KeyW','KeyQ','KeyE'];
const axes = ['X','Y','Z','W'];
const pressed = new Set<string>(), pointers = new Map<number,string>();
const angle = el<HTMLInputElement>('angle');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing = false, spin = !reduced, radians = 28 * Math.PI / 180, plane = 'XW';
let last = performance.now();

function showAngle() {
  angle.value = String(radians * 180 / Math.PI);
  el('degrees').textContent = Math.round(Number(angle.value)) + '°';
  el('spin').textContent = spin ? 'Pause rotation' : 'Resume rotation';
}
function setPlane(value: string) {
  plane = value;
  for (const b of el('planes').querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.textContent === plane));
}
for (const name of Object.keys(planes)) {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => setPlane(name);
  el('planes').append(b);
}
setPlane(plane);
el('spin').onclick = () => {spin = !spin; showAngle();};
el('restore').onclick = () => {radians = 28*Math.PI/180; spin = !reduced; setPlane('XW'); showAngle();};
angle.oninput = () => {spin = false; radians = Number(angle.value)*Math.PI/180; showAngle();};
function resetInput() {pressed.clear(); pointers.clear();}
window.addEventListener('blur', resetInput);
document.addEventListener('visibilitychange', () => {resetInput(); last = performance.now();});
window.addEventListener('keydown', e => {
  if (playing && !e.ctrlKey && !e.metaKey && !e.altKey && keys.includes(e.code)) {
    e.preventDefault(); pressed.add(e.code);
  }
});
window.addEventListener('keyup', e => pressed.delete(e.code));
for (const [i,key] of keys.entries()) {
  const b = document.createElement('button');
  const label = axes[Math.floor(i/2)] + (i%2 ? '+' : '−');
  b.textContent = label;
  b.title = label + ' (' + key.slice(3) + ')';
  b.setAttribute('aria-label','Move ' + b.title);
  b.onpointerdown = e => {b.setPointerCapture(e.pointerId); pointers.set(e.pointerId,key);};
  b.onlostpointercapture = e => pointers.delete(e.pointerId);
  b.onpointerup = b.onpointercancel = e => pointers.delete(e.pointerId);
  b.onclick = e => {if (e.detail === 0) {
    const step: Vec4 = [0,0,0,0];
    step[Math.floor(i/2)] = i%2 ? 1 : -1;
    relay.update(step, 0.07);
  }};
  el('pad').append(b);
}
function select(game: boolean) {
  playing = game; resetInput();
  el('lab').hidden = game; el('game').hidden = !game;
  el('labTab').setAttribute('aria-pressed',String(!game));
  el('gameTab').setAttribute('aria-pressed',String(game));
  el('title').textContent = game ? 'Phase relay' : 'Tesseract';
  el('viewLabel').textContent = game ? 'LIVE W CROSS-SECTION' : '4D PERSPECTIVE';
  el('legend').innerHTML = game ? '<span><b>●</b> Player</span><span><i>▧</i> Wall at current W</span><span>◇ Beacon</span>' :
    '<span><b>━</b> Positive-W cell</span><span><i>━</i> Negative-W cell</span><span>┄ Connecting edge</span>';
}
el('gameTab').onclick = el('launch').onclick = () => select(true);
el('labTab').onclick = () => select(false);
el('restart').onclick = () => {relay.reset(); resetInput();};
el('next').onclick = () => {relay.reset((relay.room+1)%rooms.length); resetInput();};
select(false); showAngle();

function drawLab() {
  view.eyeW = 4;
  view.scale = Math.min(view.width*.17,view.height*.205);
  const pts = unit.vertices.map(v => rotate(rotate(v, planes.YW, 0.19), planes[plane], radians));
  for (const [a,b] of unit.edges) {
    const connector = (a^b) === 8;
    const positive = Boolean(a & 8);
    view.ctx.setLineDash(connector ? [3,5] : []);
    view.line(pts[a],pts[b],connector ? '#879e86' : positive ? '#baf998' : '#ffb46a',connector ? 1 : 2.1);
  }
  view.ctx.setLineDash([]);
}
function grid(width: number, depth: number, y: number) {
  for (let i = -width; i <= width; i++) view.line([i,y,-depth,0],[i,y,depth,0],'#344c3b');
  for (let i = -depth; i <= depth; i++) view.line([-width,y,i,0],[width,y,i,0],'#344c3b');
}
// Render the exact W cross-section of an axis-aligned box as its 12 XYZ edges.
function sectionBox(box: Box4, color: string, weight: number) {
  const verts = unit.vertices.slice(0,8).map(v => [v[0]*box.half[0]+box.center[0],
    v[1]*box.half[1]+box.center[1],v[2]*box.half[2]+box.center[2],0] as Vec4);
  for (const [a,b] of unit.edges) if (b < 8) view.line(verts[a],verts[b],color,weight);
}
function drawRelay() {
  view.eyeW = 12;
  view.scale = Math.min(view.width*.078,view.height*.14);
  grid(5,3,-1.5);
  const w = relay.body.center[3];
  for (const wall of relay.level.walls) {
    const solid = Math.abs(w-wall.center[3]) < wall.half[3]+relay.body.half[3];
    view.ctx.setLineDash(solid ? [] : [3,6]);
    sectionBox(wall,solid ? '#ffb46a' : '#647469',solid ? 1.7 : 1);
    if (solid) for (let z = -2.5; z <= 2.5; z+=0.5)
      view.line([wall.center[0],-1.5,z,0],[wall.center[0],1.5,z,0],'#936643');
  }
  view.ctx.setLineDash([]);
  const target = relay.level.target;
  const aligned = Math.abs(w-target[3]) < .5;
  view.ctx.setLineDash(aligned ? [] : [3,4]);
  sectionBox({center:target,half:[.32,.32,.32,.32]},aligned ? '#f5f3dc' : '#89938c',2);
  view.ctx.setLineDash([]);
  const [x,y,z] = relay.body.center;
  view.line([x,-1.5,z,0],[x,y,z,0],'#99c685');
  sectionBox(relay.body,'#baf998',2.4);
  const ctx = view.ctx;
  ctx.beginPath();
  ctx.arc(...view.screen([x,y,z,0]),3,0,Math.PI*2);
  ctx.fillStyle = '#e2ffca'; ctx.fill();
}
function write(id: string, value: string) {
  const node = el(id);
  if (node.textContent !== value) node.textContent = value;
}
for (const axis of axes) {
  const row = document.createElement('div');
  row.className = 'reading';
  const title = document.createElement('span'), readout = document.createElement('b');
  title.textContent = axis;
  readout.id = 'pos'+axis;
  row.append(title,readout);
  el('coords').append(row);
}
function updateHud() {
  write('room',String(relay.room+1).padStart(2,'0') + ' / ' + relay.level.name);
  write('hint',relay.level.hint);
  axes.forEach((axis,i) => write('pos'+axis, relay.body.center[i].toFixed(2) + ' → ' + relay.level.target[i].toFixed(1)));
  el('next').hidden = !relay.cleared;
  write('next',relay.room === rooms.length-1 ? 'Play again ↻' : 'Next room →');
  write('status', relay.cleared ? (relay.room === rooms.length-1 ? 'All three relays online.' : 'Relay online.') :
    'Keys: A/D · X, F/R · Y, S/W · Z, Q/E · W');
}
function frame(now: number) {
  const dt = (now-last)/1000; last = now;
  view.resize();
  view.ctx.clearRect(0,0,view.width,view.height);
  if (playing) {
    const held = new Set([...pressed,...pointers.values()]);
    const direction = axes.map((_,i) => Number(held.has(keys[2*i+1])) - Number(held.has(keys[2*i]))) as Vec4;
    clock.advance(dt,step => relay.update(direction,step));
    drawRelay(); updateHud();
  } else {
    if (spin) {
      radians += Math.min(dt,.1)*.36;
      if (radians > Math.PI) radians -= 2*Math.PI;
      showAngle();
    }
    view.scale = Math.min(view.width*.17,view.height*.205);
    grid(4,4,-2.1);
    drawLab();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
