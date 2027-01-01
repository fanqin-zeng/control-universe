"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useECharts } from "./use-echarts";
import type { EChartsOption } from "echarts";

import {analyse, N_BRANCH, type NlType} from "@/lib/nonlinearity-model";

type Spec = {
  name: string;
  formula: string;
  memory: boolean;
  pLabel: string;
  pMin: number;
  pMax: number;
  pStep: number;
  pDef: number;
  aMin: number;
  aMax: number;
  aStep: number;
  aDef: number;
  uWin: [number, number];
  yWin: [number, number];
};

const SPEC: Record<NlType, Spec> = {
  saturation: {
    name: "饱和",
    formula: "y = clip(u, −M, M)",
    memory: false,
    pLabel: "M（限幅值）",
    pMin: 0.2,
    pMax: 1.5,
    pStep: 0.1,
    pDef: 1.0,
    aMin: 0.2,
    aMax: 4.0,
    aStep: 0.1,
    aDef: 2.0,
    uWin: [-4.2, 4.2],
    yWin: [-1.8, 1.8],
  },
  deadzone: {
    name: "死区",
    formula: "y = sign(u)·max(|u| − a, 0)",
    memory: false,
    pLabel: "a（死区半宽）",
    pMin: 0,
    pMax: 1.5,
    pStep: 0.1,
    pDef: 0.3,
    aMin: 0.2,
    aMax: 3.0,
    aStep: 0.1,
    aDef: 1.5,
    uWin: [-3.2, 3.2],
    yWin: [-3.2, 3.2],
  },
  relay: {
    name: "理想继电器",
    formula: "u ≥ 0 时取 M，u < 0 时取 −M",
    memory: false,
    pLabel: "M（输出幅值）",
    pMin: 0.2,
    pMax: 1.5,
    pStep: 0.1,
    pDef: 1.0,
    aMin: 0.2,
    aMax: 3.0,
    aStep: 0.1,
    aDef: 1.0,
    uWin: [-3.2, 3.2],
    yWin: [-1.8, 1.8],
  },
  cubic: {
    name: "三次硬化",
    formula: "y = u + β·u³",
    memory: false,
    pLabel: "β（三次系数）",
    pMin: 0,
    pMax: 0.2,
    pStep: 0.02,
    pDef: 0.2,
    aMin: 0.2,
    aMax: 2.5,
    aStep: 0.1,
    aDef: 1.0,
    uWin: [-2.7, 2.7],
    yWin: [-6, 6],
  },
  hysteresis: {
    name: "滞环",
    formula: "上升时 y = u + c，下降时 y = u − c",
    memory: true,
    pLabel: "c（滞环半宽）",
    pMin: 0.05,
    pMax: 0.6,
    pStep: 0.05,
    pDef: 0.2,
    aMin: 0.2,
    aMax: 3.0,
    aStep: 0.05,
    aDef: 1.5,
    uWin: [-3.2, 3.2],
    yWin: [-4, 4],
  },
  backlash: {
    name: "间隙",
    formula: "半宽 b，换向后先走空程",
    memory: true,
    pLabel: "b（间隙半宽）",
    pMin: 0.05,
    pMax: 0.6,
    pStep: 0.05,
    pDef: 0.3,
    aMin: 0.2,
    aMax: 2.5,
    aStep: 0.1,
    aDef: 1.0,
    uWin: [-2.7, 2.7],
    yWin: [-2.7, 2.7],
  },
};

const ORDER: NlType[] = [
  "hysteresis",
  "backlash",
  "saturation",
  "deadzone",
  "relay",
  "cubic",
];

// Keep integer tenths of a millimetre so reversing the slider cannot drift.
const halfGap = Math.round(SPEC.backlash.pDef * 10);
const travel = Math.round(SPEC.backlash.aDef * 10);
function movePin(drawer: number, pin: number) {
  return { pin, drawer: Math.max(pin - halfGap, Math.min(drawer, pin + halfGap)) };
}
function returnToLine(side: number) {
  const end = movePin(0, side * travel);
  return movePin(end.drawer, 0);
}
function mm(ticks: number) {
  return (ticks / 10).toFixed(1).replace("-", "−");
}

