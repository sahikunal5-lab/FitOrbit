import "../../styles/icons.css";


export function Icon({ name, size = 24, className = "", style, alt = "" }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}icons/${name}.svg`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      className={`fo-icon ${className}`.trim()}
      style={{
        "--fo-icon-default-size": typeof size === "number" ? `${size}px` : size,
        ...style,
      }}
    />
  );
}


function createLocalIcon(name) {
  return function LocalIcon(props) {
    return <Icon {...props} name={name} />;
  };
}

export const ArrowRight = createLocalIcon("arrow-right");
export const Sparkles = createLocalIcon("sparkles");
export const HeartPulse = createLocalIcon("heart-pulse");
export const ShieldCheck = createLocalIcon("shield-check");
export const Video = createLocalIcon("video");
export const CalendarCheck = createLocalIcon("calendar-check");
export const Apple = createLocalIcon("apple");
export const BarChart3 = createLocalIcon("analytics");
export const Activity = createLocalIcon("activity");
export const Target = createLocalIcon("target");
export const OrbitLogo = createLocalIcon("logo-orbit");
export const Gmail = createLocalIcon("gmail");
export const LinkedIn = createLocalIcon("linkedin");



export const AnalyticsOverview = createLocalIcon("analytics-overview");

export const AnalyticsWorkouts = createLocalIcon("analytics-workouts");

export const AnalyticsReps = createLocalIcon("analytics-reps");

export const AnalyticsDuration = createLocalIcon("analytics-duration");

export const AnalyticsTarget = createLocalIcon("analytics-target");

export const AnalyticsDate = createLocalIcon("analytics-date");

export const AnalyticsEmpty = createLocalIcon("analytics-empty");

export const AnalyticsWarning = createLocalIcon("analytics-warning");
