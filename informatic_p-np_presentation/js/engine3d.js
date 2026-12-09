// Lightweight 3D Canvas Projection, Shaded Geometry & Scene Manager
// Zero external dependencies; renders only the active presentation slide canvas.

(function (global) {
  'use strict';

  function vec3(x, y, z) {
    return { x: x, y: y, z: z };
  }

  function add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
  }

  function sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  }

  function scale(a, s) {
    return { x: a.x * s, y: a.y * s, z: a.z * s };
  }

  function dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }

  function cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    };
  }

  function normalize(a) {
    var len = Math.hypot(a.x, a.y, a.z) || 1;
    return { x: a.x / len, y: a.y / len, z: a.z / len };
  }

  function rotX(p, a) {
    var c = Math.cos(a);
    var s = Math.sin(a);
    return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
  }

  function rotY(p, a) {
    var c = Math.cos(a);
    var s = Math.sin(a);
    return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
  }

  function rotZ(p, a) {
    var c = Math.cos(a);
    var s = Math.sin(a);
    return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
  }

  function orbitPoint(p, yaw, pitch) {
    return rotX(rotY(p, yaw), pitch);
  }

  function project(p, width, height, fov, camZ) {
    var f = fov || Math.min(width, height) * 0.95;
    var cz = camZ || 5.2;
    var denom = cz - p.z;
    if (denom <= 0.15) {
      return { x: width * 0.5, y: height * 0.5, z: p.z, s: 0.001, behind: true };
    }
    var s = f / denom;
    return {
      x: width * 0.5 + p.x * s,
      y: height * 0.5 - p.y * s,
      z: p.z,
      s: s,
      behind: false,
    };
  }

  // Generate an icosahedron or subdivided geodesic mesh
  function makeIcosahedron(radius) {
    var t = (1 + Math.sqrt(5)) / 2;
    var raw = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ];
    var verts = raw.map(function (v) {
      var n = normalize(vec3(v[0], v[1], v[2]));
      return scale(n, radius);
    });
    var faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];
    var edgeMap = {};
    var edges = [];
    faces.forEach(function (f) {
      for (var i = 0; i < 3; i++) {
        var a = f[i];
        var b = f[(i + 1) % 3];
        var key = a < b ? a + ':' + b : b + ':' + a;
        if (!edgeMap[key]) {
          edgeMap[key] = true;
          edges.push([a, b]);
        }
      }
    });
    return { verts: verts, faces: faces, edges: edges };
  }

  function makeOctahedron(radius) {
    var verts = [
      vec3(0, radius, 0),
      vec3(radius, 0, 0),
      vec3(0, 0, radius),
      vec3(-radius, 0, 0),
      vec3(0, 0, -radius),
      vec3(0, -radius, 0),
    ];
    var faces = [
      [0, 2, 1], [0, 1, 4], [0, 4, 3], [0, 3, 2],
      [5, 1, 2], [5, 4, 1], [5, 3, 4], [5, 2, 3],
    ];
    var edges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1],
    ];
    return { verts: verts, faces: faces, edges: edges };
  }

  // Build shaded 3D box faces in world space (before camera projection)
  var LIGHT_DIR = normalize(vec3(-0.45, 0.78, 0.62));
  var BOX_CORNERS = [
    [-0.5, -0.5, -0.5],
    [0.5, -0.5, -0.5],
    [0.5, 0.5, -0.5],
    [-0.5, 0.5, -0.5],
    [-0.5, -0.5, 0.5],
    [0.5, -0.5, 0.5],
    [0.5, 0.5, 0.5],
    [-0.5, 0.5, 0.5],
  ];
  var BOX_FACES = [
    [0, 3, 2, 1], // back
    [4, 5, 6, 7], // front
    [0, 1, 5, 4], // bottom
    [3, 7, 6, 2], // top
    [0, 4, 7, 3], // left
    [1, 2, 6, 5], // right
  ];

  function createBoxDrawCommands(center, size, yaw, pitch, rgb, alpha, strokeCss) {
    var corners = BOX_CORNERS.map(function (c) {
      var p = vec3(
        center.x + c[0] * size.x,
        center.y + c[1] * size.y,
        center.z + c[2] * size.z
      );
      return orbitPoint(p, yaw, pitch);
    });
    var cmds = [];
    var a = alpha === undefined ? 1 : alpha;
    for (var i = 0; i < BOX_FACES.length; i++) {
      var idxs = BOX_FACES[i];
      var v0 = corners[idxs[0]];
      var v1 = corners[idxs[1]];
      var v2 = corners[idxs[2]];
      var v3 = corners[idxs[3]];
      var normal = normalize(cross(sub(v1, v0), sub(v2, v0)));
      // Backface culling toward camera at +Z
      if (normal.z <= -0.05) continue;
      var lambert = Math.max(0.28, 0.35 + 0.65 * Math.max(0, dot(normal, LIGHT_DIR)));
      var zAvg = (v0.z + v1.z + v2.z + v3.z) * 0.25;
      cmds.push({
        z: zAvg,
        pts: [v0, v1, v2, v3],
        fill:
          'rgba(' +
          Math.round(rgb[0] * lambert) + ',' +
          Math.round(rgb[1] * lambert) + ',' +
          Math.round(rgb[2] * lambert) + ',' +
          a + ')',
        stroke: strokeCss || 'rgba(255,255,255,0.12)',
      });
    }
    return cmds;
  }

  function renderBoxDrawCommands(ctx, cmds, w, h, fov, camZ) {
    cmds.sort(function (a, b) {
      return a.z - b.z;
    });
    for (var i = 0; i < cmds.length; i++) {
      var cmd = cmds[i];
      var p0 = project(cmd.pts[0], w, h, fov, camZ);
      var p1 = project(cmd.pts[1], w, h, fov, camZ);
      var p2 = project(cmd.pts[2], w, h, fov, camZ);
      var p3 = project(cmd.pts[3], w, h, fov, camZ);
      if (p0.behind || p1.behind || p2.behind || p3.behind) continue;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fillStyle = cmd.fill;
      ctx.fill();
      if (cmd.stroke) {
        ctx.strokeStyle = cmd.stroke;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }
  }

  function drawGlowNode(ctx, x, y, radius, rgb, alpha) {
    var a = alpha === undefined ? 1 : alpha;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.8);
    grad.addColorStop(0, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')');
    grad.addColorStop(0.45, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (a * 0.45) + ')');
    grad.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, a * 0.92) + ')';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.6, radius * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }

  function attachOrbit(canvas, state) {
    if (!canvas) return;
    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      state.dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (err) {
          // ignore if unsupported
        }
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.yaw += dx * 0.0085;
      state.pitch = Math.max(-1.15, Math.min(1.15, state.pitch + dy * 0.0075));
      state.vx = dx * 0.0018;
    });

    function stopDrag() {
      dragging = false;
      state.dragging = false;
    }

    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
  }

  function SceneManager() {
    this.scenes = [];
    this.activeSlideIndex = 0;
    this._rafId = null;
    this._lastTime = 0;
  }

  SceneManager.prototype.register = function (scene) {
    this.scenes.push(scene);
  };

  SceneManager.prototype.setActiveSlide = function (index) {
    this.activeSlideIndex = index;
    this.resizeActive();
  };

  SceneManager.prototype.resizeActive = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (var i = 0; i < this.scenes.length; i++) {
      var sc = this.scenes[i];
      if (sc.slideIndex !== this.activeSlideIndex) continue;
      if (!sc.canvas || !sc.canvas.parentElement) continue;
      var rect = sc.canvas.parentElement.getBoundingClientRect();
      var w = Math.floor(rect.width);
      var h = Math.floor(rect.height);
      if (w > 0 && h > 0) {
        if (sc.canvas.width !== Math.floor(w * dpr) || sc.canvas.height !== Math.floor(h * dpr)) {
          sc.canvas.width = Math.floor(w * dpr);
          sc.canvas.height = Math.floor(h * dpr);
        }
        sc._w = w;
        sc._h = h;
        sc._dpr = dpr;
      }
    }
  };

  SceneManager.prototype.start = function () {
    var self = this;
    if (this._rafId) return;
    this.resizeActive();
    window.addEventListener('resize', function () {
      self.resizeActive();
    });

    function tick(now) {
      var dt = self._lastTime ? Math.min(0.05, (now - self._lastTime) / 1000) : 0.016;
      self._lastTime = now;
      var tSec = now / 1000;

      for (var i = 0; i < self.scenes.length; i++) {
        var sc = self.scenes[i];
        if (sc.slideIndex !== self.activeSlideIndex) continue;
        if (!sc.canvas) continue;
        if (!sc._w || !sc._h) {
          self.resizeActive();
        }
        if (sc._w > 0 && sc._h > 0) {
          var ctx = sc.canvas.getContext('2d');
          ctx.save();
          ctx.setTransform(sc._dpr || 1, 0, 0, sc._dpr || 1, 0, 0);
          ctx.clearRect(0, 0, sc._w, sc._h);
          sc.onFrame(ctx, sc._w, sc._h, dt, tSec);
          ctx.restore();
        }
      }
      self._rafId = requestAnimationFrame(tick);
    }
    this._rafId = requestAnimationFrame(tick);
  };

  global.Engine3D = {
    vec3: vec3,
    add: add,
    sub: sub,
    scale: scale,
    dot: dot,
    cross: cross,
    normalize: normalize,
    rotX: rotX,
    rotY: rotY,
    rotZ: rotZ,
    orbitPoint: orbitPoint,
    project: project,
    makeIcosahedron: makeIcosahedron,
    makeOctahedron: makeOctahedron,
    createBoxDrawCommands: createBoxDrawCommands,
    renderBoxDrawCommands: renderBoxDrawCommands,
    drawGlowNode: drawGlowNode,
    attachOrbit: attachOrbit,
    SceneManager: SceneManager,
  };
})(window);
