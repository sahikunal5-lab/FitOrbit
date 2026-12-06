import { AlertCircle, Beef, CheckCircle2, Droplet, Flame, Info, Leaf, Wheat } from "lucide-react";
import NutritionCard from "./NutritionCard";
import NutritionChart from "./NutritionChart";

const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

export default function NutritionSummary({ result, loading, failed }) {

  const stateLabel = loading ? "Previous result · updating" : failed ? "Previous result" : "Latest analysis";

  if (!result.is_food) {

    return (

      <div className="fo-ns-nonfood" role="status">
        <AlertCircle size={30} />
        <h3>No recognizable food detected</h3>
        <p>{result.note}</p>
        <p>Try a clear photo of an edible meal.</p>
        <small>{stateLabel} · {format.format(result.weight_grams)} g</small>
      </div>
      
    );

  }

  return (


    <div className="fo-ns-summary">

      <div className="fo-ns-dish-heading">
        <span className="fo-ns-result-label"><CheckCircle2 size={15} /> {stateLabel}</span>
        <h2>{result.food_name}</h2>
        <p>{format.format(result.weight_grams)} g serving · AI-estimated nutrition</p>
      </div>

      <div className="fo-ns-calorie-card">

        <div>
          <span>Total energy</span>
          <strong>{format.format(result.calories)} <small>kcal</small></strong>
          <p>For the entire {format.format(result.weight_grams)} g serving</p>
        </div>
        <div className="fo-ns-calorie-icon"><Flame size={34} aria-hidden="true" /></div>

      </div>

      <div className="fo-ns-nutrient-grid">
        <NutritionCard label="Protein" value={result.protein_grams} unit="g" icon={Beef} tone="protein" description="Muscle & tissue support" />
        <NutritionCard label="Carbohydrates" value={result.carbohydrates_grams} unit="g" icon={Wheat} tone="carbs" description="Total carbohydrates" />
        <NutritionCard label="Fat" value={result.fat_grams} unit="g" icon={Droplet} tone="fat" description="Dietary fats" />
        <NutritionCard label="Fiber" value={result.fiber_grams} unit="g" icon={Leaf} tone="fiber" description="Part of total carbohydrates" />
      </div>

      <NutritionChart key={`${result.food_name}:${result.weight_grams}:${result.protein_grams}:${result.carbohydrates_grams}:${result.fat_grams}`} result={result} />
      <div className="fo-ns-estimate-note"><Info size={19} aria-hidden="true" /><div><strong>About this estimate</strong><p>{result.note}</p><p>Actual nutrition depends on ingredients, portions and cooking methods.</p></div></div>

    </div>

  );
}
