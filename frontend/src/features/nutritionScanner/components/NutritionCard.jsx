const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

export default function NutritionCard({ label, value, unit, icon: Icon, tone, description }) {
  return (
    <article className={`fo-ns-nutrient fo-ns-tone-${tone}`}>
      <div className="fo-ns-nutrient-top">
        <span className="fo-ns-nutrient-icon"><Icon size={20} aria-hidden="true" /></span>
        <span>{label}</span>
      </div>
      <div className="fo-ns-nutrient-value">{numberFormat.format(value)} <small>{unit}</small></div>
      <p>{description}</p>
    </article>
  );
}
