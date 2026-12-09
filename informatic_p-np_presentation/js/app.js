// Main Presentation Controller, Navigation, Speaker Notes & Interactive 3D Scenes
(function () {
  'use strict';

  var E = window.Engine3D;

  var SLIDE_META = [
    {
      title: 'P = NP? — Das Millennium-Problem',
      notes:
        'Startfrage an die Klasse: „Stellt euch ein schweres Rätsel vor. Wenn euch jemand die fertige Lösung gibt, könnt ihr schnell prüfen, ob sie stimmt. Aber heißt das, ihr findet die Lösung auch genauso schnell selbst?“ Für die Antwort gibt es 1.000.000 Dollar Preisgeld — und es entscheidet über die Sicherheit des gesamten Internets.',
    },
    {
      title: 'Einstiegs-Puzzle: Viererlei Schweine',
      notes:
        'Unterrichts-Tipp: Teilt jetzt das ausgedruckte Arbeitsblatt „Viererlei Schweine“ aus (oder öffnet die Druckvorlage oben rechts) und lasst eure Mitschülerinnen und Mitschüler 1–2 Minuten selbst knobeln! Nutzt den eingebauten 2:00-Minuten-Timer. Danach auf „3D-Abstraktion“ klicken, um zu zeigen, wie man die Schweine durch Zahlen (+/−) ersetzt.',
    },
    {
      title: 'Vom Puzzle zum Algorithmus & 100 Teile',
      notes:
        'Diskussion mit der Klasse: Wie habt ihr versucht, das Puzzle zu lösen? Meist durch Ausprobieren und Zurückgehen bei Sackgassen (Backtracking). Lasst das Live-Backtracking laufen und zieht anschließend den Regler auf 10×10 (100 Teile): Überprüfen dauert nur 180 Vergleiche, Brute-Force wächst auf 1,50 × 10²¹⁸ — weit mehr als die ~10⁸⁰ Atome im beobachtbaren Universum!',
    },
    {
      title: 'Vergleichen statt Rechnen (P vs. NP)',
      notes:
        'Schwerpunkt betonen: Bei Klasse P (z.B. Sortieren) gibt es ein zielgerichtetes Verfahren. Bei NP (z.B. Sudoku oder Passwort) kennen wir nur Suchbäume. Aber das Überprüfen einer gegebenen Lösung (Vergleichen!) geht blitzschnell. Zeigt das 4×4-Sudoku mit „Fehler einbauen“ und „Lösung in 1 Sekunde prüfen“.',
    },
    {
      title: 'Landkarte der Komplexität (P, NP, NP-vollständig)',
      notes:
        'Hier verbindet ihr das Schweine-Puzzle mit der großen Theorie: Viererlei Schweine gehört zu den „NP-vollständigen“ Problemen. Alle diese Probleme lassen sich ineinander umwandeln. Schaltet von „Welt A“ auf „Welt B“ um zu zeigen: Knackt jemand eines davon schnell, fallen alle gleichzeitig!',
    },
    {
      title: 'Das Passwort-Beispiel (Exponentielles Wachstum)',
      notes:
        'Schwerpunkt Passwort-Beispiel: Startet mit „Kaffee“ (6 Zeichen) und klickt mehrfach auf „+ 1 Zeichen“. Mit jedem einzigen Zeichen explodiert die Suchzeit um den Faktor des Zeichensatzes (z.B. ×52 oder ×94). Schaltet zwischen „Linear (Schock)“ und „Logarithmisch“ um, und klickt zuletzt auf „Wenn P = NP wäre!“.',
    },
    {
      title: 'Die Konsequenzen: Was, wenn P = NP?',
      notes:
        'Schaltet den großen Realitäts-Umschalter oben auf „Morgen: P = NP!“. Rechts könnt ihr auf alle 6 Flip-Karten klicken: Online-Banking, HTTPS-Chats und digitale Signaturen wären unsicher — gleichzeitig könnten wir aber Krankheiten durch exakte Proteinfaltung schneller heilen und perfekte Flugpläne berechnen.',
    },
    {
      title: 'Fazit & Live-Klassen-Abstimmung',
      notes:
        'Fasst die vier Kernaussagen kurz zusammen und startet die Diskussion im Kurs: „Würdet ihr euch wünschen, dass P = NP gilt (Fortschritt in Medizin & Logistik) oder P ≠ NP (sichere Passwörter & Privatsphäre)?“ Stimmt live über die Buttons ab!',
    },
  ];

  var SUPERSCRIPTS = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
  };

  function toSup(num) {
    return String(num)
      .split('')
      .map(function (c) {
        return SUPERSCRIPTS[c] || c;
      })
      .join('');
  }

  function formatSciFromLog10(log10Val) {
    if (log10Val < 6) {
      return Math.round(Math.pow(10, log10Val)).toLocaleString('de-DE');
    }
    var exp = Math.floor(log10Val);
    var mantissa = Math.pow(10, log10Val - exp);
    if (mantissa >= 9.995) {
      mantissa /= 10;
      exp += 1;
    }
    return mantissa.toFixed(2).replace('.', ',') + ' × 10' + toSup(exp);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixRgb(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t)),
    ];
  }

  // =========================================================================
  // DECK NAVIGATION, MODALS & PRESENTER NOTES
  // =========================================================================
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var totalSlides = slides.length;
  var currentSlide = 0;
  var sceneManager = new E.SceneManager();

  function updateDeckUI() {
    slides.forEach(function (el, idx) {
      el.classList.toggle('is-active', idx === currentSlide);
      el.classList.toggle('is-prev', idx < currentSlide);
    });

    var progress = document.getElementById('progress-fill');
    if (progress) {
      progress.style.width = ((currentSlide + 1) / totalSlides) * 100 + '%';
    }

    var counter = document.getElementById('slide-counter');
    if (counter) {
      counter.textContent = '0' + (currentSlide + 1) + ' / 0' + totalSlides;
    }

    var prevBtn = document.getElementById('btn-prev-slide');
    var nextBtn = document.getElementById('btn-next-slide');
    if (prevBtn) prevBtn.disabled = currentSlide === 0;
    if (nextBtn) nextBtn.disabled = currentSlide === totalSlides - 1;

    var notesTitle = document.getElementById('notes-slide-title');
    var notesBody = document.getElementById('notes-body');
    if (notesTitle) {
      notesTitle.textContent = 'Folie ' + (currentSlide + 1) + ': ' + SLIDE_META[currentSlide].title;
    }
    if (notesBody) {
      notesBody.textContent = SLIDE_META[currentSlide].notes;
    }

    var ovTiles = document.querySelectorAll('.overview-tile');
    ovTiles.forEach(function (tile, idx) {
      tile.classList.toggle('is-current', idx === currentSlide);
    });

    sceneManager.setActiveSlide(currentSlide);

    if (currentSlide === 1 && window.PigPuzzle) {
      setTimeout(function () {
        window.PigPuzzle.refreshSeams();
      }, 60);
    }

    if (window.location.hash !== '#slide-' + (currentSlide + 1)) {
      try {
        history.replaceState(null, '', '#slide-' + (currentSlide + 1));
      } catch (err) {
        // ignore if restricted
      }
    }
  }

  function goToSlide(idx) {
    var clamped = Math.max(0, Math.min(totalSlides - 1, idx));
    currentSlide = clamped;
    updateDeckUI();
  }

  function initNavigation() {
    var prevBtn = document.getElementById('btn-prev-slide');
    var nextBtn = document.getElementById('btn-next-slide');
    var s1Goto = document.getElementById('btn-s1-goto-puzzle');
    if (prevBtn) prevBtn.addEventListener('click', function () { goToSlide(currentSlide - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToSlide(currentSlide + 1); });
    if (s1Goto) s1Goto.addEventListener('click', function () { goToSlide(1); });

    // Overview modal
    var overviewModal = document.getElementById('overview-modal');
    var overviewGrid = document.getElementById('overview-grid');
    var btnOverview = document.getElementById('btn-overview');
    var btnCloseOverview = document.getElementById('btn-close-overview');

    if (overviewGrid) {
      SLIDE_META.forEach(function (meta, idx) {
        var tile = document.createElement('button');
        tile.className = 'overview-tile';
        tile.innerHTML =
          '<span class="mono small" style="font-weight:700; color: var(--p-blue);">0' + (idx + 1) + '</span>' +
          '<strong style="font-size:0.9rem;">' + meta.title + '</strong>';
        tile.addEventListener('click', function () {
          overviewModal.classList.remove('is-open');
          goToSlide(idx);
        });
        overviewGrid.appendChild(tile);
      });
    }

    function toggleOverview(force) {
      if (!overviewModal) return;
      var open = force !== undefined ? force : !overviewModal.classList.contains('is-open');
      overviewModal.classList.toggle('is-open', open);
    }

    if (btnOverview) btnOverview.addEventListener('click', function () { toggleOverview(); });
    if (btnCloseOverview) btnCloseOverview.addEventListener('click', function () { toggleOverview(false); });
    if (overviewModal) {
      overviewModal.addEventListener('click', function (e) {
        if (e.target === overviewModal) toggleOverview(false);
      });
    }

    // Worksheet Modal
    var worksheetModal = document.getElementById('worksheet-modal');
    var btnOpenWs = document.getElementById('btn-open-worksheet');
    var btnCloseWs = document.getElementById('btn-close-worksheet');
    var btnPrintWs = document.getElementById('btn-print-worksheet');
    if (btnOpenWs && worksheetModal) {
      btnOpenWs.addEventListener('click', function () {
        worksheetModal.classList.add('is-open');
      });
    }
    if (btnCloseWs && worksheetModal) {
      btnCloseWs.addEventListener('click', function () {
        worksheetModal.classList.remove('is-open');
      });
    }
    if (worksheetModal) {
      worksheetModal.addEventListener('click', function (e) {
        if (e.target === worksheetModal) worksheetModal.classList.remove('is-open');
      });
    }
    if (btnPrintWs) {
      btnPrintWs.addEventListener('click', function () {
        window.print();
      });
    }

    // Notes Drawer
    var notesDrawer = document.getElementById('notes-drawer');
    var btnNotes = document.getElementById('btn-notes');
    var btnCloseNotes = document.getElementById('btn-close-notes');
    function toggleNotes(force) {
      if (!notesDrawer) return;
      var open = force !== undefined ? force : !notesDrawer.classList.contains('is-open');
      notesDrawer.classList.toggle('is-open', open);
      if (btnNotes) btnNotes.classList.toggle('is-active', open);
    }
    if (btnNotes) btnNotes.addEventListener('click', function () { toggleNotes(); });
    if (btnCloseNotes) btnCloseNotes.addEventListener('click', function () { toggleNotes(false); });

    // Fullscreen
    var btnFullscreen = document.getElementById('btn-fullscreen');
    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(function () {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }
    if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);

    // Keyboard shortcuts with input focus guard
    document.addEventListener('keydown', function (e) {
      var active = document.activeElement;
      var tag = active ? active.tagName : '';
      var isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (active && active.isContentEditable);

      if (e.key === 'Escape') {
        if (overviewModal && overviewModal.classList.contains('is-open')) {
          toggleOverview(false);
        }
        if (worksheetModal && worksheetModal.classList.contains('is-open')) {
          worksheetModal.classList.remove('is-open');
        }
        if (isEditable && active && active.blur) {
          active.blur();
        }
        return;
      }

      if (isEditable) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToSlide(currentSlide + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToSlide(currentSlide - 1);
      } else if (e.key >= '1' && e.key <= '8') {
        goToSlide(Number(e.key) - 1);
      } else if (e.key === 'o' || e.key === 'O') {
        toggleOverview();
      } else if (e.key === 'n' || e.key === 'N') {
        toggleNotes();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if ((e.key === 'r' || e.key === 'R') && currentSlide === 1 && window.PigPuzzle) {
        window.PigPuzzle.rotateSelectedTile();
      }
    });

    // Check URL hash on load
    var m = window.location.hash.match(/^#slide-(\d+)$/);
    if (m) {
      var target = Number(m[1]) - 1;
      if (target >= 0 && target < totalSlides) currentSlide = target;
    }
  }

  // =========================================================================
  // SLIDE 1: 3D COMPLEXITY SCULPTURE
  // =========================================================================
  function initSlide1Scene() {
    var canvas = document.getElementById('canvas-slide-1');
    if (!canvas) return;
    var state = { yaw: 0.45, pitch: 0.25, dragging: false, vx: 0, targetCollapse: 0, collapse: 0 };
    E.attachOrbit(canvas, state);

    var innerMesh = E.makeOctahedron(0.84);
    var outerMesh = E.makeIcosahedron(1.56);
    var captionEl = document.getElementById('s1-stage-caption');
    var modeBtns = document.querySelectorAll('[data-s1-mode]');

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isPeq = btn.dataset.s1Mode === 'peq';
        state.targetCollapse = isPeq ? 1 : 0;
        modeBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        if (captionEl) {
          captionEl.textContent = isPeq
            ? 'P = NP: Die große Suchraum-Schale kollabiert direkt in den blauen P-Kern!'
            : 'Blauer Kern (P) innerhalb der großen Suchraum-Schale (NP).';
        }
      });
    });

    sceneManager.register({
      slideIndex: 0,
      canvas: canvas,
      onFrame: function (ctx, w, h, dt, t) {
        if (!state.dragging) {
          state.yaw += dt * 0.36 + state.vx;
          state.vx *= 0.92;
        }
        state.collapse = lerp(state.collapse, state.targetCollapse, Math.min(1, dt * 5));
        var c = state.collapse;
        var fov = Math.min(w, h) * 1.1;
        var camZ = 4.6;

        // Subtle radial glow
        var g = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.min(w, h) * 0.52);
        var bgRgb = mixRgb([37, 99, 235], [220, 56, 38], c);
        g.addColorStop(0, 'rgba(' + bgRgb[0] + ',' + bgRgb[1] + ',' + bgRgb[2] + ',0.22)');
        g.addColorStop(1, 'rgba(18,21,28,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Outer NP Icosahedron (shrinks when collapsing into P)
        var outerScale = lerp(1.0, 0.56, c);
        var outerVerts = outerMesh.verts.map(function (v) {
          var spun = E.rotY(E.scale(v, outerScale), t * 0.14);
          return E.orbitPoint(spun, state.yaw, state.pitch);
        });
        var outerProj = outerVerts.map(function (v) {
          return E.project(v, w, h, fov, camZ);
        });
        var outerRgb = mixRgb([239, 68, 68], [56, 189, 248], c);

        ctx.lineWidth = 1.4;
        for (var i = 0; i < outerMesh.edges.length; i++) {
          var eIdx = outerMesh.edges[i];
          var a = outerProj[eIdx[0]];
          var b = outerProj[eIdx[1]];
          var depthAlpha = Math.max(0.18, Math.min(0.85, 0.5 + (a.z + b.z) * 0.18));
          ctx.strokeStyle = 'rgba(' + outerRgb[0] + ',' + outerRgb[1] + ',' + outerRgb[2] + ',' + depthAlpha + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        // Inner P Octahedron faces & wireframe
        var innerVerts = innerMesh.verts.map(function (v) {
          var spun = E.rotY(E.rotX(v, t * 0.12), -t * 0.2);
          return E.orbitPoint(spun, state.yaw, state.pitch);
        });
        var innerFacesSorted = innerMesh.faces
          .map(function (f) {
            var v0 = innerVerts[f[0]];
            var v1 = innerVerts[f[1]];
            var v2 = innerVerts[f[2]];
            return {
              z: (v0.z + v1.z + v2.z) / 3,
              v0: v0,
              v1: v1,
              v2: v2,
            };
          })
          .sort(function (x, y) { return x.z - y.z; });

        var light = E.normalize(E.vec3(-0.4, 0.7, 0.6));
        innerFacesSorted.forEach(function (face) {
          var n = E.normalize(E.cross(E.sub(face.v1, face.v0), E.sub(face.v2, face.v0)));
          if (n.z < -0.1) return;
          var shade = 0.45 + 0.55 * Math.max(0, E.dot(n, light));
          var p0 = E.project(face.v0, w, h, fov, camZ);
          var p1 = E.project(face.v1, w, h, fov, camZ);
          var p2 = E.project(face.v2, w, h, fov, camZ);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fillStyle = 'rgba(' + Math.round(45 * shade) + ',' + Math.round(125 * shade) + ',' + Math.round(240 * shade) + ',0.78)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.7)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

        // Glowing NP nodes on outer vertices
        var labels = ['Sudoku', 'Passwort', 'Schweine', 'Flugplan'];
        for (var k = 0; k < 4; k++) {
          var idx = k * 3;
          var pNode = outerProj[idx];
          E.drawGlowNode(ctx, pNode.x, pNode.y, 4.5, [245, 158, 11], 0.95);
          ctx.fillStyle = 'rgba(248,250,252,0.88)';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillText(labels[k], pNode.x + 8, pNode.y + 4);
        }

        // Center label
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 14px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c > 0.5 ? 'P = NP' : 'P ⊆ NP', w * 0.5, h - 18);
        ctx.textAlign = 'left';
      },
    });
  }

  // =========================================================================
  // SLIDE 3: 3D SCALING & RUNTIME EXPLOSION (9 vs 100 TILES)
  // =========================================================================
  function initSlide3Scene() {
    var canvas = document.getElementById('canvas-slide-3');
    var slider = document.getElementById('scale-slider');
    var btn3 = document.getElementById('btn-scale-3');
    var btn10 = document.getElementById('btn-scale-10');
    var lbl = document.getElementById('scale-label');
    var verifyEl = document.getElementById('scale-verify-val');
    var bruteEl = document.getElementById('scale-bruteforce-val');
    var noteEl = document.getElementById('scale-universe-note');

    var state = { yaw: 0.42, pitch: 0.46, dragging: false, vx: 0, n: 3 };
    if (canvas) E.attachOrbit(canvas, state);

    function calcScaleStats(n) {
      var k = n * n;
      var verifyChecks = 2 * n * (n - 1);
      var logFact = 0;
      for (var i = 1; i <= k; i++) {
        logFact += Math.log10(i);
      }
      var logBrute = logFact + k * Math.log10(4);
      return { n: n, k: k, verifyChecks: verifyChecks, logBrute: logBrute };
    }

    function updateScaleUI(n) {
      state.n = n;
      var st = calcScaleStats(n);
      if (slider) slider.value = String(n);
      if (btn3) btn3.classList.toggle('is-active', n === 3);
      if (btn10) btn10.classList.toggle('is-active', n === 10);
      if (lbl) {
        lbl.textContent = n + '×' + n + ' (' + st.k + ' Teile)';
        lbl.className = 'badge ' + (n >= 7 ? 'badge-np' : 'badge-p');
      }
      if (verifyEl) verifyEl.textContent = st.verifyChecks + ' Kanten';
      if (bruteEl) bruteEl.textContent = formatSciFromLog10(st.logBrute);
      if (noteEl) {
        if (st.logBrute > 80) {
          noteEl.innerHTML =
            '<strong>Explosion!</strong> Selbst bei 10×10 (100 Teilen) gibt es <span class="mono">' +
            formatSciFromLog10(st.logBrute) +
            '</span> Möglichkeiten — das ist weit mehr als die geschätzten <strong>~10⁸⁰ Atome im gesamten Universum</strong>!';
        } else if (n === 3) {
          noteEl.textContent =
            'Bei 3×3 (9 Teilen) prüft man nur 12 innere Kanten. Brute-Force hat 95,1 Mrd. Kombinationen — ziehe den Regler auf 10×10!';
        } else {
          noteEl.textContent =
            'Mit jedem zusätzlichen Ring steigt die Zahl der Möglichkeiten dramatisch schneller als die 2n(n−1) Prüfkanten.';
        }
      }
    }

    if (slider) {
      slider.addEventListener('input', function () {
        updateScaleUI(Number(slider.value));
      });
    }
    if (btn3) btn3.addEventListener('click', function () { updateScaleUI(3); });
    if (btn10) btn10.addEventListener('click', function () { updateScaleUI(10); });

    updateScaleUI(3);

    if (canvas) {
      sceneManager.register({
        slideIndex: 2,
        canvas: canvas,
        onFrame: function (ctx, w, h, dt, t) {
          if (!state.dragging) {
            state.yaw += dt * 0.28 + state.vx;
            state.vx *= 0.92;
          }
          var n = state.n;
          var st = calcScaleStats(n);
          var fov = Math.min(w, h) * 1.1;
          var camZ = 5.4;

          var cmds = [];
          // 3D grid of n x n tiles on left
          var gridSpan = 2.05;
          var step = gridSpan / n;
          var tileSize = step * 0.82;
          for (var r = 0; r < n; r++) {
            for (var c = 0; c < n; c++) {
              var gx = -1.25 + (c - (n - 1) * 0.5) * step;
              var gz = (r - (n - 1) * 0.5) * step;
              var waveY = -0.3 + Math.sin(t * 2.2 + r * 0.5 + c * 0.5) * 0.04;
              var tileCol = (r + c) % 2 === 0 ? [59, 130, 246] : [16, 185, 129];
              cmds.push.apply(
                cmds,
                E.createBoxDrawCommands(
                  E.vec3(gx, waveY, gz),
                  E.vec3(tileSize, 0.14, tileSize),
                  state.yaw,
                  state.pitch,
                  tileCol,
                  0.92
                )
              );
            }
          }

          // 3D Comparison Bars on right: Verify (P) vs Brute-Force (log scaled height so both fit visibly)
          var pHeight = 0.25 + (st.verifyChecks / 180) * 0.65;
          var npHeight = 0.45 + Math.min(1, st.logBrute / 220) * 2.2;
          cmds.push.apply(
            cmds,
            E.createBoxDrawCommands(
              E.vec3(1.15, -0.7 + pHeight * 0.5, 0),
              E.vec3(0.42, pHeight, 0.42),
              state.yaw * 0.45,
              0.3,
              [16, 185, 129],
              0.96
            )
          );
          cmds.push.apply(
            cmds,
            E.createBoxDrawCommands(
              E.vec3(1.85, -0.7 + npHeight * 0.5, 0),
              E.vec3(0.42, npHeight, 0.42),
              state.yaw * 0.45,
              0.3,
              [239, 68, 68],
              0.96
            )
          );

          E.renderBoxDrawCommands(ctx, cmds, w, h, fov, camZ);

          // Overlay crisp metric labels
          var pTop = E.project(E.orbitPoint(E.vec3(1.15, -0.55 + pHeight, 0), state.yaw * 0.45, 0.3), w, h, fov, camZ);
          var npTop = E.project(E.orbitPoint(E.vec3(1.85, -0.55 + npHeight, 0), state.yaw * 0.45, 0.3), w, h, fov, camZ);

          ctx.textAlign = 'center';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#6ee7b7';
          ctx.fillText('Prüfen: ' + st.verifyChecks, pTop.x, pTop.y - 6);
          ctx.fillStyle = '#fca5a5';
          ctx.fillText('Suchen: ' + formatSciFromLog10(st.logBrute), npTop.x, npTop.y - 6);
          ctx.textAlign = 'left';
        },
      });
    }
  }

  // =========================================================================
  // SLIDE 4: VERGLEICHEN STATT RECHNEN (P SORT + NP TREE + 4x4 SUDOKU)
  // =========================================================================
  function initSlide4Scene() {
    var canvas = document.getElementById('canvas-slide-4');
    var btnSortStart = document.getElementById('btn-sort-start');
    var btnSortReset = document.getElementById('btn-sort-reset');
    var sortBadge = document.getElementById('sort-steps-badge');
    var npBadge = document.getElementById('np-mode-badge');
    var npBtns = document.querySelectorAll('[data-np-mode]');

    var state = {
      yaw: 0.22,
      pitch: 0.25,
      dragging: false,
      vx: 0,
      npMode: 'solve',
      arr: [7, 2, 9, 4, 1, 8, 5, 10, 3, 6],
      sortQueue: [],
      sortStep: 0,
      sortRunning: false,
      sortDone: false,
      activePair: [-1, -1],
      sortTimer: 0,
      treeWave: 0,
    };

    if (canvas) E.attachOrbit(canvas, state);

    function buildSortTrace(initial) {
      var a = initial.slice();
      var trace = [];
      // Clean deterministic QuickSort / Merge-like step trace (efficient O(n log n))
      function qsort(lo, hi) {
        if (lo >= hi) return;
        var pivot = a[hi];
        var i = lo;
        for (var j = lo; j < hi; j++) {
          trace.push({ arr: a.slice(), pair: [j, hi] });
          if (a[j] < pivot) {
            var tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
            trace.push({ arr: a.slice(), pair: [i, j] });
            i++;
          }
        }
        var tmp2 = a[i];
        a[i] = a[hi];
        a[hi] = tmp2;
        trace.push({ arr: a.slice(), pair: [i, hi] });
        qsort(lo, i - 1);
        qsort(i + 1, hi);
      }
      qsort(0, a.length - 1);
      trace.push({ arr: a.slice(), pair: [-1, -1], done: true });
      return trace;
    }

    function resetSort() {
      var base = [7, 2, 9, 4, 1, 8, 5, 10, 3, 6];
      // Shuffle slightly each reset
      for (var i = base.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = base[i];
        base[i] = base[j];
        base[j] = tmp;
      }
      state.arr = base;
      state.sortQueue = buildSortTrace(base);
      state.sortStep = 0;
      state.sortRunning = false;
      state.sortDone = false;
      state.activePair = [-1, -1];
      if (sortBadge) sortBadge.textContent = 'P: Sortieren in O(n log n)';
    }

    resetSort();

    if (btnSortStart) {
      btnSortStart.addEventListener('click', function () {
        if (state.sortDone) resetSort();
        state.sortRunning = true;
      });
    }
    if (btnSortReset) btnSortReset.addEventListener('click', resetSort);

    npBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.npMode = btn.dataset.npMode;
        state.treeWave = 0;
        npBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        if (npBadge) {
          if (state.npMode === 'verify') {
            npBadge.className = 'badge badge-ok';
            npBadge.textContent = 'NP: Überprüfen O(n) — 1 Pfad!';
          } else {
            npBadge.className = 'badge badge-np';
            npBadge.textContent = 'NP: Suchen O(2ⁿ)';
          }
        }
      });
    });

    // Build 3D tree nodes (depth 0..3 -> 1 + 2 + 4 + 8 = 15 nodes)
    var treeNodes = [];
    var treeEdges = [];
    var winningPath = [0, 2, 5, 12];
    (function buildTree() {
      var id = 0;
      for (var lvl = 0; lvl < 4; lvl++) {
        var count = Math.pow(2, lvl);
        for (var idx = 0; idx < count; idx++) {
          var frac = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1;
          var angle = frac * 1.15;
          var spread = lvl * 0.42;
          var x = 1.25 + frac * (0.28 + lvl * 0.28);
          var y = 1.05 - lvl * 0.68;
          var z = Math.sin(angle * 2.2) * spread * 0.55;
          treeNodes.push({ id: id, lvl: lvl, pos: E.vec3(x, y, z) });
          if (lvl > 0) {
            var parentId = Math.floor((id - 1) / 2);
            treeEdges.push([parentId, id]);
          }
          id++;
        }
      }
    })();

    if (canvas) {
      sceneManager.register({
        slideIndex: 3,
        canvas: canvas,
        onFrame: function (ctx, w, h, dt, t) {
          if (!state.dragging) {
            state.yaw = Math.sin(t * 0.45) * 0.28;
            state.vx *= 0.9;
          }

          if (state.sortRunning && state.sortStep < state.sortQueue.length) {
            state.sortTimer += dt;
            if (state.sortTimer >= 0.085) {
              state.sortTimer = 0;
              var frame = state.sortQueue[state.sortStep++];
              state.arr = frame.arr;
              state.activePair = frame.pair;
              if (frame.done) {
                state.sortRunning = false;
                state.sortDone = true;
              }
              if (sortBadge) {
                sortBadge.textContent = 'P: Schritt ' + state.sortStep + ' / ' + state.sortQueue.length;
              }
            }
          }

          state.treeWave = (state.treeWave + dt * (state.npMode === 'verify' ? 1.8 : 2.6)) % 16;

          var fov = Math.min(w, h) * 1.12;
          var camZ = 5.4;

          // Left half: P Sorting 3D bars
          var cmds = [];
          for (var i = 0; i < state.arr.length; i++) {
            var val = state.arr[i];
            var barH = 0.2 + val * 0.19;
            var bx = -2.2 + i * 0.24;
            var by = -0.95 + barH * 0.5;
            var isHighlight = i === state.activePair[0] || i === state.activePair[1];
            var barColor = state.sortDone
              ? [16, 185, 129]
              : isHighlight
              ? [245, 158, 11]
              : [59, 130, 246];
            cmds.push.apply(
              cmds,
              E.createBoxDrawCommands(E.vec3(bx, by, 0), E.vec3(0.18, barH, 0.24), state.yaw * 0.55, state.pitch, barColor, 0.95)
            );
          }
          E.renderBoxDrawCommands(ctx, cmds, w, h, fov, camZ);

          // Divider line
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(w * 0.5, 14);
          ctx.lineTo(w * 0.5, h - 14);
          ctx.stroke();

          // Right half: NP 3D Decision Tree
          var projectedNodes = treeNodes.map(function (node) {
            var shifted = E.sub(node.pos, E.vec3(1.25, 0, 0));
            var spun = E.orbitPoint(shifted, state.yaw + Math.sin(t * 0.5) * 0.15, state.pitch * 0.7);
            var finalP = E.add(spun, E.vec3(1.25, 0, 0));
            return { node: node, p: E.project(finalP, w, h, fov, camZ) };
          });

          for (var e = 0; e < treeEdges.length; e++) {
            var u = treeEdges[e][0];
            var v = treeEdges[e][1];
            var pu = projectedNodes[u].p;
            var pv = projectedNodes[v].p;
            var onWinEdge = winningPath.indexOf(u) !== -1 && winningPath.indexOf(v) !== -1;

            if (state.npMode === 'verify') {
              ctx.strokeStyle = onWinEdge ? 'rgba(52, 211, 153, 0.95)' : 'rgba(148, 163, 184, 0.18)';
              ctx.lineWidth = onWinEdge ? 3.2 : 1;
            } else {
              var lit = v <= Math.floor(state.treeWave);
              ctx.strokeStyle = lit ? 'rgba(248, 113, 113, 0.9)' : 'rgba(239, 68, 68, 0.26)';
              ctx.lineWidth = lit ? 2.2 : 1.1;
            }
            ctx.beginPath();
            ctx.moveTo(pu.x, pu.y);
            ctx.lineTo(pv.x, pv.y);
            ctx.stroke();
          }

          for (var nIdx = 0; nIdx < projectedNodes.length; nIdx++) {
            var item = projectedNodes[nIdx];
            var onWin = winningPath.indexOf(nIdx) !== -1;
            if (state.npMode === 'verify') {
              if (onWin) {
                E.drawGlowNode(ctx, item.p.x, item.p.y, 5.5, [16, 185, 129], 1);
              } else {
                ctx.fillStyle = 'rgba(148,163,184,0.35)';
                ctx.beginPath();
                ctx.arc(item.p.x, item.p.y, 3, 0, Math.PI * 2);
                ctx.fill();
              }
            } else {
              var active = nIdx <= Math.floor(state.treeWave);
              E.drawGlowNode(ctx, item.p.x, item.p.y, active ? 5 : 3, [239, 68, 68], active ? 0.95 : 0.35);
            }
          }

          // Labels
          ctx.font = '700 12px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#93c5fd';
          ctx.fillText('P: Zielgerichtet Sortieren', 18, 24);
          ctx.fillStyle = state.npMode === 'verify' ? '#6ee7b7' : '#fca5a5';
          ctx.fillText(
            state.npMode === 'verify' ? 'NP: 1 Lösungspfad prüfen' : 'NP: Alle Zweige durchsuchen',
            w * 0.5 + 18,
            24
          );
        },
      });
    }

    // 4x4 Mini-Sudoku Verifier
    var sudokuGrid = document.getElementById('sudoku-grid');
    var btnVerify = document.getElementById('btn-sudoku-verify');
    var btnCorrupt = document.getElementById('btn-sudoku-corrupt');
    var sudokuStatus = document.getElementById('sudoku-status');

    var VALID_SUDOKU = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
    var sudokuCells = VALID_SUDOKU.slice();
    var hasError = false;
    var scanTimer = null;

    function renderSudoku() {
      if (!sudokuGrid) return;
      sudokuGrid.innerHTML = '';
      for (var i = 0; i < 16; i++) {
        var cell = document.createElement('div');
        cell.className = 'sudoku-cell';
        cell.textContent = String(sudokuCells[i]);
        sudokuGrid.appendChild(cell);
      }
    }

    renderSudoku();

    if (btnCorrupt) {
      btnCorrupt.addEventListener('click', function () {
        clearInterval(scanTimer);
        hasError = !hasError;
        sudokuCells = VALID_SUDOKU.slice();
        if (hasError) {
          sudokuCells[0] = 2; // duplicate 2 in row 0, col 0, box 0
          btnCorrupt.textContent = 'Fehler wieder beheben';
          if (sudokuStatus) {
            sudokuStatus.className = 'badge badge-gold';
            sudokuStatus.textContent = 'Ungeprüft (mit Fehler)';
          }
        } else {
          btnCorrupt.textContent = 'Fehler einbauen';
          if (sudokuStatus) {
            sudokuStatus.className = 'badge badge-ok';
            sudokuStatus.textContent = 'Bereit zum Prüfen';
          }
        }
        renderSudoku();
      });
    }

    if (btnVerify) {
      btnVerify.addEventListener('click', function () {
        clearInterval(scanTimer);
        var cellEls = sudokuGrid.querySelectorAll('.sudoku-cell');
        var groups = [
          [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], // rows
          [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], // cols
          [0, 1, 4, 5], [2, 3, 6, 7], [8, 9, 12, 13], [10, 11, 14, 15], // boxes
        ];
        var gi = 0;
        scanTimer = setInterval(function () {
          cellEls.forEach(function (c) { c.classList.remove('is-scan', 'is-valid', 'is-error'); });
          if (gi >= groups.length) {
            clearInterval(scanTimer);
            cellEls.forEach(function (c) { c.classList.add('is-valid'); });
            if (sudokuStatus) {
              sudokuStatus.className = 'badge badge-ok';
              sudokuStatus.textContent = '100 % Gültig (in 12 Prüfschritten)';
            }
            return;
          }
          var idxs = groups[gi];
          var vals = idxs.map(function (k) { return sudokuCells[k]; });
          var unique = new Set(vals);
          if (unique.size !== 4) {
            clearInterval(scanTimer);
            idxs.forEach(function (k) { cellEls[k].classList.add('is-error'); });
            if (sudokuStatus) {
              sudokuStatus.className = 'badge badge-np';
              sudokuStatus.textContent = 'Sofort entlarvt: Duplikat in Zeile 1!';
            }
            return;
          }
          idxs.forEach(function (k) { cellEls[k].classList.add('is-scan'); });
          gi++;
        }, 75);
      });
    }
  }

  // =========================================================================
  // SLIDE 5: 3D COMPLEXITY SPHERES (P, NP, NP-COMPLETE)
  // =========================================================================
  function initSlide5Scene() {
    var canvas = document.getElementById('canvas-slide-5');
    if (!canvas) return;
    var state = { yaw: 0.35, pitch: 0.22, dragging: false, vx: 0, targetCollapse: 0, collapse: 0 };
    E.attachOrbit(canvas, state);

    var worldBtns = document.querySelectorAll('[data-map-world]');
    var descEl = document.getElementById('s5-world-desc');

    worldBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var peq = btn.dataset.mapWorld === 'peq';
        state.targetCollapse = peq ? 1 : 0;
        worldBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        if (descEl) {
          descEl.innerHTML = peq
            ? '<strong>Welt B (P = NP):</strong> Ein schneller Algorithmus für <em>Viererlei Schweine</em> schrumpft alle Schalen in P hinein — jedes NP-Problem wird plötzlich schnell lösbar!'
            : 'Die härtesten Probleme in NP (<strong>Viererlei Schweine</strong>, <strong>Sudoku</strong>, <strong>Flugrouten / TSP</strong>). Findet jemand für <em>ein einziges</em> von ihnen einen schnellen P-Algorithmus, fallen alle gleichzeitig — und <strong>P = NP</strong> ist bewiesen!';
        }
      });
    });

    function drawWireSphere(ctx, w, h, fov, camZ, radius, yaw, pitch, strokeCss) {
      ctx.strokeStyle = strokeCss;
      ctx.lineWidth = 1.1;
      for (var lat = -2; lat <= 2; lat++) {
        var phi = (lat / 3) * (Math.PI * 0.5);
        var rLat = Math.cos(phi) * radius;
        var yLat = Math.sin(phi) * radius;
        ctx.beginPath();
        for (var s = 0; s <= 32; s++) {
          var th = (s / 32) * Math.PI * 2;
          var p3 = E.orbitPoint(E.vec3(Math.cos(th) * rLat, yLat, Math.sin(th) * rLat), yaw, pitch);
          var p2 = E.project(p3, w, h, fov, camZ);
          if (s === 0) ctx.moveTo(p2.x, p2.y);
          else ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
      }
      for (var lon = 0; lon < 4; lon++) {
        var baseTh = (lon / 4) * Math.PI;
        ctx.beginPath();
        for (var s2 = 0; s2 <= 32; s2++) {
          var ph = (s2 / 32) * Math.PI * 2;
          var p3b = E.orbitPoint(
            E.vec3(Math.cos(baseTh) * Math.cos(ph) * radius, Math.sin(ph) * radius, Math.sin(baseTh) * Math.cos(ph) * radius),
            yaw,
            pitch
          );
          var p2b = E.project(p3b, w, h, fov, camZ);
          if (s2 === 0) ctx.moveTo(p2b.x, p2b.y);
          else ctx.lineTo(p2b.x, p2b.y);
        }
        ctx.stroke();
      }
    }

    var pins = [
      { label: 'Sortieren (P)', baseRadius: 0.55, a: 0.4, b: 0.3, rgb: [59, 130, 246], inP: true },
      { label: 'Kürzester Weg (P)', baseRadius: 0.55, a: 3.4, b: -0.3, rgb: [59, 130, 246], inP: true },
      { label: 'Passwort-Hash (NP)', baseRadius: 1.15, a: 1.8, b: 0.45, rgb: [239, 68, 68], inP: false },
      { label: 'Viererlei Schweine (NP-v.)', baseRadius: 1.56, a: 0.2, b: 0.72, rgb: [245, 158, 11], inP: false },
      { label: 'Sudoku (NP-v.)', baseRadius: 1.56, a: 2.3, b: -0.58, rgb: [245, 158, 11], inP: false },
      { label: 'Flugrouten / TSP (NP-v.)', baseRadius: 1.56, a: 4.3, b: 0.3, rgb: [245, 158, 11], inP: false },
    ];

    sceneManager.register({
      slideIndex: 4,
      canvas: canvas,
      onFrame: function (ctx, w, h, dt, t) {
        if (!state.dragging) {
          state.yaw += dt * 0.25 + state.vx;
          state.vx *= 0.92;
        }
        state.collapse = lerp(state.collapse, state.targetCollapse, Math.min(1, dt * 4.5));
        var c = state.collapse;
        var fov = Math.min(w, h) * 1.08;
        var camZ = 4.9;

        var rP = lerp(0.65, 1.18, c);
        var rNP = lerp(1.22, 1.21, c);
        var rNPC = lerp(1.62, 1.24, c);

        drawWireSphere(ctx, w, h, fov, camZ, rNPC, state.yaw * 0.8, state.pitch, 'rgba(245, 158, 11, 0.38)');
        drawWireSphere(ctx, w, h, fov, camZ, rNP, -state.yaw * 0.6, state.pitch, c > 0.6 ? 'rgba(59,130,246,0.4)' : 'rgba(239, 68, 68, 0.35)');
        drawWireSphere(ctx, w, h, fov, camZ, rP, state.yaw, state.pitch, 'rgba(59, 130, 246, 0.75)');

        pins.forEach(function (pin) {
          var rad = pin.inP ? rP * 0.85 : lerp(pin.baseRadius, 1.16, c);
          var th = pin.a + t * 0.12;
          var pos = E.vec3(
            Math.cos(th) * Math.cos(pin.b) * rad,
            Math.sin(pin.b) * rad,
            Math.sin(th) * Math.cos(pin.b) * rad
          );
          var world = E.orbitPoint(pos, state.yaw, state.pitch);
          var pr = E.project(world, w, h, fov, camZ);
          var rgb = pin.inP ? pin.rgb : mixRgb(pin.rgb, [59, 130, 246], c);
          E.drawGlowNode(ctx, pr.x, pr.y, 4.5, rgb, 0.95);
          ctx.font = '600 11px "Inter", sans-serif';
          ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
          ctx.fillText(pin.label, pr.x + 8, pr.y + 4);
        });
      },
    });
  }

  // =========================================================================
  // SLIDE 6: PASSWORT-BEISPIEL (EXPONENTIAL GROWTH & 3D VAULT)
  // =========================================================================
  function initSlide6Scene() {
    var pwInput = document.getElementById('pw-input');
    var btnMinus = document.getElementById('btn-pw-minus');
    var btnPlus = document.getElementById('btn-pw-plus');
    var lenBadge = document.getElementById('pw-length-badge');
    var charsetSelect = document.getElementById('pw-charset-select');

    var vaultBox = document.getElementById('vault-box');
    var vaultCyls = document.getElementById('vault-cylinders');
    var multPop = document.getElementById('vault-mult-pop');
    var vaultStatus = document.getElementById('vault-status');

    var combosEl = document.getElementById('pw-combos-val');
    var crackEl = document.getElementById('pw-cracktime-val');
    var verifyEl = document.getElementById('pw-verify-val');

    var btnVerify = document.getElementById('btn-pw-verify');
    var btnBrute = document.getElementById('btn-pw-bruteforce');
    var btnPnp = document.getElementById('btn-pw-pnp');
    var scaleBtns = document.querySelectorAll('[data-pw-scale]');
    var canvas = document.getElementById('canvas-slide-6');

    var EXTRA_CHARS = ['!', '7', 'Q', '#', '9', 'x', '@', '4', 'K', '%', '2', 'Z', '&', '8', 'm', '$'];

    var state = {
      yaw: 0.44,
      pitch: 0.3,
      dragging: false,
      vx: 0,
      scaleMode: 'linear',
      pw: pwInput ? pwInput.value || 'Kaffee' : 'Kaffee',
      charset: charsetSelect ? Number(charsetSelect.value) : 52,
      bruteforceRunning: false,
      pnpCracked: false,
      bruteTimer: null,
    };

    if (canvas) E.attachOrbit(canvas, state);

    function formatDurationFromLog10Sec(logSec) {
      if (logSec < -3) return '< 1 Millisekunde';
      if (logSec < 0) return Math.round(Math.pow(10, logSec + 3)) + ' ms';
      var sec = Math.pow(10, Math.min(18, logSec));
      if (logSec < Math.log10(60)) return sec.toFixed(1).replace('.', ',') + ' Sek.';
      if (logSec < Math.log10(3600)) return (sec / 60).toFixed(1).replace('.', ',') + ' Min.';
      if (logSec < Math.log10(86400)) return (sec / 3600).toFixed(1).replace('.', ',') + ' Std.';
      if (logSec < Math.log10(31557600)) return Math.round(sec / 86400).toLocaleString('de-DE') + ' Tage';
      var logYears = logSec - Math.log10(31557600);
      if (logYears < 6) return Math.round(Math.pow(10, logYears)).toLocaleString('de-DE') + ' Jahre';
      if (logYears < 9) return (Math.pow(10, logYears - 6)).toFixed(1).replace('.', ',') + ' Mio. Jahre';
      if (logYears < 13) return (Math.pow(10, logYears - 9)).toFixed(1).replace('.', ',') + ' Mrd. Jahre';
      var univMult = logYears - Math.log10(13.8e9);
      return formatSciFromLog10(univMult) + ' × Alter d. Univ.';
    }

    function renderCylinders(pulseMult) {
      if (!vaultCyls) return;
      vaultCyls.innerHTML = '';
      var chars = state.pw.split('');
      chars.forEach(function (ch) {
        var drum = document.createElement('div');
        drum.className = 'cylinder-drum';
        if (state.bruteforceRunning) drum.classList.add('is-spinning');
        if (state.pnpCracked) drum.classList.add('is-cracked');
        drum.textContent = ch;
        vaultCyls.appendChild(drum);
      });
      if (multPop) {
        multPop.textContent = '× ' + state.charset + ' pro +1 Zeichen';
        if (pulseMult) {
          multPop.classList.add('is-bump');
          setTimeout(function () {
            multPop.classList.remove('is-bump');
          }, 260);
        }
      }
    }

    function updatePasswordStats(pulseMult) {
      if (!state.pw || state.pw.length === 0) state.pw = 'a';
      var L = state.pw.length;
      var C = state.charset;
      var logCombos = L * Math.log10(C);
      var logSec = logCombos - 10; // 10^10 tries/sec

      if (pwInput && pwInput.value !== state.pw) pwInput.value = state.pw;
      if (lenBadge) lenBadge.textContent = 'Länge: ' + L + ' Zeichen';
      if (combosEl) combosEl.textContent = formatSciFromLog10(logCombos);
      if (crackEl) crackEl.textContent = state.pnpCracked ? 'Sofort (O(nᵏ))' : formatDurationFromLog10Sec(logSec);
      if (verifyEl) verifyEl.textContent = '1 Hash (~0,01 ms)';

      if (vaultBox) {
        vaultBox.classList.toggle('is-unlocked', state.pnpCracked);
      }

      if (vaultStatus) {
        if (state.pnpCracked) {
          vaultStatus.textContent = 'GEKNACKT! Bei P = NP schützt selbst dieses Passwort nicht mehr!';
          vaultStatus.style.color = '#6ee7b7';
        } else if (state.bruteforceRunning) {
          vaultStatus.textContent = 'Brute-Force testet 10 Mrd. Passwörter/Sekunde…';
          vaultStatus.style.color = '#fbbf24';
        } else {
          vaultStatus.textContent = 'Gesichert · Jedes +1 Zeichen multipliziert den Aufwand ×' + C;
          vaultStatus.style.color = '#94a3b8';
        }
      }

      renderCylinders(pulseMult);
    }

    function stopBruteAndResetState() {
      clearTimeout(state.bruteTimer);
      state.bruteforceRunning = false;
      state.pnpCracked = false;
    }

    if (pwInput) {
      pwInput.addEventListener('input', function () {
        stopBruteAndResetState();
        state.pw = pwInput.value || 'a';
        updatePasswordStats(false);
      });
    }

    if (btnPlus) {
      btnPlus.addEventListener('click', function () {
        stopBruteAndResetState();
        if (state.pw.length < 16) {
          state.pw += EXTRA_CHARS[state.pw.length % EXTRA_CHARS.length];
        }
        updatePasswordStats(true);
      });
    }

    if (btnMinus) {
      btnMinus.addEventListener('click', function () {
        stopBruteAndResetState();
        if (state.pw.length > 1) {
          state.pw = state.pw.slice(0, -1);
        }
        updatePasswordStats(false);
      });
    }

    if (charsetSelect) {
      charsetSelect.addEventListener('change', function () {
        stopBruteAndResetState();
        state.charset = Number(charsetSelect.value);
        updatePasswordStats(true);
      });
    }

    if (btnVerify) {
      btnVerify.addEventListener('click', function () {
        stopBruteAndResetState();
        updatePasswordStats(false);
        if (vaultStatus) {
          vaultStatus.textContent = 'Überprüft in 1 Hash-Schritt (P): Stimmt sofort!';
          vaultStatus.style.color = '#6ee7b7';
        }
      });
    }

    if (btnBrute) {
      btnBrute.addEventListener('click', function () {
        state.pnpCracked = false;
        state.bruteforceRunning = !state.bruteforceRunning;
        updatePasswordStats(false);
      });
    }

    if (btnPnp) {
      btnPnp.addEventListener('click', function () {
        clearTimeout(state.bruteTimer);
        state.bruteforceRunning = false;
        state.pnpCracked = !state.pnpCracked;
        updatePasswordStats(false);
      });
    }

    scaleBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.scaleMode = btn.dataset.pwScale;
        scaleBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });

    updatePasswordStats(false);

    if (canvas) {
      sceneManager.register({
        slideIndex: 5,
        canvas: canvas,
        onFrame: function (ctx, w, h, dt) {
          if (!state.dragging) {
            state.yaw += dt * 0.24 + state.vx;
            state.vx *= 0.92;
          }
          var L = Math.max(1, state.pw.length);
          var C = state.charset;
          var startLen = Math.max(1, L - 4);
          var lengths = [];
          for (var len = startLen; len <= L; len++) {
            lengths.push(len);
          }

          var fov = Math.min(w, h) * 1.1;
          var camZ = 5.2;
          var cmds = [];
          var labelAnchors = [];

          for (var i = 0; i < lengths.length; i++) {
            var curLen = lengths[i];
            var x = (i - (lengths.length - 1) * 0.5) * 0.72;
            var ratio;
            if (state.scaleMode === 'linear') {
              ratio = Math.pow(C, curLen - L);
            } else {
              ratio = curLen / L;
            }
            var barH = Math.max(0.06, ratio * 2.55);
            var y = -1.05 + barH * 0.5;
            var isTop = curLen === L;
            var rgb = state.pnpCracked
              ? [16, 185, 129]
              : isTop
              ? [239, 68, 68]
              : [59, 130, 246];
            cmds.push.apply(
              cmds,
              E.createBoxDrawCommands(E.vec3(x, y, 0), E.vec3(0.42, barH, 0.42), state.yaw, state.pitch, rgb, 0.95)
            );
            labelAnchors.push({ len: curLen, pos: E.vec3(x, -1.05 + barH + 0.14, 0) });
          }

          E.renderBoxDrawCommands(ctx, cmds, w, h, fov, camZ);

          ctx.textAlign = 'center';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          labelAnchors.forEach(function (la) {
            var world = E.orbitPoint(la.pos, state.yaw, state.pitch);
            var pr = E.project(world, w, h, fov, camZ);
            ctx.fillStyle = la.len === L ? '#fca5a5' : '#e2e8f0';
            ctx.fillText(la.len + ' Z.', pr.x, pr.y);
          });
          ctx.textAlign = 'left';
        },
      });
    }
  }

  // =========================================================================
  // SLIDE 7: 3D DIGITAL WORLD GLOBE & FLIP CARDS
  // =========================================================================
  function initSlide7Scene() {
    var canvas = document.getElementById('canvas-slide-7');
    var stageCard = document.getElementById('s7-stage-card');
    var badge = document.getElementById('s7-world-badge');
    var worldBtns = document.querySelectorAll('[data-s7-world]');

    var state = { yaw: 0.2, pitch: 0.2, dragging: false, vx: 0, targetPeq: 0, peq: 0 };
    if (canvas) E.attachOrbit(canvas, state);

    worldBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var peq = btn.dataset.s7World === 'peq';
        state.targetPeq = peq ? 1 : 0;
        worldBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        if (stageCard) stageCard.classList.toggle('is-alert', peq);
        if (badge) {
          badge.className = 'badge ' + (peq ? 'badge-np' : 'badge-ok');
          badge.textContent = peq
            ? 'Schilde zerbrochen · Medizin & Routen optimal!'
            : 'Schutzschilde aktiv';
        }
      });
    });

    // Interactive 3D flip cards
    var flipCards = document.querySelectorAll('.flip-card');
    flipCards.forEach(function (card) {
      card.addEventListener('click', function () {
        card.classList.toggle('is-flipped');
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.classList.toggle('is-flipped');
        }
      });
    });

    var shieldIco = E.makeIcosahedron(1.48);

    if (canvas) {
      sceneManager.register({
        slideIndex: 6,
        canvas: canvas,
        onFrame: function (ctx, w, h, dt, t) {
          if (!state.dragging) {
            state.yaw += dt * 0.28 + state.vx;
            state.vx *= 0.92;
          }
          state.peq = lerp(state.peq, state.targetPeq, Math.min(1, dt * 4));
          var p = state.peq;
          var fov = Math.min(w, h) * 1.1;
          var camZ = 4.9;

          // Inner Earth Wireframe
          var globeR = 1.05;
          ctx.strokeStyle = p > 0.5 ? 'rgba(251, 191, 36, 0.32)' : 'rgba(96, 165, 250, 0.36)';
          ctx.lineWidth = 1;
          for (var lat = -2; lat <= 2; lat++) {
            var phi = (lat / 3) * (Math.PI * 0.5);
            var rL = Math.cos(phi) * globeR;
            var yL = Math.sin(phi) * globeR;
            ctx.beginPath();
            for (var s = 0; s <= 36; s++) {
              var th = (s / 36) * Math.PI * 2;
              var pr = E.project(E.orbitPoint(E.vec3(Math.cos(th) * rL, yL, Math.sin(th) * rL), state.yaw, state.pitch), w, h, fov, camZ);
              if (s === 0) ctx.moveTo(pr.x, pr.y);
              else ctx.lineTo(pr.x, pr.y);
            }
            ctx.stroke();
          }

          // Flight route / network arcs
          for (var a = 0; a < 4; a++) {
            var ang0 = a * 1.55;
            ctx.strokeStyle = p > 0.5 ? 'rgba(52, 211, 153, 0.9)' : 'rgba(245, 158, 11, 0.45)';
            ctx.lineWidth = p > 0.5 ? 2.2 : 1.2;
            ctx.beginPath();
            for (var k = 0; k <= 20; k++) {
              var u = k / 20;
              var arcR = globeR + Math.sin(u * Math.PI) * lerp(0.28, 0.14, p);
              var thA = ang0 + u * 2.1;
              var phA = -0.4 + u * 0.85;
              var pt = E.vec3(
                Math.cos(thA) * Math.cos(phA) * arcR,
                Math.sin(phA) * arcR,
                Math.sin(thA) * Math.cos(phA) * arcR
              );
              var pp = E.project(E.orbitPoint(pt, state.yaw, state.pitch), w, h, fov, camZ);
              if (k === 0) ctx.moveTo(pp.x, pp.y);
              else ctx.lineTo(pp.x, pp.y);
            }
            ctx.stroke();
          }

          // Encryption Shield Icosahedron (breaks/expands outward in red when P = NP)
          var shieldColor = mixRgb([16, 185, 129], [239, 68, 68], p);
          for (var e = 0; e < shieldIco.edges.length; e++) {
            var edge = shieldIco.edges[e];
            var expand = 1 + p * (0.45 + 0.25 * Math.sin(e * 1.7));
            var v0 = E.scale(shieldIco.verts[edge[0]], expand);
            var v1 = E.scale(shieldIco.verts[edge[1]], expand);
            if (p > 0.15) {
              var jitter = E.vec3(Math.sin(e + t * 2) * 0.12 * p, Math.cos(e * 2 + t) * 0.12 * p, 0);
              v0 = E.add(v0, jitter);
              v1 = E.add(v1, jitter);
            }
            var p0 = E.project(E.orbitPoint(E.rotY(v0, -t * 0.15), state.yaw, state.pitch), w, h, fov, camZ);
            var p1 = E.project(E.orbitPoint(E.rotY(v1, -t * 0.15), state.yaw, state.pitch), w, h, fov, camZ);
            ctx.strokeStyle = 'rgba(' + shieldColor[0] + ',' + shieldColor[1] + ',' + shieldColor[2] + ',' + lerp(0.58, 0.42, p) + ')';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }

          // Orbiting Protein Helix beside Globe (brighter & structured when P = NP)
          for (var hIdx = 0; hIdx < 14; hIdx++) {
            var uH = hIdx / 13;
            var hx = 1.62 + Math.cos(uH * Math.PI * 3 + t * 1.5) * lerp(0.28, 0.18, p);
            var hy = -0.8 + uH * 1.6;
            var hz = Math.sin(uH * Math.PI * 3 + t * 1.5) * lerp(0.28, 0.18, p);
            var hp = E.project(E.orbitPoint(E.vec3(hx, hy, hz), state.yaw * 0.4, state.pitch), w, h, fov, camZ);
            E.drawGlowNode(ctx, hp.x, hp.y, p > 0.5 ? 4.5 : 2.8, [52, 211, 153], p > 0.5 ? 0.95 : 0.45);
          }
        },
      });
    }
  }

  // =========================================================================
  // SLIDE 8: 3D VOTING BAR MONUMENT
  // =========================================================================
  function initSlide8Scene() {
    var canvas = document.getElementById('canvas-slide-8');
    var btnPeq = document.getElementById('btn-vote-peq');
    var btnPneq = document.getElementById('btn-vote-pneq');
    var btnReset = document.getElementById('btn-vote-reset');
    var cntPeqEl = document.getElementById('vote-peq-count');
    var cntPneqEl = document.getElementById('vote-pneq-count');
    var totalEl = document.getElementById('vote-total-label');

    var state = {
      yaw: 0.32,
      pitch: 0.28,
      dragging: false,
      vx: 0,
      peq: 0,
      pneq: 0,
      animPeq: 0.25,
      animPneq: 0.25,
    };

    if (canvas) E.attachOrbit(canvas, state);

    function updateVotes() {
      var total = state.peq + state.pneq;
      if (cntPeqEl) cntPeqEl.textContent = String(state.peq);
      if (cntPneqEl) cntPneqEl.textContent = String(state.pneq);
      if (totalEl) totalEl.textContent = total + (total === 1 ? ' Stimme abgegeben' : ' Stimmen abgegeben');
    }

    if (btnPeq) btnPeq.addEventListener('click', function () { state.peq += 1; updateVotes(); });
    if (btnPneq) btnPneq.addEventListener('click', function () { state.pneq += 1; updateVotes(); });
    if (btnReset) btnReset.addEventListener('click', function () { state.peq = 0; state.pneq = 0; updateVotes(); });

    updateVotes();

    if (canvas) {
      sceneManager.register({
        slideIndex: 7,
        canvas: canvas,
        onFrame: function (ctx, w, h, dt) {
          if (!state.dragging) {
            state.yaw += dt * 0.22 + state.vx;
            state.vx *= 0.92;
          }
          var total = state.peq + state.pneq;
          var targetPeqH = total === 0 ? 0.45 : 0.35 + (state.peq / total) * 2.2;
          var targetPneqH = total === 0 ? 0.45 : 0.35 + (state.pneq / total) * 2.2;
          state.animPeq = lerp(state.animPeq, targetPeqH, Math.min(1, dt * 6));
          state.animPneq = lerp(state.animPneq, targetPneqH, Math.min(1, dt * 6));

          var fov = Math.min(w, h) * 1.1;
          var camZ = 4.9;
          var cmds = [];

          // Stage pedestal base
          cmds.push.apply(
            cmds,
            E.createBoxDrawCommands(E.vec3(0, -1.05, 0), E.vec3(2.8, 0.16, 1.4), state.yaw, state.pitch, [51, 65, 85], 0.92)
          );
          // P = NP bar (Emerald)
          cmds.push.apply(
            cmds,
            E.createBoxDrawCommands(
              E.vec3(-0.7, -0.97 + state.animPeq * 0.5, 0),
              E.vec3(0.68, state.animPeq, 0.68),
              state.yaw,
              state.pitch,
              [16, 185, 129],
              0.96
            )
          );
          // P != NP bar (Cobalt)
          cmds.push.apply(
            cmds,
            E.createBoxDrawCommands(
              E.vec3(0.7, -0.97 + state.animPneq * 0.5, 0),
              E.vec3(0.68, state.animPneq, 0.68),
              state.yaw,
              state.pitch,
              [59, 130, 246],
              0.96
            )
          );

          E.renderBoxDrawCommands(ctx, cmds, w, h, fov, camZ);

          var pctPeq = total === 0 ? 50 : Math.round((state.peq / total) * 100);
          var pctPneq = total === 0 ? 50 : 100 - pctPeq;

          var topL = E.project(E.orbitPoint(E.vec3(-0.7, -0.82 + state.animPeq, 0), state.yaw, state.pitch), w, h, fov, camZ);
          var topR = E.project(E.orbitPoint(E.vec3(0.7, -0.82 + state.animPneq, 0), state.yaw, state.pitch), w, h, fov, camZ);

          ctx.textAlign = 'center';
          ctx.font = '700 13px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#6ee7b7';
          ctx.fillText('P = NP (' + state.peq + ' · ' + pctPeq + '%)', topL.x, topL.y - 8);
          ctx.fillStyle = '#93c5fd';
          ctx.fillText('P ≠ NP (' + state.pneq + ' · ' + pctPneq + '%)', topR.x, topR.y - 8);
          ctx.textAlign = 'left';
        },
      });
    }
  }

  // =========================================================================
  // CODE DRAWER TOGGLE & BOOTSTRAP
  // =========================================================================
  function initMiscUI() {
    var codeBtn = document.getElementById('btn-toggle-code');
    var codeDrawer = document.getElementById('solver-code-drawer');
    if (codeBtn && codeDrawer) {
      codeBtn.addEventListener('click', function () {
        codeDrawer.hidden = !codeDrawer.hidden;
        codeBtn.classList.toggle('is-active', !codeDrawer.hidden);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initMiscUI();
    if (window.PigPuzzle) {
      window.PigPuzzle.initInteractiveBoard();
      window.PigPuzzle.initMiniSolver();
    }
    initSlide1Scene();
    initSlide3Scene();
    initSlide4Scene();
    initSlide5Scene();
    initSlide6Scene();
    initSlide7Scene();
    initSlide8Scene();

    updateDeckUI();
    sceneManager.start();
  });
})();
