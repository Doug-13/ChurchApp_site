import { useEffect, useRef, useState } from "react";
import { formatNumber } from "../lib/format";

const H = 220;
const TOP = 22;
const BOTTOM = 26;

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((x) => x >= v && x >= 4) || 4;
}

// Uma série, uma cor: a tabela logo abaixo do gráfico traz os mesmos números.
export default function BarChart({ data, label }) {
  const box = useRef(null);
  const [w, setW] = useState(0);
  const [tip, setTip] = useState(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const left = 40;
  const step = (w - left) / data.length;
  const bar = Math.min(28, Math.max(4, step - 2));
  const y = (v) => TOP + (H - TOP - BOTTOM) * (1 - v / max);
  const base = y(0);
  const every = Math.ceil(44 / Math.max(step, 1));
  const top = data.reduce((a, d, i) => (d.value > data[a].value ? i : a), 0);

  return (
    <div className="chart" ref={box} onMouseLeave={() => setTip(null)}>
      {w > 0 && (
        <svg height={H} role="group" aria-label={label}>
          {[0, 0.5, 1].map((t) => <g key={t}><line x1={left} x2={w} y1={y(max * t)} y2={y(max * t)} stroke="var(--border)" /><text x={left - 8} y={y(max * t) + 4} textAnchor="end">{formatNumber(max * t)}</text></g>)}
          {data.map((d, i) => {
            const cx = left + step * (i + 0.5);
            const x = cx - bar / 2;
            const h = base - y(d.value);
            const r = Math.min(4, h, bar / 2);
            const show = () => setTip({ i, x: cx, y: y(d.value) });
            return (
              <g key={d.id} className="bar-g" tabIndex={0} role="img" aria-label={`${d.title}, ${d.detail}`} onMouseEnter={show} onFocus={show} onBlur={() => setTip(null)}>
                <rect className="hit" x={cx - step / 2} y={0} width={step} height={H} fill="transparent" />
                {h > 0 && <path d={`M${x},${base}v${-(h - r)}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}v${h - r}z`} fill="var(--chart)" />}
                {i === top && <text className="value" x={cx} y={y(d.value) - 6} textAnchor="middle">{formatNumber(d.value)}</text>}
                {i % every === 0 && <text x={cx} y={H - 6} textAnchor="middle">{d.label}</text>}
              </g>
            );
          })}
        </svg>
      )}
      {tip && data[tip.i] && <div className="chart-tip" style={{ left: Math.min(Math.max(tip.x, 90), w - 90), top: Math.max(tip.y, 60) }}><b>{data[tip.i].title}</b><br />{data[tip.i].detail}</div>}
    </div>
  );
}
