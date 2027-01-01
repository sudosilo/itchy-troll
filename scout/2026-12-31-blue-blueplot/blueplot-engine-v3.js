/* Blue Plot engine. BLUE PHONE BUILD 2026-12-31.
   Stands alone: load this file in any app, then
   new BluePlot.Viewer(canvas).load(drawing)  or  BluePlot.sheet(drawing) */
(function(G){'use strict';
/* earcut 2.2.4, ISC License, (c) Mapbox. Fills flat shapes with triangles. */
const earcut=(function(){var module={};


module.exports = earcut;
module.exports.default = earcut;

function earcut(data, holeIndices, dim) {

    dim = dim || 2;

    var hasHoles = holeIndices && holeIndices.length,
        outerLen = hasHoles ? holeIndices[0] * dim : data.length,
        outerNode = linkedList(data, 0, outerLen, dim, true),
        triangles = [];

    if (!outerNode || outerNode.next === outerNode.prev) return triangles;

    var minX, minY, maxX, maxY, x, y, invSize;

    if (hasHoles) outerNode = eliminateHoles(data, holeIndices, outerNode, dim);

    // if the shape is not too simple, we'll use z-order curve hash later; calculate polygon bbox
    if (data.length > 80 * dim) {
        minX = maxX = data[0];
        minY = maxY = data[1];

        for (var i = dim; i < outerLen; i += dim) {
            x = data[i];
            y = data[i + 1];
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
        }

        // minX, minY and invSize are later used to transform coords into integers for z-order calculation
        invSize = Math.max(maxX - minX, maxY - minY);
        invSize = invSize !== 0 ? 32767 / invSize : 0;
    }

    earcutLinked(outerNode, triangles, dim, minX, minY, invSize, 0);

    return triangles;
}

// create a circular doubly linked list from polygon points in the specified winding order
function linkedList(data, start, end, dim, clockwise) {
    var i, last;

    if (clockwise === (signedArea(data, start, end, dim) > 0)) {
        for (i = start; i < end; i += dim) last = insertNode(i, data[i], data[i + 1], last);
    } else {
        for (i = end - dim; i >= start; i -= dim) last = insertNode(i, data[i], data[i + 1], last);
    }

    if (last && equals(last, last.next)) {
        removeNode(last);
        last = last.next;
    }

    return last;
}

// eliminate colinear or duplicate points
function filterPoints(start, end) {
    if (!start) return start;
    if (!end) end = start;

    var p = start,
        again;
    do {
        again = false;

        if (!p.steiner && (equals(p, p.next) || area(p.prev, p, p.next) === 0)) {
            removeNode(p);
            p = end = p.prev;
            if (p === p.next) break;
            again = true;

        } else {
            p = p.next;
        }
    } while (again || p !== end);

    return end;
}

// main ear slicing loop which triangulates a polygon (given as a linked list)
function earcutLinked(ear, triangles, dim, minX, minY, invSize, pass) {
    if (!ear) return;

    // interlink polygon nodes in z-order
    if (!pass && invSize) indexCurve(ear, minX, minY, invSize);

    var stop = ear,
        prev, next;

    // iterate through ears, slicing them one by one
    while (ear.prev !== ear.next) {
        prev = ear.prev;
        next = ear.next;

        if (invSize ? isEarHashed(ear, minX, minY, invSize) : isEar(ear)) {
            // cut off the triangle
            triangles.push(prev.i / dim | 0);
            triangles.push(ear.i / dim | 0);
            triangles.push(next.i / dim | 0);

            removeNode(ear);

            // skipping the next vertex leads to less sliver triangles
            ear = next.next;
            stop = next.next;

            continue;
        }

        ear = next;

        // if we looped through the whole remaining polygon and can't find any more ears
        if (ear === stop) {
            // try filtering points and slicing again
            if (!pass) {
                earcutLinked(filterPoints(ear), triangles, dim, minX, minY, invSize, 1);

            // if this didn't work, try curing all small self-intersections locally
            } else if (pass === 1) {
                ear = cureLocalIntersections(filterPoints(ear), triangles, dim);
                earcutLinked(ear, triangles, dim, minX, minY, invSize, 2);

            // as a last resort, try splitting the remaining polygon into two
            } else if (pass === 2) {
                splitEarcut(ear, triangles, dim, minX, minY, invSize);
            }

            break;
        }
    }
}

// check whether a polygon node forms a valid ear with adjacent nodes
function isEar(ear) {
    var a = ear.prev,
        b = ear,
        c = ear.next;

    if (area(a, b, c) >= 0) return false; // reflex, can't be an ear

    // now make sure we don't have other points inside the potential ear
    var ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;

    // triangle bbox; min & max are calculated like this for speed
    var x0 = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx),
        y0 = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy),
        x1 = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx),
        y1 = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);

    var p = c.next;
    while (p !== a) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 &&
            pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) &&
            area(p.prev, p, p.next) >= 0) return false;
        p = p.next;
    }

    return true;
}

function isEarHashed(ear, minX, minY, invSize) {
    var a = ear.prev,
        b = ear,
        c = ear.next;

    if (area(a, b, c) >= 0) return false; // reflex, can't be an ear

    var ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;

    // triangle bbox; min & max are calculated like this for speed
    var x0 = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx),
        y0 = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy),
        x1 = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx),
        y1 = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);

    // z-order range for the current triangle bbox;
    var minZ = zOrder(x0, y0, minX, minY, invSize),
        maxZ = zOrder(x1, y1, minX, minY, invSize);

    var p = ear.prevZ,
        n = ear.nextZ;

    // look for points inside the triangle in both directions
    while (p && p.z >= minZ && n && n.z <= maxZ) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) && area(p.prev, p, p.next) >= 0) return false;
        p = p.prevZ;

        if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, n.x, n.y) && area(n.prev, n, n.next) >= 0) return false;
        n = n.nextZ;
    }

    // look for remaining points in decreasing z-order
    while (p && p.z >= minZ) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) && area(p.prev, p, p.next) >= 0) return false;
        p = p.prevZ;
    }

    // look for remaining points in increasing z-order
    while (n && n.z <= maxZ) {
        if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, n.x, n.y) && area(n.prev, n, n.next) >= 0) return false;
        n = n.nextZ;
    }

    return true;
}

// go through all polygon nodes and cure small local self-intersections
function cureLocalIntersections(start, triangles, dim) {
    var p = start;
    do {
        var a = p.prev,
            b = p.next.next;

        if (!equals(a, b) && intersects(a, p, p.next, b) && locallyInside(a, b) && locallyInside(b, a)) {

            triangles.push(a.i / dim | 0);
            triangles.push(p.i / dim | 0);
            triangles.push(b.i / dim | 0);

            // remove two nodes involved
            removeNode(p);
            removeNode(p.next);

            p = start = b;
        }
        p = p.next;
    } while (p !== start);

    return filterPoints(p);
}

// try splitting polygon into two and triangulate them independently
function splitEarcut(start, triangles, dim, minX, minY, invSize) {
    // look for a valid diagonal that divides the polygon into two
    var a = start;
    do {
        var b = a.next.next;
        while (b !== a.prev) {
            if (a.i !== b.i && isValidDiagonal(a, b)) {
                // split the polygon in two by the diagonal
                var c = splitPolygon(a, b);

                // filter colinear points around the cuts
                a = filterPoints(a, a.next);
                c = filterPoints(c, c.next);

                // run earcut on each half
                earcutLinked(a, triangles, dim, minX, minY, invSize, 0);
                earcutLinked(c, triangles, dim, minX, minY, invSize, 0);
                return;
            }
            b = b.next;
        }
        a = a.next;
    } while (a !== start);
}

// link every hole into the outer loop, producing a single-ring polygon without holes
function eliminateHoles(data, holeIndices, outerNode, dim) {
    var queue = [],
        i, len, start, end, list;

    for (i = 0, len = holeIndices.length; i < len; i++) {
        start = holeIndices[i] * dim;
        end = i < len - 1 ? holeIndices[i + 1] * dim : data.length;
        list = linkedList(data, start, end, dim, false);
        if (list === list.next) list.steiner = true;
        queue.push(getLeftmost(list));
    }

    queue.sort(compareX);

    // process holes from left to right
    for (i = 0; i < queue.length; i++) {
        outerNode = eliminateHole(queue[i], outerNode);
    }

    return outerNode;
}

function compareX(a, b) {
    return a.x - b.x;
}

// find a bridge between vertices that connects hole with an outer ring and and link it
function eliminateHole(hole, outerNode) {
    var bridge = findHoleBridge(hole, outerNode);
    if (!bridge) {
        return outerNode;
    }

    var bridgeReverse = splitPolygon(bridge, hole);

    // filter collinear points around the cuts
    filterPoints(bridgeReverse, bridgeReverse.next);
    return filterPoints(bridge, bridge.next);
}

// David Eberly's algorithm for finding a bridge between hole and outer polygon
function findHoleBridge(hole, outerNode) {
    var p = outerNode,
        hx = hole.x,
        hy = hole.y,
        qx = -Infinity,
        m;

    // find a segment intersected by a ray from the hole's leftmost point to the left;
    // segment's endpoint with lesser x will be potential connection point
    do {
        if (hy <= p.y && hy >= p.next.y && p.next.y !== p.y) {
            var x = p.x + (hy - p.y) * (p.next.x - p.x) / (p.next.y - p.y);
            if (x <= hx && x > qx) {
                qx = x;
                m = p.x < p.next.x ? p : p.next;
                if (x === hx) return m; // hole touches outer segment; pick leftmost endpoint
            }
        }
        p = p.next;
    } while (p !== outerNode);

    if (!m) return null;

    // look for points inside the triangle of hole point, segment intersection and endpoint;
    // if there are no points found, we have a valid connection;
    // otherwise choose the point of the minimum angle with the ray as connection point

    var stop = m,
        mx = m.x,
        my = m.y,
        tanMin = Infinity,
        tan;

    p = m;

    do {
        if (hx >= p.x && p.x >= mx && hx !== p.x &&
                pointInTriangle(hy < my ? hx : qx, hy, mx, my, hy < my ? qx : hx, hy, p.x, p.y)) {

            tan = Math.abs(hy - p.y) / (hx - p.x); // tangential

            if (locallyInside(p, hole) &&
                (tan < tanMin || (tan === tanMin && (p.x > m.x || (p.x === m.x && sectorContainsSector(m, p)))))) {
                m = p;
                tanMin = tan;
            }
        }

        p = p.next;
    } while (p !== stop);

    return m;
}

// whether sector in vertex m contains sector in vertex p in the same coordinates
function sectorContainsSector(m, p) {
    return area(m.prev, m, p.prev) < 0 && area(p.next, m, m.next) < 0;
}

// interlink polygon nodes in z-order
function indexCurve(start, minX, minY, invSize) {
    var p = start;
    do {
        if (p.z === 0) p.z = zOrder(p.x, p.y, minX, minY, invSize);
        p.prevZ = p.prev;
        p.nextZ = p.next;
        p = p.next;
    } while (p !== start);

    p.prevZ.nextZ = null;
    p.prevZ = null;

    sortLinked(p);
}

// Simon Tatham's linked list merge sort algorithm
// http://www.chiark.greenend.org.uk/~sgtatham/algorithms/listsort.html
function sortLinked(list) {
    var i, p, q, e, tail, numMerges, pSize, qSize,
        inSize = 1;

    do {
        p = list;
        list = null;
        tail = null;
        numMerges = 0;

        while (p) {
            numMerges++;
            q = p;
            pSize = 0;
            for (i = 0; i < inSize; i++) {
                pSize++;
                q = q.nextZ;
                if (!q) break;
            }
            qSize = inSize;

            while (pSize > 0 || (qSize > 0 && q)) {

                if (pSize !== 0 && (qSize === 0 || !q || p.z <= q.z)) {
                    e = p;
                    p = p.nextZ;
                    pSize--;
                } else {
                    e = q;
                    q = q.nextZ;
                    qSize--;
                }

                if (tail) tail.nextZ = e;
                else list = e;

                e.prevZ = tail;
                tail = e;
            }

            p = q;
        }

        tail.nextZ = null;
        inSize *= 2;

    } while (numMerges > 1);

    return list;
}

// z-order of a point given coords and inverse of the longer side of data bbox
function zOrder(x, y, minX, minY, invSize) {
    // coords are transformed into non-negative 15-bit integer range
    x = (x - minX) * invSize | 0;
    y = (y - minY) * invSize | 0;

    x = (x | (x << 8)) & 0x00FF00FF;
    x = (x | (x << 4)) & 0x0F0F0F0F;
    x = (x | (x << 2)) & 0x33333333;
    x = (x | (x << 1)) & 0x55555555;

    y = (y | (y << 8)) & 0x00FF00FF;
    y = (y | (y << 4)) & 0x0F0F0F0F;
    y = (y | (y << 2)) & 0x33333333;
    y = (y | (y << 1)) & 0x55555555;

    return x | (y << 1);
}

// find the leftmost node of a polygon ring
function getLeftmost(start) {
    var p = start,
        leftmost = start;
    do {
        if (p.x < leftmost.x || (p.x === leftmost.x && p.y < leftmost.y)) leftmost = p;
        p = p.next;
    } while (p !== start);

    return leftmost;
}

// check if a point lies within a convex triangle
function pointInTriangle(ax, ay, bx, by, cx, cy, px, py) {
    return (cx - px) * (ay - py) >= (ax - px) * (cy - py) &&
           (ax - px) * (by - py) >= (bx - px) * (ay - py) &&
           (bx - px) * (cy - py) >= (cx - px) * (by - py);
}

// check if a diagonal between two polygon nodes is valid (lies in polygon interior)
function isValidDiagonal(a, b) {
    return a.next.i !== b.i && a.prev.i !== b.i && !intersectsPolygon(a, b) && // dones't intersect other edges
           (locallyInside(a, b) && locallyInside(b, a) && middleInside(a, b) && // locally visible
            (area(a.prev, a, b.prev) || area(a, b.prev, b)) || // does not create opposite-facing sectors
            equals(a, b) && area(a.prev, a, a.next) > 0 && area(b.prev, b, b.next) > 0); // special zero-length case
}

