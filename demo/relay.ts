import type { Vec4 } from '#geometry';
import { move, overlaps } from '#world';
import type { Box4 } from '#world';

export const bounds: Box4 = {center:[0,0,0,0], half:[5,1.5,2.5,3]};
const wall = (x: number, w: number, thickness: number): Box4 => ({
  center:[x,0,0,w], half:[0.16,1.5,2.5,thickness]
});
export const rooms = [
  {name:'Threshold', walls:[wall(0,0,1.15)], target:[3.6,0,0,0] as Vec4,
    hint:'Shift beyond W ±1.33 to clear the amber wall. Return to W 0 at the beacon.'},
  {name:'Switchback', walls:[wall(-1.4,-1,2),wall(1.4,1,2)], target:[3.6,0,0,0] as Vec4,
    hint:'Pass the first wall above W +1.18, then the second below W −1.18.'},
  {name:'High relay', walls:[wall(-1,0,1.5)], target:[3.4,1,1.4,1.9] as Vec4,
    hint:'The beacon sits high and forward. Match its X, Y, Z and W coordinates.'}
];

export class Relay {
  room = 0;
  cleared = false;
  body: Box4 = {center:[-3.6,0,0,0], half:[0.18,0.18,0.18,0.18]};
  get level() { return rooms[this.room]; }
  reset(room = this.room): void {
    this.room = room;
    this.cleared = false;
    this.body.center = [-3.6,0,0,0];
  }
  update(input: Vec4, dt: number): void {
    if (this.cleared) return;
    const scale = 3.2 * dt / Math.max(1, Math.hypot(...input));
    move(this.body, input.map(v => v * scale) as Vec4, this.level.walls, bounds);
    this.cleared = overlaps(this.body, {center:this.level.target, half:[0.32,0.32,0.32,0.32]});
  }
}