function DrawerDemo() {
  const [{ pin, drawer }, setPosition] = useState(() => returnToLine(-1));
  const contact = pin - drawer;
  const message = contact === halfGap ? "销钉抵住右壁" : contact === -halfGap ? "销钉抵住左壁" : "销钉在空程内，抽屉不动";
  const unit = 10;
  const radius = 10;
  const slot = halfGap * unit + radius;
  const cx = 200 + drawer * unit;
  const px = 200 + pin * unit;
  const button = (selected: boolean): CSSProperties => ({
    padding: "8px 6px", fontSize: 14, fontWeight: 600, borderRadius: 8, minHeight: 44,
    border: "1px solid " + (selected ? "#006f66" : "#c4d9d7"), cursor: "pointer",
    color: selected ? "white" : "#15534e", background: selected ? "#006f66" : "#fff",
  });
  return (
    <section className="not-prose" aria-label="抽屉间隙实验" style={{
      margin: "1.25em 0", border: "1px solid #cfe3de", borderRadius: 16,
      padding: "clamp(12px, 3vw, 22px)", color: "#183c40", background: "#f4faf8",
    }}>
      <div style={{ display:"flex", justifyContent:"space-between", gap:6, flexWrap:"wrap", fontSize:14 }}>
        <strong>移动把手</strong>
        <span style={{color:"#416662"}}>单位为毫米</span>
      </div>
      <svg role="img" aria-label={`销钉位置 ${mm(pin)}，抽屉中心 ${mm(drawer)}，${message}`}
        viewBox="0 0 400 160" style={{ display:"block", width:"100%", maxWidth: 520, margin:"4px auto" }}>
        <path d="M16 116H384" stroke="#abc9c3" strokeWidth="3" strokeLinecap="round" />
        <path d="M16 122H384" stroke="#d4e7e2" strokeWidth="2" />
        <g transform={`translate(${cx} 0)`}>
          <rect x="-109" y="50" width="218" height="64" rx="9" fill="#85bcb1" stroke="#276e69" strokeWidth="1.5" />
          <rect x="-109" y="45" width="218" height="64" rx="9" fill="#c5e8dd" stroke="#276e69" strokeWidth="1.5" />
          <rect x={-slot} y="65" width={slot * 2} height="24" rx="11" fill="#f9fdfa" stroke="#276e69" strokeWidth="2" />
          <path d="M0 109l-9 12h18Z" fill="#006f66" />
          <text y="146" fill="#135c56" fontSize="17" fontWeight="600" textAnchor="middle">抽屉中心</text>
        </g>
        <path d="M200 25V131" stroke="#284b4d" strokeWidth="1.5" strokeDasharray="4 4" />
        <text x="200" y="19" textAnchor="middle" fill="#395c61" fontSize="16">中线</text>
        <g transform={`translate(${px} 0)`}>
          <rect x="-5" y="35" width="10" height="42" rx="4" fill="#be5e28" />
          <rect x="-32" y="29" width="64" height="12" rx="6" fill="#ec9953" stroke="#9e4920" strokeWidth="1.5"/>
          <circle cy="77" r={radius} fill="#db7134" stroke="#923e12" strokeWidth="1.5"/>
          <circle cy="77" r="3.5" fill="#fff2dd" />
        </g>
      </svg>
      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8}}>
        {[-1, 1].map(side => {
          const selected = pin === 0 && drawer === returnToLine(side).drawer;
          return <button type="button" key={side} style={button(selected)} aria-pressed={selected}
            onClick={() => setPosition(returnToLine(side))}>
            {side < 0 ? "从左拉到中线" : "从右推到中线"}
          </button>;
        })}
      </div>
      <input type="range" aria-label="把手位置" aria-valuetext={mm(pin) + " 毫米"}
        min={-travel} max={travel} step={1} value={pin}
        onChange={e => {
          const target = Number(e.target.value);
          setPosition(old => movePin(old.drawer, target));
        }}
        style={{display:"block", width:"100%", height:38, margin:"6px 0", accentColor:"#006f66", cursor:"pointer"}} />
      <div aria-live="polite" style={{textAlign:"center", fontSize:14, fontVariantNumeric:"tabular-nums"}}>
        <div style={{display:"flex", justifyContent:"space-evenly", gap:8, flexWrap:"wrap"}}>
          <strong style={{color:"#964719"}}>销钉 {mm(pin)}</strong>
          <strong style={{color:"#00665e"}}>抽屉中心 {mm(drawer)}</strong>
        </div>
        <div style={{color:"#416662", marginTop:4}}>{message}</div>
      </div>
    </section>
  );
}