// signed area of a triangle
function area(p, q, r) {
    return (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
}

// check if two points are equal
function equals(p1, p2) {
    return p1.x === p2.x && p1.y === p2.y;
}

// check if two segments intersect
function intersects(p1, q1, p2, q2) {
    var o1 = sign(area(p1, q1, p2));
    var o2 = sign(area(p1, q1, q2));
    var o3 = sign(area(p2, q2, p1));
    var o4 = sign(area(p2, q2, q1));

    if (o1 !== o2 && o3 !== o4) return true; // general case

    if (o1 === 0 && onSegment(p1, p2, q1)) return true; // p1, q1 and p2 are collinear and p2 lies on p1q1
    if (o2 === 0 && onSegment(p1, q2, q1)) return true; // p1, q1 and q2 are collinear and q2 lies on p1q1
    if (o3 === 0 && onSegment(p2, p1, q2)) return true; // p2, q2 and p1 are collinear and p1 lies on p2q2
    if (o4 === 0 && onSegment(p2, q1, q2)) return true; // p2, q2 and q1 are collinear and q1 lies on p2q2

    return false;
}

// for collinear points p, q, r, check if point q lies on segment pr
function onSegment(p, q, r) {
    return q.x <= Math.max(p.x, r.x) && q.x >= Math.min(p.x, r.x) && q.y <= Math.max(p.y, r.y) && q.y >= Math.min(p.y, r.y);
}

function sign(num) {
    return num > 0 ? 1 : num < 0 ? -1 : 0;
}

// check if a polygon diagonal intersects any polygon segments
function intersectsPolygon(a, b) {
    var p = a;
    do {
        if (p.i !== a.i && p.next.i !== a.i && p.i !== b.i && p.next.i !== b.i &&
                intersects(p, p.next, a, b)) return true;
        p = p.next;
    } while (p !== a);

    return false;
}

// check if a polygon diagonal is locally inside the polygon
function locallyInside(a, b) {
    return area(a.prev, a, a.next) < 0 ?
        area(a, b, a.next) >= 0 && area(a, a.prev, b) >= 0 :
        area(a, b, a.prev) < 0 || area(a, a.next, b) < 0;
}

// check if the middle point of a polygon diagonal is inside the polygon
function middleInside(a, b) {
    var p = a,
        inside = false,
        px = (a.x + b.x) / 2,
        py = (a.y + b.y) / 2;
    do {
        if (((p.y > py) !== (p.next.y > py)) && p.next.y !== p.y &&
                (px < (p.next.x - p.x) * (py - p.y) / (p.next.y - p.y) + p.x))
            inside = !inside;
        p = p.next;
    } while (p !== a);

    return inside;
}

// link two polygon vertices with a bridge; if the vertices belong to the same ring, it splits polygon into two;
// if one belongs to the outer ring and another to a hole, it merges it into a single ring
function splitPolygon(a, b) {
    var a2 = new Node(a.i, a.x, a.y),
        b2 = new Node(b.i, b.x, b.y),
        an = a.next,
        bp = b.prev;

    a.next = b;
    b.prev = a;

    a2.next = an;
    an.prev = a2;

    b2.next = a2;
    a2.prev = b2;

    bp.next = b2;
    b2.prev = bp;

    return b2;
}

// create a node and optionally link it with previous one (in a circular doubly linked list)
function insertNode(i, x, y, last) {
    var p = new Node(i, x, y);

    if (!last) {
        p.prev = p;
        p.next = p;

    } else {
        p.next = last.next;
        p.prev = last;
        last.next.prev = p;
        last.next = p;
    }
    return p;
}

function removeNode(p) {
    p.next.prev = p.prev;
    p.prev.next = p.next;

    if (p.prevZ) p.prevZ.nextZ = p.nextZ;
    if (p.nextZ) p.nextZ.prevZ = p.prevZ;
}

function Node(i, x, y) {
    // vertex index in coordinates array
    this.i = i;

    // vertex coordinates
    this.x = x;
    this.y = y;

    // previous and next vertex nodes in a polygon ring
    this.prev = null;
    this.next = null;

    // z-order curve value
    this.z = 0;

    // previous and next nodes in z-order
    this.prevZ = null;
    this.nextZ = null;

    // indicates whether this is a steiner point
    this.steiner = false;
}

// return a percentage difference between the polygon area and its triangulation area;
// used to verify correctness of triangulation
earcut.deviation = function (data, holeIndices, dim, triangles) {
    var hasHoles = holeIndices && holeIndices.length;
    var outerLen = hasHoles ? holeIndices[0] * dim : data.length;

    var polygonArea = Math.abs(signedArea(data, 0, outerLen, dim));
    if (hasHoles) {
        for (var i = 0, len = holeIndices.length; i < len; i++) {
            var start = holeIndices[i] * dim;
            var end = i < len - 1 ? holeIndices[i + 1] * dim : data.length;
            polygonArea -= Math.abs(signedArea(data, start, end, dim));
        }
    }

    var trianglesArea = 0;
    for (i = 0; i < triangles.length; i += 3) {
        var a = triangles[i] * dim;
        var b = triangles[i + 1] * dim;
        var c = triangles[i + 2] * dim;
        trianglesArea += Math.abs(
            (data[a] - data[c]) * (data[b + 1] - data[a + 1]) -
            (data[a] - data[b]) * (data[c + 1] - data[a + 1]));
    }

    return polygonArea === 0 && trianglesArea === 0 ? 0 :
        Math.abs((trianglesArea - polygonArea) / polygonArea);
};

function signedArea(data, start, end, dim) {
    var sum = 0;
    for (var i = start, j = end - dim; i < end; i += dim) {
        sum += (data[j] - data[i]) * (data[i + 1] + data[j + 1]);
        j = i;
    }
    return sum;
}

// turn a polygon in a multi-dimensional array form (e.g. as in GeoJSON) into a form Earcut accepts
earcut.flatten = function (data) {
    var dim = data[0][0].length,
        result = {vertices: [], holes: [], dimensions: dim},
        holeIndex = 0;

    for (var i = 0; i < data.length; i++) {
        for (var j = 0; j < data[i].length; j++) {
            for (var d = 0; d < dim; d++) result.vertices.push(data[i][j][d]);
        }
        if (i > 0) {
            holeIndex += data[i - 1].length;
            result.holes.push(holeIndex);
        }
    }
    return result;
};

return module.exports.default||module.exports})();
const PI=Math.PI,cos=Math.cos,sin=Math.sin,abs=Math.abs,hyp=Math.hypot,TAU=PI*2;
/* ---------- matrices, column major ---------- */
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
const Tm=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
const Rz=a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1];
const Rx=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1];
const Ry=a=>[cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,0,0,0,1];
function axis(x,y,z,a){const c=cos(a),s=sin(a),t=1-c;return[t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1]}
const ap=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const nrm=v=>{const l=hyp(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/* ---------- solids: flat lists of triangle corners ---------- */
const area=p=>{let s=0;for(let i=0,n=p.length;i<n;i++){const a=p[i],b=p[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const wind=(p,ccw)=>(area(p)>0)===ccw?p:p.slice().reverse();
function extrude(outer,holes,z0,z1){
  const rings=[wind(outer,true),...(holes||[]).map(h=>wind(h,false))],flat=[],hi=[],P=[];let o=[];
  rings.forEach((r,i)=>{if(i)hi.push(flat.length/2);r.forEach(p=>{flat.push(p[0],p[1]);P.push(p)})});
  const ix=earcut(flat,hi.length?hi:null);
  for(let i=0;i<ix.length;i+=3){let a=P[ix[i]],b=P[ix[i+1]],c=P[ix[i+2]];
    if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[b,c]=[c,b];
    o.push(a[0],a[1],z1,b[0],b[1],z1,c[0],c[1],z1,a[0],a[1],z0,c[0],c[1],z0,b[0],b[1],z0)}
  for(const r of rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];
    o.push(a[0],a[1],z0,b[0],b[1],z0,b[0],b[1],z1,a[0],a[1],z0,b[0],b[1],z1,a[0],a[1],z1)}
  return o}
function lathe(prof,seg){ /* closed [r,z] outline */
  prof=wind(prof,true);const o=[],n=prof.length;seg=seg||48;
  const t=(a,b,c)=>{if((a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2])||(b[0]===c[0]&&b[1]===c[1]&&b[2]===c[2])||(a[0]===c[0]&&a[1]===c[1]&&a[2]===c[2]))return;o.push(...a,...b,...c)};
  for(let i=0;i<n;i++){const p=prof[i],q=prof[(i+1)%n];if(p[0]===0&&q[0]===0)continue;
    for(let k=0;k<seg;k++){const u=TAU*k/seg,v=TAU*((k+1)%seg)/seg,cu=cos(u),su=sin(u),cv=cos(v),sv=sin(v);
      const a=[p[0]*cu,p[0]*su,p[1]],b=[p[0]*cv,p[0]*sv,p[1]],c=[q[0]*cv,q[0]*sv,q[1]],d=[q[0]*cu,q[0]*su,q[1]];t(a,b,c);t(a,c,d)}}
  return o}
const circ=(r,x,y,n)=>{const o=[];n=n||32;for(let i=0;i<n;i++)o.push([(x||0)+r*cos(TAU*i/n),(y||0)+r*sin(TAU*i/n)]);return o};
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const box=(x0,x1,y0,y1,z0,z1)=>extrude(rect(x0,y0,x1,y1),null,z0,z1);
const tube=(ri,ro,z0,z1,s)=>lathe(ri>0?[[ri,z0],[ro,z0],[ro,z1],[ri,z1]]:[[0,z0],[ro,z0],[ro,z1],[0,z1]],s);
const hex=(af,x,y)=>{const r=af/2/cos(PI/6),o=[];for(let i=0;i<6;i++)o.push([(x||0)+r*cos(PI/3*i),(y||0)+r*sin(PI/3*i)]);return o};
const ball=(r,n)=>{n=n||12;const p=[];for(let i=0;i<=n;i++){const a=-PI/2+PI*i/n;p.push([i===0||i===n?0:r*cos(a),r*sin(a)])}return lathe(p,24)};
function xf(t,m){const o=new Array(t.length);for(let i=0;i<t.length;i+=3){const p=ap(m,t[i],t[i+1],t[i+2]);o[i]=p[0];o[i+1]=p[1];o[i+2]=p[2]}return o}
const mv=(t,x,y,z)=>xf(t,Tm(x,y,z));
function flipX(t){const o=[];for(let i=0;i<t.length;i+=9)o.push(-t[i],t[i+1],t[i+2],-t[i+6],t[i+7],t[i+8],-t[i+3],t[i+4],t[i+5]);return o}
const cat=(...a)=>{const o=[];for(const t of a)for(let i=0;i<t.length;i++)o.push(t[i]);return o};
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i));
function gearPts(z,m,add,ded,slack){const a=PI/9,r=m*z/2,rb=r*cos(a),inv=t=>Math.tan(t)-t,tip=r+add*m,root=r-ded*m,h0=(PI*m/2+slack)/2/r+inv(a),R=[],H=[];
  const s=Math.max(rb,root);if(root<rb){R.push(root);H.push(h0)}
  for(let i=0;i<7;i++){const q=s+(tip-s)*i/6;R.push(q);H.push(h0-inv(Math.acos(Math.min(1,rb/q))))}
  const o=[];for(let k=0;k<z;k++){const c=PI/2+TAU*k/z;for(let i=0;i<R.length;i++)o.push([R[i]*cos(c-H[i]),R[i]*sin(c-H[i])]);for(let i=R.length-1;i>=0;i--)o.push([R[i]*cos(c+H[i]),R[i]*sin(c+H[i])])}return o}
/* ---------- item catalog ---------- */
/* Materials. d density g/cc, y yield MPa, u breaking strength MPa, h cut hatch, c 1 = numbers checked against a published table on 2026-12-31 */
const mt=(g,d,y,u,h,c,good,watch)=>({g,d,y,u,h,c,good,watch});
const MAT={
'Mild steel A36':mt('Steel',7.85,250,400,'steel',1,'Frames, brackets and plate. Cheap, easy to weld, cut and drill.','Rusts. Needs paint, galvanizing or another finish outdoors.'),
'1018 cold rolled steel':mt('Steel',7.87,370,440,'steel',0,'Machined pins, shafts and spacers with a smooth, accurate surface.','Rusts. Can warp when one side is machined off.'),
'4140 steel':mt('Steel',7.85,620,827,'steel',1,'Shafts and gears that take real load. Can be heat treated harder.','Preheat before welding. Rusts without a finish.'),
'5160 spring steel':mt('Steel',7.85,null,null,'steel',0,'Leaf and coil springs. Flexes and comes back.','Strength depends on the heat treatment, so ask for it on the order.'),
'52100 bearing steel':mt('Steel',7.81,null,null,'steel',0,'Bearing balls and races. Very hard and wears slowly.','Rusts if it runs dry. Not for welding.'),
'Class 8.8 bolt steel':mt('Steel',7.85,640,800,'steel',0,'Metric structural and car bolts.','Use matching nuts, and do not swap in a lower class.'),
'A307 bolt steel':mt('Steel',7.85,null,414,'steel',0,'Everyday inch size bolts for signs, timber and guardrail.','Not a high strength bolt. Galvanize it outdoors.'),
'A1011 grade 50 steel':mt('Steel',7.85,345,null,'steel',1,'Square sign posts, 12 gauge, galvanized inside and out.','Any cut end needs zinc put back on.'),
'Guardrail steel M180':mt('Steel',7.85,345,483,'steel',0,'Roadside W beam rail. Bends and holds to catch a car.','A bent rail has done its job. Replace it, do not straighten it.'),
'Galvanized culvert steel':mt('Steel',7.85,null,null,'steel',0,'Corrugated drain pipe under roads and driveways.','Salty or acid soil eats the zinc. Needs packed soil around it to hold its shape.'),
'Aluminized steel':mt('Steel',7.87,303,380,'steel',1,'Exhaust, furnace and oven parts. An aluminum and silicon coat handles heat to about 1250 F.','Cut edges and welds lose the coating.'),
'Galvanized sheet steel':mt('Steel',7.85,228,310,'steel',1,'Ducts, roofing and outdoor brackets. Zinc protects it from rust.','Welding it gives off toxic zinc fumes. Grind the zinc off first.'),
'Stainless 304':mt('Stainless',8.0,207,517,'steel',1,'Food, kitchen and general rust resistance.','Salt pits it. Threads can seize without lubricant.'),
'Stainless 316':mt('Stainless',8.0,207,517,'steel',1,'Salt water, pools and chemicals.','Costs more than 304. Threads can seize without lubricant.'),
'Stainless 430':mt('Stainless',7.8,207,414,'steel',1,'Trim and appliance panels. A magnet sticks to it.','Resists rust less than 304. Welds can turn brittle.'),
'Stainless 440C annealed':mt('Stainless',7.7,450,710,'steel',1,'The soft state, for machining before hardening.','Has to be hardened before it holds an edge.'),
'Stainless 440C hardened':mt('Stainless',7.7,1900,1970,'steel',1,'Knife blades, valve seats and bearings. About the hardest common stainless.','Brittle, hard to weld, and rusts sooner than 304.'),
'Gray cast iron class 30':mt('Cast iron',7.31,null,207,'iron',1,'Brake rotors, engine blocks and machine bases. Soaks up vibration and heat.','Brittle. Cracks instead of bending and is hard to weld.'),
'Ductile iron 65-45-12':mt('Cast iron',7.09,310,448,'iron',1,'Hubs, knuckles and pipe fittings. Bends a little before it breaks.','Heavy, and welding needs special care.'),
'Aluminum 5052-H32':mt('Aluminum',2.68,159,262,'alum',1,'Sheet metal that gets bent. Good near salt water.','Gummy to machine.'),
'Aluminum 5052-H38':mt('Aluminum',2.68,null,null,'alum',0,'Flat road sign blanks. Harder than H32 sheet.','Cracks on tight bends, so use it flat.'),
'Aluminum 6061-T6':mt('Aluminum',2.71,241,262,'alum',1,'Housings, plates and frames. Light and machines well.','Loses much of its strength next to a weld. Can crack on tight bends.'),
'Aluminum 7075-T6':mt('Aluminum',2.8,469,538,'alum',1,'Aircraft and high strength parts.','Not for ordinary welding. Corrodes sooner than 6061.'),
'Brass C360':mt('Copper alloys',8.5,null,null,'brass',0,'Fittings and turned parts. Machines easiest of all.','Contains lead, so not for drinking water.'),
'Bronze C932':mt('Copper alloys',8.8,130,240,'brass',1,'Bushings and thrust washers. Slides against steel.','Needs oil or grease. Contains lead.'),
'Copper C110':mt('Copper alloys',8.94,null,null,'brass',0,'Wire, bus bar and heat spreaders.','Soft, and costs a lot for its weight.'),
'Titanium grade 5':mt('Titanium',4.43,827,896,'steel',1,'Strong as good steel at a bit over half the weight.','Expensive. Chips can catch fire, and welding needs argon.'),
'Pressure treated pine':mt('Wood',.56,null,null,'wood',0,'Decks, sills and anything near the ground. Above ground is UC3B, touching the ground is UC4A or higher.','Use fasteners rated for treated wood, hot dip galvanized or stainless. Do not burn it.'),
'SPF lumber':mt('Wood',.42,null,null,'wood',0,'Indoor framing: studs, plates and rafters.','Rots if it stays wet. Spans come from a span table.'),
'Douglas fir':mt('Wood',.5,null,null,'wood',0,'Beams, joists and headers. Stiff for its weight.','Rots if it stays wet. Spans come from a span table.'),
'Plywood':mt('Wood',.6,null,null,'wood',0,'Floors, walls and boxes. Strong both ways.','Use exterior glue outdoors and seal the edges.'),
'White oak':mt('Wood',.75,null,null,'wood',0,'Furniture and trim. Hard and resists water.','Heavy. Stains black where it touches plain steel.'),
'PVC':mt('Plastic',1.4,null,null,'plas',0,'Cold water, drains and conduit. Glues together.','Not for hot water or compressed air. It can shatter.'),
'CPVC':mt('Plastic',1.55,null,null,'plas',0,'Hot and cold water pipe.','Brittle with age. Needs its own glue.'),
'ABS':mt('Plastic',1.05,null,null,'plas',0,'Enclosures, drain pipe and 3D prints. Tough.','Sunlight weakens it.'),
'PETG':mt('Plastic',1.27,null,null,'plas',0,'3D prints that need some flex and heat resistance over PLA.','Softens in a hot car.'),
'PLA':mt('Plastic',1.24,null,null,'plas',0,'3D printed models and fixtures.','Softens early in heat. Not for a hot car.'),
'Nylon':mt('Plastic',1.14,null,null,'plas',0,'Gears, bushings and rollers. Slides well and takes wear.','Soaks up water and swells.'),
'HDPE':mt('Plastic',.95,null,null,'plas',0,'Cutting boards, tanks and liners. Shrugs off chemicals.','Glue and paint will not stick.'),
'Polycarbonate':mt('Plastic',1.2,null,null,'plas',0,'Guards and windows. Very hard to break.','Scratches. Solvents crack it.'),
'Nitrile rubber':mt('Rubber',1.2,null,null,'plas',0,'O rings and gaskets around oil and fuel.','Sunlight and ozone crack it.'),
'EPDM rubber':mt('Rubber',1.15,null,null,'plas',0,'Weather seals, roof and coolant hose.','Oil and fuel ruin it.'),
'Friction compound':mt('Other',2.5,null,null,'plas',0,'Brake pads and clutches.','Exact mix depends on the maker.'),
'Reflective sheeting':mt('Other',1.4,null,null,'plas',0,'Sign faces that light up in headlights.','Fades over the years. The brightness type is picked by the road agency.'),
'Concrete':mt('Other',2.4,null,null,'conc',0,'Footings and slabs. Strong when squeezed.','Weak when pulled, so it needs rebar.'),
'Glass':mt('Other',2.5,null,null,'glas',0,'Windows and sight glasses.','Use tempered where people can hit it.'),
Steel:mt('Grade not picked',7.85,null,null,'steel',0,'Pick a grade to get real numbers.','Strength depends on the grade.'),
'Cast iron':mt('Grade not picked',7.2,null,null,'iron',0,'Pick a grade to get real numbers.','Brittle in most grades.'),
Aluminum:mt('Grade not picked',2.7,null,null,'alum',0,'Pick a grade to get real numbers.','Strength depends on the grade.'),
Bronze:mt('Grade not picked',8.8,null,null,'brass',0,'Pick a grade to get real numbers.','Strength depends on the grade.'),
Copper:mt('Grade not picked',8.96,null,null,'brass',0,'Pick a grade to get real numbers.','Soft.'),
Titanium:mt('Grade not picked',4.43,null,null,'steel',0,'Pick a grade to get real numbers.','Strength depends on the grade.'),
Wood:mt('Grade not picked',.5,null,null,'wood',0,'Pick a kind to get real notes.','Rots if it stays wet.'),
Plastic:mt('Grade not picked',1.05,null,null,'plas',0,'Pick a kind to get real notes.','Heat softens it.'),
Rubber:mt('Grade not picked',1.2,null,null,'plas',0,'Pick a kind to get real notes.','Oil ruins some kinds.')};
const DEN={};for(const k in MAT)DEN[k]=MAT[k].d;
const FIN={Steel:['Hot dip galvanized','Zinc plated','Powder coated','Painted','Primer only','Black oxide','Chrome plated','Oiled'],Stainless:['Passivated','Brushed','Polished'],'Cast iron':['Painted','Powder coated','Oiled'],Aluminum:['Anodized','Hard anodized','Powder coated','Painted','Polished'],'Copper alloys':['Polished','Clear coated','Tin plated'],Titanium:['Anodized','Polished'],Wood:['Painted','Stained and sealed','Oiled','Clear coated'],Plastic:['Painted','Sanded smooth'],Rubber:[],Other:['Painted','Sealed'],'Grade not picked':['Painted','Powder coated']};
const DEFM={rotor:{'*':'Gray cast iron class 30','Pad lining':'Friction compound','Pad backing plate':'Mild steel A36'},hub:{'*':'4140 steel','Wheel studs':'Class 8.8 bolt steel','Bearing balls':'52100 bearing steel','Bearing outer ring':'52100 bearing steel','Knuckle mount':'Ductile iron 65-45-12'},spring:{'*':'5160 spring steel'},planet:{'*':'4140 steel',Housing:'Aluminum 6061-T6',Cover:'Aluminum 6061-T6'},gears:{'*':'4140 steel'},bearing:{'*':'52100 bearing steel'},bolt:{'*':'Class 8.8 bolt steel','Flat washer':'Mild steel A36'},hinge:{'*':'Mild steel A36'},sign:{},rail:{},culvert:{},enclosure:{'*':'ABS','Lid screws':'Stainless 304'},cabin:{'*':'SPF lumber','Floor joists':'Pressure treated pine','Rim joists':'Pressure treated pine','Floor deck':'Plywood'}};
const f1=v=>String(Math.round(v*10)/10);
const M={3:[.5,5.5,2,2.4,7,.5],4:[.7,7,2.8,3.2,9,.8],5:[.8,8,3.5,4.7,10,1],6:[1,10,4,5.2,12,1.6],8:[1.25,13,5.3,6.8,16,1.6],10:[1.5,16,6.4,8.4,20,2],12:[1.75,18,7.5,10.8,24,2.5],14:[2,21,8.8,12.8,28,2.5],16:[2,24,10,14.8,30,3],20:[2.5,30,12.5,18,37,3],24:[3,36,15,21.5,44,4],30:[3.5,46,18.7,25.6,56,4]};
const msize=d=>+Object.keys(M).reduce((a,b)=>abs(b-d)<abs(a-d)?b:a);
function boltMesh(d,L){const[p,af,k]=M[d],r=d/2,rt=r-.6134*p,b=Math.min(L-p,2*d+6),pr=[[0,0],[rt,0]];let z=0;
  while(z+p<=b+1e-6){pr.push([r,z+p/2],[rt,z+p]);z+=p}
  pr.push([r,z+p*.4],[r,L],[0,L]);return cat(lathe(pr,28),extrude(hex(af),null,L,L+k))}
/* P(name, material, size, explode vector, meshes, motion) : one row in the parts list */
const P=(n,m,s,e,g,a)=>({n,m,s,e,g:g.map((t,i)=>({t,a:a?(x=>a(x,i)):null}))});
const spin=w=>t=>Rz(t*w);
const C={
 rotor:{n:'Brake rotor and pads',c:'Car',face:1,d:[['dia','Rotor diameter',300,180,420],['th','Rotor thickness',24,14,40],['hat','Hat diameter',160,110,240],['hh','Hat height',46,25,80],['n','Lug holes',5,3,8],['bc','Lug circle',114.3,80,180],['cb','Center bore',64,30,110]],
  b(p){const R=p.dia/2,hr=Math.min(p.hat/2,R-35),t=p.th*.3,z=p.th/2,w=7,bc=Math.min(p.bc/2,hr-w-9),cb=Math.min(p.cb/2,bc-9),H=Math.max(p.hh,z+w+2),s=spin(1),nv=36;
   const sec=(a,b)=>{const q=[];for(let i=0;i<=16;i++){const u=PI/3+PI/3*i/16;q.push([b*cos(u),b*sin(u)])}for(let i=16;i>=0;i--){const u=PI/3+PI/3*i/16;q.push([a*cos(u),a*sin(u)])}return q};
   return[P('Outboard face','Cast iron',`Ø${f1(R*2)} X ${f1(t)}`,[0,0,55],[tube(hr,R,z-t,z,72)],s),P('Cooling vanes','Cast iron',`${nv} VANES, ${f1(p.th-2*t)} HIGH`,[0,0,0],[cat(...rep(nv,i=>xf(box(hr+4,R-3,-2.5,2.5,-z+t,z-t),Rz(TAU*i/nv))))],s),P('Inboard face','Cast iron',`Ø${f1(R*2)} X ${f1(t)}`,[0,0,-55],[tube(hr,R,-z,-z+t,72)],s),
   P('Hat','Cast iron',`Ø${f1(hr*2)} X ${f1(H+z)}`,[0,0,120],[cat(tube(hr-w,hr,-z,H,64),extrude(circ(hr-w,0,0,64),[circ(cb,0,0,48),...rep(p.n,i=>circ(6.5,bc*cos(TAU*i/p.n+PI/2),bc*sin(TAU*i/p.n+PI/2),20))],H-w,H))],s),
   P('Pad lining','Friction compound',`10 THICK`,[0,0,0],[extrude(sec(hr+8,R-3),null,z+.5,z+10.5),extrude(sec(hr+8,R-3),null,-z-10.5,-z-.5)].map((g,i)=>g),null),
   P('Pad backing plate','Steel','5 THICK',[0,0,0],[extrude(sec(hr+4,R),null,z+10.5,z+15.5),extrude(sec(hr+4,R),null,-z-15.5,-z-10.5)],null)].map((q,i)=>{if(i>3)q.g.forEach((g,k)=>g.e=[0,90,(k?-1:1)*(i===4?75:110)]);return q})},
  note:p=>['LUG PATTERN '+p.n+' X '+f1(p.bc)]},
 hub:{n:'Wheel hub and bearing',c:'Car',face:1,d:[['fd','Flange diameter',140,110,220],['n','Wheel studs',5,3,8],['bc','Stud circle',114.3,90,180],['sd','Stud diameter',12,10,16],['sl','Stud length',40,25,70]],
  b(p){const br=p.bc/2,F=Math.max(p.fd/2,br+p.sd/2+4),k=Math.min(1,(br-p.sd/2-5)/46),s=spin(1),an=i=>TAU*i/p.n+PI/2,bo=13*k;
   const studs=rep(p.n,i=>mv(cat(tube(0,p.sd/2,-.01,p.sl,24),tube(0,p.sd/2+3,-6,0,24)),br*cos(an(i)),br*sin(an(i)),0)),rb=31*k,nb=Math.floor(PI/Math.asin(6*k/rb)*.92);
   return[P('Wheel studs','Steel',`M${f1(p.sd)} X ${f1(p.sl)}`,[0,0,-38],studs,s),P('Hub flange','Steel',`Ø${f1(F*2)} X 10`,[0,0,45],[cat(extrude(circ(F,0,0,72),[circ(bo,0,0,32),...rep(p.n,i=>circ(p.sd/2+.02,br*cos(an(i)),br*sin(an(i)),24))],0,10),tube(bo,30*k,10,20))],s),
   P('Spindle','Steel',`Ø${f1(50*k)} X 55`,[0,0,20],[tube(bo,25*k,-55,0)],s),P('Bearing balls','Steel',`Ø${f1(12*k)}`,[0,0,-75],rep(nb*2,i=>mv(ball(6*k,8),rb*cos(TAU*i/nb),rb*sin(TAU*i/nb),i<nb?-16:-40)),spin(25/62)),
   P('Bearing outer ring','Steel',`Ø${f1(92*k)} X 44`,[0,0,-150],[tube(37*k,46*k,-50,-6)]),P('Knuckle mount','Steel',`Ø${f1(136*k)} X 12, 4 HOLES`,[0,0,-205],[extrude(circ(68*k,0,0,64),[circ(46*k,0,0,48),...rep(4,i=>circ(6*k,57*k*cos(PI/4+PI/2*i),57*k*sin(PI/4+PI/2*i),20))],-34,-22)])]},
  note:p=>['STUD PATTERN '+p.n+' X '+f1(p.bc)]},
 spring:{n:'Coil spring',c:'Car',d:[['wd','Wire diameter',12,1,25],['cd','Coil diameter',120,10,250],['n','Active coils',7,2,16],['fl','Free length',330,20,600]],
  b(p){const r=Math.min(p.wd,p.cd*.4)/2,R=p.cd/2-r,N=Math.round(p.n*28),K=12,H=Math.max(p.fl-2*r,p.n*2*r*1.05),pit=H/p.n,o=[],ring=[];
   for(let i=0;i<=N;i++){const a=TAU*i/28,c=[R*cos(a),R*sin(a),r+H*i/N],t=nrm([-R*sin(a),R*cos(a),pit/TAU]),u=[cos(a),sin(a),0],v=cross(t,u);ring.push(rep(K,k=>{const b=TAU*k/K;return[0,1,2].map(j=>c[j]+r*(u[j]*cos(b)+v[j]*sin(b)))}))}
   for(let i=0;i<N;i++)for(let k=0;k<K;k++){const A=ring[i][k],B=ring[i][(k+1)%K],Q=ring[i+1][(k+1)%K],D=ring[i+1][k];o.push(...A,...Q,...B,...A,...D,...Q)}
   for(let k=1;k<K-1;k++){o.push(...ring[0][0],...ring[0][k],...ring[0][k+1],...ring[N][0],...ring[N][k+1],...ring[N][k])}
   return[P('Coil spring','Steel',`Ø${f1(p.wd)} WIRE, Ø${f1(p.cd)} OUTSIDE`,[0,0,0],[o])]},
  note:p=>{const D=p.cd-p.wd;return['SPRING RATE '+f1(79000*p.wd**4/(8*D**3*p.n))+' N/MM (STEEL)']}},
 planet:{n:'Planetary gearbox',c:'Gears',face:1,d:[['zs','Sun teeth',18,12,30],['zp','Planet teeth',27,12,36],['m','Tooth module',2,1,5,.5],['w','Gear width',20,6,60]],
  fix(p){while((p.zs+p.zs+2*p.zp)%3)p.zp++},
  b(p){const{zs,zp,m,w}=p,zr=zs+2*zp,c=m*(zs+zp)/2,bl=-.05*m,rp=m*zp/2,bore=Math.max(2,rp*.28),sh=m*zs*.28,RO=m*zr/2+4*m,RH=RO+7*m+6;
   const sun=gearPts(zs,m,1,1.25,bl),pl=gearPts(zp,m,1,1.25,bl),sp=gearPts(zr,m,1.25,1,-bl),A=[90,210,330].map(a=>a*PI/180),car=t=>t*zs/(zs+zr);
   const ct=w*.35,pz=(t,i)=>mul(Rz(car(t)),I());const bolts=rep(8,i=>TAU*i/8+PI/8),hr=RO+3.5*m+3;
   return[P('Sun gear and input shaft','Steel',`${zs} TEETH`,[0,0,w*9],[xf(cat(extrude(sun,null,0,w),tube(0,sh,w,w*2.6)),Rz(zp%2?0:PI/zs))],spin(1)),
    P('Planet gears','Steel',`${zp} TEETH`,[0,0,w*3.2],A.map(a=>mv(xf(extrude(pl,[circ(bore+.05,0,0,24)],0,w),Rz((a-PI/2)*(1+zs/zp))),c*cos(a),c*sin(a),0)),(t,i)=>{const a=A[i],x=c*cos(a),y=c*sin(a),cr=car(t);return mul(Rz(cr),mul(Tm(x,y,0),mul(Rz(-(t-cr)*zs/zp),Tm(-x,-y,0))))}),
    P('Planet pins','Steel',`Ø${f1(bore*2)} X ${f1(w+ct+1)}`,[0,0,w*.9],A.map(a=>mv(tube(0,bore,-1-ct,w,24),c*cos(a),c*sin(a),0)),t=>Rz(car(t))),
    P('Ring gear','Steel',`${zr} TEETH, Ø${f1(RO*2)}`,[0,0,w*6],[extrude(circ(RO,0,0,96),[sp],0,w)]),
    P('Carrier and output shaft','Steel',`Ø${f1((c+bore*2)*2)}`,[0,0,-w*2],[cat(extrude(circ(c+bore*2,0,0,72),A.map(a=>circ(bore+.01,c*cos(a),c*sin(a),24)),-1-ct,-1),tube(0,sh*1.3,-1-ct-w*1.8,-1-ct))],t=>Rz(car(t))),
    P('Housing','Aluminum',`Ø${f1(RH*2)}`,[0,0,-w*6.5],[cat(extrude(circ(RH,0,0,96),[circ(RO+.05,0,0,96),...bolts.map(a=>circ(m*.9+1.2,hr*cos(a),hr*sin(a),20))],-ct-3,w),tube(sh*1.3+.2,RH,-ct-3-w*.4,-ct-3,96))]),
    P('Cover','Aluminum',`Ø${f1(RH*2)}`,[0,0,w*14],[extrude(circ(RH,0,0,96),[circ(sh+.2,0,0,48),...bolts.map(a=>circ(m*.9+1.2,hr*cos(a),hr*sin(a),20))],w+1,w*1.35+1)])]},
  note:p=>['RATIO '+f1(1+(p.zs+2*p.zp)/p.zs)+' TO 1, RING HELD STILL','RING TEETH '+(p.zs+2*p.zp)]},
 gears:{n:'Gear pair',c:'Gears',face:1,d:[['a','Small gear teeth',16,10,60],['z','Large gear teeth',36,10,90],['m','Tooth module',3,1,8,.5],['w','Gear width',18,4,80],['bo','Shaft diameter',14,3,60]],
  b(p){const{a,z,m,w}=p,c=m*(a+z)/2,bl=-.05*m,g=(n,ph,r)=>xf(extrude(gearPts(n,m,1,1.25,bl),[circ(r,0,0,32)],0,w),Rz(ph)),r1=Math.min(p.bo/2,m*(a/2-1.25)-1.5*m*.7),r2=Math.min(p.bo/2,m*(z/2-1.25)-m);
   const A=t=>Rz(t),B=t=>mul(Tm(c,0,0),mul(Rz(-t*a/z),Tm(-c,0,0)));
   return[P('Small gear','Steel',`${a} TEETH`,[0,0,w*2],[g(a,-PI/2,r1+.02)],A),P('Small shaft','Steel',`Ø${f1(r1*2)} X ${f1(w*3)}`,[0,0,0],[tube(0,r1,-w,w*2,32)],A),P('Large gear','Steel',`${z} TEETH`,[0,0,w*2],[mv(g(z,PI/2+PI/z,r2+.02),c,0,0)],B),P('Large shaft','Steel',`Ø${f1(r2*2)} X ${f1(w*3)}`,[0,0,0],[mv(tube(0,r2,-w,w*2,32),c,0,0)],B)]},
  note:p=>['RATIO '+Math.round(p.z/p.a*100)/100+' TO 1','SHAFT CENTERS '+f1(p.m*(p.a+p.z)/2)+' MM']},
 bearing:{n:'Ball bearing',c:'Gears',face:1,d:[['id','Inside diameter',30,4,150],['od','Outside diameter',62,10,260],['w','Width',16,3,60]],
  fix(p){p.od=Math.max(p.od,p.id*1.25+4)},
  b(p){const a=p.id/2,b=p.od/2,rm=(a+b)/2,r=Math.min(.3*(b-a),.42*p.w),q=r*1.03,g=Math.sqrt(q*q-.16*r*r),n=Math.floor(PI/Math.asin(r/rm)*.78),h=p.w/2,i1=rm-.4*r,o1=rm+.4*r,th=Math.asin(g/q),arc=s=>rep(11,i=>{const u=-th+2*th*i/10;return[rm+s*q*cos(u),h+q*sin(u)]});
   return[P('Inner ring','Steel',`Ø${f1(p.id)} BORE`,[0,0,p.w*1.5],[lathe([[a,0],[i1,0],...arc(-1),[i1,p.w],[a,p.w]],56)],spin(1)),P('Balls','Steel',`Ø${f1(r*2)}`,[0,0,0],rep(n,i=>mv(ball(r),rm*cos(TAU*i/n),rm*sin(TAU*i/n),h)),spin((rm-r)/(2*rm))),P('Outer ring','Steel',`Ø${f1(p.od)} OUTSIDE`,[0,0,-p.w*1.5],[lathe([[o1,0],[b,0],[b,p.w],[o1,p.w],...arc(1).reverse()],56)])]}},
 bolt:{n:'Bolt, nut and washer',c:'Hardware',d:[['d','Thread size M',12,3,30],['L','Bolt length',60,8,200]],
  fix(p){p.d=msize(p.d);p.L=Math.max(p.L,Math.ceil(M[p.d][3]+M[p.d][5]+M[p.d][0]*3))},
  b(p){const d=p.d,[pt,af,k,nh,wo,wt]=M[d],z=pt*2;return[P('Hex bolt','Steel',`M${d} X ${f1(p.L)}, ${af} WRENCH`,[0,0,p.L*.9],[boltMesh(d,p.L)]),P('Flat washer','Steel',`Ø${wo} X ${wt}`,[0,0,p.L*.35],[tube(d/2+.3+d*.02,wo/2,z+nh,z+nh+wt,40)]),P('Hex nut','Steel',`M${d}, ${af} WRENCH`,[0,0,0],[extrude(hex(af),[circ(d/2+.02,0,0,28)],z,z+nh)])]},
  note:p=>['THREAD PITCH '+M[p.d][0]+' MM, DRAWN AS RINGS']},
 hinge:{n:'Butt hinge',c:'Hardware',d:[['h','Height',100,20,300],['w','Leaf width',45,12,150],['t','Leaf thickness',3,1,10],['pd','Pin diameter',8,2,24],['k','Knuckles',5,3,9,2]],
  b(p){const{h,w,t}=p,r=p.pd/2,K=r+.15+t,s=h/p.k,x0=K+.6,holes=rep(3,i=>circ(Math.min(3.2,w*.09),x0+(w-x0)*(i%2?.35:.65),h*(.16+.34*i),20)),kn=(j)=>{const own=rep(p.k,i=>i).filter(i=>i%2===j);return own.map(i=>cat(tube(r+.15,K,i*s+.15,(i+1)*s-.15,32),box(Math.sqrt(K*K-(K-t)*(K-t)),x0,-K,-K+t,i*s+.15,(i+1)*s-.15)))};
   const plate=xf(extrude(rect(x0,0,Math.max(w,x0+8),h),holes,K-t,K),Rx(PI/2));
   return[P('Fixed leaf','Steel',`${f1(w)} X ${f1(h)} X ${f1(t)}`,[w,0,0],[cat(plate,...kn(0))]),P('Swing leaf','Steel',`${f1(w)} X ${f1(h)} X ${f1(t)}`,[-w,0,0],[flipX(cat(plate,...kn(1)))],u=>Rz(.78*(1-cos(u)))),P('Hinge pin','Steel',`Ø${f1(p.pd)} X ${f1(h+2)}`,[0,0,h*.8],[cat(tube(0,r,0,h,28),tube(0,r+t*.7,h,h+2,28))])]}},
 enclosure:{n:'Project box',c:'Hardware',d:[['l','Length',120,30,400],['w','Width',80,30,300],['h','Height',40,12,200],['t','Wall',2.5,1,8,.5]],
  b(p){const{l,w,h,t}=p,a=l/2,b=w/2,q=4,c=[[1,1],[-1,1],[-1,-1],[1,-1]].map(s=>[s[0]*(a-t-q),s[1]*(b-t-q)]);
   return[P('Base','Plastic',`${f1(l)} X ${f1(w)} X ${f1(h)}`,[0,0,0],[cat(box(-a,a,-b,b,0,t),extrude(rect(-a,-b,a,b),[rect(-a+t,-b+t,a-t,b-t)],t,h),...c.map(v=>mv(tube(1.5,q,t,h,24),v[0],v[1],0)))]),P('Lid','Plastic',`${f1(l)} X ${f1(w)} X ${f1(t)}`,[0,0,h*1.1],[extrude(rect(-a,-b,a,b),c.map(v=>circ(1.8,v[0],v[1],20)),h,h+t)]),P('Lid screws','Steel','M3 X 10',[0,0,h*1.9],c.map(v=>mv(cat(tube(0,1.45,h+t-10,h+t,20),tube(0,2.9,h+t,h+t+2,20)),v[0],v[1],0)))]}},
 cabin:{n:'Cabin frame',c:'Building',d:[['l','Length',4880,1800,12000,10],['w','Width',3660,1500,7300,10],['h','Wall height',2440,1800,3600,10],['rise','Roof rise',1200,300,3000,10],['sp','Stud spacing',406,300,620]],
  b(p){const{l,w,h,rise}=p,a=l/2,b=w/2,T=38,D=89,F=184,fz=F+18,top=fz+h,run=(s,e)=>{const n=Math.max(1,Math.ceil((e-s-T)/p.sp));return rep(n+1,i=>s+(e-s-T)*i/n)};
   const sb=(x0,y0,dx,dy,z0,z1)=>box(x0,x0+dx,y0,y0+dy,z0,z1),j=run(-a,a),dw=455,dh=Math.min(2050,h-250),S=[],s0=fz+T,s1=top-2*T;
   for(const x of j){S.push(sb(x,b-D,T,D,s0,s1));if(x+T<=-dw-T||x>=dw+T)S.push(sb(x,-b,T,D,s0,s1))}
   S.push(sb(-dw-T,-b,T,D,s0,s1),sb(dw,-b,T,D,s0,s1));
   for(const y of run(-b+D,b-D))for(const x of[-a,a-D])S.push(sb(x,y,D,T,s0,s1));
   const L=Math.atan2(rise,b),rf=140,hv=rf/cos(L),raf=[];for(const x of j){const q=[[-b,top],[-b,top+hv],[-T/2,top+hv+rise*(1-T/2/b)],[-T/2,top+rise*(1-T/2/b)]],g=mv(xf(extrude(q,null,0,T),[0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1]),x,0,0);raf.push(g,xf(g,mul(Tm(2*x+T,0,0),Rz(PI))))}
   const E=w*.55;return[P('Floor joists','Wood',`38 X 184 X ${f1(w-2*T)}`,[0,0,-E],j.map(x=>sb(x,-b+T,T,w-2*T,0,F))),P('Rim joists','Wood',`38 X 184 X ${f1(l)}`,[0,0,-E],[sb(-a,-b,l,T,0,F),sb(-a,b-T,l,T,0,F)]),P('Floor deck','Wood',`${f1(l)} X ${f1(w)} X 18`,[0,0,-E*.5],[sb(-a,-b,l,w,F,fz)]),
    P('Bottom plates','Wood','38 X 89',[0,0,0],[sb(-a,-b,a-dw-T+T,D,fz,s0),sb(dw,-b,a-dw,D,fz,s0),sb(-a,b-D,l,D,fz,s0),sb(-a,-b+D,D,w-2*D,fz,s0),sb(a-D,-b+D,D,w-2*D,fz,s0)]),P('Wall studs','Wood',`38 X 89 X ${f1(s1-s0)}`,[0,0,0],S),P('Door header','Wood',`38 X 140 X ${dw*2}`,[0,0,0],[sb(-dw,-b,dw*2,T,fz+dh,fz+dh+140),sb(-dw,-b+T+13,dw*2,T,fz+dh,fz+dh+140)]),
    P('Double top plates','Wood','2 LAYERS, 38 X 89',[0,0,E*.5],[0,1].flatMap(i=>[sb(-a,-b,l,D,s1+i*T,s1+T+i*T),sb(-a,b-D,l,D,s1+i*T,s1+T+i*T),sb(-a,-b+D,D,w-2*D,s1+i*T,s1+T+i*T),sb(a-D,-b+D,D,w-2*D,s1+i*T,s1+T+i*T)])),
    P('Ridge board','Wood',`38 X 235 X ${f1(l)}`,[0,0,E*1.5],[sb(-a,-T/2,l,T,top+rise+hv-235-20,top+rise+hv-20)]),P('Rafters','Wood',`38 X 140 X ${f1(hyp(rise,b))}`,[0,0,E],raf)]},
  note:p=>['FLOOR '+f1(p.l*p.w/1e6)+' SQ M','ROOF ANGLE '+f1(Math.atan2(p.rise,p.w/2)*180/PI)+'°']},
 sBox:{n:'Block',c:'Shapes',mat:1,d:[['x','Width',60,1,3000],['y','Depth',40,1,3000],['z','Height',30,1,3000]],b:(p,m)=>[P('Block',m,`${f1(p.x)} X ${f1(p.y)} X ${f1(p.z)}`,[0,0,0],[box(0,p.x,0,p.y,0,p.z)])]},
 sTube:{n:'Rod or tube',c:'Shapes',mat:1,d:[['o','Outside diameter',40,1,2000],['i','Hole diameter',20,0,1990],['h','Length',60,1,5000]],fix(p){if(p.i>=p.o)p.i=Math.max(0,p.o-1)},b:(p,m)=>[P(p.i>0?'Tube':'Rod',m,`Ø${f1(p.o)}${p.i>0?', Ø'+f1(p.i)+' HOLE':''} X ${f1(p.h)}`,[0,0,0],[tube(p.i/2,p.o/2,0,p.h,56)])]},
 sPlate:{n:'Plate with holes',c:'Shapes',mat:1,d:[['x','Width',120,5,3000],['y','Depth',80,5,3000],['z','Thickness',6,.5,200],['nx','Holes across',3,1,12],['ny','Holes deep',2,1,12],['d','Hole diameter',8,.5,500],['e','Edge distance',14,1,500]],
  fix(p){p.e=Math.min(p.e,p.x/2-.5,p.y/2-.5);const gx=p.nx>1?(p.x-2*p.e)/(p.nx-1):p.x,gy=p.ny>1?(p.y-2*p.e)/(p.ny-1):p.y;p.d=Math.min(p.d,gx*.9,gy*.9,p.e*1.8)},
  b:(p,m)=>[P('Plate',m,`${f1(p.x)} X ${f1(p.y)} X ${f1(p.z)}, ${p.nx*p.ny} HOLES Ø${f1(p.d)}`,[0,0,0],[extrude(rect(0,0,p.x,p.y),rep(p.nx*p.ny,i=>{const a=i%p.nx,b=Math.floor(i/p.nx);return circ(p.d/2,p.nx>1?p.e+(p.x-2*p.e)*a/(p.nx-1):p.x/2,p.ny>1?p.e+(p.y-2*p.e)*b/(p.ny-1):p.y/2,24)}),0,p.z)])]},
 sCone:{n:'Cone',c:'Shapes',mat:1,d:[['a','Bottom diameter',60,1,2000],['b','Top diameter',20,0,2000],['h','Height',50,1,3000]],b:(p,m)=>[P('Cone',m,`Ø${f1(p.a)} TO Ø${f1(p.b)} X ${f1(p.h)}`,[0,0,0],[lathe(p.b>0?[[0,0],[p.a/2,0],[p.b/2,p.h],[0,p.h]]:[[0,0],[p.a/2,0],[0,p.h]],56)])]},
 sBall:{n:'Ball',c:'Shapes',mat:1,d:[['d','Diameter',50,1,2000]],b:(p,m)=>[P('Ball',m,`Ø${f1(p.d)}`,[0,0,0],[ball(p.d/2,24)])]},
 sHex:{n:'Hex bar',c:'Shapes',mat:1,d:[['a','Across flats',24,1,1000],['i','Hole diameter',0,0,980],['h','Length',40,1,3000]],fix(p){if(p.i>=p.a)p.i=Math.max(0,p.a-1)},b:(p,m)=>[P('Hex bar',m,`${f1(p.a)} ACROSS X ${f1(p.h)}`,[0,0,0],[extrude(hex(p.a),p.i>0?[circ(p.i/2,0,0,32)]:null,0,p.h)])]},
 bracket:{n:'Angle bracket',c:'Hardware',mat:'Mild steel A36',d:[['a','Bottom leg',70,10,600],['b','Upright leg',70,10,600],['w','Width',45,8,600],['t','Thickness',5,1,40,.5],['n','Holes per leg',2,0,8],['hd','Hole diameter',7,2,60,.5],['g','Side ribs',1,0,1]],o:{g:[[0,'None'],[1,'Welded both sides']]},
  fix(p){p.n=Math.round(p.n);p.t=Math.min(p.t,p.a/3,p.b/3,p.w/4);const u=Math.min(p.a,p.b)-p.t;p.hd=Math.max(1,Math.min(p.hd,p.n?u/p.n*.75:99,(p.w-(p.g?2*p.t:0))*.75))},
  b(p,m){const{a,b,w,t,n}=p,hs=L=>rep(n,i=>t+(L-t)*(i+.5)/n),up=[0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1],ly=cat(extrude(rect(0,0,a,w),hs(a).map(x=>circ(p.hd/2,x,w/2,28)),0,t),xf(extrude(rect(0,t,w,b),hs(b).map(z=>circ(p.hd/2,w/2,z,28)),0,t),up));
   ly.skip=(A,B)=>abs(A[2]-t)<1e-6&&abs(B[2]-t)<1e-6&&A[0]<t+1e-6&&B[0]<t+1e-6&&!(abs(A[0]-t)<1e-6&&abs(B[0]-t)<1e-6);
   const o=[P('Angle',m,`${f1(a)} X ${f1(b)} X ${f1(w)} X ${f1(t)}`+(n?`, Ø${f1(p.hd)} HOLES`:''),[0,0,0],[ly])];if(p.g){const k=Math.min(a,b)*.8,q=[[t,t],[k,t],[t,k]];o.push(P('Ribs',m,`${f1(k-t)} X ${f1(k-t)} X ${f1(t)}`,[0,0,0],[xf(extrude(q,null,-t,0),Rx(PI/2)),xf(extrude(q,null,-w,-w+t),Rx(PI/2))]));o[1].g[0].e=[0,-w*.7,0];o[1].g[1].e=[0,w*.7,0]}return o}},
 beam:{n:'Metal shape',c:'Stock',mat:'Mild steel A36',d:[['k','Shape',1,1,6],['h','Height',80,5,600],['w','Width',60,5,600],['t','Thickness',6,.5,60,.5],['l','Length',400,10,12000]],o:{k:[[1,'Angle iron'],[2,'Channel'],[3,'I beam'],[4,'Square tube'],[5,'Tee'],[6,'Flat bar']]},
  fix(p){p.t=Math.min(p.t,p.w/3,p.h/3)},b(p,m){const{h,w,t}=p,N=['','Angle iron','Channel','I beam','Square tube','Tee','Flat bar'][p.k],O={1:[[0,0],[w,0],[w,t],[t,t],[t,h],[0,h]],2:[[0,0],[w,0],[w,t],[t,t],[t,h-t],[w,h-t],[w,h],[0,h]],3:[[0,0],[w,0],[w,t],[(w+t)/2,t],[(w+t)/2,h-t],[w,h-t],[w,h],[0,h],[0,h-t],[(w-t)/2,h-t],[(w-t)/2,t],[0,t]],4:rect(0,0,w,h),5:[[(w-t)/2,0],[(w+t)/2,0],[(w+t)/2,h-t],[w,h-t],[w,h],[0,h],[0,h-t],[(w-t)/2,h-t]],6:rect(0,0,w,t)}[p.k];
   return[P(N,m,`${p.k===6?f1(w):f1(h)+' X '+f1(w)} X ${f1(t)} X ${f1(p.l)} LONG`,[0,0,0],[xf(extrude(O,p.k===4?[rect(t,t,w-t,h-t)]:null,0,p.l),[0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1])])]}},
 lumber:{n:'Lumber',c:'Stock',mat:'Pressure treated pine',d:[['k','Size',1,1,11],['l','Length',2438,50,7500,10]],o:{k:[[1,'2 x 4'],[2,'2 x 6'],[3,'2 x 8'],[4,'2 x 10'],[5,'2 x 12'],[6,'4 x 4'],[7,'4 x 6'],[8,'6 x 6'],[9,'1 x 4'],[10,'1 x 6'],[11,'2 x 2']]},
  b(p,m){const[a,b]=[[1.5,3.5],[1.5,5.5],[1.5,7.25],[1.5,9.25],[1.5,11.25],[3.5,3.5],[3.5,5.5],[5.5,5.5],[.75,3.5],[.75,5.5],[1.5,1.5]][p.k-1].map(v=>v*25.4),nm=C.lumber.o.k[p.k-1][1];return[P('Board '+nm,m,`${f1(a)} X ${f1(b)} X ${f1(p.l)}`,[0,0,0],[box(0,p.l,0,a,0,b)])]}},
 pipe:{n:'Straight pipe',c:'Piping',mat:'Mild steel A36',d:[['k','Kind',1,1,2],['s','Pipe size',3,1,8],['l','Length',300,10,6500,10]],o:{k:[[1,'Schedule 40'],[2,'Copper type L']],s:0},b(p,m){const[od,w,nm]=pz(p);if(p.k===2&&MAT[m].g==='Steel')m='Copper C110';return[P('Pipe '+nm,m,`Ø${f1(od)}, ${w.toFixed(2)} WALL X ${f1(p.l)}`,[0,0,0],[xf(tube(od/2-w,od/2,0,p.l,40),Ry(PI/2))])]}},
 elbow:{n:'Pipe elbow',c:'Piping',mat:'Mild steel A36',d:[['k','Kind',1,1,2],['s','Pipe size',3,1,8],['a','Bend angle',90,15,180,15]],o:{k:[[1,'Schedule 40'],[2,'Copper type L']],s:0},b(p,m){const[od,w,nm]=pz(p);if(p.k===2&&MAT[m].g==='Steel')m='Copper C110';return[P('Elbow '+nm,m,`${f1(p.a)}° BEND, Ø${f1(od)}`,[0,0,0],[bend(od/2-w,od/2,od*1.3,p.a*PI/180)])]}},
 flange:{n:'Pipe flange',c:'Piping',mat:'Mild steel A36',face:1,d:[['od','Outside diameter',150,40,900],['bo','Pipe hole',61,5,700],['th','Thickness',18,2,100],['n','Bolt holes',4,2,24],['bc','Bolt circle',120,20,850],['hd','Bolt hole diameter',19,2,60]],
  fix(p){p.bo=Math.min(p.bo,p.od*.7);p.bc=Math.min(Math.max(p.bc,p.bo+6),p.od-6);p.hd=Math.max(1,Math.min(p.hd,(p.bc-p.bo)*.9,(p.od-p.bc)*.9,p.bc*sin(PI/p.n)*.9))},b(p,m){return[P('Flange',m,`Ø${f1(p.od)} X ${f1(p.th)}, ${p.n} X Ø${f1(p.hd)}`,[0,0,0],[extrude(circ(p.od/2,0,0,72),[circ(p.bo/2,0,0,48),...rep(p.n,i=>circ(p.hd/2,p.bc/2*cos(TAU*(i+.5)/p.n),p.bc/2*sin(TAU*(i+.5)/p.n),24))],0,p.th)])]},note:p=>['FLANGE BOLTS '+p.n+' ON Ø'+f1(p.bc)]},
 mesh:{n:'Imported model',c:'',mat:1,d:[['s','Scale percent',100,1,10000]],b:(p,m,it)=>{const t=Array.from(it.tri||[]),k=p.s/100;for(let i=0;i<t.length;i++)t[i]*=k;return[P(it.label||'Imported model',m,'FROM MODEL FILE',[0,0,0],[t])]}}
};
const NPS=[['1/2',21.3,2.77,.5,.04],['3/4',26.7,2.87,.75,.045],['1',33.4,3.38,1,.05],['1-1/4',42.2,3.56,1.25,.055],['1-1/2',48.3,3.68,1.5,.06],['2',60.3,3.91,2,.07],['3',88.9,5.49,3,.09],['4',114.3,6.02,4,.11]];
C.pipe.o.s=C.elbow.o.s=NPS.map((n,i)=>[i+1,n[0]+' inch']);
function pz(p){const n=NPS[p.s-1];return p.k===2?[(n[3]+.125)*25.4,n[4]*25.4,n[0]+' INCH']:[n[1],n[2],n[0]+' INCH']}
function bend(ri,ro,R,A){const N=Math.max(6,Math.round(A/TAU*56)),K=32,o=[],pt=(r,i,k)=>{const a=A*i/N,b=TAU*(k%K)/K,x=R+r*cos(b);return[x*cos(a),x*sin(a),r*sin(b)]},q=(a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
  for(let k=0;k<K;k++){for(let i=0;i<N;i++){q(pt(ro,i,k),pt(ro,i+1,k),pt(ro,i+1,k+1),pt(ro,i,k+1));q(pt(ri,i,k),pt(ri,i,k+1),pt(ri,i+1,k+1),pt(ri,i+1,k))}q(pt(ro,0,k),pt(ro,0,k+1),pt(ri,0,k+1),pt(ri,0,k));q(pt(ro,N,k),pt(ri,N,k),pt(ri,N,k+1),pt(ro,N,k+1))}return o}
/* ---------- road hardware. Sizes come from the federal sign, guardrail and pipe sheets. BLUE PHONE EDIT ---------- */
const IN=25.4,TO=Rx(PI/2),ABC={"A":[[[[.202,.215],[.181,.208],[.17,.189],[.169,.036],[.159,.012],[.13,.0],[.036,.0],[.012,.011],[.0,.039],[.002,.631],[.013,.649],[.386,.99],[.404,1.0],[.423,1.0],[.439,.99],[.812,.649],[.822,.635],[.824,.029],[.812,.009],[.791,.0],[.692,.0],[.668,.011],[.656,.036],[.655,.189],[.646,.206],[.633,.214]],[[.624,.385],[.644,.392],[.655,.411],[.656,.549],[.651,.564],[.423,.772],[.408,.773],[.391,.765],[.172,.562],[.17,.414],[.177,.397],[.189,.387]]]],"B":[[[[.772,.201],[.76,.174],[.581,.01],[.565,.001],[.037,.0],[.01,.011],[.0,.037],[.0,.963],[.011,.99],[.037,1.0],[.563,.999],[.581,.99],[.762,.824],[.772,.8],[.77,.611],[.76,.595],[.679,.52],[.671,.499],[.679,.48],[.76,.405],[.77,.391]],[[.159,.189],[.165,.17],[.186,.159],[.505,.16],[.608,.25],[.613,.265],[.612,.321],[.603,.334],[.517,.413],[.502,.42],[.18,.419],[.165,.41],[.159,.394]],[[.159,.609],[.165,.59],[.186,.58],[.505,.581],[.608,.671],[.613,.685],[.612,.742],[.603,.755],[.517,.834],[.502,.841],[.18,.84],[.165,.831],[.159,.814]]]],"C":[[[[.517,.833],[.496,.841],[.266,.84],[.162,.747],[.158,.732],[.159,.258],[.168,.245],[.266,.159],[.496,.158],[.514,.164],[.615,.255],[.642,.261],[.661,.252],[.723,.185],[.73,.169],[.728,.15],[.719,.135],[.581,.009],[.565,.0],[.203,.001],[.011,.172],[.0,.191],[.001,.811],[.011,.826],[.19,.99],[.215,1.0],[.566,.998],[.719,.863],[.731,.837],[.723,.814],[.664,.749],[.638,.737],[.614,.745]]]],"D":[[[[.037,.0],[.011,.01],[.0,.036],[.002,.977],[.014,.992],[.034,1.0],[.415,.998],[.767,.677],[.772,.659],[.77,.329],[.76,.314],[.418,.004],[.402,.0]],[[.158,.189],[.165,.17],[.186,.159],[.357,.162],[.603,.386],[.612,.399],[.613,.592],[.609,.607],[.352,.84],[.186,.841],[.169,.835],[.16,.82]]]],"E":[[[[.159,.609],[.165,.59],[.186,.579],[.509,.579],[.53,.566],[.539,.542],[.538,.45],[.53,.434],[.514,.423],[.189,.421],[.167,.412],[.159,.391],[.159,.189],[.165,.17],[.189,.159],[.667,.157],[.685,.145],[.692,.125],[.692,.033],[.68,.009],[.656,.0],[.037,.0],[.02,.004],[.007,.016],[.0,.037],[.0,.963],[.01,.989],[.036,1.0],[.655,1.0],[.671,.997],[.684,.987],[.692,.966],[.692,.874],[.684,.854],[.666,.843],[.189,.841],[.172,.836],[.159,.814]]]],"F":[[[[.586,.411],[.576,.385],[.551,.371],[.205,.371],[.187,.365],[.172,.341],[.172,.04],[.168,.022],[.154,.006],[.136,.0],[.037,.0],[.011,.012],[.0,.04],[.0,.96],[.012,.989],[.04,1.0],[.712,1.0],[.741,.988],[.752,.963],[.752,.863],[.744,.843],[.725,.83],[.205,.828],[.187,.822],[.174,.805],[.172,.576],[.182,.553],[.205,.543],[.558,.541],[.575,.531],[.585,.512]]]],"G":[[[[.275,.841],[.256,.835],[.168,.754],[.158,.732],[.159,.26],[.168,.244],[.256,.163],[.275,.157],[.505,.158],[.603,.244],[.612,.257],[.613,.393],[.602,.413],[.583,.42],[.418,.42],[.402,.426],[.391,.437],[.386,.454],[.386,.545],[.39,.56],[.402,.573],[.422,.578],[.666,.577],[.689,.559],[.694,.521],[.702,.508],[.714,.501],[.752,.495],[.77,.474],[.769,.185],[.76,.172],[.568,.001],[.205,.0],[.19,.008],[.011,.172],[.001,.187],[.0,.807],[.011,.826],[.19,.99],[.216,1.0],[.566,.998],[.719,.863],[.731,.835],[.723,.814],[.664,.748],[.636,.737],[.614,.744],[.505,.84]]]],"H":[[[[.144,1.0],[.173,.99],[.187,.964],[.188,.626],[.199,.605],[.224,.594],[.693,.594],[.71,.598],[.722,.61],[.728,.626],[.728,.956],[.733,.976],[.748,.993],[.771,1.0],[.878,1.0],[.907,.983],[.917,.956],[.917,.044],[.912,.024],[.9,.009],[.877,.0],[.769,.0],[.747,.008],[.733,.024],[.729,.044],[.728,.374],[.715,.398],[.693,.406],[.224,.406],[.207,.401],[.194,.39],[.188,.374],[.188,.044],[.184,.024],[.168,.007],[.145,.0],[.038,.0],[.009,.016],[.0,.044],[.0,.961],[.01,.985],[.032,.998]]]],"I":[[[[.0,.956],[.012,.987],[.043,1.0],[.154,.999],[.176,.987],[.188,.964],[.189,.042],[.178,.015],[.153,.0],[.034,.0],[.012,.013],[.001,.035]]]],"J":[[[[.794,.218],[.781,.188],[.586,.01],[.562,.0],[.179,.002],[.013,.148],[.0,.175],[.01,.204],[.075,.275],[.096,.285],[.125,.278],[.235,.179],[.254,.172],[.504,.173],[.615,.272],[.622,.291],[.622,.963],[.633,.988],[.658,1.0],[.762,.999],[.783,.988],[.793,.967]]]],"K":[[[[.163,.947],[.188,.938],[.201,.918],[.203,.717],[.212,.698],[.232,.689],[.253,.694],[.697,.998],[.719,1.0],[.738,.99],[.796,.907],[.801,.881],[.787,.857],[.306,.527],[.292,.503],[.294,.488],[.306,.474],[.791,.14],[.801,.12],[.798,.097],[.732,.006],[.71,.0],[.69,.007],[.253,.306],[.238,.312],[.215,.305],[.204,.286],[.203,.093],[.194,.068],[.169,.054],[.073,.054],[.055,.059],[.041,.072],[.035,.093],[.034,.442],[.028,.459],[.006,.48],[.0,.499],[.005,.519],[.028,.541],[.034,.558],[.035,.912],[.044,.933],[.063,.945]]]],"L":[[[[.172,.205],[.18,.184],[.202,.173],[.725,.17],[.743,.158],[.752,.14],[.751,.028],[.736,.007],[.712,.0],[.04,.0],[.022,.004],[.007,.017],[.0,.04],[.0,.961],[.01,.987],[.033,1.0],[.141,1.0],[.161,.989],[.172,.968]]]],"M":[[[[.0,.96],[.006,.981],[.023,.994],[.05,1.0],[.072,.99],[.363,.591],[.375,.582],[.389,.579],[.412,.591],[.702,.988],[.715,.998],[.732,1.0],[.754,.994],[.768,.983],[.775,.96],[.776,.037],[.772,.02],[.761,.008],[.742,.0],[.649,.0],[.63,.008],[.618,.025],[.616,.511],[.608,.529],[.587,.538],[.573,.535],[.562,.526],[.416,.326],[.389,.313],[.373,.317],[.36,.326],[.21,.53],[.189,.538],[.17,.531],[.159,.508],[.158,.025],[.145,.008],[.125,.0],[.033,.0],[.008,.014],[.0,.037]]]],"N":[[[[.0,.965],[.006,.983],[.02,.995],[.043,1.0],[.064,.99],[.486,.411],[.503,.4],[.522,.404],[.533,.423],[.536,.846],[.546,.859],[.563,.866],[.643,.866],[.666,.853],[.671,.834],[.672,.035],[.668,.019],[.657,.008],[.63,.0],[.607,.011],[.185,.59],[.168,.6],[.149,.596],[.138,.577],[.136,.154],[.126,.141],[.109,.134],[.028,.134],[.006,.147],[.0,.166]]]],"O":[[[[.216,.0],[.19,.01],[.011,.174],[.0,.193],[.001,.812],[.011,.828],[.19,.992],[.205,1.0],[.568,.999],[.76,.828],[.771,.809],[.77,.189],[.76,.174],[.568,.002]],[[.254,.167],[.274,.159],[.505,.16],[.603,.246],[.612,.259],[.612,.74],[.603,.756],[.507,.841],[.266,.842],[.168,.756],[.159,.743],[.158,.262],[.168,.246]]]],"P":[[[[.0,.96],[.011,.988],[.037,1.0],[.612,.999],[.631,.99],[.825,.812],[.838,.787],[.839,.589],[.834,.57],[.626,.377],[.604,.371],[.205,.371],[.18,.359],[.172,.338],[.172,.035],[.16,.011],[.137,.0],[.029,.001],[.01,.014],[.0,.035]],[[.172,.576],[.18,.555],[.202,.543],[.549,.544],[.66,.643],[.666,.658],[.665,.719],[.656,.733],[.562,.819],[.546,.827],[.195,.827],[.18,.816],[.173,.799]]]],"Q":[[[[.645,.037],[.609,.034],[.576,.006],[.559,.0],[.207,.001],[.191,.01],[.003,.185],[.0,.201],[.001,.807],[.012,.826],[.2,.996],[.216,1.0],[.566,.998],[.581,.99],[.768,.815],[.772,.799],[.771,.194],[.763,.177],[.735,.149],[.721,.11],[.659,.043]],[[.36,.276],[.348,.298],[.352,.322],[.417,.393],[.436,.403],[.464,.395],[.57,.3],[.595,.3],[.612,.319],[.613,.738],[.603,.754],[.505,.84],[.267,.84],[.168,.754],[.159,.738],[.161,.255],[.264,.161],[.411,.158],[.425,.162],[.44,.18],[.437,.204]]]],"R":[[[[.604,.398],[.592,.38],[.595,.356],[.778,.099],[.778,.08],[.768,.064],[.689,.005],[.663,.0],[.639,.013],[.372,.379],[.35,.392],[.195,.392],[.176,.383],[.167,.36],[.167,.072],[.162,.054],[.149,.039],[.131,.034],[.036,.033],[.012,.044],[.0,.072],[.0,.961],[.011,.988],[.039,1.0],[.591,.999],[.61,.99],[.798,.818],[.81,.79],[.807,.586]],[[.522,.558],[.543,.567],[.636,.652],[.644,.67],[.644,.722],[.638,.737],[.541,.827],[.522,.834],[.198,.834],[.174,.822],[.167,.802],[.167,.59],[.178,.566],[.198,.558]]]],"S":[[[[.518,.833],[.498,.841],[.265,.839],[.163,.747],[.159,.732],[.161,.676],[.267,.58],[.557,.579],[.579,.571],[.77,.393],[.773,.377],[.771,.188],[.761,.172],[.582,.008],[.567,.0],[.204,.001],[.053,.135],[.043,.149],[.041,.165],[.047,.182],[.113,.254],[.133,.262],[.155,.256],[.267,.158],[.5,.157],[.518,.165],[.609,.249],[.614,.263],[.613,.317],[.604,.333],[.506,.419],[.216,.42],[.194,.428],[.003,.605],[.0,.621],[.002,.811],[.012,.826],[.191,.99],[.216,1.0],[.567,.998],[.72,.863],[.732,.837],[.724,.814],[.665,.749],[.639,.737],[.615,.744]]]],"T":[[[[.287,.0],[.259,.011],[.247,.037],[.245,.805],[.235,.821],[.217,.828],[.039,.828],[.017,.835],[.0,.863],[.002,.972],[.017,.993],[.039,1.0],[.638,.998],[.657,.985],[.666,.964],[.666,.863],[.652,.838],[.626,.828],[.448,.828],[.431,.821],[.42,.805],[.418,.033],[.408,.012],[.388,.001]]]],"U":[[[[.172,.291],[.183,.267],[.279,.179],[.299,.172],[.548,.173],[.658,.269],[.666,.291],[.667,.969],[.68,.99],[.701,1.0],[.801,1.0],[.826,.989],[.838,.96],[.837,.209],[.825,.188],[.631,.011],[.603,.0],[.223,.002],[.208,.011],[.006,.198],[.0,.218],[.0,.96],[.011,.988],[.037,1.0],[.137,1.0],[.16,.989],[.171,.969]]]],"V":[[[[.337,.46],[.347,.446],[.363,.441],[.379,.445],[.391,.457],[.585,.986],[.602,.998],[.621,1.0],[.714,.965],[.727,.947],[.727,.923],[.399,.024],[.387,.007],[.365,.0],[.343,.006],[.329,.024],[.002,.923],[.0,.942],[.007,.958],[.023,.969],[.108,1.0],[.129,.997],[.145,.984]]]],"W":[[[[.229,.565],[.236,.549],[.251,.541],[.265,.541],[.28,.55],[.342,.712],[.357,.727],[.379,.731],[.396,.725],[.408,.712],[.468,.552],[.487,.541],[.511,.547],[.521,.565],[.599,.981],[.613,.995],[.633,1.0],[.723,.984],[.742,.972],[.749,.957],[.75,.942],[.584,.032],[.568,.007],[.521,.0],[.508,.005],[.496,.016],[.402,.271],[.39,.283],[.376,.288],[.36,.283],[.348,.271],[.252,.013],[.232,.001],[.199,.002],[.182,.007],[.17,.02],[.0,.942],[.004,.965],[.02,.981],[.119,1.0],[.139,.994],[.152,.98]]]],"X":[[[[.769,.937],[.786,.911],[.78,.883],[.516,.519],[.509,.498],[.516,.48],[.78,.117],[.786,.093],[.776,.069],[.688,.004],[.667,.0],[.648,.006],[.42,.315],[.407,.325],[.391,.328],[.366,.315],[.14,.008],[.122,.0],[.1,.003],[.014,.065],[.0,.09],[.006,.117],[.271,.48],[.277,.502],[.271,.519],[.006,.883],[.0,.907],[.01,.931],[.099,.996],[.118,1.0],[.138,.994],[.366,.685],[.379,.675],[.395,.672],[.42,.685],[.646,.992],[.667,1.0],[.686,.997]]]],"Y":[[[[.359,.0],[.331,.01],[.317,.037],[.313,.455],[.007,.876],[.0,.894],[.002,.914],[.014,.932],[.1,.995],[.122,1.0],[.143,.993],[.381,.671],[.395,.662],[.412,.66],[.435,.674],[.662,.985],[.682,.998],[.708,.997],[.803,.93],[.814,.908],[.812,.886],[.5,.452],[.498,.042],[.493,.023],[.482,.009],[.463,.001]]]],"Z":[[[[.037,.0],[.018,.005],[.004,.019],[.0,.037],[.005,.056],[.543,.794],[.548,.808],[.542,.83],[.522,.841],[.142,.844],[.128,.855],[.121,.874],[.12,.966],[.128,.986],[.14,.996],[.157,1.0],[.817,1.0],[.84,.992],[.853,.969],[.847,.942],[.311,.206],[.306,.192],[.312,.17],[.332,.159],[.712,.156],[.726,.145],[.733,.126],[.734,.034],[.726,.014],[.714,.004],[.697,.0]]]],"0":[[[[.216,.0],[.19,.01],[.011,.174],[.0,.193],[.001,.812],[.011,.828],[.19,.992],[.205,1.0],[.568,.999],[.76,.828],[.771,.809],[.77,.189],[.76,.174],[.568,.002]],[[.254,.167],[.274,.159],[.505,.16],[.603,.246],[.612,.259],[.612,.74],[.603,.756],[.507,.841],[.266,.842],[.168,.756],[.159,.743],[.158,.262],[.168,.246]]]],"1":[[[[.375,.996],[.394,1.0],[.412,.994],[.424,.983],[.43,.964],[.431,.036],[.423,.015],[.403,.001],[.299,.0],[.275,.011],[.263,.036],[.26,.723],[.246,.739],[.224,.742],[.09,.681],[.066,.68],[.042,.699],[.003,.784],[.0,.803],[.007,.822],[.022,.835]]]],"2":[[[[.036,.0],[.016,.006],[.002,.023],[.0,.044],[.009,.062],[.67,.666],[.679,.685],[.679,.735],[.674,.75],[.571,.84],[.333,.84],[.224,.745],[.2,.737],[.176,.747],[.114,.815],[.107,.835],[.113,.856],[.257,.99],[.273,.999],[.621,1.0],[.641,.995],[.833,.817],[.838,.799],[.836,.611],[.826,.594],[.407,.211],[.397,.186],[.405,.168],[.424,.159],[.722,.159],[.739,.155],[.752,.143],[.758,.126],[.759,.034],[.753,.017],[.74,.005],[.722,.0]]]],"3":[[[[.731,.201],[.719,.173],[.539,.009],[.518,.0],[.166,.001],[.15,.01],[.007,.142],[.0,.162],[.006,.183],[.069,.253],[.086,.262],[.115,.256],[.216,.165],[.234,.158],[.464,.16],[.563,.245],[.572,.261],[.572,.315],[.567,.329],[.469,.417],[.224,.421],[.2,.433],[.192,.458],[.192,.547],[.206,.571],[.228,.579],[.469,.582],[.568,.673],[.572,.688],[.568,.747],[.464,.84],[.234,.841],[.216,.835],[.114,.743],[.093,.737],[.075,.743],[.007,.815],[.0,.832],[.002,.848],[.012,.864],[.154,.993],[.175,1.0],[.526,.998],[.54,.99],[.724,.821],[.731,.8],[.729,.611],[.719,.595],[.638,.52],[.63,.498],[.638,.48],[.719,.405],[.729,.39]]]],"4":[[[[.037,.203],[.017,.208],[.004,.223],[.0,.244],[.008,.263],[.602,.987],[.627,1.0],[.655,.992],[.666,.978],[.67,.962],[.67,.39],[.675,.376],[.686,.366],[.718,.361],[.732,.353],[.742,.34],[.745,.325],[.745,.239],[.741,.223],[.723,.206],[.684,.198],[.671,.181],[.67,.034],[.662,.014],[.65,.004],[.633,.0],[.543,.0],[.521,.011],[.511,.034],[.51,.178],[.502,.194],[.489,.201]],[[.48,.362],[.499,.369],[.51,.387],[.51,.539],[.502,.561],[.48,.57],[.457,.559],[.336,.412],[.33,.392],[.336,.373],[.354,.363]]]],"5":[[[[.188,.841],[.169,.835],[.159,.814],[.159,.744],[.174,.723],[.188,.72],[.566,.718],[.581,.71],[.768,.534],[.772,.518],[.77,.189],[.759,.173],[.571,.004],[.555,.0],[.207,.001],[.191,.01],[.046,.145],[.041,.166],[.048,.186],[.11,.253],[.134,.263],[.157,.255],[.267,.16],[.51,.162],[.603,.246],[.612,.258],[.613,.455],[.603,.474],[.517,.553],[.502,.56],[.037,.561],[.013,.57],[.0,.597],[.0,.968],[.013,.991],[.037,1.0],[.656,1.0],[.675,.994],[.689,.978],[.692,.872],[.682,.853],[.666,.843]]]],"6":[[[[.159,.609],[.165,.59],[.186,.579],[.555,.579],[.577,.572],[.768,.394],[.772,.201],[.765,.18],[.581,.01],[.566,.002],[.216,.0],[.191,.01],[.012,.173],[.001,.192],[.0,.799],[.007,.821],[.191,.99],[.205,.998],[.555,1.0],[.577,.993],[.719,.864],[.729,.848],[.731,.832],[.725,.817],[.662,.747],[.641,.737],[.618,.742],[.505,.84],[.267,.84],[.161,.744]],[[.189,.421],[.17,.414],[.159,.397],[.16,.258],[.168,.246],[.264,.161],[.505,.16],[.611,.256],[.613,.312],[.609,.326],[.508,.419]]]],"7":[[[[.724,1.0],[.744,.995],[.758,.982],[.764,.964],[.76,.945],[.253,.017],[.236,.002],[.212,.0],[.12,.048],[.104,.069],[.106,.097],[.482,.785],[.486,.803],[.476,.823],[.457,.832],[.025,.835],[.008,.847],[.0,.866],[.0,.964],[.006,.982],[.02,.995],[.038,1.0]]]],"8":[[[[.76,.406],[.772,.379],[.768,.185],[.577,.007],[.555,.0],[.216,.0],[.199,.004],[.012,.173],[.001,.192],[.002,.39],[.012,.405],[.093,.48],[.101,.499],[.093,.52],[.012,.595],[.002,.611],[.0,.799],[.004,.817],[.191,.99],[.205,.998],[.555,1.0],[.573,.996],[.759,.827],[.77,.81],[.77,.611],[.76,.595],[.679,.52],[.671,.501],[.679,.48]],[[.159,.268],[.168,.246],[.267,.16],[.499,.159],[.517,.166],[.608,.25],[.613,.265],[.613,.315],[.603,.334],[.505,.42],[.272,.421],[.255,.413],[.164,.329],[.159,.315]],[[.497,.579],[.515,.585],[.603,.666],[.613,.688],[.613,.735],[.608,.75],[.51,.838],[.267,.84],[.161,.744],[.159,.688],[.163,.674],[.262,.582]]]],"9":[[[[.207,.464],[.174,.457],[.154,.464],[.005,.603],[.0,.621],[.0,.799],[.012,.826],[.196,.994],[.216,1.0],[.566,.998],[.581,.99],[.767,.818],[.772,.799],[.771,.192],[.76,.173],[.576,.006],[.555,.0],[.207,.001],[.191,.01],[.05,.139],[.041,.161],[.047,.183],[.11,.253],[.127,.262],[.156,.256],[.257,.165],[.275,.159],[.505,.16],[.611,.256],[.613,.394],[.608,.407],[.597,.417],[.583,.421],[.265,.421],[.245,.429],[.222,.46]],[[.255,.587],[.275,.579],[.595,.582],[.606,.59],[.613,.606],[.611,.744],[.505,.84],[.264,.839],[.168,.754],[.159,.732],[.159,.685],[.164,.671]]]]};
/* flat shape standing up, facing the front, from depth a to depth b in front of center */
const stand=(o,h,a,b)=>xf(extrude(o,h,a,b),TO);
/* words laid out to an exact height and total width, centered */
function word(s,cx,y,h,w){const g=[];let x=0;for(const c of s){if(c===' '){x+=.5;continue}const G=ABC[c];if(!G)continue;let m=0;for(const p of G)for(const q of p[0])m=Math.max(m,q[0]);g.push([G,x]);x+=m+.2}x-=.2;const kx=w/x;return g.flatMap(([G,o])=>G.map(p=>p.map(r=>r.map(q=>[cx-w/2+(q[0]+o)*kx,y+q[1]*h]))))}
const rrect=(w,h,r)=>[[w/2-r,h/2-r,0],[-w/2+r,h/2-r,90],[-w/2+r,-h/2+r,180],[w/2-r,-h/2+r,270]].flatMap(([x,y,a])=>rep(7,i=>[x+r*cos((a+i*15)*PI/180),y+r*sin((a+i*15)*PI/180)]));
const turn=(p,a)=>p.map(([x,y])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]);
const poly=(n,r,a)=>rep(n,i=>[r*cos(a+TAU*i/n),r*sin(a+TAU*i/n)]);
/* round the corners of any outward bulging shape */
const soft=(P,r)=>P.flatMap((p,i)=>{const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=hyp(...u),lv=hyp(...v),t=Math.acos((u[0]*v[0]+u[1]*v[1])/lu/lv),d=r/Math.tan(t/2),A=[p[0]+u[0]/lu*d,p[1]+u[1]/lu*d],Z=[p[0]+v[0]/lv*d,p[1]+v[1]/lv*d];return rep(7,k=>{const q=k/6,w=1/sin(t/2),c=[p[0]+(u[0]/lu+v[0]/lv)/hyp(u[0]/lu+v[0]/lv,u[1]/lu+v[1]/lv)*r*w,p[1]+(u[1]/lu+v[1]/lv)/hyp(u[0]/lu+v[0]/lv,u[1]/lu+v[1]/lv)*r*w],a0=Math.atan2(A[1]-c[1],A[0]-c[0]);let da=Math.atan2(Z[1]-c[1],Z[0]-c[0])-a0;while(da>PI)da-=TAU;while(da<-PI)da+=TAU;return[c[0]+r*cos(a0+da*q),c[1]+r*sin(a0+da*q)]})});
/* sign faces. numbers in inches from the federal Standard Highway Signs tables. films: color name, pieces */
const ring=(a,b)=>[a,b];
function signFace(k,big,mph){const e=big?1:0,o={};
  if(k===1){const s=[30,36][e],R=m=>poly(8,(s/2-m)/cos(PI/8),PI/8),m=[.75,.875][e],h=[10,12][e],w=[25,30][e];return{code:'R1-1',size:`${s} X ${s}`,out:R(0),hgt:s,col:'WHITE ON RED',bolts:[-s/2+3,s/2-3],film:[ring(R(0),R(m)),...word('STOP',0,-h/2,h,w)],area:s*s*.828/144,rows:`LETTERS ${h} IN HIGH`}}
  if(k===2){const s=[30,36][e],[A,B,C,D,hw,r]=[[.625,4,1.75,2.5,3.938,1.5],[.75,5,2,3,4.688,2]][e],H=s*sin(PI/3),T=m=>{const q=H-3*m,c=s*q/H;return[[-c/2,H/3-m],[c/2,H/3-m],[0,H/3-m-q]]},top=H/3-A-B-C;return{code:'R1-2',size:`${s} IN SIDES`,out:soft(T(0),r),hgt:H,mid:H/3,col:'RED ON WHITE',bolts:[Math.round(H/3-3)-Math.round(H*.55),Math.round(H/3-3)],film:[ring(soft(T(A),r*.6),T(A+B)),...word('YIELD',0,top-D,D,hw*2)],area:s*H/288,rows:`LETTERS ${D} IN HIGH`}}
  if(k===3){const[w,h,m,b,tp,l,g,n,sp,li,r]=[[24,30,.375,.625,4,4,2,10,9.563,7.313,1.5],[36,48,.625,.875,6,6,5,14,14.375,11,2.25]][e],y=h/2,s=String(mph);return{code:'R2-1',size:`${w} X ${h}`,out:rrect(w,h,r),hgt:h,col:'BLACK ON WHITE',bolts:[-h/2+2,h/2-2],film:[ring(rrect(w-2*m,h-2*m,r-m),rrect(w-2*m-2*b,h-2*m-2*b,Math.max(.2,r-m-b))),...word('SPEED',0,y-tp-l,l,sp*2),...word('LIMIT',0,y-tp-2*l-(big?2.5:g),l,li*2),...word(s,0,y-tp-2*l-(big?5:2*g)-n,n,n*(s.length>1?1.55:.7))],area:w*h/144,rows:`NUMBERS ${n} IN HIGH`}}
  if(k===4){const[s,l,R,bw,bh,a,c,r]=[[30,4,14.5,12.5,5,9.75,7.875,1.875],[36,5,17.5,15,6,12,9.813,2.25]][e],gp=(l===4?2:2.5);return{code:'R5-1',size:`${s} X ${s}`,out:rrect(s,s,r),hgt:s,col:'WHITE ON RED, WHITE CORNERS',bolts:[-s/2+2,s/2-2],film:[[circ(R,0,0,72),rect(-bw,-bh/2,bw,bh/2),...word('DO NOT',0,bh/2+gp,l,a*2).map(p=>p[0]),...word('ENTER',0,-bh/2-gp-l,l,c*2).map(p=>p[0])],...[...word('DO NOT',0,bh/2+gp,l,a*2),...word('ENTER',0,-bh/2-gp-l,l,c*2)].flatMap(p=>p.slice(1).map(h=>[h]))],area:s*s/144,rows:`LETTERS ${l} IN HIGH`}}
  const s=[30,36][e],m=[.5,.625][e],b=[.75,.875][e],r=[1.875,2.25][e],Q=(d,q)=>turn(rrect(s-2*d,s-2*d,Math.max(.3,q)),PI/4),F=k===5?word('BUMP',0,-[4,5][e],[8,10][e],[28,34.9][e]):[...word('DEAD',0,[1.5,2][e]/2+.5,[6,7][e],[20,23.3][e]),...word('END',0,-[1.5,2][e]/2-[6,7][e]-.5,[6,7][e],[14.25,16.6][e])],H=s*Math.SQRT2;
  return{code:k===5?'W8-1':'W14-1',size:`${s} X ${s} DIAMOND`,out:Q(0,r),hgt:H-2*r*(Math.SQRT2-1),col:'BLACK ON YELLOW',bolts:[-Math.round(H/2-5),Math.round(H/2-5)],film:[ring(Q(m,r-m),Q(m+b,r-m-b)),...F],area:s*s/144,rows:k===5?'LETTERS '+[8,10][e]+' IN HIGH':'LETTERS '+[6,7][e]+' IN HIGH'}}
/* square tube with a hole every inch on all four sides */
function perf(a,t,z0,len){const n=Math.floor(len/IN+1e-6),hs=rep(n,i=>z0+IN*(i+.5)),one=extrude(rect(-a,z0,a-t,z0+len),hs.map(z=>circ(7/32*IN,0,z,10)),a-t,a),g=cat(...rep(4,i=>xf(one,mul(Rz(PI/2*i),TO))));
  g.skip=(A,B)=>{const c=p=>[abs(p[0]),abs(p[1])],[x,y]=c(A),[u,v]=c(B),ok=(p,q)=>abs(p-q)<.01,same=ok(x,u)&&ok(y,v);if(same&&abs(A[2]-B[2])>len*.9)return!(ok(x,y)&&(ok(x,a)||ok(x,a-t)));return abs(A[2]-B[2])<.01&&hyp(A[0]-B[0],A[1]-B[1])<t*1.02&&!ok(x,y)};return g}
/* round head bolt lying front to back: y0 is the head side */
const rod=(r,y0,y1,x,z)=>mv(xf(tube(0,r,-y1,-y0,20),TO),x,0,z),hexY=(af,y0,y1,x,z)=>mv(stand(hex(af),null,-y1,-y0),x,0,z);
Object.assign(C,{
 sign:{n:'Road sign on post',c:'Road',d:[['k','Sign',1,1,6],['s','Size',1,1,2],['v','Speed',25,5,85,5],['mh','Ground to sign',2134,1524,3000,25]],o:{k:[[1,'STOP'],[2,'YIELD'],[3,'SPEED LIMIT'],[4,'DO NOT ENTER'],[5,'BUMP'],[6,'DEAD END']],s:[[1,'Standard'],[2,'Large']],v:rep(17,i=>[5+5*i,String(5+5*i)])},
  b(p){const F=signFace(p.k,p.s===2,p.v),sc=P=>P.map(q=>[q[0]*IN,q[1]*IN]),f=.25,t=(F.area>9?.1:.08)*IN,a=IN,lo=F.mid?F.hgt-F.mid:F.hgt/2,cz=p.mh+lo*IN,bz=F.bolts.map(b=>cz+b*IN),N=Math.round((bz[0]+10*IN)/IN),z0=bz[0]-(N+.5)*IN,len=Math.floor((Math.min(cz+(F.hgt-lo)*IN,bz[1]+2*IN)-z0)/IN)*IN,hole=F.bolts.map(b=>circ(3/16*IN,0,b*IN,16)),up=m=>mv(m,0,0,cz),
    O=sc(F.out),az=z0+6.5*IN,ab=2.25*IN/2,bt=b=>b.map(z=>cat(rod(5/32*IN,-a-t-2*f-.1,a+10,0,z),rod(.32*IN,-a-t-2*f-4,-a-t-2*f-.1,0,z))),clear=q=>!hole.some(h=>inPoly(h[0],q[0])||inPoly([0,h[0][1]],q[0])&&!(q[1]&&inPoly([0,h[0][1]],q[1])));
   const film=F.film.map(q=>q.map(sc));
   return[P('Sign blank','Aluminum 5052-H38',`${F.size} IN, ${F.area>9?'0.100':'0.080'} IN THICK`,[0,-350,0],[up(stand(O,hole,a,a+t))]),P('Background film','Reflective sheeting',F.code,[0,-650,0],[up(stand(O,hole,a+t,a+t+f))]),P('Letters and border','Reflective sheeting',F.rows,[0,-950,0],[up(cat(...film.map(q=>stand(q[0],[...q.slice(1),...(clear(q)?[]:hole.filter(h=>inPoly([0,h[0][1]],q[0])&&!(q[1]&&inPoly([0,h[0][1]],q[1]))))],a+t+f,a+t+2*f))))]),
    P('Square post','A1011 grade 50 steel',`2 X 2 IN, 12 GAUGE X ${f1(len)}`,[0,0,0],[perf(a,.105*IN,z0,len)]),P('Ground anchor','A1011 grade 50 steel','2-1/4 IN, 12 GAUGE X 914',[0,0,-900],[perf(ab,.105*IN,z0-24*IN,36*IN)]),
    P('Sign bolts','A307 bolt steel','5/16 IN',[0,-1200,0],bt(bz)),P('Sign nuts','A307 bolt steel','5/16 IN, 1/2 WRENCH',[0,350,0],bz.map(z=>hexY(.5*IN,a+.2,a+7,0,z))),P('Anchor bolt','A307 bolt steel','5/16 X 2-3/4 IN',[-350,0,-450],[cat(rod(5/32*IN,-ab,ab+9,0,az),hexY(.5*IN,-ab-5.4,-ab-.05,0,az))]),P('Anchor nut','A307 bolt steel','5/16 IN, 1/2 WRENCH',[350,0,-450],[hexY(.5*IN,ab+.2,ab+7,0,az)])]},
  note:p=>{const F=signFace(p.k,p.s===2,p.v);return['SIGN '+F.code+', '+F.col+', REFLECTIVE','LETTER HEIGHTS AND WIDTHS FOLLOW THE FEDERAL TABLE. LETTER SHAPES ARE BLUE PLOT LETTERING.']}},
 rail:{n:'Guardrail',c:'Road',d:[['n','Rail sections',2,1,4],['k','Posts',1,1,2],['rh','Top of rail',787,700,813],['pl','Post length',1829,1500,2438]],o:{k:[[1,'Steel'],[2,'Wood']]},
  b(p){const pf=wbeam(),t=2.67,L=4130,lay=3810,cz=p.rh-pf.w/2,top=p.rh+IN,yb=0,bd=8*IN,pw=6*IN,x0=i=>i*lay,rails=rep(p.n,i=>mv(railMesh(pf,t,L),x0(i),-(i%2)*5,cz)),PX=rep(p.n,i=>[1,3].map(j=>({x:x0(i)+160+952.5*j,d:(i%2)*5}))).flat(),ofs=p.k===1?1.125*IN:0,bl=(p.k===1?10:18)*IN;
   const bo=({x})=>mv(extrude(rect(-pw/2,0,pw/2,bd),null,0,1),0,0,0),blk=PX.map(({x})=>mv(stand(rect(-pw/2-ofs,cz-7*IN,pw/2-ofs,cz+7*IN),[circ(.375*IN,0,cz,20)],-bd-t/2,-t/2-.01),x,0,0)),y0=bd+t/2+.02;
   const D=5.83*IN,bf=3.94*IN,tw=.17*IN,tf=.195*IN,z0=top-p.pl,post=PX.map(({x})=>p.k===1?mv(cat(...[y0,y0+D-tf].map(y=>stand(rect(-bf/2-ofs,z0,bf/2-ofs,top),[circ(.406*IN,0,cz,20)],-y-tf,-y)),box(-tw/2-ofs,tw/2-ofs,y0+tf,y0+D-tf,z0,top)),x,0,0):mv(stand(rect(-pw/2,z0,pw/2,top),[circ(.375*IN,0,cz,20)],-y0-bd,-y0),x,0,0)),back=p.k===1?y0+tf:y0+bd;
   const r=5/16*IN,hd=(x,y,z)=>mv(xf(lathe([[0,0],[16.5,0],[14,5],[8,8],[0,8.6]],28),TO),x,y,z),o=[P('W beam rail','Guardrail steel M180','4130 LONG, 12 GAUGE',[0,-500,0],rails),P('Blockouts','Pressure treated pine','6 X 8 X 14 IN',[0,0,0],blk),P(p.k===1?'Steel posts':'Wood posts',p.k===1?'Mild steel A36':'Pressure treated pine',(p.k===1?'W6 X 8.5 X ':'6 X 8 IN X ')+f1(p.pl),[0,450,0],post),
    P('Post bolts','A307 bolt steel',`5/8 X ${p.k===1?10:18} IN`,[0,-800,0],PX.map(({x,d})=>cat(rod(r,-d-t/2,-d-t/2+bl,x,cz),hd(x,-d-t/2-.05,cz)))),P('Post nuts','A307 bolt steel','5/8 IN',[0,800,0],PX.map(({x})=>hexY(1.0625*IN,back+.1,back+14,x,cz)))];
   if(p.n>1){const B0=[];for(let i=1;i<p.n;i++)for(const h of pf.sp)for(const u of[-108,108]){const nx=h.n,a=Math.atan2(nx[1],-nx[0]),m=cat(tube(0,r,-16,16,18),lathe([[0,-24],[8,-23],[15,-19],[15,-16.01],[0,-16.01]],20));B0.push(mv(xf(m,mul(Rx(-a),TO)),x0(i)+160+u,h.u-2.5,cz+h.v))}o.push(P('Splice bolts','A307 bolt steel','5/8 X 1-1/4 IN',[0,-1000,0],B0))}
   return o},
  note:p=>['POSTS EVERY 1905 MM [6 FT 3 IN], SPLICES HALFWAY BETWEEN POSTS','RAIL HEIGHT 787 MM [31 IN], PLUS OR MINUS 25','RUNS NEED CRASH TESTED END SECTIONS, NOT DRAWN']},
 culvert:{n:'Culvert pipe',c:'Road',d:[['k','Inside diameter',3,1,8],['g','Metal thickness',1,1,4],['l','Length',2438,600,3660,10]],o:{k:[[1,'12 inch'],[2,'18 inch'],[3,'24 inch'],[4,'30 inch'],[5,'36 inch'],[6,'42 inch'],[7,'48 inch'],[8,'60 inch']],g:[[1,'16 gauge, 0.064 in'],[2,'14 gauge, 0.079 in'],[3,'12 gauge, 0.109 in'],[4,'10 gauge, 0.138 in']]},
  b(p){const d=[12,18,24,30,36,42,48,60][p.k-1]*IN,t=[.064,.079,.109,.138][p.g-1]*IN,n=Math.round(p.l/(8/3*IN)*4),s=p.l/n,cs=sqrtf(s,IN/4),w=i=>[0,1,0,-1][i%4]*IN/4,a=[],b=[];for(let i=0;i<=n;i++){const r=d/2+IN/4+t/2+w(i);a.push([r-t/2*cs,i*s]);b.push([r+t/2*cs,i*s])}return[P('Corrugated pipe','Galvanized culvert steel',`${f1(d)} INSIDE X ${f1(p.l)}, ${[16,14,12,10][p.g-1]} GAUGE`,[0,0,0],[xf(lathe([...b,...a.reverse()],48),Ry(PI/2))])]},
  note:()=>['CORRUGATIONS 68 X 13 MM [2-2/3 X 1/2 IN], DRAWN AS STRAIGHT RINGS','COVER AT LEAST 305 MM [12 IN] OF SOIL UNDER HIGHWAY TRAFFIC']}
});
const sqrtf=(s,h)=>hyp(s,h)/s;
function inPoly(p,R){let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++)if((R[i][1]>p[1])!==(R[j][1]>p[1])&&p[0]<(R[j][0]-R[i][0])*(p[1]-R[i][1])/(R[j][1]-R[i][1])+R[i][0])c=!c;return c}
/* the W shape. u is depth toward the back, v is height. Folded from a flat sheet so every slot is a real slot */
function wbeam(){const K=[[-156,65],[-136,76],[-118,4],[-76,4],[-28,80],[28,80],[76,4],[118,4],[136,76],[156,65]].map(([v,u])=>({v,u:u-80}));const pt=[],r=14;K.forEach((p,i)=>{if(!i||i===K.length-1){pt.push([p.v,p.u]);return}const a=K[i-1],b=K[i+1],A=[a.v-p.v,a.u-p.u],Z=[b.v-p.v,b.u-p.u],la=hyp(...A),lz=hyp(...Z),th=Math.acos((A[0]*Z[0]+A[1]*Z[1])/la/lz),rr=i===1||i===K.length-2?6:r,d=Math.min(rr/Math.tan(th/2),la*.45,lz*.45);for(let k=0;k<=4;k++){const q=k/4,s=[p.v+A[0]/la*d,p.u+A[1]/la*d],e=[p.v+Z[0]/lz*d,p.u+Z[1]/lz*d];pt.push([s[0]*(1-q)**2+2*p.v*q*(1-q)+e[0]*q*q,s[1]*(1-q)**2+2*p.u*q*(1-q)+e[1]*q*q])}});
  const seg=pt.slice(1).map((b,i)=>{const a=pt[i];return{a,b,l:hyp(b[0]-a[0],b[1]-a[1])}}),flat=[...seg].sort((a,b)=>b.l-a.l),c=seg.reduce((m,s)=>abs(s.a[0]+s.b[0])<abs(m.a[0]+m.b[0])?s:m),sl=seg.filter(s=>s.l>30&&s!==c&&abs(s.b[1]-s.a[1])>10),sp=sl.map(s=>{const n=[(s.b[1]-s.a[1])/s.l,-(s.b[0]-s.a[0])/s.l];return{s,v:(s.a[0]+s.b[0])/2,u:(s.a[1]+s.b[1])/2,n:[n[0],n[1]]}});return{pt,seg,c,sp,w:312,dev:seg.reduce((a,s)=>a+s.l,0)}}
