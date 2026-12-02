import {
  CalendarDays,
  Ruler,
  Weight,
  Target,
  ChartNoAxesColumn,
  Activity,
  UserRound,
} from "lucide-react";


// ==========================================
// FORMAT PROFILE VALUES
// ==========================================

function formatValue(value) {

  if (!value) {
    return "Not provided";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}


// ==========================================
// SINGLE PROFILE ITEM
// ==========================================

function ProfileItem({ icon: Icon, label, value }) {

  return (

    <div className="fo-generator-profile-item">

      <Icon size={20} />

      <span>{label}</span>

      <strong>{value}</strong>

    </div>
  );
}


// ==========================================
// FITNESS PROFILE CARD
// ==========================================

export default function FitnessProfileCard({ profile }) {

  return (

    <section className="fo-generator-panel">

      <div className="fo-generator-panel-heading">

        <UserRound size={22} />

        <h2>Your Fitness Profile</h2>

      </div>

      <p className="fo-generator-description">

        Automatically retrieved from your saved
        fitness preferences.

      </p>

      <div className="fo-generator-profile-grid">

        <ProfileItem
          icon={CalendarDays}
          label="Age"
          value={`${profile.age} years`}
        />

        <ProfileItem
          icon={Ruler}
          label="Height"
          value={`${profile.height_cm} cm`}
        />

        <ProfileItem
          icon={Weight}
          label="Weight"
          value={`${profile.weight_kg} kg`}
        />

        <ProfileItem
          icon={Target}
          label="Fitness Goal"
          value={formatValue(profile.fitness_goal)}
        />

        <ProfileItem
          icon={ChartNoAxesColumn}
          label="Experience Level"
          value={formatValue(profile.experience_level)}
        />

        <ProfileItem
          icon={Activity}
          label="Activity Level"
          value={formatValue(profile.activity_level)}
        />

      </div>

    </section>
  );
}