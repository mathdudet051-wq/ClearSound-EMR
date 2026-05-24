import React, { useRef, useCallback } from 'react';

const FREQUENCIES = [250, 500, 1000, 2000, 4000, 8000];
const DB_MIN = -10;
const DB_MAX = 120;
const DB_STEP = 5;
const DB_TICKS = [];
for (let d = DB_MIN; d <= DB_MAX; d += 10) DB_TICKS.push(d);

const BANDS = [
  { max: 25, label: 'Normal', color: 'rgba(34,197,94,0.07)' },
  { max: 40, label: 'Mild', color: 'rgba(132,204,22,0.10)' },
  { max: 55, label: 'Moderate', color: 'rgba(234,179,8,0.10)' },
  { max: 70, label: 'Mod-Sev', color: 'rgba(249,115,22,0.10)' },
  { max: 90, label: 'Severe', color: 'rgba(239,68,68,0.10)' },
  { max: 120, label: 'Profound', color: 'rgba(127,29,29,0.10)' },
];

const PAD = { top: 20, bottom: 44, left: 48, right: 20 };

function dbToY(db, h) {
  const range = DB_MAX - DB_MIN;
  return PAD.top + ((db - DB_MIN) / range) * (h - PAD.top - PAD.bottom);
}

function yToDb(y, h) {
  const range = DB_MAX - DB_MIN;
  const raw = DB_MIN + ((y - PAD.top) / (h - PAD.top - PAD.bottom)) * range;
  return Math.round(raw / DB_STEP) * DB_STEP;
}

function freqToX(freqIdx, w) {
  const slots = FREQUENCIES.length - 1;
  return PAD.left + (freqIdx / slots) * (w - PAD.left - PAD.right);
}

/**
 * Interactive audiogram entry chart.
 * Props:
 *   rightEar: { 250: '', 500: '', ... }
 *   leftEar:  { ... }
 *   activeEar: 'right_ear' | 'left_ear'
 *   onChange(ear, freq, db): void
 */
