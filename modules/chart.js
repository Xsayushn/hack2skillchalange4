/**
 * ArenaFlow - Canvas Chart Module
 * Renders wait-time comparison bar charts using requestAnimationFrame
 * for efficient, non-blocking redraws. Avoids redundant full redraws
 * by coalescing multiple synchronous update calls into a single RAF tick.
 */

let _rafId = null;
let _pendingData = null;

/**
 * Schedules a chart redraw on the next animation frame.
 * Multiple calls within the same synchronous tick are coalesced into one draw.
 * @param {Object} quadrants - Arena quadrant data (live).
 */
export function scheduleChartDraw(quadrants) {
  _pendingData = quadrants;
  if (_rafId !== null) return; // already queued
  _rafId = requestAnimationFrame(() => {
    _rafId = null;
    if (_pendingData) {
      _render(_pendingData);
      _pendingData = null;
    }
  });
}

function _render(quadrants) {
  const canvas = document.getElementById('wait-times-chart');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');

  const width = canvas.clientWidth || 300;
  const height = canvas.clientHeight || 150;
  const dpr = window.devicePixelRatio || 1;

  // Only resize if dimensions changed (avoids unnecessary pixel buffer reallocation)
  const targetW = width * dpr;
  const targetH = height * dpr;
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
    ctx.scale(dpr, dpr);
  }

  const keys = Object.keys(quadrants);
  const MAX_VAL = 25;
  const pL = 40, pR = 10, pT = 15, pB = 35;
  const chartW = width - pL - pR;
  const chartH = height - pT - pB;

  ctx.clearRect(0, 0, width, height);

  // ── Y-axis grid lines & labels ──
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const yPos = pT + chartH - chartH * (i / 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.moveTo(pL, yPos);
    ctx.lineTo(pL + chartW, yPos);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = "9px 'Inter', sans-serif";
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(MAX_VAL * i / 5)}m`, pL - 8, yPos + 3);
  }

  // ── Bars ──
  const stepX = chartW / keys.length;
  const barW = 14;
  keys.forEach((key, i) => {
    const q = quadrants[key];
    const x = pL + i * stepX + 10;

    const concH = Math.min(q.concessionsQueue / MAX_VAL, 1) * chartH;
    ctx.fillStyle = 'hsl(188, 100%, 50%)';
    ctx.fillRect(x, pT + chartH - concH, barW, concH);

    const restH = Math.min(q.restroomsQueue / MAX_VAL, 1) * chartH;
    ctx.fillStyle = 'hsl(84, 100%, 54%)';
    ctx.fillRect(x + barW + 3, pT + chartH - restH, barW, restH);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = "9px 'Outfit', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(key.toUpperCase(), x + barW + 1, pT + chartH + 14);
  });

  // ── Axes ──
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(pL, pT);
  ctx.lineTo(pL, pT + chartH);
  ctx.lineTo(pL + chartW, pT + chartH);
  ctx.stroke();

  // ── Legend ──
  ctx.fillStyle = 'hsl(188, 100%, 50%)';
  ctx.fillRect(pL + 15, pT + chartH + 20, 6, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = "8px 'Inter', sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('Concessions', pL + 25, pT + chartH + 26);
  ctx.fillStyle = 'hsl(84, 100%, 54%)';
  ctx.fillRect(pL + 95, pT + chartH + 20, 6, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Restrooms', pL + 105, pT + chartH + 26);
}