function railMesh(pf,t,L){const o=[],n=pf.pt.length,N=pf.pt.map((p,i)=>{const a=pf.pt[Math.max(0,i-1)],b=pf.pt[Math.min(n-1,i+1)],nr=(p,q)=>{const l=hyp(q[0]-p[0],q[1]-p[1]);return[-(q[1]-p[1])/l,(q[0]-p[0])/l]},u=i?nr(a,p):nr(p,b),v=i<n-1?nr(p,b):nr(a,p),m=[u[0]+v[0],u[1]+v[1]],k=2/(m[0]*m[0]+m[1]*m[1]);return[m[0]*k*t/2,m[1]*k*t/2]});
  const slot=(x,s,a,b)=>rep(20,i=>{const g=TAU*i/20,h=(a-b)/2;return[x+Math.sign(cos(g+.01))*h+b/2*cos(g),s+b/2*sin(g)]});
  pf.seg.forEach((g,i)=>{const hs=[];if(g===pf.c)for(let j=0;j<5;j++)hs.push(slot(160+952.5*j,g.l/2,65,20));if(pf.sp.some(z=>z.s===g))for(const x of[52,268,L-268,L-52])hs.push(slot(x,g.l/2,30,24));
    const at=(q,sd)=>{const f=q[1]/g.l,v=g.a[0]+(g.b[0]-g.a[0])*f+sd*(N[i][0]*(1-f)+N[i+1][0]*f),u=g.a[1]+(g.b[1]-g.a[1])*f+sd*(N[i][1]*(1-f)+N[i+1][1]*f);return[q[0],u,v]},R=[rect(0,0,L,g.l),...hs.map(h=>wind(h,false))],fl=[],ix=[],Q=[];R.forEach((r,j)=>{if(j)ix.push(fl.length/2);r.forEach(q=>{fl.push(...q);Q.push(q)})});const T=earcut(fl,ix.length?ix:null);
    for(let k=0;k<T.length;k+=3){let[a,b,c]=[Q[T[k]],Q[T[k+1]],Q[T[k+2]]];if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[b,c]=[c,b];o.push(...at(a,1),...at(c,1),...at(b,1),...at(a,-1),...at(b,-1),...at(c,-1))}
    R.forEach((r,j)=>r.forEach((a,k)=>{const b=r[(k+1)%r.length];if(!j&&(k===0&&i>0||k===2&&i<pf.seg.length-1))return;o.push(...at(a,-1),...at(b,1),...at(b,-1),...at(a,-1),...at(a,1),...at(b,1))}))});return o}

