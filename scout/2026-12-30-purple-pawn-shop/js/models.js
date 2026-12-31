// PURPLE PHONE EDIT
// The model shelf. The shop can only trade what is listed here AND has a file in the stl folder.
// To add a model: add a recipe below (or paste one copied from the Bench), then run  node tools/build.mjs
// Shapes: box (k = corner radius), cyl (k = top width against bottom), ball, ring (k = tube thickness), lathe (spun outline), poly (flat outline).
// s = size, p = centre, r = rotation in degrees, c = colour, cut = carve instead of add. up:1 stands a flat print upright in the shop.

const at = (t, s, p, c, o = {}) => ({ t, s, p: o.r ? p : [p[0], p[1], p[2] + s[2] / 2], c, ...o }); // p z is the bottom, unless rotated
const box = (s, p, c, o) => at('box', s, p, c, o), cyl = (s, p, c, o) => at('cyl', s, p, c, o);
const ball = (s, p, c, o) => at('ball', s, p, c, o), ring = (s, p, c, o) => at('ring', s, p, c, o);
const ext = (pts, i) => Math.max(...pts.map(p => p[i])) - Math.min(...pts.map(p => p[i]));
const lathe = (pts, z, c, x = 0, y = 0) => { // pts are [radius, height]
  const R = Math.max(...pts.map(p => p[0])) * 2, h = ext(pts, 1), lo = Math.min(...pts.map(p => p[1]));
  return { t: 'lathe', pts, s: [R, R, h], p: [x, y, z + lo + h / 2], c };
};
const slab = (pts, d, p, c, o = {}) => ({ t: 'poly', pts, s: [ext(pts, 0), ext(pts, 1), d], p, c, ...o }); // p is the centre
const X = [90, 0, 0], F = [0, 90, 0];
const cut = { cut: 1 };
const each = (list, f) => list.flatMap(f);

const cream = '#fff1d0', ink = '#3b2b45', red = '#d8412f', gold = '#f0b429', brass = '#d99a2b', steel = '#b9c2cc',
  dark = '#575064', wood = '#a8663a', teal = '#1f9e92', blue = '#3a78c9', green = '#4c9a4a', pink = '#f58fa8', white = '#fbfaf6', purple = '#8a55cf', orange = '#f07f2e';

const star = (R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });

