import test from 'node:test';
import assert from 'node:assert/strict';
import {rotate, planes, boxMesh, projectEdge} from '#geometry';
import {move, overlaps, FixedClock} from '#world';
import {Relay} from '#relay';

const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a+' ≠ '+b);
for (const [name,plane] of Object.entries(planes)) {
  test(name+' rotation preserves distance, fixes complementary axes and inverts', () => {
    const point = [1,2,3,4];
    const rotated = rotate(point,plane,Math.PI/2);
    close(rotated[plane[0]],-point[plane[1]]);
    close(rotated[plane[1]],point[plane[0]]);
    close(Math.hypot(...rotated), Math.hypot(...point));
    point.forEach((v,i) => {if (!plane.includes(i)) close(v,rotated[i]);});
    rotate(rotated,plane,-Math.PI/2).forEach((v,i) => close(v,point[i]));
  });
}
test('tesseract has 16 distinct vertices and four unique incident edges per vertex', () => {
  const {vertices,edges} = boxMesh([1,1,1,1]);
  assert.equal(new Set(vertices.map(String)).size,16);
  assert.equal(new Set(edges.map(String)).size,32);
  vertices.forEach((_,i) => assert.equal(edges.filter(pair => pair.includes(i)).length,4));
});
test('perspective enlarges positive W and clips straddling edges in both directions', () => {
  const a = [1,0,0,0], b = [1,0,0,4];
  assert.deepEqual(projectEdge(a,b,4,1),[[1,0,0,0],[4,0,0,3]]);
  assert.deepEqual(projectEdge(b,a,4,1),projectEdge(a,b,4,1).reverse());
  assert.deepEqual(projectEdge(b,b,4,1),[]);
});
const bounds = {center:[0,0,0,0],half:[10,10,10,10]};
const box = (center,half = [0.5,0.5,0.5,0.5]) => ({center,half});
test('touching W faces are disjoint',() => {
  assert.equal(overlaps(box([0,0,0,0]),box([0,0,0,1])),false);
  assert.equal(overlaps(box([0,0,0,0]),box([0,0,0,.99])),true);
});
test('sweep stops tunneling from both sides and permits tangential slides',() => {
  for (const sign of [-1,1]) {
    const body = box([sign*5,0,0,0]);
    move(body,[-sign*20,2,0,0],[box([0,0,0,0])],bounds);
    assert.deepEqual(body.center,[sign,2,0,0]);
  }
});
test('separation on W permits movement through the same XYZ volume', () => {
  const body = box([-3,0,0,2]);
  move(body,[20,0,0,0],[box([0,0,0,0])],bounds);
  assert.deepEqual(body.center,[9.5,0,0,2]);
});
test('fixed-step simulation is invariant to ordinary frame cadence and bounds catch-up',() => {
  for (const hz of [30,60,144]) {
    let count = 0;
    const clock = new FixedClock();
    for (let i = 0; i < hz; i++) clock.advance(1/hz,() => count++);
    assert.equal(count,60);
    clock.advance(1000,() => count++);
    assert.equal(count,72);
  }
});
test('all three levels can be completed by legal input from spawn', () => {
  const relay = new Relay();
  function walk(axis, distance) {
    const direction = [0,0,0,0];
    direction[axis] = Math.sign(distance);
    for (let i = 0; i < Math.round(Math.abs(distance)*60/3.2); i++) relay.update(direction,1/60);
  }
  walk(0,8);
  assert.ok(relay.body.center[0]<0);
  assert.equal(relay.cleared,false);
  walk(3,2); walk(0,3.9); walk(3,-2);
  assert.equal(relay.cleared,true);
  relay.reset(1);
  walk(3,2); walk(0,3.6); walk(3,-4); walk(0,3.6); walk(3,2);
  assert.equal(relay.cleared,true);
  relay.reset(2);
  walk(3,2); walk(0,7); walk(1,1); walk(2,1.4);
  assert.equal(relay.cleared,true);
  relay.reset(0);
  assert.deepEqual(relay.body.center,[-3.6,0,0,0]);
  assert.equal(relay.cleared,false);
});
