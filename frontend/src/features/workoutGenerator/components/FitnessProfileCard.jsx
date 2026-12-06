import { Icon } from "../../../components/ui/Icons";

function formatValue(value) {
  if (!value) {
    return "Not provided";
  }
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function ProfileItem({ icon: iconName, label, value }) {
  return (
    <div className="fo-generator-profile-item">
      <Icon name={iconName} className="fo-icon--generator-profile" />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default function FitnessProfileCard({ profile }) {
  return (
    <section className="fo-generator-panel">
      <div className="fo-generator-panel-heading">
        <Icon name="user-round" className="fo-icon--generator-panel" />
        <h2>Your Fitness Profile</h2>
      </div>
      <p className="fo-generator-description">
        Automatically retrieved from your saved
        fitness preferences.
      </p>
      <div className="fo-generator-profile-grid">
        <ProfileItem icon="calendar-days" label="Age" value={`${profile.age} years`} />
        <ProfileItem icon="ruler" label="Height" value={`${profile.height_cm} cm`} />
        <ProfileItem icon="weight" label="Weight" value={`${profile.weight_kg} kg`} />
        <ProfileItem icon="target" label="Fitness Goal" value={formatValue(profile.fitness_goal)} />
        <ProfileItem icon="analytics" label="Experience Level" value={formatValue(profile.experience_level)} />
        <ProfileItem icon="activity" label="Activity Level" value={formatValue(profile.activity_level)} />
      </div>
    </section>
  );
}
