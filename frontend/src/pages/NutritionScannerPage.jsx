import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Camera, ChartPie, CircleAlert, Clock3, Flame, ImagePlus, Info, LoaderCircle, ScanLine, ShieldCheck, Sparkles, Trash2, Utensils, Weight } from "lucide-react";
import FoodImageUpload from "../features/nutritionScanner/components/FoodImageUpload";
import NutritionSummary from "../features/nutritionScanner/components/NutritionSummary";
import { clearNutritionScanner, fetchNutritionAnalysis, selectNutritionScanner } from "../features/nutritionScanner/nutritionScannerSlice";
import "../styles/nutrition-scanner.css";

function EmptyResults({ loading }) {
  return (
    <div className="fo-ns-empty" role="status">
      <div className="fo-ns-empty-art" aria-hidden="true"><div className="fo-ns-orbit fo-ns-orbit-outer" /><div className="fo-ns-orbit fo-ns-orbit-inner" /><div className="fo-ns-empty-icon">{loading ? <LoaderCircle size={42} className="fo-ns-spin" /> : <ChartPie size={42} />}</div><span className="fo-ns-orbit-marker marker-one"><Flame size={19} /></span><span className="fo-ns-orbit-marker marker-two"><Utensils size={19} /></span><span className="fo-ns-orbit-marker marker-three"><Sparkles size={18} /></span></div>
      <h2>{loading ? "Analyzing your meal…" : "Your nutrition insights await"}</h2>
      <p>{loading ? "Identifying visible ingredients and estimating nutrients for your serving." : "Upload a clear food photo and enter its weight to see a breakdown of calories, macros and fiber."}</p>
      <div className="fo-ns-empty-tags"><span>Calories</span><span>Protein</span><span>Carbs</span><span>Fat</span><span>Fiber</span></div>
    </div>
  );
}

