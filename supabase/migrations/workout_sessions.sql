BEGIN;

-- ==========================================
-- 1. CREATE WORKOUT SESSIONS TABLE
-- ==========================================

CREATE TABLE public.workout_sessions (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    exercise_id TEXT NOT NULL
        CHECK (
            exercise_id IN (
                'biceps_curl',
                'squat',
                'pushup',
                'shoulder_press'
            )
        ),

    target_sets INTEGER NOT NULL
        CHECK (target_sets BETWEEN 1 AND 50),

    target_reps_per_set INTEGER NOT NULL
        CHECK (target_reps_per_set BETWEEN 1 AND 50),

    completed_reps INTEGER NOT NULL
        CHECK (completed_reps >= 0),

    duration_seconds INTEGER NOT NULL
        CHECK (duration_seconds >= 0),

    source_mode TEXT NOT NULL
        CHECK (source_mode IN ('live', 'upload')),

    started_at TIMESTAMPTZ NOT NULL,

    ended_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT valid_session_time
        CHECK (ended_at >= started_at)

);


-- ==========================================
-- 2. CREATE PERFORMANCE INDEXES
-- ==========================================

CREATE INDEX idx_workout_sessions_user_date
ON public.workout_sessions (
    user_id,
    started_at DESC
);

CREATE INDEX idx_workout_sessions_user_exercise
ON public.workout_sessions (
    user_id,
    exercise_id
);


-- ==========================================
-- 3. ENABLE ROW LEVEL SECURITY
-- ==========================================

ALTER TABLE public.workout_sessions
ENABLE ROW LEVEL SECURITY;


-- ==========================================
-- 4. REMOVE DEFAULT PERMISSIONS
-- ==========================================

REVOKE ALL ON public.workout_sessions
FROM PUBLIC, anon, authenticated;


-- ==========================================
-- 5. GRANT REQUIRED PERMISSIONS
-- ==========================================

GRANT SELECT, INSERT
ON public.workout_sessions
TO authenticated;


-- ==========================================
-- 6. SELECT POLICY
-- Users can only view their own workouts
-- ==========================================

CREATE POLICY "Users can view own workouts"
ON public.workout_sessions
FOR SELECT
TO authenticated
USING (
    (SELECT auth.uid()) = user_id
);


-- ==========================================
-- 7. INSERT POLICY
-- Users can only save their own workouts
-- ==========================================

CREATE POLICY "Users can insert own workouts"
ON public.workout_sessions
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT auth.uid()) = user_id
);


COMMIT;