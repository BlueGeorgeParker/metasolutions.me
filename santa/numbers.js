/* Every number that sets the pace: prices, speeds, distances, where things stand. The game and the simulator both read this. */
window.G = window.G || {};
G.N = {
  HOMES: 1000000000,
  /* what the elf can make. pay = cheer for leaving one, secs = how long one takes: on the bare snow, then at a table. needs = what must be bought first */
  toys: { blocks: { name: 'wooden blocks', pay: 5, secs: { bare: 30, table: 15 } }, bear: { name: 'teddy bear', pay: 8, secs: { bare: 45, table: 24 }, needs: 'table' } },
  toss: { soft: 5, hard: 17, fill: .8, up: .34, drop: .9, most: 80 }, /* metres a second for a quick click and for one held for `fill` seconds */
  /* bought in this order, one outline in the snow at a time. after = houses done before the elf draws it */
  buys: [
    { id: 'table',  price: 5,  after: 1,  x: 3.4,  z: -0.6 },
    { id: 'jump',   price: 5,  after: 2,  x: -7.6, z: 3.6 },  /* longer leaps */
    { id: 'post',   price: 10, after: 4,  x: -3.6, z: 1.6 },
    { id: 'jump2',  price: 10, after: 6,  x: -8.4, z: 7.2 },  /* leaps onto roofs: the homes past the ridge have no drift */
    { id: 'table2', price: 10, after: 8,  x: 6.4,  z: 0.8 },
    { id: 'rack',   price: 10, after: 10, x: -6.2, z: -3.2 }, /* flies for good */
    { id: 'canvas', price: 15, after: 13, x: 4.9,  z: 0.1 },
    { id: 'hoop',   price: 15, after: 14, x: 8.8,  z: -3.8 }, /* toys thrown into a chimney stay down */
    { id: 'post2',  price: 25, after: 20, x: -1.2, z: -4.6 }  /* a sack for ten */
  ],
  /* sunrises. Each comes `mins` minutes after the one before; by then `homes` must be done in all, or everything is lost. Every friend adds `friend` of a stretch's homes, for the part of it he was there */
  nights: [{ homes: 5, mins: 18 }, { homes: 14, mins: 25 }, { homes: 30, mins: 22 }, { homes: 60, mins: 22 }, { homes: 100, mins: 24 }, { homes: 152, mins: 32 }], friend: .25,
  bag: 3, bag2: 10, aim: { far: 38, wide: .3, ride: .8 }, /* how far off, and how far to the side of where he looks (on foot, riding), a chimney can be and still be thrown into */
  foot: { fresh: 2.6, freshFast: 3.8, trod: 4.2, trodFast: 5.6, room: 1.8, roomFast: 3.0, step: 0.72, jump: 3.6 },
  ride: { first: 2.5, accel: 7, top: 13, topTrail: 15, leapNeeds: 9, leapUp: [5, 7.6, 11.4], leapFast: [0, 3, 4.5], /* before, after the first jump, after the second: how high, and how much quicker he is in the air */ gravity: 14, push: 6, drag: 0.0185, g: 9.8, climbMin: -40, climbMax: 25, stall: 7, carrotSecs: 10, boostTop: 7, boostAccel: 2, boostPush: 9, boostSecs: 3, boostRest: 6, ceiling: 260, cloud: 120 }
};
/* The land round the camp, in metres. x is east, z is south, camp is 0,0. Six homes this side of the ridge, eight beyond it, then a village. */
G.MAP = {
  half: 4000,
  crack: { x0: -170, x1: 190, z: -165, wide: 5, deep: 3.2 },
  water: { x0: -372, x1: -282, z0: -520, z1: 60 },
  ridge: { z: -500, high: 46, thick: 70, x0: -900, x1: 900 },
  /* buried = a hard drift leads up to the eaves on its front side, so the roof can be reached without flying. All homes before flight need it. */
  homes: [
    { x: 0,    z: -310, yaw: 0.25, buried: true },
    { x: 78,   z: -372, yaw: -0.5, buried: true }, { x: 112, z: -350, yaw: -0.9, buried: true },
    { x: -150, z: -335, yaw: 0.6, buried: true },  { x: -236, z: -262, yaw: 1.2, buried: true, carrot: true },
    { x: -412, z: -250, yaw: 1.4, buried: true, carrot: true },
    { x: 20,   z: -640, yaw: 0.3 },  { x: 62,  z: -668, yaw: -0.4 }, { x: 104, z: -632, yaw: -0.8 }, { x: -26, z: -684, yaw: 0.9 },
    { x: 34,   z: -716, yaw: 0.1 },  { x: 88,  z: -724, yaw: -0.3 }, { x: 142, z: -690, yaw: -1.1 }, { x: 134, z: -752, yaw: -0.6 }
  ],
  village: { x: 420, z: -1120, r: 210, n: 138 }
};