export const MODELS = [
  { id: 'table-lamp', name: 'Table lamp', cat: 'Home', value: 45, parts: [
    cyl([40, 40, 5], [0, 0, 0], wood, { k: .9 }),
    lathe([[0, 0], [9, 0], [16, 9], [16, 17], [7, 27], [4, 33], [4, 48], [0, 48]], 4, teal),
    lathe([[0, 0], [28, 0], [16, 32], [0, 32]], 46, cream),
    ring([57, 57, 3], [0, 0, 45.2], gold, { k: 4 }), cyl([5, 5, 6], [0, 0, 77], brass)] },
  { id: 'toaster', name: 'Toaster', cat: 'Kitchen', value: 30, parts: [
    box([70, 36, 4], [0, 0, 0], dark, { k: 8 }), box([74, 40, 38], [0, 0, 3], red, { k: 13 }), box([66, 32, 3], [0, 0, 40], steel, { k: 10 }),
    box([50, 8, 24], [0, -8, 25], dark, cut), box([50, 8, 24], [0, 8, 25], dark, cut),
    box([42, 5, 34], [0, -8, 20], '#d9954a', { k: 2 }), box([42, 5, 30], [0, 8, 20], '#d9954a', { k: 2 }),
    box([8, 12, 5], [39, 0, 28], ink, { k: 2 }), cyl([11, 11, 6], [22, -21, 13], cream, { r: X }), box([30, 3, 3], [-10, -20.5, 12], steel)] },
  { id: 'boombox', name: 'Boombox', cat: 'Music', value: 85, parts: [
    box([100, 28, 48], [0, 0, 0], dark, { k: 4 }), box([94, 3, 42], [0, -14, 3], steel, { k: 1 }),
    ...each([-32, 32], x => [cyl([32, 32, 8], [x, -15, 19], ink, { r: X }), cyl([25, 25, 10], [x, -15, 19], orange, { r: X, k: .8 }), ball([11, 8, 11], [x, -19, 13.5], ink)]),
    box([26, 5, 16], [0, -15, 10], ink, { k: 1 }), ...each([-6, 6], x => cyl([7, 7, 3], [x, -18, 18], white, { r: X })),
    box([84, 4, 8], [0, -15, 36.5], cream, { k: 1 }), ...each([-30, -18, -6, 6, 18, 30], x => cyl([5, 5, 5], [x, -17, 40.5], red, { r: X })),
    box([7, 8, 18], [-44, 0, 45], steel), box([7, 8, 18], [44, 0, 45], steel), box([95, 9, 7], [0, 0, 58], steel, { k: 2 })] },
  { id: 'film-camera', name: 'Film camera', cat: 'Gadgets', value: 140, parts: [
    box([72, 24, 34], [0, 0, 0], ink, { k: 8 }), box([72, 24, 9], [0, 0, 33], steel, { k: 8 }), box([24, 22, 10], [0, 0, 40], steel, { k: 3 }),
    cyl([34, 34, 14], [0, -17, 20], dark, { r: X }), cyl([28, 28, 10], [0, -27, 20], steel, { r: X }), cyl([22, 22, 6], [0, -31, 20], '#4a86b8', { r: X, cut: 1 }), ball([19, 6, 19], [0, -28.5, 10.5], '#7fc3e8'),
    cyl([13, 13, 5], [-25, 0, 41], ink), cyl([9, 9, 6], [25, 0, 41], red), box([12, 3, 6], [0, -11, 42], '#7fc3e8')] },
  { id: 'anvil', name: 'Anvil', cat: 'Tools', value: 110, parts: [
    box([54, 32, 9], [0, 0, 0], dark, { k: 3 }), cyl([44, 28, 14], [0, 0, 8], dark, { k: .62 }), cyl([28, 18, 14], [0, 0, 20], dark, { k: 1.6 }),
    box([54, 26, 15], [4, 0, 32], steel, { k: 1 }), cyl([15, 24, 34], [-36, 0, 39.5], steel, { r: [0, -90, 0], k: .15 }), box([5, 5, 20], [24, 0, 40], dark, cut)] },
  { id: 'trophy', name: 'Second place trophy', cat: 'Oddities', value: 25, parts: [
    box([38, 38, 12], [0, 0, 0], wood, { k: 2 }), box([32, 32, 5], [0, 0, 11], '#7d4627', { k: 2 }), box([20, 3, 7], [0, -19, 3], brass),
    lathe([[0, 0], [11, 0], [4, 7], [4, 16], [10, 22], [19, 36], [21, 54], [18, 54], [15, 38], [0, 30]], 15, steel),
    ring([21, 21, 5], [-22, 0, 56], steel, { r: X, k: 4 }), ring([21, 21, 5], [22, 0, 56], steel, { r: X, k: 4 }),
    slab(star(9, 4), 6, [0, -18, 57], gold, { r: X })] },
  { id: 'mantel-clock', name: 'Mantel clock', cat: 'Home', value: 95, parts: [
    box([78, 28, 7], [0, 0, 0], '#7d4627', { k: 2 }), box([48, 22, 30], [0, 0, 6], wood), cyl([48, 48, 22], [0, 0, 36], wood, { r: X }),
    box([18, 22, 18], [-28, 0, 6], wood, { k: 2 }), box([18, 22, 18], [28, 0, 6], wood, { k: 2 }),
    cyl([42, 42, 4], [0, -12, 36], brass, { r: X }), cyl([36, 36, 5], [0, -13, 36], cream, { r: X }),
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], i => { const a = i * Math.PI / 6; return cyl([i % 3 ? 2 : 3.4, i % 3 ? 2 : 3.4, 3], [Math.sin(a) * 14.5, -15.6, 36 + Math.cos(a) * 14.5], ink, { r: X }); }),
    box([2.4, 3, 12], [0, -16, 41], ink, { r: [0, 0, 0] }), box([2.4, 3, 9], [3.6, -16, 38], ink, { r: [0, 60, 0] }), cyl([5, 5, 4], [0, -16, 36], red, { r: X }), ball([9, 9, 9], [0, 0, 58], brass)] },
  { id: 'diamond-ring', name: 'Ring in a box', cat: 'Jewelry', value: 320, parts: [
    box([44, 38, 18], [0, 0, 0], purple, { k: 5 }), box([36, 30, 10], [0, 0, 14], cream, cut), box([36, 30, 7], [0, 0, 9], cream, { k: 3 }),
    box([44, 6, 38], [0, 18, 10], purple, { k: 2 }), box([34, 3, 26], [0, 15, 18], cream, { k: 1 }),
    ring([27, 27, 5], [0, -1, 25], gold, { r: X, k: 4 }), cyl([9, 9, 4], [0, -1, 37], gold, { k: 1.3 }),
    cyl([6, 6, 6], [0, -1, 39.5], '#9fe3f5', { k: 2.4 }), cyl([14.4, 14.4, 4], [0, -1, 45], '#c9f3fb', { k: .62 })] },
  { id: 'chess-rook', name: 'Lone chess rook', cat: 'Oddities', value: 18, parts: [
    lathe([[0, 0], [17, 0], [17, 6], [14, 9], [14, 12], [10, 17], [8.5, 40], [13, 46], [13, 50], [15, 51], [15, 63], [0, 63]], 0, ink),
    cyl([20, 20, 10], [0, 0, 56], '#6b5480', cut), box([5, 40, 10], [0, 0, 57], ink, cut), box([40, 5, 10], [0, 0, 57], ink, cut)] },
  { id: 'garden-gnome', name: 'Garden gnome', cat: 'Oddities', value: 35, parts: [
    box([15, 22, 9], [-9, -3, 0], '#5a3a26', { k: 6 }), box([15, 22, 9], [9, -3, 0], '#5a3a26', { k: 6 }),
    lathe([[0, 0], [16, 0], [18, 8], [16, 22], [11, 31], [0, 31]], 7, blue), ring([37, 37, 6], [0, 0, 14], '#5a3a26', { k: 4 }), box([9, 4, 7], [0, -18, 13.5], gold),
    ball([25, 25, 24], [0, 0, 33], '#f3c19b'), cyl([27, 18, 26], [0, -8, 28], white, { r: [180, 0, 0], k: .1 }), ball([7, 7, 7], [0, -13, 42], '#ec9a83'),
    ...each([-5, 5], x => ball([3, 3, 3.6], [x, -11.4, 48], ink)), cyl([31, 31, 38], [0, 0, 50], red, { k: .06 }), ring([32, 32, 5], [0, 0, 48.5], '#a92d20', { k: 5 }),
    ball([11, 13, 24], [-17, -3, 14], blue), ball([11, 13, 24], [17, -3, 14], blue), ball([8, 8, 8], [-18, -8, 12], '#f3c19b'), ball([8, 8, 8], [18, -8, 12], '#f3c19b')] },
  { id: 'potted-cactus', name: 'Potted cactus', cat: 'Home', value: 15, parts: [
    cyl([28, 28, 24], [0, 0, 0], orange, { k: 1.3 }), cyl([41, 41, 7], [0, 0, 22], '#d8662a'), cyl([33, 33, 4], [0, 0, 26.5], '#5a3a26', cut),
    cyl([20, 20, 40], [0, 0, 25], green), ball([20, 20, 20], [0, 0, 55], green), ...each([0, 45, 90, 135], a => box([22.5, 2.4, 38], [0, 0, 46], '#6cb866', { r: [0, 0, a] })),
    cyl([9, 9, 18], [-14, 0, 44], green, { r: F }), cyl([9, 9, 14], [-19, 0, 44], green), ball([9, 9, 9], [-19, 0, 53.5], green), ball([9, 9, 9], [-19, 0, 39.5], green),
    cyl([9, 9, 18], [14, 0, 52], green, { r: F }), cyl([9, 9, 10], [19, 0, 52], green), ball([9, 9, 9], [19, 0, 57.5], green), ball([9, 9, 9], [19, 0, 47.5], green), slab(star(7, 3.4, 6), 5, [0, 0, 76], pink)] },
  { id: 'camp-lantern', name: 'Camp lantern', cat: 'Tools', value: 40, parts: [
    cyl([42, 42, 12], [0, 0, 0], green, { k: .9 }), cyl([32, 32, 6], [0, 0, 11], dark), cyl([28, 28, 30], [0, 0, 16], '#ffe58a'), 
    ...each([0, 60, 120, 180, 240, 300], a => cyl([3.4, 3.4, 32], [Math.cos(a * Math.PI / 180) * 15.5, Math.sin(a * Math.PI / 180) * 15.5, 15], dark)),
    cyl([40, 40, 11], [0, 0, 45], green, { k: .5 }), cyl([14, 14, 7], [0, 0, 55], dark), ring([34, 34, 4], [0, 0, 66], steel, { r: X, k: 4 }), cyl([8, 8, 6], [0, -21, 7], red, { r: X })] },
  { id: 'typewriter', name: 'Typewriter', cat: 'Gadgets', value: 160, parts: [
    slab([[-32, 0], [32, 0], [32, 30], [8, 30], [-6, 18], [-32, 9]], 68, [0, 0, 15], teal, { r: [90, 0, 90] }), box([50, 24, 6], [0, 18, 28], ink, { k: 2 }),
    cyl([15, 15, 78], [0, 18, 36], ink, { r: F }), cyl([12, 12, 88], [0, 18, 36], steel, { r: F }), box([46, 2.5, 38], [0, 20, 34], white),
    ...each([0, 1, 2], r => each([0, 1, 2, 3, 4, 5, 6, 7], i => cyl([6, 6, 7], [-25 + i * 7 + r * 1.2, -27 + r * 8, 8 + r * 2.8], cream))), box([36, 4, 4], [0, -33, 5], cream, { k: 1 }),
    ...each([38, 42, 46, 50, 54], (z, i) => box([28 - (i * 7) % 12, 2, 1.5], [-3, 19, z + 8], dark))] },
  { id: 'cash-register', name: 'Cash register', cat: 'Gadgets', value: 210, parts: [
    box([66, 56, 16], [0, 0, 0], '#7d4627', { k: 2 }), box([58, 4, 10], [0, -28, 3], wood), ball([7, 7, 7], [0, -31, 4.5], brass),
    slab([[-26, 0], [26, 0], [26, 40], [6, 40], [-26, 12]], 60, [0, 0, 35], brass, { r: [90, 0, 90] }),
    ...each([0, 1, 2], r => each([0, 1, 2, 3], i => cyl([8, 8, 8], [-18 + i * 12, -19 + r * 9, 28 + r * 7.8], i === 3 ? red : cream, { r: [40, 0, 0] }))),
    box([46, 12, 20], [0, 16, 53], '#7d4627', { k: 2 }), box([38, 4, 12], [0, 9.5, 57], cream), ...each([-10, 0, 10], x => box([5, 3, 8], [x, 7.5, 59], ink)),
    cyl([5, 5, 14], [34, 4, 34], steel, { r: F }), cyl([5, 5, 18], [40, 4, 32], steel), ball([10, 10, 10], [40, 4, 48], red)] },
  { id: 'bowling-pin', name: 'Bowling pin', cat: 'Sports', value: 12, parts: [
    lathe([[0, 0], [10, 0], [16, 12], [18, 24], [15, 38], [9, 51], [7, 58]].concat([[7.4, 62], [10, 70], [9.4, 77], [5, 82], [0, 83]]), 0, white),
    ring([20, 20, 4], [0, 0, 50], red, { k: 4 }), ring([17, 17, 4], [0, 0, 57], red, { k: 4 })] },
  { id: 'hourglass', name: 'Hourglass', cat: 'Home', value: 55, parts: [
    cyl([44, 44, 6], [0, 0, 0], wood), cyl([44, 44, 6], [0, 0, 64], wood),
    lathe([[0, 0], [14, 0], [16, 8], [13, 18], [3.4, 28], [3.4, 31], [13, 41], [16, 51], [14, 60], [0, 60]], 5, '#a9dcea'),
    lathe([[0, 0], [15.5, 0], [16.8, 8], [13.8, 17], [0, 17]], 5.2, '#f2cf7a'), ...each([45, 135, 225, 315], a => cyl([5, 5, 60], [Math.cos(a * Math.PI / 180) * 18, Math.sin(a * Math.PI / 180) * 18, 5], '#7d4627'))] },
  { id: 'bath-duck', name: 'Bath duck', cat: 'Oddities', value: 8, parts: [
    ball([46, 56, 36], [0, 4, -4], '#ffd23f'), ball([32, 32, 32], [0, -10, 25], '#ffd23f'), cyl([16, 20, 26], [0, 28, 19], '#ffd23f', { r: [-50, 0, 0], k: .3 }),
    ball([18, 17, 7], [0, -26, 36], orange), ball([10, 30, 20], [-21, 5, 7], '#f7bd24'), ball([10, 30, 20], [21, 5, 7], '#f7bd24'),
    ...each([-8, 8], x => ball([5, 5, 7], [x, -22.6, 43], ink)), box([90, 90, 20], [0, 0, -20], '#ffd23f', cut)] },
  { id: 'skillet', name: 'Iron skillet', cat: 'Kitchen', value: 28, parts: [
    cyl([52, 52, 13], [0, 0, 0], ink, { k: 1.15 }), cyl([48, 48, 14], [0, 0, 4], dark, { k: 1.13, cut: 1 }), box([13, 42, 6], [0, -46, 6], ink, { k: 6 }), cyl([6, 6, 12], [0, -61, 3], ink, cut),
    ball([30, 26, 5], [-2, 2, 2], white), ball([12, 12, 10], [1, 3, 2.5], gold)] },
  { id: 'electric-guitar', name: 'Beat up guitar', cat: 'Music', value: 180, up: 1, parts: [
    slab([[-6, -28], [-17, -27], [-24, -18], [-22, -6], [-16, 2], [-17, 12], [-22, 22], [-17, 26], [-9, 17], [9, 17], [16, 23], [20, 18], [15, 9], [16, 1], [22, -7], [24, -18], [17, -27], [6, -28]], 9, [0, 0, 4.5], red),
    slab([[-9, -20], [9, -20], [14, -8], [9, 10], [-9, 10], [-11, -5]], 3, [0, -4, 9.5], cream), box([8, 72, 5], [0, 46, 6], wood), box([7, 66, 3], [0, 42, 10], '#5a3a26'),
    ...each([18, 25, 32, 39, 46, 53, 60, 67], y => box([7.6, 1.2, 4], [0, y, 9.6], steel)), box([14, 21, 6], [0, 91, 4], wood, { k: 3 }), box([14, 21, 4], [0, 91, 0], wood, { k: 3 }), box([8, 72, 8], [0, 46, 0], wood),
    box([16, 4, 4], [0, 2, 9.5], ink, { k: 1 }), box([16, 4, 4], [0, -6, 9.5], ink, { k: 1 }), box([16, 5, 5], [0, -17, 9.5], steel, { k: 1 }), cyl([4, 4, 4], [12, -14, 9], gold), cyl([4, 4, 4], [15, -19, 8.5], gold),
    ...each([84, 91, 98], y => [cyl([4, 4, 7], [-8, y, 2], steel), cyl([4, 4, 7], [8, y, 2], steel)]), ...each([-2, 0, 2], x => box([.8, 100, 1.4], [x, 32, 12.4], steel))] },
  { id: 'snare-drum', name: 'Snare drum', cat: 'Music', value: 70, parts: [
    cyl([60, 60, 32], [0, 0, 1], purple), cyl([64, 64, 5], [0, 0, 0], steel), cyl([64, 64, 5], [0, 0, 30], steel), cyl([56, 56, 3], [0, 0, 33], white),
    ...each([0, 45, 90, 135, 180, 225, 270, 315], a => cyl([4, 4, 32], [Math.cos(a * Math.PI / 180) * 31.5, Math.sin(a * Math.PI / 180) * 31.5, 1.5], steel)),
    box([5, 70, 4], [-7, -3, 37], wood, { r: [0, 0, 24] }), box([5, 70, 4], [7, -3, 37.6], wood, { r: [0, 0, -24] })] },
  { id: 'tube-tv', name: 'Tube TV', cat: 'Gadgets', value: 65, parts: [
    box([76, 40, 50], [0, 2, 10], wood, { k: 4 }), box([52, 6, 40], [-9, -17, 15], dark, { k: 3 }), ball([46, 10, 35], [-9, -19.5, 17.5], '#8fd6c8'),
    box([15, 4, 40], [28, -18, 15], cream, { k: 1 }), cyl([10, 10, 6], [28, -21, 47], ink, { r: X }), cyl([10, 10, 6], [28, -21, 34], ink, { r: X }), ...each([18, 21.5, 25], z => box([10, 3, 1.6], [28, -20, z], dark)),
    ...each([[-30, -11], [30, -11], [-30, 15], [30, 15]], ([x, y]) => cyl([5, 5, 12], [x, y, 0], ink, { k: 1.7 })),
    cyl([24, 16, 6], [0, 4, 59], ink, { k: .7 }), cyl([3.6, 3.6, 42], [-13, 4, 80], steel, { r: [0, -35, 0] }), cyl([3.6, 3.6, 42], [13, 4, 80], steel, { r: [0, 35, 0] }), ball([6, 6, 6], [-25, 4, 94], red), ball([6, 6, 6], [25, 4, 94], red)] },
  { id: 'rotary-phone', name: 'Rotary phone', cat: 'Gadgets', value: 50, parts: [
    slab([[-30, 0], [30, 0], [30, 10], [18, 32], [4, 32], [-30, 10]], 60, [0, 0, 16], pink, { r: [90, 0, 90] }), box([26, 9, 16], [0, 11, 29], pink, { k: 2 }),
    cyl([40, 40, 7], [0, -13.5, 22], cream, { r: [33, 0, 0] }), cyl([16, 16, 10], [0, -13.5, 22], pink, { r: [33, 0, 0] }),
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], i => { const a = (i * 30 + 20) * Math.PI / 180, x = Math.cos(a) * 14, v = Math.sin(a) * 14, k = 33 * Math.PI / 180; return cyl([6, 6, 5], [x, -13.5 + v * Math.cos(k) + 3.2 * Math.sin(k), 22 + v * Math.sin(k) + 3.2 * Math.cos(k)], ink, { r: [33, 0, 0], cut: 1 }); }),
    box([72, 11, 9], [0, 11, 43], ink, { k: 4 }), cyl([20, 20, 14], [-31, 11, 34], ink, { k: .8 }), cyl([20, 20, 14], [31, 11, 34], ink, { k: .8 })] },
  { id: 'teapot', name: 'Teapot', cat: 'Kitchen', value: 38, parts: [
    lathe([[0, 0], [15, 0], [24, 9], [27, 20], [23, 33], [13, 40], [0, 40]], 0, blue), ring([53, 53, 5], [0, 0, 18], white, { k: 5 }), cyl([28, 28, 4], [0, 0, 38], white, { k: .85 }), ball([24, 24, 12], [0, 0, 36], blue), ball([9, 9, 9], [0, 0, 47], gold),
    cyl([15, 13, 34], [31, 0, 27], blue, { r: [0, 48, 0], k: .5 }), ring([31, 31, 7], [-28, 0, 22], blue, { r: X, k: 6 })] },
  { id: 'gumball-machine', name: 'Gumball machine', cat: 'Oddities', value: 75, parts: [
    cyl([42, 42, 6], [0, 0, 0], ink), cyl([38, 38, 26], [0, 0, 5], red, { k: .78 }), box([14, 8, 12], [0, -15, 6], steel, { k: 1 }), box([9, 6, 7], [0, -18, 7], ink, cut), cyl([10, 10, 7], [0, -16, 24], steel, { r: X }), box([3, 5, 9], [0, -20, 24], ink, { r: [0, 45, 0] }),
    ball([48, 48, 46], [0, 0, 28], '#bfe9f2'),
    ...each(Array.from({ length: 34 }, (_, i) => i), i => { const z = -.72 + i / 34 * 1.1, a = i * 2.4, q = Math.sqrt(1 - z * z); return ball([9, 9, 9], [Math.cos(a) * q * 21, Math.sin(a) * q * 21, 46.5 + z * 20], [red, gold, green, blue, pink, purple, orange][i % 7]); }),
    cyl([27, 27, 8], [0, 0, 70], red, { k: .7 }), ball([9, 9, 9], [0, 0, 75.5], steel)] },
  { id: 'toolbox', name: 'Toolbox', cat: 'Tools', value: 32, parts: [
    box([76, 34, 26], [0, 0, 0], red, { k: 2 }), slab([[-17, 0], [17, 0], [8, 13], [-8, 13]], 76, [0, 0, 32], '#b83325', { r: [90, 0, 90] }), box([78, 36, 3], [0, 0, 24], ink, { k: 2 }),
    ...each([-24, 24], x => [box([9, 5, 12], [x, -16.5, 18], steel, { k: 1 }), box([6, 7, 14], [x, 0, 36], steel)]), box([56, 9, 6], [0, 0, 47], ink, { k: 3 })] },
];
export const CATS = ['Home', 'Kitchen', 'Music', 'Gadgets', 'Tools', 'Sports', 'Jewelry', 'Oddities'];