function params(type,given){const p={};for(const d of C[type].d){let v=given&&isFinite(given[d[0]])&&given[d[0]]!==null?+given[d[0]]:d[2];v=Math.min(d[4],Math.max(d[3],v));if((/^(n|k|nx|ny|zs|zp)$/.test(d[0])||type==='gears'&&/^(a|z)$/.test(d[0]))&&!/^s[A-Z]/.test(type)&&d[2]%1===0||d[0]==='nx'||d[0]==='ny')v=Math.round(v);if(type==='hinge'&&d[0]==='k'&&v%2===0)v++;p[d[0]]=v}if(C[type].o)for(const k in C[type].o)p[k]=C[type].o[k].reduce((a,b)=>abs(b[0]-p[k])<abs(a[0]-p[k])?b:a)[0];if(C[type].fix)C[type].fix(p);return p}
/* ---------- edges from triangles ---------- */
function edges(t,sharp){const ids=new Map(),pos=[],E=new Map(),id=i=>{const k=Math.round(t[i]*500)+'_'+Math.round(t[i+1]*500)+'_'+Math.round(t[i+2]*500);let v=ids.get(k);if(v===undefined){v=pos.length;ids.set(k,v);pos.push([t[i],t[i+1],t[i+2]])}return v};
  for(let i=0;i<t.length;i+=9){const a=id(i),b=id(i+3),c=id(i+6);if(a===b||b===c||a===c)continue;const A=pos[a],B=pos[b],D=pos[c],n=cross([B[0]-A[0],B[1]-A[1],B[2]-A[2]],[D[0]-A[0],D[1]-A[1],D[2]-A[2]]),l=hyp(...n);if(l<1e-9)continue;const N=[n[0]/l,n[1]/l,n[2]/l];
    for(const[u,v]of[[a,b],[b,c],[c,a]]){const k=u<v?u*4194304+v:v*4194304+u,e=E.get(k);if(!e)E.set(k,[u,v,N,null]);else if(!e[3])e[3]=N}}
  const o=[];for(const e of E.values()){let k=1,n2=e[3]||e[2];if(e[3]){const d=dot(e[2],e[3]);if(d>.99999)continue;k=d<(sharp||.88)?1:0}o.push([pos[e[0]],pos[e[1]],e[2],n2,k])}return o}