export default function AudiogramInteractiveChart({ rightEar, leftEar, activeEar, onChange }) {
  const svgRef = useRef(null);

  const getCoords = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const scaleX = svg.viewBox.baseVal.width / rect.width;
    const scaleY = svg.viewBox.baseVal.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  const handleClick = useCallback((e) => {
    e.preventDefault();
    const coords = getCoords(e);
    if (!coords) return;
    const W = 520, H = 340;
    const plotW = W - PAD.left - PAD.right;
    const slotW = plotW / (FREQUENCIES.length - 1);
    // find nearest frequency
    const relX = coords.x - PAD.left;
    const freqIdx = Math.max(0, Math.min(FREQUENCIES.length - 1, Math.round(relX / slotW)));
    const db = Math.max(DB_MIN, Math.min(DB_MAX, yToDb(coords.y, H)));
    if (coords.y < PAD.top || coords.y > H - PAD.bottom) return;
    const freq = FREQUENCIES[freqIdx];
    const ear = activeEar;
    onChange(ear, freq, String(db));
  }, [activeEar, onChange, getCoords]);

  const W = 520, H = 340;

  const renderDot = (ear, earKey, freqIdx, symbol, color) => {
    const freq = FREQUENCIES[freqIdx];
    const val = ear[freq];
    if (val === '' || val === undefined || val === null) return null;
    const cx = freqToX(freqIdx, W);
    const cy = dbToY(Number(val), H);
    return (
      <text
        key={`${earKey}-${freq}`}
        x={cx} y={cy}
        textAnchor="middle" dominantBaseline="middle"
        fontSize={13} fontWeight="bold" fill={color}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {symbol}
      </text>
    );
  };

  // Lines connecting dots
  const renderLine = (ear, color) => {
    const points = FREQUENCIES
      .map((f, i) => {
        const val = ear[f];
        if (val === '' || val === undefined || val === null) return null;
        return `${freqToX(i, W)},${dbToY(Number(val), H)}`;
      })
      .filter(Boolean);
    if (points.length < 2) return null;
    // Build connected segments
    const segments = [];
    let seg = [];
    FREQUENCIES.forEach((f, i) => {
      const val = ear[f];
      if (val !== '' && val !== undefined && val !== null) {
        seg.push(`${freqToX(i, W)},${dbToY(Number(val), H)}`);
      } else {
        if (seg.length >= 2) segments.push(seg);
        seg = [];
      }
    });
    if (seg.length >= 2) segments.push(seg);
    return segments.map((s, idx) => (
      <polyline key={idx} points={s.join(' ')} fill="none" stroke={color} strokeWidth={1.8} opacity={0.7} style={{ pointerEvents: 'none' }} />
    ));
  };

  const prevBandMax = (i) => i === 0 ? DB_MIN : BANDS[i - 1].max;

  return (
    <div className="w-full select-none">
      {/* Ear selector hint */}
      <p className="text-xs text-center text-muted-foreground mb-1">
        Click on the chart to place thresholds for the{' '}
        <span className={activeEar === 'right_ear' ? 'text-red-600 font-semibold' : 'text-blue-600 font-semibold'}>
          {activeEar === 'right_ear' ? '🔴 Right Ear (O)' : '🔵 Left Ear (X)'}
        </span>
      </p>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-xl border border-border bg-white cursor-crosshair"
        style={{ touchAction: 'none' }}
        onClick={handleClick}
        onTouchEnd={handleClick}
      >
        {/* Band shading */}
        {BANDS.map((band, i) => {
          const prev = prevBandMax(i);
          const y1 = dbToY(prev, H);
          const y2 = dbToY(band.max, H);
          const plotW = W - PAD.left - PAD.right;
          return (
            <rect key={band.label} x={PAD.left} y={y1} width={plotW} height={y2 - y1}
              fill={band.color} style={{ pointerEvents: 'none' }} />
          );
        })}

        {/* Horizontal grid lines + dB labels */}
        {DB_TICKS.map(db => {
          const y = dbToY(db, H);
          return (
            <g key={db} style={{ pointerEvents: 'none' }}>
              <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y}
                stroke="hsl(214,18%,90%)" strokeWidth={db === 0 ? 1.5 : 0.8} />
              <text x={PAD.left - 4} y={y} textAnchor="end" dominantBaseline="middle"
                fontSize={9} fill="hsl(215,12%,50%)">{db}</text>
            </g>
          );
        })}

        {/* Vertical lines + frequency labels */}
        {FREQUENCIES.map((f, i) => {
          const x = freqToX(i, W);
          return (
            <g key={f} style={{ pointerEvents: 'none' }}>
              <line x1={x} y1={PAD.top} x2={x} y2={H - PAD.bottom}
                stroke="hsl(214,18%,90%)" strokeWidth={0.8} />
              <text x={x} y={H - PAD.bottom + 14} textAnchor="middle"
                fontSize={9} fill="hsl(215,12%,50%)">
                {f >= 1000 ? `${f / 1000}k` : f}
              </text>
            </g>
          );
        })}

        {/* Axis labels */}
        <text x={PAD.left + (W - PAD.left - PAD.right) / 2} y={H - 4}
          textAnchor="middle" fontSize={9} fill="hsl(215,12%,50%)" style={{ pointerEvents: 'none' }}>
          Frequency (Hz)
        </text>
        <text x={12} y={PAD.top + (H - PAD.top - PAD.bottom) / 2}
          textAnchor="middle" fontSize={9} fill="hsl(215,12%,50%)"
          transform={`rotate(-90, 12, ${PAD.top + (H - PAD.top - PAD.bottom) / 2})`}
          style={{ pointerEvents: 'none' }}>
          dB HL
        </text>

        {/* Lines */}
        {renderLine(rightEar, '#ef4444')}
        {renderLine(leftEar, '#3b82f6')}

        {/* Dots */}
        {FREQUENCIES.map((_, i) => renderDot(rightEar, 'right', i, 'O', '#ef4444'))}
        {FREQUENCIES.map((_, i) => renderDot(leftEar, 'left', i, 'X', '#3b82f6'))}

        {/* Active ear highlight columns */}
        {FREQUENCIES.map((f, i) => {
          const x = freqToX(i, W);
          const slotW = (W - PAD.left - PAD.right) / (FREQUENCIES.length - 1);
          return (
            <rect key={f}
              x={x - slotW / 2} y={PAD.top}
              width={slotW} height={H - PAD.top - PAD.bottom}
              fill="transparent"
              style={{ cursor: 'crosshair' }}
            />
          );
        })}

        {/* Band labels on right side */}
        {BANDS.map((band, i) => {
          const prev = prevBandMax(i);
          const midY = dbToY((prev + band.max) / 2, H);
          return (
            <text key={band.label}
              x={W - PAD.right + 2} y={midY}
              textAnchor="start" dominantBaseline="middle"
              fontSize={7} fill="hsl(215,12%,60%)"
              style={{ pointerEvents: 'none' }}>
              {band.label}
            </text>
          );
        })}
      </svg>

      {/* Threshold readout table */}
      <div className="mt-2 grid grid-cols-6 gap-1">
        {FREQUENCIES.map(f => {
          const rVal = rightEar[f];
          const lVal = leftEar[f];
          return (
            <div key={f} className="text-center">
              <p className="text-[9px] text-muted-foreground font-medium">
                {f >= 1000 ? `${f / 1000}kHz` : `${f}Hz`}
              </p>
              <p className="text-[10px] font-semibold text-red-600">
                {rVal !== '' && rVal !== undefined ? `${rVal}` : '—'}
              </p>
              <p className="text-[10px] font-semibold text-blue-600">
                {lVal !== '' && lVal !== undefined ? `${lVal}` : '—'}
              </p>
            </div>
          );
        })}
        <div className="col-span-6 flex gap-4 justify-center mt-0.5">
          <span className="text-[9px] text-red-500">🔴 Right (O)</span>
          <span className="text-[9px] text-blue-500">🔵 Left (X)</span>
        </div>
      </div>
    </div>
  );
}