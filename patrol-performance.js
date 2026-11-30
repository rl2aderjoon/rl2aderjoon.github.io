(() => {
  const section = document.getElementById('patrol-performance');
  const [chip, gate, gauge] = section.querySelectorAll('svg');
  const [loadValue, boardState, networkValue] = section.querySelectorAll('[data-reading]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const ink = 'var(--fg)', muted = 'var(--fg-2)', track = 'var(--line)', accent = '#ff7850';
  const clamp = value => Math.max(0, Math.min(1, value));
  const label = (x, y, value, color = muted, anchor = 'start') =>
    '<text x="' + x + '" y="' + y + '" fill="' + color + '" text-anchor="' + anchor + '">' + value + '</text>';
  const bar = (x, y, width, height, color) =>
    '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" fill="' + color + '"/>';
  const dot = (x, y, r, color) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '"/>';
  const wire = (d, color) => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2"/>';

  function drawChip(load) {
    let tiles = '';
    for (let i = 0; i < 6; i++) {
      const x = 12 + i % 3 * 83, y = 14 + Math.floor(i / 3) * 36;
      tiles += bar(x, y, 74, 29, track) + bar(x, y, 74 * clamp(load - i), 29, accent);
      tiles += label(x + 5, y + 20, 'C' + (i + 1), ink);
    }
    chip.innerHTML = tiles + label(12, 103, '한 칸 = 평균 작업 1개');
  }

  function drawGate(time, optimized) {
    const joinX = 105, exitX = 247;
    let diagram = wire('M8 31 H65 L105 54 H247 M8 78 H65 L105 54', muted);
    diagram += label(7, 17, optimized ? '열화상 조각' : '열화상 한 장', accent) +
      label(7, 101, '바퀴 회전값') + label(exitX, 27, 'Orin 수신', muted, 'end');

    // Evenly spaced symbols illustrate the scheduling order, not a measured packet ratio.
    const spacing = 58;
    const offset = (time * 355) % spacing;
    function laneY(x, inletY) {
      return inletY + (54 - inletY) * clamp((x - 65) / (joinX - 65));
    }
    for (let x = 8 + offset; x <= exitX; x += spacing) {
      diagram += dot(x, laneY(x, 78), 5, ink);
    }
    if (optimized) {
      const chunkOffset = (offset + spacing / 2) % spacing;
      for (let x = 8 + chunkOffset; x <= exitX; x += spacing) {
        diagram += bar(x - 3.5, laneY(x, 31) - 3.5, 7, 7, accent);
      }
    } else {
      // A whole thermal frame waits at the inlet; no thermal chunk enters the trunk.
      const frameX = Math.min(45, 8 + time * 175);
      diagram += bar(75, 26, 4, 24, accent);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          diagram += bar(frameX + col * 6, 23 + row * 6, 5, 5, accent);
        }
      }
    }
    gate.innerHTML = diagram + label(exitX, 83,
      optimized ? '바퀴 사이에 조각 전송' : '프레임 전송 대기', optimized ? ink : accent, 'end');
  }

  function drawGauge(rate) {
    const scale = 240 / 17, refX = 10 + 11.5 * scale;
    gauge.innerHTML = label(10, 17, '송신량 예시 · Mbps') + bar(10, 43, 240, 10, track) +
      bar(10, 43, rate * scale, 10, rate > 11.5 ? accent : ink) +
      bar(refX - 1, 31, 2, 35, accent) + label(refX, 81, '11.5 기준선', muted, 'middle') +
      label(10, 105, '0') + label(250, 105, '17 Mbps', muted, 'end');
  }

  const renders = [
    (time, mix) => {
      const load = 5.44 - 3.70 * mix;
      drawChip(load);
      loadValue.textContent = mix < .5 ? '최적화 전' : '최적화 후';
    },
    (time, mix) => {
      const optimized = mix >= .5;
      drawGate(time, optimized);
      boardState.textContent = optimized ? '최적화 후' : '최적화 전';
    },
    (time, mix) => {
      const rate = 12.3 - 4.1 * mix;
      const wave = time === 0 || time === 1 ? 0 :
        (1.75 - 1.05 * mix) * Math.sin(time * 24.3) + (.95 - .68 * mix) * Math.cos(time * 49.5);
      drawGauge(rate + wave);
      networkValue.textContent = rate.toFixed(1) + ' Mbps';
    }
  ];

  section.querySelectorAll('figure').forEach((figure, index) => {
    const render = renders[index];
    let frame = 0;
    let visible = false;
    function sync() {
      cancelAnimationFrame(frame);
      if (reducedMotion.matches) { render(1, 1); return; }
      if (!visible || document.hidden) return;
      const start = performance.now();
      function advance(now) {
        const time = ((now - start) % 6200) / 6200;
        const step = clamp((time - .4) / .21);
        render(time, step * step * (3 - 2 * step));
        frame = requestAnimationFrame(advance);
      }
      frame = requestAnimationFrame(advance);
    }
    render(0, 0);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(figure);
    reducedMotion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
  });
})();