const volume=t=>{let v=0;for(let i=0;i<t.length;i+=9)v+=t[i]*(t[i+4]*t[i+8]-t[i+5]*t[i+7])-t[i+1]*(t[i+3]*t[i+8]-t[i+5]*t[i+6])+t[i+2]*(t[i+3]*t[i+7]-t[i+4]*t[i+6]);return abs(v)/6};
/* ---------- build one item, cached ---------- */
const cache=new Map();
function build(it){const c=C[it.type];if(!c)return null;const p=params(it.type,it.p),mat=it.mat||'Steel',key=it.type+JSON.stringify([p,it.pm||0,it.pf||0])+(c.mat?mat:'')+(it.type==='mesh'?it.meshId+(it.label||''):'');let m=cache.get(key);if(m)return m;
  const parts=c.b(p,mat,it);for(const q of parts){const k=DEFM[it.type],w=it.pm&&it.pm[q.n];if(k&&!c.mat)q.m=k[q.n]||k['*']||q.m;if(w&&MAT[w])q.m=w;q.f=it.pf&&it.pf[q.n]||''}const B=c.face?Rx(PI/2):I(),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const q of parts)for(const g of q.g){g.ed=edges(g.t);if(g.t.skip)g.ed=g.ed.filter(e=>!g.t.skip(e[0],e[1]));for(let i=0;i<g.t.length;i+=3){const v=ap(B,g.t[i],g.t[i+1],g.t[i+2]);for(let j=0;j<3;j++){if(v[j]<lo[j])lo[j]=v[j];if(v[j]>hi[j])hi[j]=v[j]}}}
  const ctr=[0,1,2].map(j=>(lo[j]+hi[j])/2),size=[0,1,2].map(j=>hi[j]-lo[j]);
  for(const q of parts)q.kg=q.g.reduce((s,g)=>s+volume(g.t),0)*DEN[q.m]/1e6;
  m={key,parts,base:mul(Tm(-ctr[0],-ctr[1],-ctr[2]),B),size,rad:hyp(...size)/2,p,motion:parts.some(q=>q.g.some(g=>g.a)),notes:c.note?c.note(p):[]};
  if(cache.size>60)cache.clear();cache.set(key,m);return m}
const itemM=it=>{const r=it.r||I();return mul(Tm(...it.pos),r)};
const partM=(it,m,q,g,ex,t)=>{const e=g.e||q.e;let M=mul(itemM(it),m.base);if(ex)M=mul(M,Tm(e[0]*ex,e[1]*ex,e[2]*ex));return g.a&&t?mul(M,g.a(t)):M};
function bounds(items,ex,t){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const it of items){const m=build(it);if(!m)continue;for(const q of m.parts)for(const g of q.g){const M=partM(it,m,q,g,ex||0,t||0),T=g.t;for(let i=0;i<T.length;i+=3){for(let j=0;j<3;j++){const v=M[j]*T[i]+M[4+j]*T[i+1]+M[8+j]*T[i+2]+M[12+j];if(v<lo[j])lo[j]=v;if(v>hi[j])hi[j]=v}}}}return lo[0]>hi[0]?{lo:[-50,-50,0],hi:[50,50,50]}:{lo,hi}}
/* ---------- house lettering: every letter is drawn with straight pen strokes ---------- */
const F={A:'0004264440 0242',B:'00063645443303 3342413000',C:'4536160501103041',D:'00062644422000',E:'46060040 0333',F:'460600 0333',G:'453616050110304143 4323',H:'0006 4046 0343',I:'1030 1636 2026',J:'4641301001',K:'0006 460340',L:'060040',M:'0006234640',N:'00064046',O:'100105163645413010',P:'00063645443303',Q:'100105163645413010 2240',R:'00063645443303 2340',S:'453616050413334241301001',T:'0646 2620',U:'060110304146',V:'062046',W:'0610233046',X:'0046 0640',Y:'062346 2320',Z:'06460040',
0:'100105163645413010 1135',1:'052620 1030',2:'05163645440040',3:'05163645443313 334241301001',4:'30360242',5:'460604344341301001',6:'4536160501103041423303',7:'064610',8:'130405163645443313 1302011030414233',9:'01103041453616050413 1343','.':'2021',',':'2210','[':'36161030',']':'16363010','-':'1333','+':'0343 2125','/':'0046',':':'2122 2425','(':'36151130',')':'16353110',"'":'2625','"':'1615 3635','#':'1016 3036 0242 0444','%':'0046 0616150506 4030314140','=':'0242 0444','Ø':'100105163645413010 0046','°':'1636341416','&':'40041526353402 01103042','!':'2622 2021','?':'051636454423 2021','_':'0040','×':'0046 0640','*':'0343 1135 1531'};
const GL={};for(const k in F)GL[k]=F[k].split(' ').map(s=>s.match(/../g).map(q=>[+q[0],+q[1]]));
const ADV=5.6;
const textW=(s,h)=>String(s).length*ADV*h/6-1.6*h/6;
/* ---------- display list: everything on a sheet is a pen stroke, in mm, y up ---------- */
class Pen{constructor(){this.o=[];this.y='line';this.ty=''}
  l(p,w,c,d){if(p.length>1)this.o.push({p,w:w||.25,y:this.y,d:d||0});return this}
  fill(p,c){this.o.push({p,f:1,c});return this}
  rect(x,y,w,h,t,c){return this.l([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],t,c)}
  circ(x,y,r,t,c){return this.l(rep(33,i=>[x+r*cos(TAU*i/32),y+r*sin(TAU*i/32)]),t,c)}
  t(s,x,y,h,o){o=o||{};s=String(s).toUpperCase();if(o.max){const w=textW(s,h);if(w>o.max)h*=o.max/w}const k=h/6,w=textW(s,h),was=this.y;this.y=this.ty||'text';if(o.a==='c')x-=w/2;if(o.a==='r')x-=w;
    for(const ch of s){for(const st of GL[ch]||[])this.l(st.map(q=>[x+q[0]*k,y+q[1]*k]),o.w||h*.085,o.c);x+=ADV*k}this.y=was;return this}
  tv(s,x,y,h){const q=new Pen();q.t(s,0,0,h,{a:'c'});for(const e of q.o)this.l(e.p.map(p=>[x-p[1],y+p[0]]),e.w,e.c);return this}
}
function hash(s){let a=0x811c9dc5,b=0x1b873593,c=0xcc9e2d51,d=0x9e3779b9;for(let i=0;i<s.length;i++){const k=s.charCodeAt(i);a=Math.imul(a^k,16777619);b=Math.imul(b^k,2246822519);c=Math.imul(c^k,3266489917);d=Math.imul(d^k,668265263);a^=b>>>13;b^=c>>>11;c^=d>>>15;d^=a>>>12}
  return[a,b,c,d].map(v=>{v^=v>>>16;v=Math.imul(v,0x85ebca6b);v^=v>>>13;v=Math.imul(v,0xc2b2ae35);return(v^v>>>16)>>>0})}
