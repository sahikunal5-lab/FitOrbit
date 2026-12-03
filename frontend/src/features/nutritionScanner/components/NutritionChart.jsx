import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartPie } from "lucide-react";

const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

function MacroTooltip({ active, payload, total }) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;
  return (
    <div className="fo-ns-chart-tooltip">
      <strong>{item.name}</strong>
      <span>{format.format(item.grams)} g · {format.format(item.energy)} kcal</span>
      <span>{(item.energy / total * 100).toFixed(1)}% of macro energy</span>
    </div>
  );
}

export default function NutritionChart({ result }) {
  const [selected, setSelected] = useState(null);
  const macros = [
    { name: "Protein", grams: result.protein_grams, energy: result.protein_grams * 4, color: "var(--ns-protein)" },
    { name: "Carbohydrates", grams: result.carbohydrates_grams, energy: result.carbohydrates_grams * 4, color: "var(--ns-carbs)" },
    { name: "Fat", grams: result.fat_grams, energy: result.fat_grams * 9, color: "var(--ns-fat)" },
  ];
  const total = macros.reduce((sum, item) => sum + item.energy, 0);
  const positiveMacros = macros.filter((item) => item.energy > 0);
  const active = positiveMacros.find((item) => item.name === selected);

  function toggle(name) {
    setSelected((previous) => previous === name ? null : name);
  }

  return (
    <section className="fo-ns-chart-section" aria-label="Macronutrient energy distribution">
      <div className="fo-ns-section-heading">
        <ChartPie size={20} aria-hidden="true" />
        <div><h3>Macro distribution</h3><p>Estimated contribution to energy</p></div>
      </div>
      {total > 0 ? (
        <div className="fo-ns-chart-grid">
          <div className="fo-ns-donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={positiveMacros} dataKey="energy" nameKey="name" cx="50%" cy="50%" innerRadius="66%" outerRadius="91%" startAngle={90} endAngle={-270} paddingAngle={positiveMacros.length > 1 ? 3 : 0} stroke="none" isAnimationActive={false} onClick={(_, index) => { if (positiveMacros[index]) toggle(positiveMacros[index].name); }}>
                  {positiveMacros.map((item) => <Cell key={item.name} fill={item.color} opacity={!active || active.name === item.name ? 1 : 0.28} style={{ cursor: "pointer" }} />)}
                </Pie>
                <Tooltip content={<MacroTooltip total={total} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="fo-ns-donut-center" aria-hidden="true">
              <small>{active ? active.name : "Macro energy"}</small>
              <strong>{format.format(active ? active.energy : total)}</strong>
              <span>kcal</span>
            </div>
          </div>
          <div className="fo-ns-legend">
            {macros.map((item) => (
              <button key={item.name} type="button" className="fo-ns-legend-row" aria-pressed={active?.name === item.name} disabled={item.energy === 0} onClick={() => toggle(item.name)}>
                <span className="fo-ns-legend-dot" style={{ background: item.color }} />
                <span className="fo-ns-legend-info"><strong>{item.name}</strong><small>{format.format(item.grams)} g · {format.format(item.energy)} kcal</small></span>
                <strong>{(item.energy / total * 100).toFixed(1)}%</strong>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="fo-ns-chart-empty">No macronutrient energy to display.</div>
      )}
      <p className="fo-ns-chart-note">Chart uses 4 kcal/g for protein and carbs, 9 kcal/g for fat. Fiber is included in total carbs; calculated macro energy may differ from the AI calorie estimate.</p>
    </section>
  );
}
