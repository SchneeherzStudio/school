// Exact "Viererlei Schweine" Puzzle Engine, 3D Tile Board & Backtracking Solver
// 1 = Rosa (R), 2 = Gefleckt (S), 3 = Wild (W), 4 = Gepunktet (G)
// Positive = Kopf (+), Negative = Hinterteil (-)
// Edges order: [Top, Right, Bottom, Left]

(function (global) {
  'use strict';

  var PIG_TYPES = {
    1: { code: 'R', name: 'Rosa', color: '#d84f70', soft: '#fdebf0' },
    2: { code: 'S', name: 'Gefleckt', color: '#272c36', soft: '#eaecf0' },
    3: { code: 'W', name: 'Wild', color: '#9c6127', soft: '#f7ece0' },
    4: { code: 'G', name: 'Gepunktet', color: '#1f8377', soft: '#e1f4f1' },
  };

  var TILES = [
    { id: 0, img: 'assets/tile_0.png', edges: [1, -2, 1, 3] },
    { id: 1, img: 'assets/tile_1.png', edges: [1, -2, 1, 3] },
    { id: 2, img: 'assets/tile_2.png', edges: [1, 3, 1, 3] },
    { id: 3, img: 'assets/tile_3.png', edges: [-2, 4, 1, -3] },
    { id: 4, img: 'assets/tile_4.png', edges: [-3, 4, 2, -1] },
    { id: 5, img: 'assets/tile_5.png', edges: [3, -2, -1, 2] },
    { id: 6, img: 'assets/tile_6.png', edges: [-4, -3, -1, 3] },
    { id: 7, img: 'assets/tile_7.png', edges: [-4, -1, 2, -3] },
    { id: 8, img: 'assets/tile_8.png', edges: [-4, -3, 4, -2] },
  ];

  // Verified exact 12/12 solution
  var VERIFIED_SOLUTION = [
    { id: 0, rot: 1 }, { id: 6, rot: 1 }, { id: 3, rot: 2 },
    { id: 4, rot: 2 }, { id: 1, rot: 1 }, { id: 7, rot: 2 },
    { id: 2, rot: 1 }, { id: 5, rot: 1 }, { id: 8, rot: 2 },
  ];

  function getRotatedEdges(tileId, rot) {
    var base = TILES[tileId].edges;
    var r = ((rot % 4) + 4) % 4;
    return [
      base[(0 - r + 4) % 4],
      base[(1 - r + 4) % 4],
      base[(2 - r + 4) % 4],
      base[(3 - r + 4) % 4],
    ];
  }

  function evaluateBoard(slots) {
    var rotated = slots.map(function (s) {
      return s ? getRotatedEdges(s.id, s.rot) : null;
    });
    var hEdges = [];
    var vEdges = [];
    var matchedCount = 0;

    // 6 horizontal internal seams
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 2; c++) {
        var leftIdx = r * 3 + c;
        var rightIdx = leftIdx + 1;
        var ok = Boolean(
          rotated[leftIdx] &&
          rotated[rightIdx] &&
          rotated[leftIdx][1] + rotated[rightIdx][3] === 0
        );
        if (ok) matchedCount++;
        hEdges.push({ r: r, c: c, ok: ok });
      }
    }

    // 6 vertical internal seams
    for (var r2 = 0; r2 < 2; r2++) {
      for (var c2 = 0; c2 < 3; c2++) {
        var topIdx = r2 * 3 + c2;
        var botIdx = topIdx + 3;
        var ok2 = Boolean(
          rotated[topIdx] &&
          rotated[botIdx] &&
          rotated[topIdx][2] + rotated[botIdx][0] === 0
        );
        if (ok2) matchedCount++;
        vEdges.push({ r: r2, c: c2, ok: ok2 });
      }
    }

    return {
      matchedCount: matchedCount,
      total: 12,
      hEdges: hEdges,
      vEdges: vEdges,
      solved: matchedCount === 12,
    };
  }

  function formatEdgeTag(val) {
    var abs = Math.abs(val);
    var pig = PIG_TYPES[abs];
    var sign = val > 0 ? '+' : '−';
    var part = val > 0 ? 'Kopf' : 'Po';
    return {
      text: sign + pig.code,
      title: pig.name + ' (' + part + ')',
      color: pig.color,
      soft: pig.soft,
    };
  }

  // Interactive Slide 2 Board State
  var boardState = {
    slots: [],
    selectedPos: null,
    hintPos: null,
    abstractMode: false,
    timerSeconds: 120,
    timerRunning: false,
    timerInterval: null,
  };

  function makeInitialSlots() {
    var arr = [];
    for (var i = 0; i < 9; i++) {
      arr.push({ id: i, rot: 0, visualDeg: 0 });
    }
    return arr;
  }

  function initInteractiveBoard() {
    var grid = document.getElementById('puzzle-grid-3x3');
    if (!grid) return;
    boardState.slots = makeInitialSlots();
    buildBoardDOM();
    renderBoardState();
    initTimerControls();
    bindBoardButtons();
  }

  function buildBoardDOM() {
    var grid = document.getElementById('puzzle-grid-3x3');
    if (!grid) return;
    grid.innerHTML = '';

    for (var pos = 0; pos < 9; pos++) {
      (function (slotIndex) {
        var slotEl = document.createElement('div');
        slotEl.className = 'puzzle-slot';
        slotEl.dataset.pos = String(slotIndex);
        slotEl.title = 'Klick: auswählen/tauschen · Rechtsklick oder R: 90° drehen';

        var rotator = document.createElement('div');
        rotator.className = 'tile-rotator';

        var flipper = document.createElement('div');
        flipper.className = 'tile-flipper';

        var front = document.createElement('div');
        front.className = 'tile-face tile-face-front';
        var img = document.createElement('img');
        img.alt = 'Schweine-Puzzle Kachel';
        front.appendChild(img);

        var idBadge = document.createElement('span');
        idBadge.className = 'tile-id-badge';
        front.appendChild(idBadge);

        var back = document.createElement('div');
        back.className = 'tile-face tile-face-back';
        for (var d = 0; d < 4; d++) {
          var edgeTag = document.createElement('span');
          edgeTag.className = 'abs-edge';
          edgeTag.dataset.dir = String(d);
          back.appendChild(edgeTag);
        }
        var centerTag = document.createElement('span');
        centerTag.className = 'abs-center';
        back.appendChild(centerTag);

        flipper.appendChild(front);
        flipper.appendChild(back);
        rotator.appendChild(flipper);
        slotEl.appendChild(rotator);

        slotEl.addEventListener('click', function () {
          handleSlotClick(slotIndex);
        });

        slotEl.addEventListener('contextmenu', function (e) {
          e.preventDefault();
          boardState.selectedPos = slotIndex;
          rotateSelectedTile();
        });

        grid.appendChild(slotEl);
      })(pos);
    }

    var seamsLayer = document.getElementById('puzzle-seams');
    if (seamsLayer) {
      seamsLayer.innerHTML = '';
      for (var i = 0; i < 12; i++) {
        var dot = document.createElement('div');
        dot.className = 'seam-pill is-mismatch';
        seamsLayer.appendChild(dot);
      }
    }
  }

  function handleSlotClick(pos) {
    boardState.hintPos = null;
    if (boardState.selectedPos === null) {
      boardState.selectedPos = pos;
    } else if (boardState.selectedPos === pos) {
      boardState.selectedPos = null;
    } else {
      var a = boardState.selectedPos;
      var tmp = boardState.slots[a];
      boardState.slots[a] = boardState.slots[pos];
      boardState.slots[pos] = tmp;
      boardState.selectedPos = null;
    }
    renderBoardState();
  }

  function rotateSelectedTile() {
    boardState.hintPos = null;
    var target = boardState.selectedPos !== null ? boardState.selectedPos : 4;
    boardState.selectedPos = target;
    var tile = boardState.slots[target];
    tile.rot = (tile.rot + 1) % 4;
    tile.visualDeg += 90;
    renderBoardState();
  }

  function shuffleBoard() {
    boardState.selectedPos = null;
    boardState.hintPos = null;
    var order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (var i = order.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    boardState.slots = order.map(function (id) {
      var rot = Math.floor(Math.random() * 4);
      return { id: id, rot: rot, visualDeg: rot * 90 };
    });
    renderBoardState();
  }

  function resetOriginalBoard() {
    boardState.selectedPos = null;
    boardState.hintPos = null;
    boardState.slots = makeInitialSlots();
    renderBoardState();
  }

  function showHintOneTile() {
    // Place one tile that isn't already in its verified solution position & rotation
    for (var pos = 0; pos < 9; pos++) {
      var target = VERIFIED_SOLUTION[pos];
      var cur = boardState.slots[pos];
      if (cur.id !== target.id || cur.rot !== target.rot) {
        // Find where target.id currently sits
        var srcPos = boardState.slots.findIndex(function (s) {
          return s.id === target.id;
        });
        if (srcPos !== -1 && srcPos !== pos) {
          var tmp = boardState.slots[pos];
          boardState.slots[pos] = boardState.slots[srcPos];
          boardState.slots[srcPos] = tmp;
        }
        boardState.slots[pos].rot = target.rot;
        boardState.slots[pos].visualDeg = target.rot * 90;
        boardState.hintPos = pos;
        boardState.selectedPos = pos;
        renderBoardState();
        return;
      }
    }
  }

  function showFullSolution() {
    boardState.selectedPos = null;
    boardState.hintPos = null;
    boardState.slots = VERIFIED_SOLUTION.map(function (item) {
      return { id: item.id, rot: item.rot, visualDeg: item.rot * 90 };
    });
    renderBoardState();
  }

  function toggleAbstractMode() {
    boardState.abstractMode = !boardState.abstractMode;
    var wrap = document.getElementById('puzzle-board-wrap');
    var btn = document.getElementById('btn-puzzle-flip');
    if (wrap) {
      wrap.classList.toggle('is-abstract', boardState.abstractMode);
    }
    if (btn) {
      btn.classList.toggle('is-active', boardState.abstractMode);
      btn.textContent = boardState.abstractMode
        ? '3D-Karten: Bilder zeigen'
        : '3D-Abstraktion (Bilder ⇄ Modell)';
    }
  }

  function renderBoardState() {
    var grid = document.getElementById('puzzle-grid-3x3');
    if (!grid) return;
    var slotEls = grid.querySelectorAll('.puzzle-slot');

    for (var pos = 0; pos < 9; pos++) {
      var slotEl = slotEls[pos];
      var data = boardState.slots[pos];
      var tileInfo = TILES[data.id];

      slotEl.classList.toggle('is-selected', boardState.selectedPos === pos);
      slotEl.classList.toggle('is-hinted', boardState.hintPos === pos);

      var rotator = slotEl.querySelector('.tile-rotator');
      rotator.style.transform = 'rotateZ(' + data.visualDeg + 'deg)';

      var img = slotEl.querySelector('.tile-face-front img');
      if (img.getAttribute('src') !== tileInfo.img) {
        img.src = tileInfo.img;
      }
      slotEl.querySelector('.tile-id-badge').textContent = '#' + (data.id + 1);

      var back = slotEl.querySelector('.tile-face-back');
      var edgeTags = back.querySelectorAll('.abs-edge');
      for (var d = 0; d < 4; d++) {
        var fmt = formatEdgeTag(tileInfo.edges[d]);
        var el = edgeTags[d];
        el.textContent = fmt.text;
        el.title = fmt.title;
        el.style.color = fmt.color;
        el.style.backgroundColor = fmt.soft;
        // Keep labels upright when tile is rotated (flipper + back face cancel rotateY to 360deg)
        el.style.transform = 'rotateZ(' + (-data.visualDeg) + 'deg)';
      }
      var centerTag = back.querySelector('.abs-center');
      centerTag.textContent = '#' + (data.id + 1);
      centerTag.style.transform = 'rotateZ(' + (-data.visualDeg) + 'deg)';
    }

    var evalResult = evaluateBoard(boardState.slots);
    var badge = document.getElementById('puzzle-match-badge');
    if (badge) {
      if (evalResult.solved) {
        badge.className = 'badge badge-ok';
        badge.textContent = '12 / 12 Kanten passen · Gelöst!';
      } else {
        badge.className = 'badge badge-np';
        badge.textContent = evalResult.matchedCount + ' / 12 Kanten passen';
      }
    }

    renderSeamIndicators(evalResult);
  }

  function renderSeamIndicators(evalResult) {
    var grid = document.getElementById('puzzle-grid-3x3');
    var seamsLayer = document.getElementById('puzzle-seams');
    if (!grid || !seamsLayer) return;
    var slotEls = grid.querySelectorAll('.puzzle-slot');
    var dots = seamsLayer.querySelectorAll('.seam-pill');
    if (slotEls.length < 9 || dots.length < 12) return;

    var dotIdx = 0;
    // Horizontal seams (between leftIdx and leftIdx+1)
    for (var i = 0; i < evalResult.hEdges.length; i++) {
      var hEdge = evalResult.hEdges[i];
      var leftEl = slotEls[hEdge.r * 3 + hEdge.c];
      var rightEl = slotEls[hEdge.r * 3 + hEdge.c + 1];
      var x = (leftEl.offsetLeft + leftEl.offsetWidth + rightEl.offsetLeft) * 0.5;
      var y = leftEl.offsetTop + leftEl.offsetHeight * 0.5;
      var dot = dots[dotIdx++];
      dot.style.left = x + 'px';
      dot.style.top = y + 'px';
      dot.className = 'seam-pill ' + (hEdge.ok ? 'is-match' : 'is-mismatch');
    }

    // Vertical seams (between topIdx and topIdx+3)
    for (var j = 0; j < evalResult.vEdges.length; j++) {
      var vEdge = evalResult.vEdges[j];
      var topEl = slotEls[vEdge.r * 3 + vEdge.c];
      var botEl = slotEls[(vEdge.r + 1) * 3 + vEdge.c];
      var x2 = topEl.offsetLeft + topEl.offsetWidth * 0.5;
      var y2 = (topEl.offsetTop + topEl.offsetHeight + botEl.offsetTop) * 0.5;
      var dot2 = dots[dotIdx++];
      dot2.style.left = x2 + 'px';
      dot2.style.top = y2 + 'px';
      dot2.className = 'seam-pill ' + (vEdge.ok ? 'is-match' : 'is-mismatch');
    }
  }

  // Classroom 2-Minute Timer
  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function updateTimerDisplay() {
    var el = document.getElementById('puzzle-timer-digits');
    var startBtn = document.getElementById('btn-timer-toggle');
    if (el) {
      el.textContent = formatTime(boardState.timerSeconds);
      el.classList.toggle('is-done', boardState.timerSeconds === 0);
    }
    if (startBtn) {
      startBtn.textContent = boardState.timerRunning ? 'Pause' : 'Start (2 Min)';
    }
  }

  function toggleTimer() {
    if (boardState.timerRunning) {
      clearInterval(boardState.timerInterval);
      boardState.timerRunning = false;
      updateTimerDisplay();
      return;
    }
    if (boardState.timerSeconds === 0) {
      boardState.timerSeconds = 120;
    }
    boardState.timerRunning = true;
    updateTimerDisplay();
    boardState.timerInterval = setInterval(function () {
      if (boardState.timerSeconds > 0) {
        boardState.timerSeconds -= 1;
        updateTimerDisplay();
      } else {
        clearInterval(boardState.timerInterval);
        boardState.timerRunning = false;
        updateTimerDisplay();
      }
    }, 1000);
  }

  function resetTimer() {
    clearInterval(boardState.timerInterval);
    boardState.timerRunning = false;
    boardState.timerSeconds = 120;
    updateTimerDisplay();
  }

  function initTimerControls() {
    updateTimerDisplay();
    var toggleBtn = document.getElementById('btn-timer-toggle');
    var resetBtn = document.getElementById('btn-timer-reset');
    if (toggleBtn) toggleBtn.addEventListener('click', toggleTimer);
    if (resetBtn) resetBtn.addEventListener('click', resetTimer);
  }

  function bindBoardButtons() {
    var rotBtn = document.getElementById('btn-puzzle-rotate');
    var shufBtn = document.getElementById('btn-puzzle-shuffle');
    var origBtn = document.getElementById('btn-puzzle-original');
    var hintBtn = document.getElementById('btn-puzzle-hint');
    var solveBtn = document.getElementById('btn-puzzle-solve');
    var flipBtn = document.getElementById('btn-puzzle-flip');

    if (rotBtn) rotBtn.addEventListener('click', rotateSelectedTile);
    if (shufBtn) shufBtn.addEventListener('click', shuffleBoard);
    if (origBtn) origBtn.addEventListener('click', resetOriginalBoard);
    if (hintBtn) hintBtn.addEventListener('click', showHintOneTile);
    if (solveBtn) solveBtn.addEventListener('click', showFullSolution);
    if (flipBtn) flipBtn.addEventListener('click', toggleAbstractMode);

    window.addEventListener('resize', function () {
      renderSeamIndicators(evaluateBoard(boardState.slots));
    });
  }

  // Slide 3: Live Backtracking Solver Generator & Mini-Board
  var solverState = {
    gen: null,
    running: false,
    speed: 'normal',
    timerId: null,
    steps: 0,
    backtracks: 0,
    status: 'Bereit',
    activePos: -1,
    activeKind: '',
    board: new Array(9).fill(null),
  };

  function* createBacktrackGenerator() {
    var used = new Array(9).fill(false);
    var board = new Array(9).fill(null);
    var steps = 0;
    var backtracks = 0;

    function* backtrack(pos) {
      if (pos === 9) {
        yield {
          type: 'solved',
          pos: 8,
          steps: steps,
          backtracks: backtracks,
          board: board.map(function (b) { return b ? { id: b.id, rot: b.rot } : null; }),
        };
        return true;
      }
      var r = Math.floor(pos / 3);
      var c = pos % 3;
      for (var ti = 0; ti < 9; ti++) {
        if (used[ti]) continue;
        for (var ro = 0; ro < 4; ro++) {
          steps++;
          var edges = getRotatedEdges(ti, ro);
          var topOk = r === 0 || edges[0] + board[pos - 3].edges[2] === 0;
          var leftOk = c === 0 || edges[3] + board[pos - 1].edges[1] === 0;
          if (topOk && leftOk) {
            used[ti] = true;
            board[pos] = { id: ti, rot: ro, edges: edges };
            yield {
              type: 'place',
              pos: pos,
              steps: steps,
              backtracks: backtracks,
              board: board.map(function (b) { return b ? { id: b.id, rot: b.rot } : null; }),
            };
            var done = yield* backtrack(pos + 1);
            if (done) return true;
            used[ti] = false;
            board[pos] = null;
            backtracks++;
            yield {
              type: 'backtrack',
              pos: pos,
              steps: steps,
              backtracks: backtracks,
              board: board.map(function (b) { return b ? { id: b.id, rot: b.rot } : null; }),
            };
          } else {
            yield {
              type: 'try',
              pos: pos,
              steps: steps,
              backtracks: backtracks,
              board: board.map(function (b) { return b ? { id: b.id, rot: b.rot } : null; }),
            };
          }
        }
      }
      return false;
    }

    yield* backtrack(0);
  }

  function initMiniSolver() {
    var grid = document.getElementById('mini-solver-board');
    if (!grid) return;
    grid.innerHTML = '';
    for (var i = 0; i < 9; i++) {
      var cell = document.createElement('div');
      cell.className = 'mini-cell';
      cell.textContent = String(i + 1);
      grid.appendChild(cell);
    }

    var startBtn = document.getElementById('btn-solver-toggle');
    var resetBtn = document.getElementById('btn-solver-reset');
    var speedBtns = document.querySelectorAll('[data-solver-speed]');

    if (startBtn) startBtn.addEventListener('click', toggleSolver);
    if (resetBtn) resetBtn.addEventListener('click', resetSolver);
    speedBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        solverState.speed = btn.dataset.solverSpeed;
        speedBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
      });
    });

    resetSolver();
  }

  function renderMiniSolver() {
    var grid = document.getElementById('mini-solver-board');
    if (!grid) return;
    var cells = grid.querySelectorAll('.mini-cell');
    for (var i = 0; i < 9; i++) {
      var cell = cells[i];
      var item = solverState.board[i];
      cell.classList.remove('is-filled', 'is-trying', 'is-backtrack');
      if (item) {
        cell.classList.add('is-filled');
        var img = cell.querySelector('img');
        if (!img) {
          cell.textContent = '';
          img = document.createElement('img');
          cell.appendChild(img);
        }
        var targetSrc = TILES[item.id].img;
        if (img.getAttribute('src') !== targetSrc) {
          img.src = targetSrc;
        }
        img.style.transform = 'rotate(' + item.rot * 90 + 'deg)';
      } else {
        cell.innerHTML = String(i + 1);
      }
      if (i === solverState.activePos) {
        if (solverState.activeKind === 'place' || solverState.activeKind === 'try') {
          cell.classList.add('is-trying');
        } else if (solverState.activeKind === 'backtrack') {
          cell.classList.add('is-backtrack');
        }
      }
    }

    var stepsEl = document.getElementById('solver-steps');
    var backEl = document.getElementById('solver-backtracks');
    var statusEl = document.getElementById('solver-status');
    var toggleBtn = document.getElementById('btn-solver-toggle');
    if (stepsEl) stepsEl.textContent = solverState.steps.toLocaleString('de-DE');
    if (backEl) backEl.textContent = solverState.backtracks.toLocaleString('de-DE');
    if (statusEl) statusEl.textContent = solverState.status;
    if (toggleBtn) {
      if (solverState.status === 'Gelöst!') {
        toggleBtn.textContent = 'Nochmal lösen';
      } else {
        toggleBtn.textContent = solverState.running ? 'Pause' : 'Backtracking starten';
      }
    }
  }

  function stepSolverLoop() {
    if (!solverState.running || !solverState.gen) return;
    var batch = solverState.speed === 'turbo' ? 180 : solverState.speed === 'normal' ? 12 : 1;
    var delay = solverState.speed === 'slow' ? 120 : 16;

    var lastEv = null;
    for (var i = 0; i < batch; i++) {
      var next = solverState.gen.next();
      if (next.done) {
        solverState.running = false;
        break;
      }
      lastEv = next.value;
      if (lastEv.type === 'solved') {
        solverState.running = false;
        break;
      }
    }

    if (lastEv) {
      solverState.steps = lastEv.steps;
      solverState.backtracks = lastEv.backtracks;
      solverState.board = lastEv.board;
      solverState.activePos = lastEv.pos;
      solverState.activeKind = lastEv.type;
      if (lastEv.type === 'solved') {
        solverState.status = 'Gelöst!';
      } else if (lastEv.type === 'backtrack') {
        solverState.status = 'Sackgasse → Zurück!';
      } else if (lastEv.type === 'place') {
        solverState.status = 'Kachel passt (' + (lastEv.pos + 1) + '/9)';
      } else {
        solverState.status = 'Prüfe Feld ' + (lastEv.pos + 1) + '…';
      }
    }

    renderMiniSolver();
    if (solverState.running) {
      solverState.timerId = setTimeout(stepSolverLoop, delay);
    }
  }

  function toggleSolver() {
    if (solverState.status === 'Gelöst!') {
      resetSolver();
    }
    if (solverState.running) {
      solverState.running = false;
      clearTimeout(solverState.timerId);
      renderMiniSolver();
      return;
    }
    if (!solverState.gen) {
      solverState.gen = createBacktrackGenerator();
    }
    solverState.running = true;
    renderMiniSolver();
    stepSolverLoop();
  }

  function resetSolver() {
    solverState.running = false;
    clearTimeout(solverState.timerId);
    solverState.gen = createBacktrackGenerator();
    solverState.steps = 0;
    solverState.backtracks = 0;
    solverState.status = 'Bereit';
    solverState.activePos = -1;
    solverState.activeKind = '';
    solverState.board = new Array(9).fill(null);
    renderMiniSolver();
  }

  global.PigPuzzle = {
    PIG_TYPES: PIG_TYPES,
    TILES: TILES,
    VERIFIED_SOLUTION: VERIFIED_SOLUTION,
    getRotatedEdges: getRotatedEdges,
    evaluateBoard: evaluateBoard,
    initInteractiveBoard: initInteractiveBoard,
    initMiniSolver: initMiniSolver,
    rotateSelectedTile: rotateSelectedTile,
    refreshSeams: function () {
      renderSeamIndicators(evaluateBoard(boardState.slots));
    },
  };
})(window);
