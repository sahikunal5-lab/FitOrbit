BEGIN;

CREATE OR REPLACE FUNCTION public.get_workout_analytics(
    p_period TEXT DEFAULT 'week',
    p_mode TEXT DEFAULT 'live',
    p_exercise_id TEXT DEFAULT NULL,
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
    v_start_date DATE;
    v_start_time TIMESTAMPTZ;
    v_end_time TIMESTAMPTZ;
    v_result JSONB;

BEGIN

    -- 1. Verify authenticated user

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;


    -- 2. Validate parameters

    IF p_period IS NULL OR p_period NOT IN (
        'week',
        'month',
        'all'
    ) THEN
        RAISE EXCEPTION 'Invalid analytics period'
            USING ERRCODE = '22023';
    END IF;


    IF p_mode IS NULL OR p_mode NOT IN (
        'live',
        'upload'
    ) THEN
        RAISE EXCEPTION 'Invalid workout mode'
            USING ERRCODE = '22023';
    END IF;


    IF p_exercise_id IS NOT NULL
       AND p_exercise_id NOT IN (
           'biceps_curl',
           'squat',
           'pushup',
           'shoulder_press'
       ) THEN

        RAISE EXCEPTION 'Invalid exercise ID'
            USING ERRCODE = '22023';

    END IF;


    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_timezone_names
        WHERE name = p_timezone
    ) THEN

        RAISE EXCEPTION 'Invalid timezone'
            USING ERRCODE = '22023';

    END IF;


    -- 3. Calculate date range

    v_today :=
        (CURRENT_TIMESTAMP AT TIME ZONE p_timezone)::DATE;


    IF p_period = 'week' THEN

        v_start_date := v_today - 6;

    ELSIF p_period = 'month' THEN

        v_start_date :=
            DATE_TRUNC(
                'month',
                v_today::TIMESTAMP
            )::DATE;

    ELSE

        v_start_date := NULL;

    END IF;


    IF v_start_date IS NOT NULL THEN

        v_start_time :=
            v_start_date::TIMESTAMP
            AT TIME ZONE p_timezone;

    END IF;


    v_end_time :=
        (v_today + 1)::TIMESTAMP
        AT TIME ZONE p_timezone;


    -- 4. Filter user workouts

    WITH filtered_workouts AS (

        SELECT

            exercise_id,

            completed_reps,

            duration_seconds,

            target_sets * target_reps_per_set
                AS target_reps,

            LEAST(
                completed_reps,
                target_sets * target_reps_per_set
            ) AS achieved_reps,

            (started_at AT TIME ZONE p_timezone)::DATE
                AS workout_date

        FROM public.workout_sessions

        WHERE user_id = v_user_id

        AND source_mode = p_mode

        AND started_at < v_end_time

        AND (
            v_start_time IS NULL
            OR started_at >= v_start_time
        )

        AND (
            p_exercise_id IS NULL
            OR exercise_id = p_exercise_id
        )

    ),


    -- 5. Overall workout statistics

    overall_stats AS (

        SELECT

            COUNT(*) AS total_workouts,

            COALESCE(
                SUM(completed_reps), 0
            ) AS total_reps,

            COALESCE(
                SUM(duration_seconds), 0
            ) AS total_duration_seconds,

            COALESCE(
                SUM(target_reps), 0
            ) AS total_target_reps,

            COALESCE(
                ROUND(
                    100.0 * SUM(achieved_reps)
                    / NULLIF(SUM(target_reps), 0),
                    2
                ),
                0
            ) AS completion_percentage

        FROM filtered_workouts

    ),


    -- 6. Exercise-wise statistics

    exercise_stats AS (

        SELECT

            exercise_id,

            COUNT(*) AS total_workouts,

            SUM(completed_reps) AS total_reps,

            SUM(duration_seconds)
                AS total_duration_seconds,

            MAX(completed_reps)
                AS best_reps,

            SUM(target_reps)
                AS total_target_reps,

            COALESCE(
                ROUND(
                    100.0 * SUM(achieved_reps)
                    / NULLIF(SUM(target_reps), 0),
                    2
                ),
                0
            ) AS completion_percentage

        FROM filtered_workouts

        GROUP BY exercise_id

    ),


    -- 7. Workout activity statistics

    activity_stats AS (

        SELECT

            CASE

                WHEN p_period = 'all' THEN

                    DATE_TRUNC(
                        'month',
                        workout_date::TIMESTAMP
                    )::DATE

                ELSE workout_date

            END AS activity_date,

            COUNT(*) AS total_workouts,

            SUM(completed_reps) AS total_reps,

            SUM(duration_seconds)
                AS total_duration_seconds

        FROM filtered_workouts

        GROUP BY 1

    ),


    -- 8. Generate chart dates

    chart_dates AS (

        SELECT

            v_start_date + g.day_number
                AS activity_date

        FROM generate_series(
            0,
            v_today - v_start_date
        ) AS g(day_number)

        WHERE p_period <> 'all'


        UNION ALL


        SELECT activity_date

        FROM activity_stats

        WHERE p_period = 'all'

    ),


    -- 9. Prepare activity chart

    activity_chart AS (

        SELECT

            d.activity_date AS date,

            COALESCE(
                a.total_workouts, 0
            ) AS total_workouts,

            COALESCE(
                a.total_reps, 0
            ) AS total_reps,

            COALESCE(
                a.total_duration_seconds, 0
            ) AS total_duration_seconds

        FROM chart_dates AS d

        LEFT JOIN activity_stats AS a

            ON d.activity_date = a.activity_date

    )


    -- 10. Return final JSON response

    SELECT jsonb_build_object(

        'period', p_period,

        'source_mode', p_mode,

        'exercise_id', p_exercise_id,

        'timezone', p_timezone,

        'start_date', v_start_date,

        'end_date', v_today,

        'summary', (

            SELECT to_jsonb(s)
            FROM overall_stats AS s

        ),

        'exercise_stats', COALESCE(

            (

                SELECT jsonb_agg(
                    to_jsonb(e)
                    ORDER BY e.exercise_id
                )

                FROM exercise_stats AS e

            ),

            '[]'::JSONB

        ),

        'activity', COALESCE(

            (

                SELECT jsonb_agg(
                    to_jsonb(a)
                    ORDER BY a.date
                )

                FROM activity_chart AS a

            ),

            '[]'::JSONB

        )

    )

    INTO v_result;


    RETURN v_result;

END;

$$;


-- 11. Secure function permissions

REVOKE ALL ON FUNCTION public.get_workout_analytics(
    TEXT,
    TEXT,
    TEXT,
    TEXT
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.get_workout_analytics(
    TEXT,
    TEXT,
    TEXT,
    TEXT
)
TO authenticated;


COMMIT;