const r3=v=>Math.round(v*1000)/1000;
function mark(d){return hash(JSON.stringify([d.no,d.name,d.items.map(it=>[it.type,params(it.type,it.p),it.mat||'',it.meshId||'',it.label||'',it.pos.map(r3),(it.r||I()).map(r3),it.pm||0,it.pf||0]),d.dims||0,d.marks||0,d.dia||0]))}
const markText=h=>h.slice(0,2).map(v=>v.toString(16).toUpperCase().padStart(8,'0')).join('').match(/.{4}/g).join('-');
/* ---------- drafting view: true hidden line removal on the CPU. clip cuts the model open at that depth ---------- */
function project(items,view,ex,wantBalloon,clip){
  /* view rows: right, up, toward eye */
  const[R,U,T]=view,tris=[],segs=[],cuts=[],cl=clip!==undefined;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,zTop=-1e9;
  const pv=(M,a)=>{const w=ap(M,a[0],a[1],a[2]);return[dot(R,w),dot(U,w),dot(T,w)]},rd=(M,n)=>T[0]*(M[0]*n[0]+M[4]*n[1]+M[8]*n[2])+T[1]*(M[1]*n[0]+M[5]*n[1]+M[9]*n[2])+T[2]*(M[2]*n[0]+M[6]*n[1]+M[10]*n[2]);
  const mid=(a,b)=>{const t=(clip-a[2])/(b[2]-a[2]);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,clip]},add=(a,b,c)=>{tris.push(a,b,c);for(const v of[a,b,c]){if(v[0]<x0)x0=v[0];if(v[0]>x1)x1=v[0];if(v[1]<y0)y0=v[1];if(v[1]>y1)y1=v[1];if(v[2]>zTop)zTop=v[2]}};
  items.forEach(it=>{const m=build(it);if(!m)return;m.parts.forEach((q,qi)=>{const key=rowKey(q);for(const g of q.g){const M=partM(it,m,q,g,ex||0,0),cut=[];for(let i=0;i<g.t.length;i+=9){const P=[0,3,6].map(j=>pv(M,[g.t[i+j],g.t[i+j+1],g.t[i+j+2]]));
      if(!cl||P.every(p=>p[2]<=clip)){add(...P);continue}if(P.every(p=>p[2]>clip))continue;
      const o=[];let A,Z;for(let k=0;k<3;k++){const a=P[k],b=P[(k+1)%3],ia=a[2]<=clip,ib=b[2]<=clip;if(ia)o.push(a);if(ia!==ib){const c=mid(a,b);o.push(c);if(ia)A=c;else Z=c}}for(let k=1;k<o.length-1;k++)add(o[0],o[k],o[k+1]);if(A&&Z)cut.push([A,Z])}
    if(cut.length)cuts.push({key,m:q.m,i:qi,s:cut});
    for(const e of g.ed){if(!e[4]){const a=rd(M,e[2]),b=rd(M,e[3]);if(a*b>0||abs(a-b)<1e-9)continue}let a=pv(M,e[0]),b=pv(M,e[1]);if(cl){if(a[2]>clip&&b[2]>clip)continue;if(a[2]>clip)a=mid(a,b);else if(b[2]>clip)b=mid(a,b)}segs.push([a,b,key])}}})});
  const W=x1-x0||1,H=y1-y0||1,N=2000,k=N/Math.max(W,H),w=Math.ceil(W*k)+5,h=Math.ceil(H*k)+5,Z=new Float32Array(w*h).fill(-1e9);
  const sx=v=>(v-x0)*k+2,sy=v=>(v-y0)*k+2;
  for(let i=0;i<tris.length;i+=3){const a=tris[i],b=tris[i+1],c=tris[i+2],ax=sx(a[0]),ay=sy(a[1]),bx=sx(b[0]),by=sy(b[1]),cx=sx(c[0]),cy=sy(c[1]),D=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(abs(D)<1e-6)continue;
    const X0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),X1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx))),Y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),Y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
    for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const u=((bx-x)*(cy-y)-(by-y)*(cx-x))/D,v=((cx-x)*(ay-y)-(cy-y)*(ax-x))/D,t=1-u-v;if(u<-1e-6||v<-1e-6||t<-1e-6)continue;const z=u*a[2]+v*b[2]+t*c[2],j=y*w+x;if(z>Z[j])Z[j]=z}}
  /* solid faces where the cut goes through metal */
  for(const c of cuts){const s=c.s.map(([a,b])=>[[sx(a[0]),sy(a[1])],[sx(b[0]),sy(b[1])]]);for(let y=0;y<h;y++)for(const[a,b]of spans(s,y+.013))for(let x=Math.max(0,Math.ceil(a));x<=Math.min(w-1,b);x++)Z[y*w+x]=Math.max(Z[y*w+x],clip)}
  const eps=Math.max(W,H)*.0002,vis=[],hid=[],pts=new Map();
  const see=(x,y,z)=>{const X=Math.round(sx(x)),Y=Math.round(sy(y));for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(i&&j)continue;const a=X+i,b=Y+j;if(a<0||b<0||a>=w||b>=h||Z[b*w+a]<=z+eps)return true}return false};
  for(const[a,b,key]of segs){const L=hyp((b[0]-a[0])*k,(b[1]-a[1])*k);if(L<.3)continue;const n=Math.max(1,Math.ceil(L/2));let st=null,from=0;const at=i=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];
    for(let i=0;i<n;i++){const f=(i+.5)/n,s=see(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f);if(s&&wantBalloon){let q=pts.get(key);if(!q)pts.set(key,q=[]);if(q.length<4000)q.push(at(i+.5))}
      if(st===null)st=s;else if(s!==st){(st?vis:hid).push([at(from),at(i)]);st=s;from=i}}
    (st?vis:hid).push([at(from),at(n)])}
  return{vis:join(vis),hid:join(hid),x0,x1,y0,y1,pts,cuts,see,view,to:p=>[dot(R,p),dot(U,p),dot(T,p)]}}
/* where a level line passes through solid material. Works on overlapping shapes too */
function spans(segs,y){const X=[];for(const[a,b]of segs)if((a[1]<=y)!==(b[1]<=y))X.push([a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),b[1]>a[1]?1:-1]);X.sort((p,q)=>p[0]-q[0]);const o=[];let w=0,st=0;for(const[x,d]of X){const was=w;w+=d;if(!was&&w)st=x;else if(was&&!w&&x-st>1e-7)o.push([st,x])}return o}
/* cut hatching by material: [angle, spacing, offset, dashed] */
const HAT={iron:[[45,2.6,0]],steel:[[45,3.6,0],[45,3.6,1]],brass:[[45,3.6,0],[45,3.6,1.8,1]],plas:[[45,5,0],[45,5,.8],[45,5,1.6]],alum:[[45,2.8,0],[-45,5.6,0,1]],wood:[[12,1.5,0],[12,4.5,.5]],conc:[[50,4.2,0,1],[-15,5.2,0,1],[95,6,0,1]],glas:[[45,2.6,0,1]]};
function hatch(q,segs,mat,flip){for(const[a0,sp,off,ds]of HAT[(MAT[mat]||MAT.Steel).h]){const a=(flip?180-a0:a0)*PI/180,c=cos(a),s=sin(a),r=segs.map(([p,b])=>[[p[0]*c+p[1]*s,-p[0]*s+p[1]*c],[b[0]*c+b[1]*s,-b[0]*s+b[1]*c]]);let lo=1e9,hi=-1e9;for(const z of r)for(const p of z){if(p[1]<lo)lo=p[1];if(p[1]>hi)hi=p[1]}for(let y=Math.ceil((lo-off)/sp)*sp+off;y<hi;y+=sp)for(const[u,v]of spans(r,y+1e-5))q.l([[u*c-y*s,u*s+y*c],[v*c-y*s,v*s+y*c]],.13,0,ds)}}
function join(s){/* chain touching segments so dashes and files stay clean, drop doubles */
  const K=p=>Math.round(p[0]*200)+'_'+Math.round(p[1]*200),seen=new Set(),adj=new Map(),L=[];
  for(const q of s){const a=K(q[0]),b=K(q[1]);if(a===b)continue;const k=a<b?a+'|'+b:b+'|'+a;if(seen.has(k))continue;seen.add(k);const i=L.push([q[0],q[1],a,b,0])-1;for(const e of[a,b]){const l=adj.get(e);l?l.push(i):adj.set(e,[i])}}
  const out=[];const step=(key)=>{const l=adj.get(key);if(!l||l.length!==2)return-1;for(const i of l)if(!L[i][4])return i;return-1};
  for(const e of L){if(e[4])continue;e[4]=1;const p=[e[0],e[1]];let k=e[3],i;while((i=step(k))>=0){const n=L[i];n[4]=1;if(n[2]===k){p.push(n[1]);k=n[3]}else{p.push(n[0]);k=n[2]}}k=e[2];while((i=step(k))>=0){const n=L[i];n[4]=1;if(n[2]===k){p.unshift(n[1]);k=n[3]}else{p.unshift(n[0]);k=n[2]}}out.push(p)}return out}
const rowKey=q=>q.n+'|'+q.m+'|'+q.s+'|'+(q.f||'');
function partsList(d){const m=new Map();for(const it of d.items){const b=build(it);if(!b)continue;for(const q of b.parts){const k=rowKey(q),r=m.get(k);if(r){r.q+=q.g.length;r.kg+=q.kg}else m.set(k,{k,n:q.n,m:q.m,f:q.f||'',s:q.s,q:q.g.length,kg:q.kg})}}return[...m.values()]}
const kg=v=>v>=100?String(Math.round(v)):v>=1?v.toFixed(2):v.toFixed(3);
const SC=[[50,1],[20,1],[10,1],[5,1],[2,1],[1,1],[1,2],[1,3],[1,4],[1,5],[1,10],[1,20],[1,25],[1,50],[1,75],[1,100],[1,200],[1,500],[1,1000]];
/* ---------- measuring. A point remembers the exact corner it sits on, so sizes stay true when a part is resized ---------- */
function refPt(d,ref,ex,t){const it=d.items.find(i=>i.id===ref.id);if(!it)return null;const m=build(it),q=m&&m.parts[ref.q],g=q&&q.g[ref.g];if(!g||g.ed.length!==ref.n)return null;return ap(partM(it,m,q,g,ex||0,t||0),...g.ed[ref.e][ref.s])}
function roundOf(d,ref,ex,t){const it=d.items.find(i=>i.id===ref.id),m=it&&build(it),q=m&&m.parts[ref.q],g=q&&q.g[ref.g];if(!g||g.ed.length!==ref.n)return null;
  if(!g.adj){g.adj=new Map();const K=p=>p.map(v=>Math.round(v*500)).join();g.K=K;g.ed.forEach(e=>{if(e[4])for(const[a,b]of[[e[0],e[1]],[e[1],e[0]]]){const k=K(a),l=g.adj.get(k);l?l.push(b):g.adj.set(k,[b])}})}
  const s=g.ed[ref.e][ref.s],K=g.K,L=[s];let pr=null,c=s;for(let i=0;i<400;i++){const n=(g.adj.get(K(c))||[]);if(n.length!==2)return null;const x=pr===null?n[0]:K(n[0])===K(pr)?n[1]:n[0];if(K(x)===K(s))break;L.push(x);pr=c;c=x}
  if(L.length<12)return null;const o=[0,1,2].map(j=>L.reduce((a,p)=>a+p[j],0)/L.length),R=L.map(p=>hyp(p[0]-o[0],p[1]-o[1],p[2]-o[2])),r=Math.max(...R);if(r-Math.min(...R)>r*.004)return null;
  const M=partM(it,m,q,g,ex||0,t||0),n3=nrm(cross([L[0][0]-o[0],L[0][1]-o[1],L[0][2]-o[2]],[L[L.length>>2][0]-o[0],L[L.length>>2][1]-o[1],L[L.length>>2][2]-o[2]]));return{c:ap(M,...o),r,p:ap(M,...s),n:nrm([0,1,2].map(j=>M[j]*n3[0]+M[4+j]*n3[1]+M[8+j]*n3[2]))}}
const inch=v=>String(Math.round(v/25.4*1000)/1000),size=(v,d)=>f1(v)+(d&&d.unit==='mm'?'':' ['+inch(v)+']');
function dimInfo(d,m,ex){if(m.t==='dia'){const o=roundOf(d,m.a,ex);return o&&{o,v:o.r*2,s:'Ø'+size(o.r*2,d)}}const a=refPt(d,m.a,0),b=refPt(d,m.b,0);if(!a||!b)return null;return{a:refPt(d,m.a,ex),b:refPt(d,m.b,ex),v:hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2]),d:[0,1,2].map(i=>abs(a[i]-b[i])),s:size(hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2]),d)}}
/* shop marks. x,y is the joint, s is which way it reads */
const MARKS=[['note','Note','DRILL THROUGH'],['fillet','Fillet weld','5'],['round','Weld all around','5'],['groove','Groove weld',''],['finish','Surface finish','1.6'],['tap','Threaded hole','M6 X 1'],['bend','Bend','90°'],['tol','Tolerance','± 0.1'],['datum','Datum letter','A']];
function markSym(q,k,v,px,py,x,y,s,h){h=h||2.6;const w=textW(v||'',h),u=h/2.6,len=Math.max(14*u,w+8*u),t=(tx,a)=>q.t(v||'',tx,a,h);
  const a=Math.atan2(y-py,x-px);q.l([[x,y],[px,py]],.2*u);q.l([[px+2.2*u*cos(a+.25),py+2.2*u*sin(a+.25)],[px,py],[px+2.2*u*cos(a-.25),py+2.2*u*sin(a-.25)]],.25*u);
  if(k==='datum'){const c=7*u,X=s>0?x:x-c;q.rect(X,y-c/2,c,c,.3*u);q.t(v||'A',X+c/2,y-h/2,h,{a:'c'});return}
  q.l([[x,y],[x+s*len,y]],.25*u);const m=x+s*len*.68,L=s>0?x+1.5*u:x-len+1.5*u;
  if(k==='fillet'||k==='round'||k==='groove'){if(k==='groove')q.l([[m-2*u,y-3*u],[m,y],[m+2*u,y-3*u]],.3*u);else q.l([[m-1*u,y],[m-1*u,y-3*u],[m+2*u,y],[m-1*u,y]],.3*u);if(v)q.t(v,m-2.4*u,y-3.2*u,h,{a:'r'});if(k==='round')q.circ(x,y,1.3*u,.3*u);return}
  if(k==='finish'){const X=s>0?x+3*u:x-len+3*u;q.l([[X-1.6*u,y+2.4*u],[X,y],[X+3*u,y+5.2*u],[X+3*u+w+1.5*u,y+5.2*u]],.3*u);q.t(v||'',X+3.2*u,y+1.9*u,h);return}
  if(k==='bend'){q.t('BEND '+(v||''),L,y+1.2*u,h);return}if(k==='tap'){q.t('TAP '+(v||''),L,y+1.2*u,h);return}t(L,y+1.2*u)}
/* ---------- diagram symbols, drawn on a grid. one grid step is five millimeters on the sheet ---------- */
const arc=(x,y,r,a,b,n)=>rep((n||12)+1,i=>{const t=(a+(b-a)*i/(n||12))*PI/180;return[x+r*cos(t),y+r*sin(t)]}),ci=(x,y,r)=>arc(x,y,r,0,360,28),bow=[[-1,-.6],[-1,.6],[1,-.6],[1,.6],[-1,-.6]],le=[[[-2,0],[-1,0]],[[1,0],[2,0]]],P2=[[-2,0],[2,0]];
const SYM={
 res:['Resistor','R','elec',[...le,[[-1,0],[-.83,.4],[-.5,-.4],[-.17,.4],[.17,-.4],[.5,.4],[.83,-.4],[1,0]]],P2],
 cap:['Capacitor','C','elec',[[[-2,0],[-.2,0]],[[.2,0],[2,0]],[[-.2,-.8],[-.2,.8]],[[.2,-.8],[.2,.8]]],P2],
 ind:['Coil','L','elec',[...le,...[-.75,-.25,.25,.75].map(x=>arc(x,0,.25,180,0))],P2],
 dio:['Diode','D','elec',[[[-2,0],[2,0]],[[-.6,-.6],[-.6,.6],[.6,0],[-.6,-.6]],[[.6,-.6],[.6,.6]]],P2],
 led:['LED','D','elec',[[[-2,0],[2,0]],[[-.6,-.6],[-.6,.6],[.6,0],[-.6,-.6]],[[.6,-.6],[.6,.6]],[[0,.7],[.5,1.3]],[[.5,1.3],[.2,1.2]],[[.5,1.3],[.48,1]],[[.5,.6],[1,1.2]],[[1,1.2],[.7,1.1]],[[1,1.2],[.98,.9]]],P2],
 bat:['Battery','B','elec',[[[-2,0],[-.5,0]],[[.5,0],[2,0]],[[-.5,-.9],[-.5,.9]],[[-.17,-.45],[-.17,.45]],[[.17,-.9],[.17,.9]],[[.5,-.45],[.5,.45]],[[-1.1,.35],[-1.1,.75]],[[-1.3,.55],[-.9,.55]]],P2],
 ac:['AC power','V','elec',[...le,ci(0,0,1),arc(-.3,0,.3,180,0),arc(.3,0,.3,180,360)],P2],
 gnd:['Ground','','elec',[[[0,0],[0,-.6]],[[-.9,-.6],[.9,-.6]],[[-.55,-.9],[.55,-.9]],[[-.2,-1.2],[.2,-1.2]]],[[0,0]]],
 sw:['Switch','S','elec',[[[-2,0],[-.95,0]],[[.95,0],[2,0]],ci(-.8,0,.15),ci(.8,0,.15),[[-.68,.1],[.75,.8]]],P2],
 btn:['Push button','S','elec',[[[-2,0],[-.95,0]],[[.95,0],[2,0]],ci(-.8,0,.15),ci(.8,0,.15),[[-.9,.45],[.9,.45]],[[0,.45],[0,1]],[[-.35,1],[.35,1]]],P2],
 fuse:['Fuse','F','elec',[[[-2,0],[2,0]],[[-1,-.35],[1,-.35],[1,.35],[-1,.35],[-1,-.35]]],P2],
 brk:['Breaker','CB','elec',[[[-2,0],[-.95,0]],[[.95,0],[2,0]],ci(-.8,0,.15),ci(.8,0,.15),arc(0,.1,.8,165,15)],P2],
 lamp:['Light','LT','elec',[...le,ci(0,0,1),[[-.7,-.7],[.7,.7]],[[-.7,.7],[.7,-.7]]],P2],
 mot:['Motor','M','elec',[...le,ci(0,0,1)],P2,'M'],
 coil:['Relay coil','K','elec',[...le,ci(0,0,1)],P2,'K'],
 no:['Contact, open','K','elec',[[[-2,0],[-.3,0]],[[.3,0],[2,0]],[[-.3,-.7],[-.3,.7]],[[.3,-.7],[.3,.7]]],P2],
 nc:['Contact, closed','K','elec',[[[-2,0],[-.3,0]],[[.3,0],[2,0]],[[-.3,-.7],[-.3,.7]],[[.3,-.7],[.3,.7]],[[-.7,-.8],[.7,.8]]],P2],
 out:['Outlet','J','elec',[[[-2,0],[-1,0]],ci(0,0,1),[[-.3,-.45],[-.3,.45]],[[.3,-.45],[.3,.45]]],[[-2,0]]],
 xfm:['Transformer','T','elec',[...[-.75,-.25,.25,.75].flatMap(y=>[arc(-.8,y,.25,-90,90),arc(.8,y,.25,90,270)]),[[-.15,-1],[-.15,1]],[[.15,-1],[.15,1]],[[-2,1],[-.8,1]],[[-2,-1],[-.8,-1]],[[2,1],[.8,1]],[[2,-1],[.8,-1]]],[[-2,1],[-2,-1],[2,1],[2,-1]]],
 npn:['Transistor NPN','Q','elec',[ci(0,0,1.1),[[-2,0],[-.4,0]],[[-.4,-.6],[-.4,.6]],[[-.4,.25],[.5,.9],[1,2]],[[-.4,-.25],[.5,-.9],[1,-2]],[[.15,-.9],[.5,-.9],[.4,-.55]]],[[-2,0],[1,2],[1,-2]]],
 box:['Module','U','elec',[[[-2,-2.6],[2,-2.6],[2,2.6],[-2,2.6],[-2,-2.6]],...[-2,-1,0,1,2].flatMap(y=>[[[-3,y],[-2,y]],[[2,y],[3,y]]])],[-2,-1,0,1,2].flatMap(y=>[[-3,y],[3,y]])],
 gate:['Gate valve','V','pipe',[...le,bow],P2],
 globe:['Globe valve','V','pipe',[...le,bow,ci(0,0,.3),ci(0,0,.2),ci(0,0,.1)],P2],
 ballv:['Ball valve','V','pipe',[...le,bow,ci(0,0,.38)],P2],
 chk:['Check valve','V','pipe',[...le,[[-1,-.6],[-1,.6],[1,0],[-1,-.6]],[[1,-.6],[1,.6]]],P2],
 sol:['Solenoid valve','V','pipe',[...le,bow,[[0,0],[0,.9]],[[-.5,.9],[.5,.9],[.5,1.7],[-.5,1.7],[-.5,.9]]],P2,'S',1],
 rel:['Relief valve','RV','pipe',[[[0,-2],[0,-1]],[[-.6,-1],[.6,-1],[0,0],[-.6,-1]],[[1,-.6],[1,.6],[0,0],[1,-.6]],[[1,0],[2,0]],[[0,0],[0,.4],[-.3,.55],[.3,.8],[-.3,1.05],[0,1.2],[0,1.5]]],[[0,-2],[2,0]]],
 reg:['Pressure regulator','PR','pipe',[...le,bow,[[0,0],[0,.8]],[[-.8,.8],[.8,.8]],arc(0,.8,.8,0,180)],P2],
 pump:['Pump','P','pipe',[...le,ci(0,0,1),[[-.5,.866],[1,0],[-.5,-.866]]],P2],
 tank:['Tank','TK','pipe',[[[-1.5,-2],[-1.5,2]],[[1.5,-2],[1.5,2]],arc(0,2,1.5,0,180).map(p=>[p[0],2+(p[1]-2)*.45]),arc(0,-2,1.5,180,360).map(p=>[p[0],-2+(p[1]+2)*.45]),[[0,2.68],[0,3]],[[0,-2.68],[0,-3]],[[-2,1],[-1.5,1]],[[-2,-1],[-1.5,-1]],[[2,1],[1.5,1]],[[2,-1],[1.5,-1]]],[[0,3],[0,-3],[-2,1],[-2,-1],[2,1],[2,-1]]],
 heat:['Heater','H','pipe',[...le,ci(0,0,1),[[-1,0],[-.5,0],[-.25,.5],[.25,-.5],[.5,0],[1,0]]],P2],
 filt:['Filter','FL','pipe',[...le,[[-1,0],[0,1],[1,0],[0,-1],[-1,0]],[[0,.8],[0,.35]],[[0,.15],[0,-.15]],[[0,-.35],[0,-.8]]],P2],
 gau:['Pressure gauge','PG','pipe',[[[0,0],[0,1]],ci(0,1.8,.8)],[[0,0]],'P',1.8],
 flow:['Flow meter','FM','pipe',[...le,ci(0,0,1)],P2,'F'],
 uni:['Union','','pipe',[[[-2,0],[-.25,0]],[[.25,0],[2,0]],[[-.25,-.5],[-.25,.5]],[[0,-.5],[0,.5]],[[.25,-.5],[.25,.5]]],P2],
 red:['Reducer','','pipe',[...le,[[-1,-.7],[-1,.7],[1,.35],[1,-.35],[-1,-.7]]],P2],
 capp:['Pipe cap','','pipe',[[[-1,0],[0,0]],[[0,-.5],[0,.5]],arc(0,0,.5,90,-90)],[[-1,0]]],
 bib:['Faucet','HB','pipe',[[[-2,0],[-1,0]],[[-1,-.5],[-1,.5],[0,0],[-1,-.5]],[[0,0],[.8,0],[.8,-.8]],[[-.5,.25],[-.5,.9]],[[-.9,.9],[-.1,.9]]],[[-2,0]]],
 drn:['Floor drain','FD','pipe',[ci(0,0,.8),[[-.56,-.56],[.56,.56]],[[-.8,0],[.8,0]],[[-.56,.56],[.56,-.56]],[[0,-.8],[0,-2]]],[[0,-2]]],
 spr:['Spray head','SP','pipe',[[[0,2],[0,.6]],[[-.6,.6],[.6,.6],[0,.1],[-.6,.6]],[[-.5,0],[-.9,-.7]],[[0,-.1],[0,-.8]],[[.5,0],[.9,-.7]]],[[0,2]]]
};
/* lines: name, kind, code drawn on it, dash, plain words for the list */
const LINES={
 wire:['Copper wire','wire','',0,'STRANDED OR SOLID COPPER'],romex:['House cable','wire','NM',0,'INDOOR, DRY WALLS ONLY'],lowv:['Low voltage wire','wire','LV',0,'CONTROL AND SENSOR WIRING'],cat6:['Cat 6 cable','wire','CAT6',0,'NETWORK AND POE'],coax:['Coax','wire','COAX',0,'VIDEO AND ANTENNA'],dc:['Battery cable','wire','DC',0,'HEAVY FLEXIBLE COPPER'],
 cu:['Copper type L','pipe','CU',0,'WATER, SOLDERED OR PRESSED'],pex:['PEX','pipe','PEX',0,'FLEXIBLE WATER PIPE, CRIMPED'],bi:['Black iron','pipe','BI',0,'GAS AND STEAM, THREADED'],galv:['Galvanized steel','pipe','GALV',0,'OLDER WATER LINES, THREADED'],pvc:['PVC schedule 40','pipe','PVC',0,'COLD WATER AND IRRIGATION, GLUED'],cpvc:['CPVC','pipe','CPVC',0,'HOT AND COLD WATER, GLUED'],abs:['ABS drain','pipe','ABS',1,'DRAIN AND VENT, GLUED'],ss:['Stainless tube','pipe','SS',0,'FOOD AND CHEMICAL LINES'],hyd:['Hydraulic hose','pipe','HYD',1,'HIGH PRESSURE OIL'],air:['Air line','pipe','AIR',1,'COMPRESSED AIR'],poly:['Poly tubing','pipe','PE',0,'DRIP AND IRRIGATION']};
