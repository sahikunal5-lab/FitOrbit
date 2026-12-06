import { useState } from "react";

import { Icon } from "../../../components/ui/Icons";


const genderOptions = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
    { value: "other", label: "Other" },
    {
        value: "prefer_not_to_say",
        label: "Prefer not to say",
    },
];

const equipmentOptions = [
    { value: "full_gym", label: "Full Gym" },
    { value: "dumbbells", label: "Dumbbells" },
    {
        value: "resistance_bands",
        label: "Resistance Bands",
    },
    { value: "barbell", label: "Barbell" },
    { value: "bodyweight", label: "Bodyweight" },
];

const limitationOptions = [
    { value: "knee", label: "Knee" },
    { value: "back", label: "Back" },
    { value: "shoulder", label: "Shoulder" },
    { value: "wrist", label: "Wrist" },
    { value: "ankle", label: "Ankle" },
    { value: "other", label: "Other" },
];

const muscleOptions = [
    { value: "full_body", label: "Full Body" },
    { value: "chest", label: "Chest" },
    { value: "back", label: "Back" },
    { value: "shoulders", label: "Shoulders" },
    { value: "arms", label: "Arms" },
    { value: "legs", label: "Legs" },
    { value: "core", label: "Core" },
];

const defaultPreferences = {
    gender: "prefer_not_to_say",
    equipment: ["bodyweight"],
    limitations: [],
    limitation_details: "",
    preferred_muscle_groups: ["full_body"],
    days_per_week: 3,
    duration_minutes: 30,
    consent_to_ai_processing: false,
};


function OptionButton({
    label,
    selected,
    onClick,
}) {

    return (

        <button
            type="button"
            aria-pressed={selected}
            className={
                selected
                    ? "fo-generator-option selected"
                    : "fo-generator-option"
            }
            onClick={onClick}
        >

            {label}

        </button>
    );
}