export function NonlinearityExplorer({variant}: {variant?: "backlash"} = {}) {
  return variant === "backlash" ? <DrawerDemo /> : <ModelExplorer />;
}

function ModelExplorer() {
  const [type, setType] = useState<NlType>("hysteresis");
  const [A, setA] = useState(SPEC.hysteresis.aDef);
  const [p, setP] = useState(SPEC.hysteresis.pDef);

  const spec = SPEC[type];
  const r = useMemo(() => analyse(type, A, p), [type, A, p]);

  const pick = (t: NlType) => {
    setType(t);
    setA(SPEC[t].aDef);
    setP(SPEC[t].pDef);
  };

  const loop: [number, number][] = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i <= N_BRANCH; i++) out.push([r.uGrid[i], r.yRise[i]]);
    for (let i = N_BRANCH; i >= 0; i--) out.push([r.uGrid[i], r.yFall[i]]);
    return out;
  }, [r]);

  const waveU: [number, number][] = useMemo(
    () => r.th.map((t, i) => [t, r.uu[i]]),
    [r]
  );
  const waveY: [number, number][] = useMemo(
    () => r.th.map((t, i) => [t, r.yy[i]]),
    [r]
  );

  const curveOption: EChartsOption = useMemo(
    () => ({
      animation: false,
      grid: { top: 20, right: 18, bottom: 46, left: 52 },
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "value",
        name: "输入 u",
        nameLocation: "middle",
        nameGap: 26,
        min: spec.uWin[0],
        max: spec.uWin[1],
      },
      yAxis: {
        type: "value",
        name: "输出 y",
        nameLocation: "middle",
        nameGap: 38,
        min: spec.yWin[0],
        max: spec.yWin[1],
      },
      series: [
        {
          name: "u–y 轨迹",
          type: "line",
          data: loop,
          showSymbol: false,
          lineStyle: { width: 2, color: "#006f66" },
        },
      ],
    }),
    [loop, spec]
  );

  const timeOption: EChartsOption = useMemo(
    () => ({
      animation: false,
      grid: { top: 32, right: 18, bottom: 46, left: 52 },
      legend: { top: 0, data: ["输入 u(t)", "输出 y(t)"] },
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "value",
        name: "从波谷起的相位增量 (rad)",
        nameLocation: "middle",
        nameGap: 26,
        splitNumber: 4,
        min: 0,
        max: 2 * Math.PI,
      },
      yAxis: {
        type: "value",
        name: "幅值",
        nameLocation: "middle",
        nameGap: 38,
        min: Math.min(spec.yWin[0], spec.uWin[0]),
        max: Math.max(spec.yWin[1], spec.uWin[1]),
      },
      series: [
        {
          name: "输入 u(t)",
          type: "line",
          data: waveU,
          showSymbol: false,
          lineStyle: { width: 1.5, color: "#567581", type: "dashed" },
        },
        {
          name: "输出 y(t)",
          type: "line",
          data: waveY,
          showSymbol: false,
          lineStyle: { width: 2, color: "#b65024" },
        },
      ],
    }),
    [waveU, waveY, spec]
  );

  const curveRef = useECharts(curveOption);
  const timeRef = useECharts(timeOption);

  return (
    <div
      aria-label="非线性类型探索"
      className="not-prose"
      style={{
        border: "1px solid #cfe3de",
        borderRadius: 16,
        margin: "24px 0",
        padding: "clamp(12px, 2vw, 20px)",
        background: "#fff",
        color: "#0f172a",
      }}
    >
      <div style={{ fontWeight: 650, fontSize: 17, marginBottom: 12 }}>
        正弦输入下的往返轨迹
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {ORDER.map((t) => (
          <button
            key={t}
            aria-pressed={t === type}
            onClick={() => pick(t)}
            style={{
              fontSize: 14,
              minHeight: 42,
              padding: "7px 12px",
              borderRadius: 6,
              cursor: "pointer",
              border: t === type ? "1px solid #006f66" : "1px solid #cbd5e1",
              background: t === type ? "#006f66" : "#f8fafc",
              color: t === type ? "#fff" : "#334155",
            }}
          >
            {SPEC[t].name}
          </button>
        ))}
      </div>

      <div style={{ fontSize: 14, color: "#334155", marginBottom: 12 }}>
        <strong>{spec.name}</strong>：{spec.formula}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
        <label style={{ fontSize: 14, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          输入 u = A sin(ωt)，A = {A.toFixed(2)}
          <input
            aria-label="输入幅值"
            type="range"
            min={spec.aMin}
            max={spec.aMax}
            step={spec.aStep}
            value={A}
            onChange={(e) => setA(Number(e.target.value))}
            style={{ flex: "1 0 110px", minWidth: 0, height: 32, accentColor:"#006f66" }}
          />
        </label>
        <label style={{ fontSize: 14, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          {spec.pLabel} = {p.toFixed(2)}
          <input
            aria-label="非线性参数"
            type="range"
            min={spec.pMin}
            max={spec.pMax}
            step={spec.pStep}
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
            style={{ flex: "1 0 110px", minWidth: 0, height: 32, accentColor:"#006f66" }}
          />
        </label>
      </div>

      <button onClick={() => pick("hysteresis")} type="button" style={{padding:"8px 14px",minHeight:42,marginBottom:12,cursor:"pointer",border:"1px solid #c4d9d7",color:"#006f66",borderRadius:8,fontSize:14}}>恢复默认</button>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <div style={{ flex: "1 1 340px", minWidth: 0 }}>
          <div ref={curveRef} style={{ width: "100%", height: 272 }} />
        </div>
        <div style={{ flex: "1 1 340px", minWidth: 0 }}>
          <div ref={timeRef} style={{ width: "100%", height: 272 }} />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 158px), 1fr))",
          gap: 8,
          marginTop: 12,
          fontSize: 14,
        }}
      >
        <div style={cellStyle}>
          <span style={labelStyle}>记忆性</span>
          <strong style={{ color: spec.memory ? "#b45309" : "#15803d" }}>
            {spec.memory ? "有记忆" : "无记忆"}
          </strong>
        </div>
        <div style={cellStyle}>
          <span style={labelStyle}>回线面积 |∮ y du|</span>
          <strong>{r.area.toFixed(4)}</strong>
        </div>
        <div style={cellStyle}>
          <span style={labelStyle}>基波幅值</span>
          <strong>{r.b1.toFixed(4)}</strong>
        </div>
        <div style={cellStyle}>
          <span style={labelStyle}>三次谐波幅值</span>
          <strong>{r.b3.toFixed(4)}</strong>
        </div>
        <div style={cellStyle}>
          <span style={labelStyle}>THD（2–25次）</span>
          <strong>{r.b1 > 1e-12 ? r.thd.toFixed(2) + " %" : "无基波，无法定义"}</strong>
        </div>
        <div style={cellStyle}>
          <span style={labelStyle}>最大偏差 |y − u|</span>
          <strong>{r.maxDev.toFixed(4)}</strong>
        </div>
      </div>

      <div style={{ fontSize: 14, color: "#475569", marginTop: 10 }}>
        {type === "hysteresis" && <>两条支路相距 2c。回线面积为 4cA = <strong>{(4 * p * A).toFixed(4)}</strong>。</>}
        {type === "backlash" && (A > p
          ? <>换向后，输入要走过 2b = <strong>{(2 * p).toFixed(2)}</strong>，输出才重新跟随。最大偏差不超过 b。</>
          : <>这次往返没有走完空程。即使看不到回线，间隙仍然存在。</>)}
        {type === "saturation" && (A > p
          ? "波峰和波谷被削平了。减小输入幅值，看看削顶何时消失。"
          : "输入幅值没有超过限值，正弦波完整通过。")}
        {type === "deadzone" && (A > p ? "输入越过死区边缘后，输出才开始变化。" : "输入一直落在死区内，输出恒为零。")}
        {type === "relay" && <>输出在零点跳变，基波幅值为 4M/π ≈ <strong>{((4 * p) / Math.PI).toFixed(4)}</strong>。</>}
        {type === "cubic" && <>基波幅值为 A + 3βA³/4 = <strong>{(A + (3 * p * A * A * A) / 4).toFixed(4)}</strong>。{p === 0 ? "此时输出与输入相同。" : "减小三次系数，观察三次谐波的变化。"}</>}
      </div>
    </div>
  );
}

const cellStyle: CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 6,
  padding: "6px 10px",
  background: "#f8fafc",
  display: "flex",
  flexDirection: "column",
  gap: 2,
};

const labelStyle: CSSProperties = {
  fontSize: 13,
  color: "#526a72",
};