const symPt=(s,x,y)=>{if(s.f)x=-x;for(let i=0;i<(s.r||0)%4;i++)[x,y]=[-y,x];return[s.x+x,s.y+y]};
const hasDia=d=>!!(d.dia&&(d.dia.s.length||d.dia.l.length));
function diagram(q,d,sel){const G=5,gx=x=>20+x*G,gy=y=>65+y*G,D=d.dia||{s:[],l:[]},ends=new Map();
  D.l.forEach((l,i)=>{const L=LINES[l.k]||LINES.wire,pipe=L[1]==='pipe',p=l.p.map(a=>[gx(a[0]),gy(a[1])]);q.y=sel&&sel.l===i?'mark':pipe?'pipe':'wire';q.l(p,pipe?.75:.35,0,L[3]);for(const e of[l.p[0],l.p[l.p.length-1]]){const k=e.join();ends.set(k,[(ends.get(k)||[0])[0]+1,q.y])}
    const t=[l.v,L[2]].filter(Boolean).join(' ');if(t){let b=0,at=0;for(let j=0;j<p.length-1;j++){const n=hyp(p[j+1][0]-p[j][0],p[j+1][1]-p[j][1]);if(n>b){b=n;at=j}}const a=p[at],c=p[at+1],X=(a[0]+c[0])/2,Y=(a[1]+c[1])/2;if(abs(a[0]-c[0])>abs(a[1]-c[1]))q.t(t,X,Y+1.2,2,{a:'c'});else q.t(t,X+1.4,Y-1,2)}});
  /* a dot where three ends meet, or where an end lands on the middle of another line */
  for(const[k,[n,y]]of ends){const[x,z]=k.split(',').map(Number);let m=n;for(const l of D.l)for(let j=0;j<l.p.length-1;j++){const a=l.p[j],b=l.p[j+1];if((a[0]===b[0]&&x===a[0]&&(z-a[1])*(z-b[1])<0)||(a[1]===b[1]&&z===a[1]&&(x-a[0])*(x-b[0])<0))m+=2}if(m>2){q.y=y;for(const r of[.8,.5,.2])q.circ(gx(x),gy(z),r,.35)}}
  D.s.forEach((s,i)=>{const S=SYM[s.k];if(!S)return;q.y=sel&&sel.s===i?'mark':'sym';let hi=-9,wd=0;for(const st of S[3])q.l(st.map(p=>{const w=symPt(s,p[0],p[1]);hi=Math.max(hi,w[1]-s.y);wd=Math.max(wd,w[0]-s.x);return[gx(w[0]),gy(w[1])]}),.35);
    if(S[5]){const c=symPt(s,0,S[6]===1?1.3:S[6]||0);q.t(S[5],gx(c[0]),gy(c[1])-1.4,2.8,{a:'c'})}
    const up=(s.r||0)%2,a=[s.n,s.v].filter(Boolean);if(s.k==='box'){q.t(s.n||'',gx(s.x),gy(s.y)+.6,2.6,{a:'c',max:18});q.t(s.v||'',gx(s.x),gy(s.y)-3.4,2.1,{a:'c',max:18})}else if(up)a.forEach((t,j)=>q.t(t,gx(s.x+wd)+1.6,gy(s.y)+.6-j*3.4,2.2));else a.forEach((t,j)=>q.t(t,gx(s.x),gy(s.y+hi)+1.4+(a.length-1-j)*3.2,2.2,{a:'c'}))})}
/* ---------- the sheets. A3 landscape, house layout ---------- */
const X=252,XR=405,CW=XR-X,TB=58,W3=420,H3=297;
function frame(q,d,pg,of,title,scale){const W=W3,H=H3,h=mark(d),bits=h.flatMap(v=>rep(32,i=>v>>>i&1));
  const gr=new Pen();gr.y='grid';for(let x=15;x<W-14;x+=5)gr.l([[x,15],[x,H-15]],.06);for(let y=15;y<H-14;y+=5)gr.l([[15,y],[W-15,y]],.06);q.o=gr.o.concat(q.o);
  /* house frame: notched corners, drawing code ticks between the two lines */
  const fr=(m,n)=>[[m+n,m],[W-m-n,m],[W-m,m+n],[W-m,H-m-n],[W-m-n,H-m],[m+n,H-m],[m,H-m-n],[m,m+n],[m+n,m]];q.y='frame';q.l(fr(6,9),.35);q.l(fr(13,6),.8);
  let b=0;const tick=(x,y,dx,dy)=>{const v=bits[b++%128];q.l([[x+dx*(v?.8:2.4),y+dy*(v?.8:2.4)],[x+dx*(v?6.2:4.6),y+dy*(v?6.2:4.6)]],v?.7:.22)};
  for(let i=0;i<40;i++)tick(24+i*(W-48)/39,6,0,1);for(let i=0;i<24;i++)tick(W-6,24+i*(H-48)/23,-1,0);for(let i=0;i<40;i++)tick(W-24-i*(W-48)/39,H-6,0,-1);for(let i=0;i<24;i++)tick(6,H-24-i*(H-48)/23,1,0);
  /* title block with seal */
  const rows=partsList(d),Y=19,BH=TB-Y;q.y='table';q.l([[X+5,Y],[XR,Y],[XR,Y+BH],[X,Y+BH],[X,Y+5],[X+5,Y]],.7);
  const sr=15.5,sxx=X+19,syy=Y+BH/2,lob=5+h[0]%9,l2=3+h[1]%11,am=.16+(h[2]%100)/700;
  q.y='seal';for(let j=0;j<5;j++){const o=[],ph0=j*TAU/5/lob;for(let i=0;i<=240;i++){const t=TAU*i/240,r=sr*(.66-.07*j+am*cos(lob*t+ph0*lob)+.1*sin(l2*t+j*(h[3]%7)));o.push([sxx+r*cos(t),syy+r*sin(t)])}q.l(o,.13)}
  q.circ(sxx,syy,sr,.45);q.circ(sxx,syy,sr*1.06,.15);q.y='table';
  const x2=X+38,cw=(XR-x2)/3;q.l([[x2,Y],[x2,Y+BH]],.35);for(const y of[9,18,27])q.l([[x2,Y+y],[XR,Y+y]],.2);
  q.t(d.name||'UNTITLED',x2+3,Y+32.2,4.6,{max:XR-x2-6,w:.6});q.t(title,x2+3,Y+28.3,2,{max:XR-x2-6});
  const mass=rows.reduce((s,r)=>s+r.kg,0),f=(x,y,a,b2,mw)=>{q.t(a,x+2,Y+y+6.2,1.7,{max:mw-4});q.t(b2,x+2,Y+y+1.9,2.8,{max:mw-4,w:.28})};
  q.l([[x2+cw,Y+9],[x2+cw,Y+27]],.2);q.l([[x2+2*cw,Y],[x2+2*cw,Y+27]],.2);
  f(x2,18,'DRAWING',d.no||'DRAFT',cw);f(x2+cw,18,'VERSION, SHEET','V'+(d.ver||1)+', '+pg+' OF '+of,cw);f(x2+2*cw,18,'SCALE',scale,cw);
  f(x2,9,'DATE',d.date||'',cw);f(x2+cw,9,'UNITS',d.unit==='mm'?'MILLIMETERS':'MM [INCHES]',cw);f(x2+2*cw,9,'TOTAL WEIGHT',mass?kg(mass)+' KG ['+kg(mass*2.20462)+' LB]':'NONE',cw);
  f(x2,0,'DRAWING CODE, MATCHES THE BORDER',markText(h),2*cw);q.t('BLUE PLOT',x2+2.5*cw,Y+2.8,3.6,{a:'c',w:.5,max:cw-5})}
const arrow=(q,x,y,a,k)=>{k=k||2;q.l([[x+k*cos(a+.28),y+k*sin(a+.28)],[x,y],[x+k*cos(a-.28),y+k*sin(a-.28)]],.18)};
function dimLine(q,a,b,off,t){/* a and b are the measured points, off moves the line sideways */const L=hyp(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]],s=Math.sign(off)||1,A=[a[0]+n[0]*off,a[1]+n[1]*off],Z=[b[0]+n[0]*off,b[1]+n[1]*off],an=Math.atan2(u[1],u[0]);
  for(const[p,z]of[[a,A],[b,Z]])q.l([[p[0]+n[0]*s,p[1]+n[1]*s],[z[0]+n[0]*s,z[1]+n[1]*s]],.13);const w=textW(t,2.6)+2,m=[(A[0]+Z[0])/2,(A[1]+Z[1])/2];let r=an;if(r>PI/2+.01||r<=-PI/2+.01)r+=r>0?-PI:PI;
  const put=(c,al)=>{const o=new Pen();o.t(t,0,0,2.6,{a:al});for(const e of o.o)q.l(e.p.map(p=>[c[0]+p[0]*cos(r)-(p[1]-1.3)*sin(r),c[1]+p[0]*sin(r)+(p[1]-1.3)*cos(r)]),e.w)};
  if(L>w+6){const g=w/2;q.l([A,[m[0]-u[0]*g,m[1]-u[1]*g]],.18);q.l([[m[0]+u[0]*g,m[1]+u[1]*g],Z],.18);arrow(q,...A,an);arrow(q,...Z,an+PI);put(m,'c')}
  else{q.l([[A[0]-u[0]*5,A[1]-u[1]*5],A],.18);q.l([Z,[Z[0]+u[0]*5,Z[1]+u[1]*5]],.18);arrow(q,...A,an+PI);arrow(q,...Z,an);const d=6+w/2;put([Z[0]+u[0]*d,Z[1]+u[1]*d],'c')}}
const pickScale=(w,h,aw,ah)=>{for(const s of SC){const k=s[0]/s[1];if(w*k<=aw&&h*k<=ah)return s}return[1,Math.ceil(Math.max(w/aw,h/ah)/100)*100]};
/* which depth the cut sits at */
function cutAt(d,ex){const c=d.cut||{},a=c.a==='y'?1:0,b=bounds(d.items,ex||0,0),sp=b.hi[a]-b.lo[a],p=Math.min(.98,Math.max(.02,c.p===undefined?.5:c.p));return{a,v:b.lo[a]+sp*p+sp*.00037}}
function sheetMain(d,opt,of){const q=new Pen(),items=d.items,rows=partsList(d);let scale='NONE';
  if(items.length){
    const V=[[[1,0,0],[0,0,1],[0,-1,0]],[[1,0,0],[0,1,0],[0,0,1]],[[0,1,0],[0,0,1],[1,0,0]]].map(v=>project(items,v)),[vF,vT,vS]=V;
    const ds=(d.dims||[]).map(m=>({m,i:dimInfo(d,m,0)})).filter(z=>z.i),more=Math.min(18,ds.filter(z=>z.m.t!=='dia').length*6)+(d.marks&&d.marks.length?8:0);
    const w=vF.x1-vF.x0,ht=vF.y1-vF.y0,dp=vT.y1-vT.y0,aw=X-8-20,ah=H3-40-(d.note||items.length>2?8:0),gap=17+more*.5,ex=40+more*2,ey=48+more,sc=pickScale(w+dp,ht+dp,aw-ex,ah-ey),k=sc[0]/sc[1],tw=(w+dp)*k+ex,th=(ht+dp)*k+ey;scale=sc[0]+' : '+sc[1]+' ON A3';
    const ox=20+Math.max(0,(aw-tw)/2)+13+more,oy=H3-20-ah+Math.max(0,(ah-th)/2)+12,O=[[ox,oy],[ox,oy+ht*k+gap+5],[ox+w*k+gap+5,oy]],at=(i,p)=>[O[i][0]+(p[0]-V[i].x0)*k,O[i][1]+(p[1]-V[i].y0)*k];
    V.forEach((v,i)=>{const f=p=>at(i,p);if(d.hidden!==false){q.y='hid';for(const s of v.hid)q.l(s.map(f),.13,1,1)}q.y='line';for(const s of v.vis)q.l(s.map(f),.3)});
    const[fx,fy]=O[0],ty=O[1][1],sx=O[2][0];q.t('FRONT',fx+w*k/2,fy-12,3,{a:'c'});q.t('TOP',fx+w*k/2,ty+dp*k+(more?12+more:8),3,{a:'c'});q.t('RIGHT SIDE',sx+dp*k/2,fy-12,3,{a:'c'});
    q.y=q.ty='dim';dimLine(q,[fx,fy+ht*k],[fx+w*k,fy+ht*k],7,size(w,d));dimLine(q,[fx,fy],[fx,fy+ht*k],7,size(ht,d));dimLine(q,[sx,fy+ht*k],[sx+dp*k,fy+ht*k],7,size(dp,d));
    /* sizes the person measured */
    let nth=0;const wd=[w,w,dp],hh=[ht,dp,ht];for(const{m,i}of ds){if(m.t==='dia'){let b=0,bv=-1;V.forEach((v,j)=>{const c=abs(dot(v.view[2],i.o.n))+(v.see(...v.to(i.o.p))?.01:0);if(c>bv+1e-6){bv=c;b=j}});const c=at(b,V[b].to(i.o.c)),r=i.o.r*k,mx=O[b][0]+wd[b]*k/2,s=c[0]>=mx-.01?1:-1,a=s>0?.8+nth*.13:PI-.8-nth*.13,e=[c[0]+r*cos(a),c[1]+r*sin(a)],z=[c[0]+(r+9)*cos(a),c[1]+(r+9)*sin(a)];nth=(nth+1)%5;q.l([[c[0]-r*cos(a),c[1]-r*sin(a)],z,[z[0]+s*3,z[1]]],.18);arrow(q,...e,a);arrow(q,c[0]-r*cos(a),c[1]-r*sin(a),a+PI);q.t(i.s,z[0]+s*4,z[1]-1.3,2.6,{a:s>0?'':'r'});continue}
      let b=0,bv=-1;V.forEach((v,j)=>{const a=v.to(i.a),e=v.to(i.b),c=hyp(a[0]-e[0],a[1]-e[1])/(i.v||1)+(v.see(...a)&&v.see(...e)?.0005:0);if(c>bv+1e-6){bv=c;b=j}});let A=at(b,V[b].to(i.a)),Z=at(b,V[b].to(i.b));if(A[0]>Z[0]+1e-6||abs(A[0]-Z[0])<=1e-6&&A[1]>Z[1])[A,Z]=[Z,A];const L=hyp(Z[0]-A[0],Z[1]-A[1])||1,n=[-(Z[1]-A[1])/L,(Z[0]-A[0])/L],cx=O[b][0]+wd[b]*k/2,cy=O[b][1]+hh[b]*k/2,side=((A[0]+Z[0])/2-cx)*n[0]+((A[1]+Z[1])/2-cy)*n[1]>=-.01?1:-1,edge=(abs(n[0])*wd[b]+abs(n[1])*hh[b])*k/2-side*((A[0]-cx)*n[0]+(A[1]-cy)*n[1]);
      dimLine(q,A,Z,side*(edge<5?edge+13+6*nth:6+4*(nth%3)),i.s+(bv<.999?' TRUE LENGTH':''));if(edge<5)nth=(nth+1)%4}
    q.ty='';
    (d.marks||[]).forEach((m,n)=>{const p=refPt(d,m.a,0);if(!p)return;let b=-1;for(const j of[0,2,1])if(b<0&&V[j].see(...V[j].to(p)))b=j;if(b<0)b=0;const a=at(b,V[b].to(p)),s=a[0]>=O[b][0]+wd[b]*k/2?1:-1,u=a[1]>=O[b][1]+hh[b]*k/2?1:-1;q.y=q.ty='mark';markSym(q,m.t,m.v,a[0],a[1],a[0]+s*9,a[1]+u*(9+(n%4)*8),s);q.ty=''});
    /* where sheet two cuts it open */
    if(items.length){const c=cutAt(d);q.y=q.ty='dim';if(c.a===0){const x=fx+(c.v-vF.x0)*k;for(const y of[fy-4,ty+dp*k+(more?8+more:4)]){const u=y<fy?1:-1;q.l([[x,y],[x,y-u*0+u*2.5]],.6);q.l([[x,y],[x-6,y]],.4);arrow(q,x-6,y,0);q.t('A',x+1.6,y-1.3,3)}}else{const y=ty+(c.v-vT.y0)*k;for(const x of[fx-3,fx+w*k+3]){q.l([[x,y],[x,y+5]],.4);arrow(q,x,y+5,-PI/2);q.t('A',x+(x<fx?-4:1.6),y+1,3)}}q.ty=''}
  }
  const pb=TB+6,rh=Math.min(5.6,72/(rows.length+1)),ph=rh*(rows.length+1),col=[0,8,48,92,130,139,CW],tx=Math.min(2.3,rh*.48);
  q.y='table';for(let i=0;i<=rows.length+1;i++)q.l([[X,pb+i*rh],[XR,pb+i*rh]],i>=rows.length?.45:.13);for(const c of col)q.l([[X+c,pb],[X+c,pb+ph]],.2);
  const cell=(i,a)=>a.forEach((s,j)=>q.t(s,X+col[j]+1.2,pb+ph-(i+1)*rh+(rh-tx)/2,tx,{max:col[j+1]-col[j]-2.2,w:i?0:tx*.13}));
  cell(0,['NO','PART','SIZE, MM','MATERIAL','QTY','KG']);rows.forEach((r,i)=>cell(i+1,[i+1,r.n,r.s,r.m,r.q,kg(r.kg)]));
  if(items.length){const a=PI/180*(opt.yaw===undefined?-38:opt.yaw),e=PI/180*26,T=[cos(e)*sin(a),-cos(e)*cos(a),sin(e)],R=[cos(a),sin(a),0],Up=cross(T,R),v=project(items,[R,Up,T],d.ex||0,true);
    const y0=pb+ph+13,y1=H3-19,bw=CW-36,bh=y1-y0-4,k=Math.min(bw/(v.x1-v.x0||1),bh/(v.y1-v.y0||1)),cx=X+CW/2,cy=(y0+y1)/2+1,f=p=>[cx+(p[0]-(v.x0+v.x1)/2)*k,cy+(p[1]-(v.y0+v.y1)/2)*k];
    q.y='line';for(const s of v.vis)q.l(s.map(f),.24);q.y=q.ty='ball';
    const L=[],Rr=[];rows.map((r,i)=>{const p=v.pts.get(r.k);if(!p)return null;let my=0;for(const z of p)my+=z[1];my/=p.length;const side=i%2?1:-1;let best=p[0],bd=1e18;const xs=p.map(z=>z[0]).sort((a,b)=>a-b),gx=xs[Math.floor(xs.length*(side>0?.85:.15))];for(const z of p){const s=(z[0]-gx)**2+(z[1]-my)**2;if(s<bd){bd=s;best=z}}return{i:i+1,p:f(best),side}}).filter(Boolean).forEach(z=>(z.side>0?Rr:L).push(z));
    for(const[g,x]of[[L,X+6],[Rr,XR-6]]){g.sort((a,b)=>a.p[1]-b.p[1]);const sp=Math.min(12,(y1-y0-8)/Math.max(1,g.length));let ys=g.map(z=>z.p[1]);for(let i=1;i<ys.length;i++)ys[i]=Math.max(ys[i],ys[i-1]+sp);const ov=ys.length?ys[ys.length-1]-(y1-4):0;if(ov>0){ys=ys.map(y=>y-ov);for(let i=ys.length-2;i>=0;i--)ys[i]=Math.min(ys[i],ys[i+1]-sp)}
      g.forEach((z,i)=>{const r=Math.min(3.4,sp*.45),y=ys[i],dx=z.p[0]-x,dy=z.p[1]-y,l=hyp(dx,dy)||1;q.l([[x+dx/l*r,y+dy/l*r],z.p],.15);q.circ(z.p[0],z.p[1],.45,.4);q.circ(x,y,r,.35);q.t(z.i,x,y-r*.38,r*.76,{a:'c'})})}
    q.ty='';q.t((d.ex||0)>.02?'PARTS PULLED APART, NOT TO SCALE':'PICTURE VIEW, NOT TO SCALE',cx,pb+ph+5,2.6,{a:'c'})}
  const notes=[...new Set(items.flatMap(it=>(build(it)||{notes:[]}).notes))].slice(0,6);if(d.note)notes.push(...String(d.note).split('\n').slice(0,4));notes.push('CONCEPT DRAWING. STRENGTH AND TOLERANCES NOT CALCULATED.');
  notes.reverse().forEach((n,i)=>q.t(n,20,18+i*4.2,2.1,{max:150}));frame(q,d,1,of,'VIEWS AND PARTS',scale);return{ops:q.o,W:W3,H:H3,rows,mass:rows.reduce((s,r)=>s+r.kg,0),name:'Views',layers:['paper','line','hid','dim','mark','text','ball','table','frame','seal','grid']}}
const wrap=(s,n)=>{const o=[];let l='';for(const w of s.split(' ')){if((l+' '+w).trim().length>n){o.push(l);l=w}else l=(l+' '+w).trim()}o.push(l);return o};
const str=m=>m.y||m.u?(m.y?'YIELD '+Math.round(m.y)+' MPA ['+Math.round(m.y*.145038)+' KSI]':'')+(m.y&&m.u?', ':'')+(m.u?'BREAKS '+Math.round(m.u)+' MPA ['+Math.round(m.u*.145038)+' KSI]':''):'STRENGTH NOT LISTED';
function sheetCut(d,opt,of){const q=new Pen(),rows=partsList(d);let scale='NONE';
  if(d.items.length){const c=cutAt(d),v=c.a===0?project(d.items,[[0,1,0],[0,0,1],[1,0,0]],0,false,c.v):project(d.items,[[1,0,0],[0,0,1],[0,-1,0]],0,false,-c.v),w=v.x1-v.x0,h=v.y1-v.y0,sc=pickScale(w,h,196,210),k=sc[0]/sc[1],ox=130-w*k/2,oy=162-h*k/2,f=p=>[ox+(p[0]-v.x0)*k,oy+(p[1]-v.y0)*k];scale=sc[0]+' : '+sc[1]+' ON A3';
    q.y='hatch';v.cuts.forEach(z=>hatch(q,z.s.map(s=>s.map(f)),z.m,z.i%2));q.y='line';for(const s of v.vis)q.l(s.map(f),.22);for(const z of v.cuts)for(const s of join(z.s.map(s=>[s[0].slice(0,2),s[1].slice(0,2)])))q.l(s.map(f),.55);
    q.t('SECTION A-A',130,oy-9,3.4,{a:'c',w:.4});q.y=q.ty='dim';dimLine(q,[ox,oy+h*k],[ox+w*k,oy+h*k],7,size(w,d));dimLine(q,[ox,oy],[ox,oy+h*k],7,size(h,d));q.ty=''}
  /* materials table */
  let y=H3-22;q.t('MATERIALS',X,y,3.2,{w:.4});y-=4;const mats=[...new Set(rows.map(r=>r.m))],rh=Math.min(5.6,92/(rows.length+1)),tx=Math.min(2.2,rh*.46),col=[0,8,48,88,114,CW],top=y;
  q.y='table';for(let i=0;i<=rows.length+1;i++)q.l([[X,y-i*rh],[XR,y-i*rh]],i<2?.45:.13);for(const c of col)q.l([[X+c,y],[X+c,y-(rows.length+1)*rh]],.2);
  const cell=(i,a)=>a.forEach((s,j)=>q.t(s,X+col[j]+1.2,top-(i+1)*rh+(rh-tx)/2,tx,{max:col[j+1]-col[j]-2.2,w:i?0:tx*.13}));cell(0,['NO','PART','MATERIAL','FINISH','WEIGHT, ALL']);rows.forEach((r,i)=>cell(i+1,[i+1,r.n,r.m,r.f||'NONE',kg(r.kg)+' KG ['+kg(r.kg*2.20462)+' LB]']));
  y=top-(rows.length+1)*rh-7;q.t('WHAT EACH MATERIAL IS FOR',X,y,2.6,{w:.32});y-=3;const room=y-TB-8,need=mats.length,ht2=Math.min(21,room/Math.max(1,need)),th=Math.min(2.1,ht2/8.4);
  for(const k of mats){const m=MAT[k],b=Math.min(14,ht2-2),r=[[X,y-b],[X+16,y-b],[X+16,y],[X,y]].map((p,i,a)=>[p,a[(i+1)%4]]);q.y='hatch';hatch(q,r,k);q.y='table';q.rect(X,y-b,16,b,.3);
    const n=Math.floor(132/(ADV*th/6)),L=[k+'.  '+m.d+' G/CC.  '+str(m),...wrap(m.good+' '+m.watch,n).slice(0,3),m.c?'NUMBERS CHECKED AGAINST A PUBLISHED TABLE':'TYPICAL NUMBERS, NOT CHECKED'];L.forEach((s,i)=>q.t(s,X+19,y-th-i*th*1.5,th*(i===L.length-1?.85:1),{max:CW-20,w:i?0:th*.13}));y-=ht2}
  q.t('STRENGTHS ARE TYPICAL VALUES FOR COMPARING, NOT FOR SIZING A STRUCTURE.',20,18,2.1);frame(q,d,2,of,'CUT VIEW AND MATERIALS',scale);return{ops:q.o,W:W3,H:H3,name:'Cut and materials',layers:['paper','line','hatch','dim','text','table','frame','seal','grid']}}
