import Link from 'next/link';
import { useState } from 'react';
import { Layout, Arrow } from '../layout/layout';
import { sample, Plan, project } from '../lib/projection';
const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const yuan = (fen: number) => '¥' + fmt.format(fen / 100);
const wan = (fen: number) => fmt.format(fen / 1000000) + ' 万';
const presets = [
  { title: '基准方案', changes: {} },
  { title: '零收益', changes: { returnTenths: 0 } },
  { title: '持仓跌 20%', changes: { shock: 20 } },
  { title: '提前两年', changes: {} },
];
function Curve({ result, years }: { result: ReturnType<typeof project>; years: number }) {
  const [hover, set] = useState<number | null>(null);
  const active = hover === null ? years : Math.min(hover, years);
  const { plan, flat, goal } = result;
  const top = Math.max(...plan.points, ...flat.points, goal) * 1.1;
  const x = (n: number) => (n * 600) / years;
  const y = (n: number) => 240 - (225 * n) / top;
  const path = (points: number[]) =>
    points.map((v, n) => (n === 0 ? 'M' : 'L') + x(n) + ' ' + y(v)).join(' ');
  return (
    <div className="chart">
      <div className="legend">
        <span>第 {active} 年</span>
        <span>假设回报 {wan(plan.points[active])}</span>
        <span>零收益 {wan(flat.points[active])}</span>
      </div>
      <div className="plot">
        <svg viewBox="0 0 600 245" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="projection" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".25" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((n) => (
            <path key={n} d={'M0 ' + (240 - n * 56) + 'h600'} stroke="var(--line)" fill="none" />
          ))}
          <path d={path(plan.points) + ' L600 240 H0 Z'} fill="url(#projection)" />
          <path
            d={'M0 ' + y(goal) + 'h600'}
            stroke="var(--signal)"
            strokeDasharray="4 6"
            strokeWidth="1.6"
          />
          <path
            d={path(flat.points)}
            fill="none"
            stroke="var(--muted)"
            strokeDasharray="7 6"
            strokeWidth="2"
          />
          <path
            className="growth"
            d={path(plan.points)}
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinejoin="round"
            pathLength="1"
          />
          <path
            d={'M' + x(active) + ' ' + y(plan.points[active]) + 'V240'}
            stroke="currentColor"
            strokeOpacity=".4"
            strokeDasharray="4 5"
          />
        </svg>
        <span className="targetLine" style={{ top: (100 * y(goal)) / 245 + '%' }}>
          目标 {wan(goal)}
        </span>
        <span
          className="plotdot"
          style={{
            left: (100 * active) / years + '%',
            top: (100 * y(plan.points[active])) / 245 + '%',
          }}
        />
        <input
          aria-label="查看各年可投资资产"
          type="range"
          min="0"
          max={years}
          value={active}
          aria-valuetext={'第' + active + '年 ' + yuan(plan.points[active])}
          onChange={(e) => set(+e.target.value)}
          onBlur={() => set(null)}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse') {
              const r = e.currentTarget.getBoundingClientRect();
              set(
                Math.max(0, Math.min(years, Math.round(((e.clientX - r.left) / r.width) * years))),
              );
            }
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') set(null);
          }}
        />
      </div>
      <div className="axis">
        <span>现在</span>
        <span>{years} 年后</span>
      </div>
    </div>
  );
}
export default function CFO() {
  const [p, update] = useState<Plan>(sample);
  const [baseline, saveBaseline] = useState<Plan>(sample);
  const [preset, choose] = useState(0);
  const [revision, renew] = useState(0);
  function compare(i: number) {
    choose(i);
    update({
      ...baseline,
      ...presets[i].changes,
      years: i === 3 ? baseline.years - 2 : baseline.years,
    });
  }
  function reset() {
    renew((n) => n + 1);
    choose(0);
    saveBaseline(sample);
    update(sample);
  }
  const result = project(p);
  const set = (field: keyof Plan, value: number) => {
    const changed = { ...p, [field]: value };
    choose(0);
    saveBaseline(changed);
    update(changed);
  };
  function slider(
    field: keyof Plan,
    title: string,
    min: number,
    max: number,
    step: number,
    unit: string,
  ) {
    return (
      <label className="slider">
        <span>
          {title}
          <b>
            {field === 'returnTenths' ? p[field] / 10 : fmt.format(p[field])} {unit}
          </b>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={p[field]}
          onChange={(e) => set(field, +e.target.value)}
        />
      </label>
    );
  }
  function amount(field: keyof Plan, title: string, min = 0, max = 10000000) {
    return (
      <label>
        {title}
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          key={revision}
          defaultValue={p[field]}
          required
          onChange={(e) => {
            const v = e.target.valueAsNumber;
            if (Number.isInteger(v) && v >= min && v <= max) set(field, v);
          }}
          onBlur={(e) => {
            e.target.value = String(p[field]);
          }}
        />
      </label>
    );
  }
  const reached = result.delta >= 0 && !result.plan.due;
  const extra = Math.max(0, result.required - p.monthly * 100);
  return (
    <Layout
      title="Home CFO"
      desc="用月结余、应急资金和持仓压力测试，推演家庭的资产目标。纯浏览器试算。"
    >
      <div className="cfo">
        <Link href="/#projects" prefetch={false}>
          <a className="back">
            <Arrow dir="left" /> 作品
          </a>
        </Link>
        <div className="cfoTitle">
          <h1>Home CFO</h1>
          <span>交互演示</span>
        </div>
        <p className="lede">
          先留出应急金，再看看距离家庭资产目标还有多远。示例可修改，数据只留在当前页面。
        </p>
        <div className="cases">
          {presets.map((s, i) => (
            <button
              key={i}
              disabled={i === 3 && baseline.years <= 2}
              aria-pressed={i === preset}
              onClick={() => compare(i)}
            >
              {s.title}
            </button>
          ))}
          <button className="reset" onClick={reset}>
            重置示例
          </button>
        </div>
        <div className="cfoGrid">
          <div className="paper result">
            <span>{p.years} 年后可投资资产 · 不含预留资金</span>
            <h2>{yuan(result.plan.end)}</h2>
            <p className="difference" aria-live="polite">
              {reached
                ? '比目标多 ' + yuan(result.delta)
                : result.delta < 0
                  ? '距目标还差 ' + yuan(-result.delta)
                  : '资产达到目标，预留资金仍有缺口'}
            </p>
            <Curve result={result} years={p.years} />
            <div className="numbers">
              <div>
                应留现金<b>{yuan(result.reserve)}</b>
              </div>
              <div>
                期初下跌损失<b>{yuan(result.loss)}</b>
              </div>
              <div>
                目标所需月结余<b>{yuan(result.required)}</b>
              </div>
            </div>
          </div>
          <div className="paper inputs">
            <div className="adjust">
              <h2>调整方案</h2>
              <span>
                {p.years} 年后 <b>{wan(result.plan.end)}</b>
              </span>
            </div>
            {slider('monthly', '每月结余', 0, 50000, 100, '元')}
            {slider('years', '目标期限', 1, 30, 1, '年')}
            {slider('returnTenths', '假设年回报', -100, 150, 1, '%')}
            {slider('shock', '现有持仓立即下跌', 0, 60, 1, '%')}
            <div className="fields">
              {amount('goal', '目标金额（元）', 1)}
              {amount('cash', '手头现金（元）')}
              {amount('invested', '现有持仓（元）')}
              {amount('expenses', '必要月支出（元）', 0, 1000000)}
              {amount('months', '应急金（月）', 0, 36)}
              {amount('earmarked', '专项预留（元）')}
            </div>
            <small className="fieldnote">手动修改会更新基准方案，切换上方情景可做对比。</small>
          </div>
        </div>
        <section className="reading">
          <h2>这份计划的关键</h2>
          <p>
            {result.gap
              ? '现金还差 ' + yuan(result.gap) + ' 才能补足预留。后续结余先用于填补缺口。'
              : '扣除应急金和专项预留后，剩余现金 ' + yuan(result.liquid) + ' 计入起点。'}
            {extra
              ? '在这组假设下，每月还要多结余 ' + yuan(extra) + ' 才能同时补齐预留并达到目标。'
              : '按当前月结余和回报假设，期末能够达到目标并补足预留。'}
            {p.returnTenths !== 0 && '若回报为零，期末可投资资产为 ' + yuan(result.flat.end) + '。'}
          </p>
          <details>
            <summary>计算方法与演示范围</summary>
            <p>
              金额以人民币计。初始持仓只承受一次设定的跌幅。每月按年回报率除以 12
              计算收益，四舍五入到分，再于月末加入结余。二分查找满足目标的最低月结余。未考虑税费、通胀或市场路径差异。试算仅用于比较假设，不预测真实收益。
            </p>
            <p>
              网页版不连接账户，也不保存输入。本地完整版还支持家庭共享快照、收益归因、成员独立记忆和模型复盘。公开页面没有这些后台服务。
            </p>
          </details>
        </section>
      </div>
    </Layout>
  );
}