// Keying the workspace by user ID also clears local file/weight state on account changes.
function NutritionWorkspace({ userId }) {
  const dispatch = useDispatch();
  const cache = useSelector(selectNutritionScanner);
  const ready = cache.userId === userId;
  const result = ready ? cache.result : null;
  const loading = ready && cache.status === "loading";
  const error = ready ? cache.error : null;
  const [image, setImage] = useState(null);
  const [weight, setWeight] = useState("");
  const weightNumber = Number(weight);
  const validWeight = weight.trim() !== "" && Number.isInteger(weightNumber) && weightNumber >= 1 && weightNumber <= 5000;
  const canAnalyze = ready && Boolean(image) && validWeight && !loading;

  function handleSubmit(event) {
    event.preventDefault();
    if (!canAnalyze) return;
    dispatch(fetchNutritionAnalysis({ userId, image, weightGrams: weightNumber }));
  }

  function handleClear() {
    if (loading) return;
    dispatch(clearNutritionScanner());
    setImage(null);
    setWeight("");
  }

  return (
    <>
      <div className="fo-ns-steps" aria-label="How it works">
        <div><span className="fo-ns-step-number">01</span><ImagePlus size={20} /><span><strong>Upload food</strong><small>Choose a clear photo</small></span></div>
        <div><span className="fo-ns-step-number">02</span><Weight size={20} /><span><strong>Enter weight</strong><small>Total edible serving</small></span></div>
        <div><span className="fo-ns-step-number">03</span><ChartPie size={20} /><span><strong>Explore nutrition</strong><small>AI-powered breakdown</small></span></div>
      </div>
      <div className="fo-ns-layout">
        <div className="fo-ns-input-column">
          <form className="fo-ns-panel fo-ns-form" onSubmit={handleSubmit}>
            <div className="fo-ns-section-heading"><span className="fo-ns-heading-icon"><Camera size={21} /></span><div><h2>Scan your meal</h2><p>Add a photo and serving details.</p></div></div>
            <div className="fo-ns-field">
              <div className="fo-ns-field-label">Food image <span>01</span></div>
              <FoodImageUpload image={image} onChange={setImage} disabled={loading} />
            </div>
            <div className="fo-ns-field">
              <label className="fo-ns-field-label" htmlFor="fo-ns-weight">Serving weight <span>02</span></label>
              <div className="fo-ns-weight-input"><Weight size={19} aria-hidden="true" /><input id="fo-ns-weight" type="number" inputMode="numeric" min="1" max="5000" step="1" value={weight} placeholder="e.g. 200" required disabled={loading} aria-describedby="fo-ns-weight-help" onChange={(event) => setWeight(event.target.value)} /><span>grams</span></div>
              <div className="fo-ns-presets" aria-label="Quick serving weights">{[100, 150, 200, 250, 300, 500].map((grams) => <button type="button" key={grams} disabled={loading} aria-pressed={validWeight && weightNumber === grams} onClick={() => setWeight(String(grams))}>{grams} g</button>)}</div>
              <p id="fo-ns-weight-help" className="fo-ns-help">Enter the total edible weight, excluding plates, bones and packaging. 1–5,000 g.</p>
              {weight !== "" && !validWeight && <p className="fo-ns-inline-error" role="alert"><CircleAlert size={15} /> Enter a whole number from 1 to 5,000.</p>}
            </div>
            <div className="fo-ns-privacy"><ShieldCheck size={18} /><p>Your photo is sent to our AI provider for analysis. FitOrbit does not save photos or nutrition results to Supabase.</p></div>
            {!ready && <p className="fo-ns-help" role="status">Preparing your session…</p>}
            <button type="submit" className="fo-ns-primary" disabled={!canAnalyze}>{loading ? <LoaderCircle size={20} className="fo-ns-spin" /> : <Sparkles size={20} />}{loading ? "Analyzing nutrition…" : "Analyze nutrition"}{!loading && <ArrowRight size={19} className="fo-ns-button-arrow" />}</button>
            <p className="fo-ns-footnote"><Clock3 size={14} /> Analysis usually takes a few seconds.</p>
          </form>
          <aside className="fo-ns-panel fo-ns-tips"><div className="fo-ns-section-heading"><Info size={19} /><div><h3>Get a better estimate</h3></div></div><ul><li>Capture all edible items in good lighting.</li><li>Weigh the whole meal before uploading.</li><li>Hidden oil and sauces can affect the estimate.</li></ul></aside>
        </div>
        <section className="fo-ns-panel fo-ns-results" aria-label="Nutrition analysis results" aria-busy={loading}>
          <div className="fo-ns-result-toolbar"><div className="fo-ns-section-heading"><span className="fo-ns-heading-icon"><ChartPie size={21} /></span><div><h2>Nutrition insights</h2><p>Your meal, broken down.</p></div></div>{(result || error) && <button type="button" className="fo-ns-text-button" disabled={loading} onClick={handleClear}><Trash2 size={16} /> Clear</button>}</div>
          {error && <div className="fo-ns-error" role="alert"><CircleAlert size={20} /><div><strong>Analysis unsuccessful</strong><p>{error}</p>{result && <p>Your previous result is retained below.</p>}</div></div>}
          {loading && result && <div className="fo-ns-loading-note" role="status"><LoaderCircle className="fo-ns-spin" size={16} /> Analyzing a new meal. Showing previous result.</div>}
          {result ? <NutritionSummary result={result} loading={loading} failed={cache.status === "failed"} /> : <EmptyResults loading={loading} />}
          <div className="fo-ns-cache-note"><ShieldCheck size={15} /><span>Latest result stays in this app session. Refreshing or logging out clears it.</span></div>
        </section>
      </div>
    </>
  );
}

export default function NutritionScannerPage() {
  const userId = useSelector((state) => state.auth.user?.id ?? null);
  return (
    <main className="fo-ns-page">
      <Link to="/" className="fo-ns-back"><ArrowLeft size={16} /> Back to home</Link>
      <header className="fo-ns-hero">
        <div className="fo-ns-hero-copy"><span className="fo-ns-eyebrow"><Sparkles size={15} /> FITORBIT · AI NUTRITION</span><h1>AI Nutrition <span>Scanner</span></h1><p>Understand what’s on your plate. Turn a food photo and serving weight into actionable nutrition insights.</p></div>
        <div className="fo-ns-hero-art" aria-hidden="true"><div className="fo-ns-hero-ring" /><ScanLine size={97} strokeWidth={1.05} /><Utensils size={37} strokeWidth={1.65} className="fo-ns-hero-utensils" /></div>
      </header>
      {userId ? <NutritionWorkspace key={userId} userId={userId} /> : <div className="fo-ns-panel fo-ns-empty"><h2>Sign in to scan your meal</h2><Link to="/login" className="fo-ns-primary">Sign in <ArrowRight size={18} /></Link></div>}
    </main>
  );
}
