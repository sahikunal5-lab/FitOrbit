BEGIN;

CREATE OR REPLACE FUNCTION public.get_workout_achievements(
    p_timezone TEXT DEFAULT 'UTC'
)

RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''

AS $$

DECLARE

    v_user_id UUID;
    v_today DATE;
    v_result JSONB;

BEGIN

    -- ==========================================
    -- 1. AUTHENTICATE USER
    -- ==========================================

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';

    END IF;


    -- ==========================================
    -- 2. VALIDATE TIMEZONE
    -- ==========================================

    IF p_timezone IS NULL OR NOT EXISTS (

        SELECT 1
        FROM pg_catalog.pg_timezone_names
        WHERE name = p_timezone

    ) THEN

        RAISE EXCEPTION 'Invalid timezone'
            USING ERRCODE = '22023';

    END IF;


    -- ==========================================
    -- 3. GET USER'S LOCAL DATE
    -- ==========================================

    v_today := (
        CURRENT_TIMESTAMP AT TIME ZONE p_timezone
    )::DATE;


    -- ==========================================
    -- 4. CALCULATE ACHIEVEMENTS
    -- ==========================================

    WITH qualifying_workouts AS (

        SELECT

            id,

            exercise_id,

            completed_reps,

            started_at,

            (
                started_at AT TIME ZONE p_timezone
            )::DATE AS workout_date

        FROM public.workout_sessions

        WHERE user_id = v_user_id

          AND source_mode = 'live'

          AND completed_reps > 0

          AND started_at <= CURRENT_TIMESTAMP

    ),


    -- ==========================================
    -- 5. GET UNIQUE WORKOUT DAYS
    -- ==========================================

    active_dates AS (

        SELECT DISTINCT workout_date

        FROM qualifying_workouts

    ),


    -- ==========================================
    -- 6. GROUP CONSECUTIVE DATES
    -- ==========================================

    numbered_dates AS (

        SELECT

            workout_date,

            workout_date - (

                ROW_NUMBER() OVER (
                    ORDER BY workout_date
                )

            )::INTEGER AS streak_group

        FROM active_dates

    ),


    -- ==========================================
    -- 7. CALCULATE EACH STREAK
    -- ==========================================

    streaks AS (

        SELECT

            MIN(workout_date) AS start_date,

            MAX(workout_date) AS end_date,

            COUNT(*) AS streak_length

        FROM numbered_dates

        GROUP BY streak_group

    ),


    -- ==========================================
    -- 8. PERSONAL RECORDS
    -- ==========================================

    personal_records AS (

        SELECT DISTINCT ON (exercise_id)

            exercise_id,

            completed_reps AS best_reps,

            workout_date AS achieved_on

        FROM qualifying_workouts

        ORDER BY

            exercise_id,

            completed_reps DESC,

            started_at ASC,

            id ASC

    )


    -- ==========================================
    -- 9. BUILD FINAL JSON RESPONSE
    -- ==========================================

    SELECT jsonb_build_object(

        'timezone', p_timezone,


        'current_streak',

        COALESCE(

            (
                SELECT MAX(streak_length)

                FROM streaks

                WHERE end_date >= v_today - 1
            ),

            0

        ),


        'longest_streak',

        COALESCE(

            (
                SELECT MAX(streak_length)
                FROM streaks
            ),

            0

        ),


        'total_active_days',

        (
            SELECT COUNT(*)
            FROM active_dates
        ),


        'exercises_completed',

        (
            SELECT COUNT(*)
            FROM personal_records
        ),


        'last_workout_date',

        (
            SELECT MAX(workout_date)
            FROM active_dates
        ),


        'personal_records',

        COALESCE(

            (
                SELECT jsonb_agg(

                    to_jsonb(record)

                    ORDER BY record.exercise_id

                )

                FROM personal_records AS record
            ),

            '[]'::JSONB

        )

    )

    INTO v_result;


    RETURN v_result;

END;

$$;


-- ==========================================
-- 10. DATABASE PERMISSIONS
-- ==========================================

REVOKE ALL ON FUNCTION
    public.get_workout_achievements(TEXT)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
    public.get_workout_achievements(TEXT)
TO authenticated;


COMMIT;