export default function WorkoutPreferences({

    initialPreferences,

    onGenerate,

    loading,

    hasPlan,

    disabled = false,

}) {

    const [preferences, setPreferences] = useState(() => ({

        ...defaultPreferences,

        ...initialPreferences,

        consent_to_ai_processing: false,
    }));


    function updateField(field, value) {

        setPreferences((previous) => ({

            ...previous,

            [field]: value,
        }));
    }


    function toggleOption(field, value) {

        setPreferences((previous) => {

            const current = previous[field];

            let updated;

            if (current.includes(value)) {

                updated = current.filter(
                    (item) => item !== value
                );

            } else {

                updated = [...current, value];
            }

            return {
                ...previous,
                [field]: updated,
            };
        });
    }


    function toggleMuscle(value) {

        setPreferences((previous) => {

            let muscles =
                previous.preferred_muscle_groups;

            if (value === "full_body") {

                muscles = ["full_body"];

            } else if (muscles.includes(value)) {

                muscles = muscles.filter(
                    (item) => item !== value
                );

            } else {

                muscles = muscles.filter(
                    (item) => item !== "full_body"
                );

                muscles = [...muscles, value];
            }

            if (muscles.length === 0) {

                muscles = ["full_body"];
            }

            return {
                ...previous,
                preferred_muscle_groups: muscles,
            };
        });
    }


    const hasLimitations =
        preferences.limitations.length > 0;

    const canGenerate =

        !loading &&

        !disabled &&

        !hasLimitations &&

        preferences.equipment.length > 0 &&

        preferences.preferred_muscle_groups.length > 0 &&

        preferences.consent_to_ai_processing;


    function handleSubmit(event) {

        event.preventDefault();

        if (!canGenerate) {
            return;
        }

        onGenerate(preferences);
    }


    return (

        <section className="fo-generator-panel">

            <div className="fo-generator-panel-heading">

                <Icon name="sliders" className="fo-icon--generator-panel" />

                <h2>Customize Your Workout</h2>

            </div>

            <p className="fo-generator-description">

                Select your preferences to generate
                a personalized weekly workout plan.

            </p>

            <form onSubmit={handleSubmit}>

                <fieldset
                    className="fo-generator-fields"
                    disabled={loading || disabled}
                >

                    <div className="fo-generator-field">

                        <h3>Gender (optional)</h3>

                        <div className="fo-generator-options">

                            {genderOptions.map((option) => (

                                <OptionButton
                                    key={option.value}
                                    label={option.label}
                                    selected={
                                        preferences.gender === option.value
                                    }
                                    onClick={() =>
                                        updateField("gender", option.value)
                                    }
                                />

                            ))}

                        </div>

                    </div>


                    <div className="fo-generator-field">

                        <h3>Available Equipment</h3>

                        <p>Select all available equipment.</p>

                        <div className="fo-generator-options">

                            {equipmentOptions.map((option) => (

                                <OptionButton
                                    key={option.value}
                                    label={option.label}
                                    selected={
                                        preferences.equipment.includes(
                                            option.value
                                        )
                                    }
                                    onClick={() =>
                                        toggleOption(
                                            "equipment",
                                            option.value
                                        )
                                    }
                                />

                            ))}

                        </div>

                    </div>


                    <div className="fo-generator-field">

                        <h3>Injuries or Physical Limitations</h3>

                        <div className="fo-generator-options">

                            <OptionButton
                                label="None"
                                selected={!hasLimitations}
                                onClick={() =>
                                    updateField("limitations", [])
                                }
                            />

                            {limitationOptions.map((option) => (

                                <OptionButton
                                    key={option.value}
                                    label={option.label}
                                    selected={
                                        preferences.limitations.includes(
                                            option.value
                                        )
                                    }
                                    onClick={() =>
                                        toggleOption(
                                            "limitations",
                                            option.value
                                        )
                                    }
                                />

                            ))}

                        </div>

                        {hasLimitations && (

                            <div
                                className="fo-generator-warning"
                                role="alert"
                            >

                                <Icon name="warning" className="fo-icon--generator-inline" />

                                <p>

                                    AI workout generation for reported
                                    injuries or physical limitations is
                                    not currently supported. Please consult
                                    a qualified healthcare or fitness
                                    professional.

                                </p>

                            </div>
                        )}

                    </div>


                    <div className="fo-generator-field">

                        <h3>Preferred Muscle Groups</h3>

                        <p>

                            Select Full Body or individual
                            muscle groups.

                        </p>

                        <div className="fo-generator-options">

                            {muscleOptions.map((option) => (

                                <OptionButton
                                    key={option.value}
                                    label={option.label}
                                    selected={
                                        preferences
                                            .preferred_muscle_groups
                                            .includes(option.value)
                                    }
                                    onClick={() =>
                                        toggleMuscle(option.value)
                                    }
                                />

                            ))}

                        </div>

                    </div>


                    <div className="fo-generator-field">

                        <h3>Workout Days per Week</h3>

                        <div className="fo-generator-days">

                            {[1, 2, 3, 4, 5, 6].map((day) => (

                                <OptionButton
                                    key={day}
                                    label={day}
                                    selected={
                                        preferences.days_per_week === day
                                    }
                                    onClick={() =>
                                        updateField("days_per_week", day)
                                    }
                                />

                            ))}

                        </div>

                        <p>

                            {preferences.days_per_week} training days
                            {" · "}
                            {7 - preferences.days_per_week} rest days

                        </p>

                    </div>


                    <div className="fo-generator-field">

                        <h3>Duration per Session</h3>

                        <div className="fo-generator-options">

                            {[15, 30, 45, 60, 90].map((minutes) => (

                                <OptionButton
                                    key={minutes}
                                    label={`${minutes} min`}
                                    selected={
                                        preferences.duration_minutes
                                        === minutes
                                    }
                                    onClick={() =>
                                        updateField(
                                            "duration_minutes",
                                            minutes
                                        )
                                    }
                                />

                            ))}

                        </div>

                    </div>


                    <label className="fo-generator-consent">

                        <input
                            type="checkbox"
                            checked={
                                preferences.consent_to_ai_processing
                            }
                            onChange={(event) =>
                                updateField(
                                    "consent_to_ai_processing",
                                    event.target.checked
                                )
                            }
                        />

                        <span>

                            I agree to send relevant fitness
                            information and workout preferences
                            for AI workout generation.

                        </span>

                    </label>

                </fieldset>


                <button
                    type="submit"
                    className="fo-generator-submit"
                    disabled={!canGenerate}
                >

                    {loading ? (

                        <>

                            <Icon name="spinner" className="fo-icon--generator-button fo-icon--generator-spinner fo-generator-spinner" />

                            Generating Your Workout...

                        </>

                    ) : (

                        <>

                            <Icon name="sparkles" className="fo-icon--generator-button" />

                            {hasPlan
                                ? "Generate New Workout Plan"
                                : "Generate Workout Plan"}

                        </>
                    )}

                </button>



            </form>

        </section>
    );
}