function sheetDia(d,sel,pg,of){const q=new Pen(),D=d.dia||{s:[],l:[]};diagram(q,d,sel);frame(q,d,pg,of,'DIAGRAM','NONE');
  const a=D.s.filter(s=>s.n||s.v).map(s=>[s.n||'',(SYM[s.k]||[''])[0],s.v||'']),seen=new Map();for(const l of D.l){const L=LINES[l.k],k=[l.v||'',L[0],L[4]];seen.set(k.join('|'),k)}const list=[...a.map(z=>z.filter(Boolean).join('  ')),...[...seen.values()].map(z=>[z[0],z[1]].filter(Boolean).join(' ')+': '+z[2])];
  const per=Math.max(9,Math.ceil(list.length/3)),h=Math.min(4.1,37/per);if(list.length){q.y='table';q.l([[20,60],[246,60]],.3);list.forEach((s,i)=>q.t(s,20+Math.floor(i/per)*76,56-(i%per)*h,Math.min(2.1,h*.55),{max:72}))}
  return{ops:q.o,W:W3,H:H3,name:'Diagram',layers:['paper','sym','wire','pipe','text','table','frame','seal','grid']}}
function sheets(d,opt){opt=opt||{};const o=[],it=d.items.length>0,dia=hasDia(d),of=(it?2:0)+(dia?1:0)||1;if(it||!dia)o.push(sheetMain(d,opt,of));if(it)o.push(sheetCut(d,opt,of));if(dia)o.push(sheetDia(d,opt.sel,o.length+1,of));return o}
const sheet=(d,o)=>sheets(d,o)[0];
/* color layers. A drawing stores only the colors that were changed, separately for each paper */
const PAPER={blue:{paper:'#1f5fa8',line:'#ffffff',hid:'#a8cef5',dim:'#ffffff',mark:'#ffdb6b',hatch:'#a8cef5',text:'#ffffff',ball:'#ffffff',table:'#ffffff',frame:'#ffffff',seal:'#ffffff',grid:'#4682c4',sym:'#ffffff',wire:'#ffffff',pipe:'#8fe3ff',face:'#2970bf',pick:'#ffdb6b'},
white:{paper:'#ffffff',line:'#103e82',hid:'#5c8cc8',dim:'#103e82',mark:'#b5480a',hatch:'#5c8cc8',text:'#103e82',ball:'#103e82',table:'#103e82',frame:'#103e82',seal:'#103e82',grid:'#d6e4f4',sym:'#103e82',wire:'#103e82',pipe:'#0b7fa8',face:'#e6f2ff',pick:'#e66b0d'}};
const LAYERS=[['paper','Paper'],['line','Part lines'],['hid','Hidden lines'],['dim','Sizes'],['mark','Shop marks'],['hatch','Cut hatching'],['sym','Symbols'],['wire','Wires'],['pipe','Pipes'],['text','Lettering'],['ball','Part numbers'],['table','Tables'],['frame','Border'],['seal','Seal'],['grid','Grid'],['face','Part faces'],['pick','Picked item']];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function colors(d){const k=d&&d.paper==='white'?'white':'blue',own=d&&d.colors&&d.colors[k]||{},P={...PAPER[k],...own};if(own.paper&&!own.face){const a=rgb(P.paper),b=rgb(P.line);P.face=toHex(a.map((v,i)=>v+(b[i]-v)*.12))}return P}
function paint(ctx,s,scale,d){const P=colors(d);ctx.fillStyle=P.paper;ctx.fillRect(0,0,s.W*scale,s.H*scale);ctx.lineCap=ctx.lineJoin='round';for(const o of s.ops){ctx.strokeStyle=P[o.y];ctx.lineWidth=Math.max(.5,o.w*scale);ctx.setLineDash(o.d?[1.6*scale,1*scale]:[]);ctx.beginPath();o.p.forEach((p,i)=>i?ctx.lineTo(p[0]*scale,(s.H-p[1])*scale):ctx.moveTo(p[0]*scale,(s.H-p[1])*scale));ctx.stroke()}}
function pdf(list,d,title){if(!Array.isArray(list))list=[list];const P=colors(d),k=72/25.4,n=v=>(v*k).toFixed(2),c=h=>rgb(h).map(v=>(v/255).toFixed(3)).join(' '),t=String(title||'Blue Plot').replace(/[^\x20-\x7e]|[()\\]/g,' '),ob=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Title ('+t+') /Producer (Blue Plot) >>'],kids=[];
  for(const s of list){const o=[c(P.paper)+' rg 0 0 '+n(s.W)+' '+n(s.H)+' re f 1 J 1 j'];let lc=-1,lw=-1,ld=-1;for(const e of s.ops){if(e.y!==lc){o.push(c(P[e.y])+' RG');lc=e.y}if(e.w!==lw){o.push(n(e.w)+' w');lw=e.w}if(e.d!==ld){o.push(e.d?'['+n(1.6)+' '+n(1)+'] 0 d':'[] 0 d');ld=e.d}o.push(e.p.map((p,i)=>n(p[0])+' '+n(p[1])+(i?' l':' m')).join(' ')+' S')}
    const body=o.join('\n'),id=ob.length+1;kids.push(id+' 0 R');ob.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+n(s.W)+' '+n(s.H)+'] /Contents '+(id+1)+' 0 R /Resources << >> >>','<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream')}
  ob[1]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';let out='%PDF-1.4\n';const off=[];ob.forEach((b,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+b+'\nendobj\n'});const x=out.length;out+='xref\n0 '+(ob.length+1)+'\n0000000000 65535 f \n'+off.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(ob.length+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+x+'\n%%EOF';return out}
/* ---------- model files ---------- */
function readSTL(buf){const v=new DataView(buf),n=buf.byteLength>84?v.getUint32(80,true):0,o=[];if(n&&84+n*50===buf.byteLength){if(n>150000)throw Error('big');for(let i=0;i<n;i++)for(let j=0;j<9;j++)o.push(v.getFloat32(84+i*50+12+j*4,true))}else{const s=new TextDecoder().decode(buf),re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;let m;while(m=re.exec(s)){o.push(+m[1],+m[2],+m[3]);if(o.length>150000*9)throw Error('big')}}
  if(o.length<9||o.length%9||o.some(x=>!isFinite(x)))throw Error('bad');return o.map(x=>Math.round(x*1e4)/1e4)}
function writeSTL(d){const T=[];for(const it of d.items){const m=build(it);if(m)for(const q of m.parts)for(const g of q.g)T.push(xf(g.t,partM(it,m,q,g,0,0)))}const n=T.reduce((s,t)=>s+t.length/9,0),b=new ArrayBuffer(84+n*50),v=new DataView(b);v.setUint32(80,n,true);let o=84;for(const t of T)for(let i=0;i<t.length;i+=9){const N=nrm(cross([t[i+3]-t[i],t[i+4]-t[i+1],t[i+5]-t[i+2]],[t[i+6]-t[i],t[i+7]-t[i+1],t[i+8]-t[i+2]]));for(let j=0;j<3;j++)v.setFloat32(o+j*4,N[j],true);for(let j=0;j<9;j++)v.setFloat32(o+12+j*4,t[i+j],true);o+=50}return b}
/* ---------- live 3D window ---------- */
const VS1='attribute vec3 p;attribute vec3 n;uniform mat4 V,M;varying float s;varying vec3 wp;void main(){wp=(M*vec4(p,1.)).xyz;vec3 q=normalize((M*vec4(n,0.)).xyz);s=.5+.5*abs(dot(q,normalize(vec3(.3,-.75,.6))));gl_Position=V*M*vec4(p,1.);}';
const FS1='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec3 c,cc;uniform vec4 cut;varying float s;varying vec3 wp;void main(){if(dot(wp,cut.xyz)>cut.w)discard;if(cut.w<1e8&&!gl_FrontFacing){gl_FragColor=vec4(cc,1.);return;}gl_FragColor=vec4(c*(.72+.36*s),1.);}';
const VS2='attribute vec3 a,b,n1,n2;attribute vec3 k;uniform mat4 V,M;uniform vec3 eye;uniform vec2 vp;uniform float w,all,bias;varying float d;varying float q;varying vec3 wp;void main(){wp=(M*vec4(k.y<.5?a:b,1.)).xyz;vec4 A=V*M*vec4(a,1.),B=V*M*vec4(b,1.);vec3 m=eye-(M*vec4((a+b)*.5,1.)).xyz;float f=dot((M*vec4(n1,0.)).xyz,m)*dot((M*vec4(n2,0.)).xyz,m);if(A.w<.001||B.w<.001||(k.z<.5&&all<.5&&f>0.)){gl_Position=vec4(2.,2.,2.,1.);d=0.;q=1.;return;}vec2 s=(B.xy/B.w-A.xy/A.w)*vp*.5;float L=length(s);vec2 t=L>.001?s/L:vec2(1.,0.);vec4 P=k.y<.5?A:B;P.xy+=(vec2(-t.y,t.x)*k.x+t*(k.y*2.-1.)*.5)*w/vp*P.w;P.z-=bias/max(P.w,.001);gl_Position=P;q=P.w;d=k.y*L*P.w;}';
const FS2='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec4 c,cut;uniform float dash;varying float d;varying float q;varying vec3 wp;void main(){if(dot(wp,cut.xyz)>cut.w+.001*abs(cut.w)*0.)discard;if(dash>0.&&mod(d/q,dash)>dash*.55)discard;gl_FragColor=c;}';
class Viewer{
  constructor(cv,opt){this.cv=cv;this.opt=opt||{};this.d={items:[]};this.sel=-1;this.mode='look';this.lines='clean';this.t=0;this.run=false;this.yaw=-.65;this.pitch=.42;this.dist=600;this.tg=[0,0,0];this.ex=0;this.gpu=new Map();this.init();
    cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{this.gpu.clear();this.init();this.draw()});this.input();if(G.ResizeObserver)new ResizeObserver(()=>this.draw()).observe(cv)}
  init(){const g=this.g=this.cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});if(!g)throw Error('nogl');const mk=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(g.getShaderInfoLog(h));g.attachShader(p,h)}g.linkProgram(p);const o={p,u:{},a:{}};if(g.isContextLost())return o;for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;o.u[n]=g.getUniformLocation(p,n)}for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_ATTRIBUTES);i++){const n=g.getActiveAttrib(p,i).name;o.a[n]=g.getAttribLocation(p,n)}return o};this.p1=mk(VS1,FS1);this.p2=mk(VS2,FS2)}
  lineBuf(ed){const K=[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]],f=new Float32Array(ed.length*90);let o=0;for(const e of ed)for(const k of K){f.set(e[0],o);f.set(e[1],o+3);f.set(e[2],o+6);f.set(e[3],o+9);f[o+12]=k[0];f[o+13]=k[1];f[o+14]=e[4];o+=15}const g=this.g,b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,f,g.STATIC_DRAW);return[b,ed.length*6]}
  buf(x){let b=this.gpu.get(x);if(b){b.age=this.frame;return b}const g=this.g,t=x.t,f=new Float32Array(t.length*2);for(let i=0;i<t.length;i+=9){const n=nrm(cross([t[i+3]-t[i],t[i+4]-t[i+1],t[i+5]-t[i+2]],[t[i+6]-t[i],t[i+7]-t[i+1],t[i+8]-t[i+2]]));for(let j=0;j<3;j++){const o=i*2+j*6;f[o]=t[i+j*3];f[o+1]=t[i+j*3+1];f[o+2]=t[i+j*3+2];f.set(n,o+3)}}const m=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,m);g.bufferData(g.ARRAY_BUFFER,f,g.STATIC_DRAW);b={m,mn:t.length/3,l:this.lineBuf(x.ed),age:this.frame};this.gpu.set(x,b);return b}
  sweep(){if(this.gpu.size<400)return;for(const[k,b]of this.gpu)if(b.age<this.frame-2){this.g.deleteBuffer(b.m);this.g.deleteBuffer(b.l[0]);this.gpu.delete(k)}}
  load(d){this.d=d;this.sel=-1;this.ex=d.ex||0;this.fit();return this}
  fit(){const{lo,hi}=bounds(this.d.items,this.ex,0);this.tg=[0,1,2].map(i=>(lo[i]+hi[i])/2);const r=hyp(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2||50;this.dist=r/sin(.24)*Math.max(1,this.cv.clientHeight/(this.cv.clientWidth||1)*.9)*.95;this.scene=r;this.draw()}
  cam(){const cp=cos(this.pitch),T=[cp*sin(this.yaw),-cp*cos(this.yaw),sin(this.pitch)],R=[cos(this.yaw),sin(this.yaw),0],U=cross(T,R),e=[0,1,2].map(i=>this.tg[i]+T[i]*this.dist);const V=[R[0],U[0],T[0],0,R[1],U[1],T[1],0,R[2],U[2],T[2],0,-dot(R,e),-dot(U,e),-dot(T,e),1],w=this.cv.clientWidth||1,h=this.cv.clientHeight||1,f=1/Math.tan(.24),n=this.dist*.02,F=this.dist*12+(this.scene||100)*12;return{T,R,U,e,w,h,f,n,F,VP:mul([f*h/w,0,0,0,0,f,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0],V)}}
  plane(){const c=this.d.cut;if(!c||!c.on||!this.d.items.length)return[0,0,0,1e9];const k=cutAt(this.d,this.ex);return k.a===0?[1,0,0,k.v]:[0,-1,0,-k.v]}
  at2(p){const c=this.cam(),v=c.VP,w=v[3]*p[0]+v[7]*p[1]+v[11]*p[2]+v[15];if(w<=0)return null;return[((v[0]*p[0]+v[4]*p[1]+v[8]*p[2]+v[12])/w+1)*c.w/2,(1-(v[1]*p[0]+v[5]*p[1]+v[9]*p[2]+v[13])/w)*c.h/2]}
  /* nearest true corner or rim point of the part under the finger */
  snapTo(x,y){const h=this.pick(x,y,true);if(!h)return null;const it=this.d.items[h.i],m=build(it),q=m.parts[h.q],g=q.g[h.g],M=partM(it,m,q,g,this.ex,this.t),C=this.plane(),e3=this.cam().e;let b=null,bd=1e9;g.ed.forEach((e,n)=>{for(let s=0;s<2;s++){const w=ap(M,...e[s]);if(w[0]*C[0]+w[1]*C[1]+w[2]*C[2]>C[3])continue;const z=this.at2(w);if(!z)continue;const far=hyp(w[0]-e3[0],w[1]-e3[1],w[2]-e3[2])-h.z,d=hyp(z[0]-x,z[1]-y)+(e[4]?0:25)+Math.max(0,far)/(this.scene||100)*60;if(d<bd){bd=d;b={id:it.id,q:h.q,g:h.g,e:n,s,n:g.ed.length}}}});return b}
  draw(){if(this.q)return;this.q=requestAnimationFrame(t=>{this.q=0;this.paint(t)})}
  play(v){this.run=v;this.last=0;this.draw()}
  paint(now){const g=this.g,cv=this.cv;if(!cv.clientWidth||g.isContextLost())return;this.frame=(this.frame||0)+1;if(this.run){if(this.last)this.t+=Math.min(.1,(now-this.last)/1000)*1.1;this.last=now}
    const dpr=Math.min(G.devicePixelRatio||1,2.5),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const K=colors(this.d),fl=h=>rgb(h).map(v=>v/255),bg=fl(K.paper),pk=fl(K.pick),c=this.cam(),CP=this.plane();g.viewport(0,0,w,h);g.clearColor(...bg,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE);
    const L=[];this.d.items.forEach((it,i)=>{const m=build(it);if(m)for(const q of m.parts)for(const x of q.g)L.push([this.buf(x),partM(it,m,q,x,this.ex,this.t),i])});
    const A=(p,n,s,st,o)=>{const l=p.a[n];if(l===undefined||l<0)return;g.enableVertexAttribArray(l);g.vertexAttribPointer(l,s,g.FLOAT,false,st,o)};
    const line=(list,col,W,all,dash,bias)=>{const p=this.p2;g.useProgram(p.p);g.uniformMatrix4fv(p.u.V,false,c.VP);g.uniform3fv(p.u.eye,c.e);g.uniform2f(p.u.vp,w,h);g.uniform1f(p.u.w,W*dpr);g.uniform1f(p.u.all,all);g.uniform1f(p.u.dash,dash*dpr);g.uniform1f(p.u.bias,bias);g.uniform4fv(p.u.cut,bias===0&&!dash?[0,0,0,1e9]:CP);for(const[b,M,i]of list){g.uniform4fv(p.u.c,i===this.sel?[...pk,col[3]]:col);g.uniformMatrix4fv(p.u.M,false,M);g.bindBuffer(g.ARRAY_BUFFER,b.l[0]);A(p,'a',3,60,0);A(p,'b',3,60,12);A(p,'n1',3,60,24);A(p,'n2',3,60,36);A(p,'k',3,60,48);g.drawArrays(g.TRIANGLES,0,b.l[1])}};
    const ink=fl(K.line);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
    if(this.lines!=='wire'){const p=this.p1;g.useProgram(p.p);g.uniformMatrix4fv(p.u.V,false,c.VP);g.uniform3fv(p.u.c,fl(K.face));g.uniform4fv(p.u.cut,CP);g.uniform3fv(p.u.cc,fl(K.hatch).map((v,i)=>v*.55+fl(K.face)[i]*.45));g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1,2);for(const[b,M]of L){g.uniformMatrix4fv(p.u.M,false,M);g.bindBuffer(g.ARRAY_BUFFER,b.m);A(p,'p',3,24,0);A(p,'n',3,24,12);g.drawArrays(g.TRIANGLES,0,b.mn)}g.disable(g.POLYGON_OFFSET_FILL)}
    /* floor grid */
    if(this.d.grid!==false){const S=this.scene||100,st=Math.pow(10,Math.floor(Math.log10(S/2)))*(S/2/Math.pow(10,Math.floor(Math.log10(S/2)))>4?5:S/2/Math.pow(10,Math.floor(Math.log10(S/2)))>1.8?2:1)/1,n=14,ox=Math.round(this.tg[0]/st)*st,oy=Math.round(this.tg[1]/st)*st,key=[st,ox,oy]+'';if(this.gk!==key||!this.gridB||this.gridG!==g){if(this.gridB)g.deleteBuffer(this.gridB[0]);this.gk=key;this.gridG=g;const e=[];for(let i=-n;i<=n;i++)e.push([[ox+i*st,oy-n*st,0],[ox+i*st,oy+n*st,0],[0,0,1],[0,0,1],1],[[ox-n*st,oy+i*st,0],[ox+n*st,oy+i*st,0],[0,0,1],[0,0,1],1]);this.gridB=this.lineBuf(e);this.gridStep=st}g.depthMask(false);line([[{l:this.gridB},I(),-9]],[...fl(K.grid),.7],1,1,0,0);g.depthMask(true)}
    if(this.lines==='see'){g.depthFunc(g.GREATER);g.depthMask(false);line(L,[...fl(K.hid),.6],1,0,9,0);g.depthMask(true)}
    g.depthFunc(g.LEQUAL);const wire=this.lines==='wire';if(wire)g.depthMask(false);line(L,[...ink,wire?.55:1],wire?1:1.5,wire?1:0,0,this.dist*.00012*2*c.n*c.F/(c.F-c.n));g.depthMask(true);
    this.sweep();if(this.opt.onframe)this.opt.onframe(this);if(this.run)this.draw()}
  pick(x,y,all){const c=this.cam(),nx=(x/c.w*2-1)*c.w/c.h/c.f,ny=(1-y/c.h*2)/c.f,D=nrm([0,1,2].map(i=>c.R[i]*nx+c.U[i]*ny-c.T[i])),O=c.e;const C=this.plane();let best=1e18,hit=-1,full=null;
    this.d.items.forEach((it,i)=>{const m=build(it);if(m)m.parts.forEach((q,qi)=>q.g.forEach((g,gi)=>{const M=partM(it,m,q,g,this.ex,this.t),o=[O[0]-M[12],O[1]-M[13],O[2]-M[14]],lo=[0,1,2].map(j=>M[j*4]*o[0]+M[j*4+1]*o[1]+M[j*4+2]*o[2]),d=[0,1,2].map(j=>M[j*4]*D[0]+M[j*4+1]*D[1]+M[j*4+2]*D[2]),t=g.t;
      for(let k=0;k<t.length;k+=9){const e1=[t[k+3]-t[k],t[k+4]-t[k+1],t[k+5]-t[k+2]],e2=[t[k+6]-t[k],t[k+7]-t[k+1],t[k+8]-t[k+2]],p=cross(d,e2),de=dot(e1,p);if(abs(de)<1e-12)continue;const s=[lo[0]-t[k],lo[1]-t[k+1],lo[2]-t[k+2]],u=dot(s,p)/de;if(u<0||u>1)continue;const r=cross(s,e1),v=dot(d,r)/de;if(v<0||u+v>1)continue;const z=dot(e2,r)/de;if(z>0&&z<best&&(O[0]+D[0]*z)*C[0]+(O[1]+D[1]*z)*C[1]+(O[2]+D[2]*z)*C[2]<=C[3]){best=z;hit=i;full={i,q:qi,g:gi,z}}}}))});return all?full:hit}
  input(){const cv=this.cv,P=new Map();let moved=0,down=0,act=-1,pinch=0,mid=null,multi=false;cv.style.touchAction='none';const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,pos(e));if(P.size===1){moved=0;multi=false;down=performance.now();const mv=/^(spin|slide|lift)$/.test(this.mode);act=mv?this.pick(...pos(e)):-1;if(mv&&act<0)act=this.sel;if(act>=0&&act!==this.sel){this.sel=act;this.opt.onselect&&this.opt.onselect(act);this.draw()}this.before=false}else{multi=true;pinch=0;mid=null}});
    cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const a=P.get(e.pointerId),b=pos(e),dx=b[0]-a[0],dy=b[1]-a[1];P.set(e.pointerId,b);
      if(P.size>=2){const[p,q]=[...P.values()],l=hyp(p[0]-q[0],p[1]-q[1]),m=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(pinch){this.zoom(pinch/l);this.pan(m[0]-mid[0],m[1]-mid[1])}pinch=l;mid=m;return}
      if(multi)return;moved+=abs(dx)+abs(dy);if(moved<6)return;
      if(act<0){if(e.buttons===2)this.pan(dx,dy);else{this.yaw-=dx*.009;this.pitch=Math.max(-1.5,Math.min(1.5,this.pitch+dy*.009))}this.draw();return}
      const it=this.d.items[act];if(!it)return;if(!this.before){this.before=true;this.opt.onbefore&&this.opt.onbefore()}const c=this.cam(),k=2*this.dist/c.f/c.h;
      if(this.mode==='spin'){const A=nrm([0,1,2].map(i=>c.R[i]*dy+c.U[i]*dx)),R=mul(axis(...A,hyp(dx,dy)*.011),it.r||I());it.r=ortho(R)}
      else if(this.mode==='slide'){const fw=[-sin(this.yaw),cos(this.yaw)],s=Math.max(.35,abs(sin(this.pitch)))*(this.pitch<0?-1:1);it.pos[0]+=(c.R[0]*dx-fw[0]*dy/s)*k;it.pos[1]+=(c.R[1]*dx-fw[1]*dy/s)*k}
      else if(this.mode==='lift')it.pos[2]-=dy*k/Math.max(.4,cos(this.pitch));
      this.draw()});
    const up=e=>{if(!P.has(e.pointerId))return;const b=P.get(e.pointerId);P.delete(e.pointerId);pinch=0;mid=null;if(P.size)return;if(!multi&&moved<6&&performance.now()-down<500&&e.type==='pointerup'){if(this.opt.ontap&&this.opt.ontap(this.mode,...b)){this.before=false;return}const h=this.pick(...b);if(h!==this.sel||h<0){this.sel=h;this.draw()}this.opt.onselect&&this.opt.onselect(h)}else if(this.before)this.opt.onchange&&this.opt.onchange();this.before=false};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY>0?1.1:.9)},{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault())}
  zoom(k){this.dist=Math.max((this.scene||50)*.15,Math.min((this.scene||50)*30,this.dist*k));this.draw()}
  pan(dx,dy){const c=this.cam(),k=2*this.dist/c.f/c.h;for(let i=0;i<3;i++)this.tg[i]+=(-c.R[i]*dx+c.U[i]*dy)*k;this.draw()}
}
function ortho(m){const x=nrm([m[0],m[1],m[2]]);let y=[m[4],m[5],m[6]];const d=dot(x,y);y=nrm([y[0]-x[0]*d,y[1]-x[1]*d,y[2]-x[2]*d]);const z=cross(x,y);return[...x,0,...y,0,...z,0,0,0,0,1]}
const newId=()=>Math.random().toString(36).slice(2,8);
/* a fresh item sitting on the floor */
function item(type,p,x,y){const it={type,p:params(type,p),pos:[x||0,y||0,0],r:I()};if(C[type].mat)it.mat=C[type].mat===1?'Mild steel A36':C[type].mat;it.id=newId();it.pos[2]=build(it).size[2]/2;return it}
G.BluePlot={Viewer,catalog:C,materials:DEN,item,build,params,bounds,partsList,sheet,sheets,sheetDia,diagram,SYM,LINES,symPt,hasDia,MAT,FIN,MARKS,markSym,Pen,dimInfo,refPt,roundOf,fmt:size,inch,newId,cutAt,paint,pdf,readSTL,writeSTL,mark,markText,strokes:(s)=>{const q=new Pen();q.t(s,0,0,6);return q.o},textW,PAPER,LAYERS,colors,rgb,toHex,_:{partM,ap,volume,edges,axis,Rx,Ry,Rz,mul,I,itemM,ortho}};
})(typeof window!=='undefined'?window:globalThis);
