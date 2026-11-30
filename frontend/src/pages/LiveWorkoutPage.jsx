
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Camera,
  CameraOff,
  ShieldCheck,
  Upload,
  Video,
  FileVideo,
  X,
  ScanLine,
} from "lucide-react";

import WorkoutPlan from "../features/workout/components/WorkoutPlan";

import ExerciseMetrics from "../features/workout/components/ExerciseMetrics";

import WorkoutSummary from "../features/workout/components/WorkoutSummary.jsx";

import {
  BicepsRepBar,
  BicepsLeftMetrics,
  BicepsRightMetrics,
} from "../features/workout/components/BicepsWorkoutHud.jsx";

import {
  SquatRepBar,
  SquatLeftMetrics,
  SquatRightMetrics,
} from "../features/workout/components/SquatWorkoutHud.jsx";

import {
  PushupRepBar,
  PushupLeftMetrics,
  PushupRightMetrics,
} from "../features/workout/components/PushupWorkoutHud.jsx";

import {
  ShoulderPressRepBar,
  ShoulderPressLeftMetrics,
  ShoulderPressRightMetrics,
} from "../features/workout/components/ShoulderPressWorkoutHud.jsx";

import { BICEPS_CURL_LIMITS } from "../features/workout/detectors/BicepsCurlDetector.js";

import { DEFAULT_WORKOUT_PLAN } from "../features/workout/workoutConfig";

import usePoseDetection from "../features/workout/hooks/usePoseDetection";

import useWorkoutSession from "../features/workout/hooks/useWorkoutSession.js";


export default function LiveWorkoutPage() {

  // ==========================================
  // REFERENCES
  // ==========================================

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const videoUrlRef = useRef(null);
  const requestIdRef = useRef(0);


  // ==========================================
  // STATE
  // ==========================================

  const [mode, setMode] = useState("live");
  const [cameraOn, setCameraOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [videoName, setVideoName] = useState("");

  const [workoutPlan, setWorkoutPlan] = useState({
    ...DEFAULT_WORKOUT_PLAN,
  });

  const [sourceVersion, setSourceVersion] = useState(0);

  const [videoAspectRatio, setVideoAspectRatio] = useState(null);


  // ==========================================
  // SELECTED EXERCISE
  // ==========================================

  const isBicepsCurl =
    workoutPlan.exerciseId === "biceps_curl";

  const isSquat =
    workoutPlan.exerciseId === "squat";

  const isPushup =
    workoutPlan.exerciseId === "pushup";

  const isShoulderPress =
    workoutPlan.exerciseId === "shoulder_press";

  const hasExerciseHud =
    isBicepsCurl ||
    isSquat ||
    isPushup ||
    isShoulderPress;


  // ==========================================
  // VIDEO ASPECT RATIO
  // ==========================================

  useEffect(() => {

    const video = videoRef.current;

    if (!video) return;

    function updateAspectRatio() {

      const { videoWidth, videoHeight } = video;

      if (videoWidth > 0 && videoHeight > 0) {

        setVideoAspectRatio(
          videoWidth / videoHeight
        );
      }
    }

    video.addEventListener(
      "loadedmetadata",
      updateAspectRatio
    );

    video.addEventListener(
      "resize",
      updateAspectRatio
    );

    return () => {

      video.removeEventListener(
        "loadedmetadata",
        updateAspectRatio
      );

      video.removeEventListener(
        "resize",
        updateAspectRatio
      );
    };

  }, []);


  // ==========================================
  // AI POSE DETECTION
  // ==========================================

  const {
    status: poseStatus,
    poseDetected,
    landmarkCount,
    inferenceTime,
    exerciseMetrics,
    error: poseError,
  } = usePoseDetection({

    videoRef,
    canvasRef,

    enabled:
      mode === "live"
        ? cameraOn
        : Boolean(videoName),

    sourceVersion,

    exerciseId: workoutPlan.exerciseId,

  });


  // ==========================================
  // WORKOUT SESSION TRACKING
  // ==========================================

  const {
    workoutSummary,
    isSessionActive,
    elapsedSeconds,
    startSession,
    pauseSession,
    finishSession,
    discardSession,
    clearSummary,
  } = useWorkoutSession();


  const durationSeconds = isSessionActive
    ? elapsedSeconds
    : 0;


  // ==========================================
  // RELEASE CAMERA AND VIDEO RESOURCES
  // ==========================================

  const releaseMedia = useCallback(() => {

    // Invalidate pending camera requests.

    requestIdRef.current += 1;

    // Stop webcam tracks.

    if (streamRef.current) {

      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    // Clear video element.

    if (videoRef.current) {

      videoRef.current.pause();

      videoRef.current.srcObject = null;

      videoRef.current.removeAttribute("src");

      videoRef.current.load();
    }

    // Release uploaded video URL.

    if (videoUrlRef.current) {

      URL.revokeObjectURL(videoUrlRef.current);

      videoUrlRef.current = null;
    }

  }, []);


  // ==========================================
  // CLEANUP WHEN LEAVING WORKOUT PAGE
  // ==========================================

  useEffect(() => {

    return () => {

      releaseMedia();
    };

  }, [releaseMedia]);


  // ==========================================
  // RESET MEDIA STATE
  // ==========================================

  function resetMedia() {

    // Preserve workout details before resetting
    // the camera and repetition counter.

    finishSession(exerciseMetrics?.reps ?? 0);

    releaseMedia();

    setSourceVersion(
      (previousVersion) => previousVersion + 1
    );

    setVideoAspectRatio(null);
    setCameraOn(false);
    setVideoName("");
    setLoading(false);
    setError("");
  }


  // ==========================================
  // SWITCH WORKOUT MODE
  // ==========================================

  function changeMode(nextMode) {

    if (nextMode === mode) {
      return;
    }

    resetMedia();

    setMode(nextMode);
  }


  // ==========================================
  // START LIVE CAMERA
  // ==========================================

  async function startCamera() {

    resetMedia();

    setLoading(true);

    const requestId = requestIdRef.current;

    try {

      if (!navigator.mediaDevices?.getUserMedia) {

        throw new Error("Camera API unavailable");
      }

      const stream =
        await navigator.mediaDevices.getUserMedia({

          video: {
            facingMode: "user",
          },

          audio: false,

        });

      // Stop stale camera requests.

      if (requestId !== requestIdRef.current) {

        stream.getTracks().forEach(
          (track) => track.stop()
        );

        return;
      }

      streamRef.current = stream;

      if (videoRef.current) {

        videoRef.current.srcObject = stream;
      }

      setCameraOn(true);

    } catch (err) {

      if (requestId !== requestIdRef.current) {
        return;
      }

      resetMedia();

      setError(
        err.name === "NotAllowedError"

          ? "Camera permission denied. Allow camera access in your browser."

          : "Could not start camera. Check your device and permissions."
      );

    } finally {

      if (requestId === requestIdRef.current) {

        setLoading(false);
      }
    }
  }


  // ==========================================
  // STOP LIVE CAMERA
  // ==========================================

  function stopCamera() {

    resetMedia();
  }


  // ==========================================
  // SELECT WORKOUT VIDEO
  // ==========================================

  function handleVideoUpload(event) {

    const file = event.target.files?.[0];

    // Allow the same file to be selected again.

    event.target.value = "";

    if (!file) {
      return;
    }

    // Basic video file validation.

    const isVideo =
      file.type.startsWith("video/") ||
      (
        !file.type &&
        /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name)
      );

    if (!isVideo) {

      setError("Please select a valid video file.");

      return;
    }

    if (file.size === 0) {

      setError("The selected video is empty.");

      return;
    }

    // Release previous video or camera.

    resetMedia();

    try {

      const videoUrl = URL.createObjectURL(file);

      videoUrlRef.current = videoUrl;

      if (videoRef.current) {

        videoRef.current.src = videoUrl;

        videoRef.current.load();
      }

      setVideoName(file.name);

    } catch {

      resetMedia();

      setError("Could not load the selected video.");
    }
  }


  // ==========================================
  // HANDLE UNSUPPORTED VIDEO FORMATS
  // ==========================================

  function handleVideoError() {

    if (
      videoUrlRef.current &&
      videoRef.current?.error
    ) {

      resetMedia();

      setError(
        "This video could not be played. Try an MP4 or WebM video."
      );
    }
  }


  // ==========================================
  // REMOVE UPLOADED VIDEO
  // ==========================================

  function removeVideo() {

    resetMedia();
  }


  // ==========================================
  // START OR RESUME WORKOUT SESSION
  // ==========================================

  function handleWorkoutPlaying(event) {

    const video = event.currentTarget;

    if (
      video.paused ||
      video.ended ||
      video.seeking
    ) {
      return;
    }

    if (mode === "live" && !streamRef.current) {
      return;
    }

    if (mode === "upload" && !videoUrlRef.current) {
      return;
    }

    startSession(workoutPlan, mode);
  }


  // ==========================================
  // PAUSE UPLOADED VIDEO TIMER
  // ==========================================

  function handleWorkoutPaused() {

    if (mode === "upload") {

      pauseSession();
    }
  }


  // ==========================================
  // FINISH WORKOUT SESSION
  // ==========================================

  function handleWorkoutEnded() {

    finishSession(exerciseMetrics?.reps ?? 0);
  }


  // ==========================================
  // HANDLE VIDEO SEEKING
  // ==========================================

  function handleWorkoutSeeking() {

    if (mode === "upload") {

      discardSession();
    }
  }


  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (

    <section className="workout-page fv-live-redesign">

      {/* Hero Heading */}

      <div className="hero-content">

        <div className="ai-badge">

          <span className="live-dot"></span>

          AI-POWERED FITNESS

        </div>

        <h1 className="hero-heading">

          Your Camera Is Now

          <br />

          <span className="highlight">

            Your Gym Coach.

          </span>

        </h1>

        <p className="hero-description">

          Train smarter. Move better. Get stronger.

        </p>

      </div>


      {/* Workout Configuration */}

      <WorkoutPlan

        plan={workoutPlan}

        onChange={setWorkoutPlan}

        disabled={
          loading ||
          cameraOn ||
          Boolean(videoName)
        }

      />


      {/* Workout Panel */}

      <div
        className={`workout-panel${
          hasExerciseHud
            ? " fv-workout-panel--biceps"
            : ""
        }`}
      >

        {/* Workout Mode Selection */}

        <div

          className="workout-mode-selector"

          role="group"

          aria-label="Workout video source"

        >

          <button

            type="button"

            className={`workout-mode-button ${
              mode === "live" ? "active" : ""
            }`}

            aria-pressed={mode === "live"}

            onClick={() => changeMode("live")}

          >

            <Video size={20} />

            Live Camera

          </button>


          <button

            type="button"

            className={`workout-mode-button ${
              mode === "upload" ? "active" : ""
            }`}

            aria-pressed={mode === "upload"}

            onClick={() => changeMode("upload")}

          >

            <Upload size={20} />

            Upload Video

          </button>

        </div>


        {/* =====================================
            STICKY REP COUNTERS AND TIMER
        ===================================== */}

        {isBicepsCurl && (

          <BicepsRepBar

            reps={exerciseMetrics?.reps ?? 0}

            plan={workoutPlan}

            tracking={Boolean(exerciseMetrics?.tracking)}

            correctForm={
              exerciseMetrics?.isCorrectForm === true
            }

            formUnavailable={
              exerciseMetrics?.swingStatus === "N/A" &&
              exerciseMetrics?.shoulderStatus !== "ELBOW DRIFTING"
            }

            cancelled={
              (exerciseMetrics?.badFormFrames ?? 0) >=
              BICEPS_CURL_LIMITS.badFormFrameLimit
            }

            durationSeconds={durationSeconds}

          />

        )}


        {isSquat && (

          <SquatRepBar

            metrics={exerciseMetrics}

            plan={workoutPlan}

            durationSeconds={durationSeconds}

          />

        )}


        {isPushup && (

          <PushupRepBar

            metrics={exerciseMetrics}

            plan={workoutPlan}

            durationSeconds={durationSeconds}

          />

        )}


        {isShoulderPress && (

          <ShoulderPressRepBar

            metrics={exerciseMetrics}

            plan={workoutPlan}

            durationSeconds={durationSeconds}

          />

        )}


        {/* =====================================
            CAMERA AND EXERCISE METRICS
        ===================================== */}

        <div
          className={`fv-camera-layout${
            hasExerciseHud
              ? " fv-camera-layout--biceps"
              : ""
          }`}
        >

          {/* Left Side Metrics */}

          {isBicepsCurl && (

            <BicepsLeftMetrics

              tracking={Boolean(exerciseMetrics?.tracking)}

              elbowAngle={exerciseMetrics?.elbowAngle}

              shoulderStatus={exerciseMetrics?.shoulderStatus}

            />

          )}


          {isSquat && (

            <SquatLeftMetrics

              metrics={exerciseMetrics}

            />

          )}


          {isPushup && (

            <PushupLeftMetrics

              metrics={exerciseMetrics}

            />

          )}


          {isShoulderPress && (

            <ShoulderPressLeftMetrics

              metrics={exerciseMetrics}

            />

          )}


          {/* Camera Center */}

          <div className="fv-camera-center">

            <div

              className={`camera-preview pose-preview ${
                mode === "upload" ? "upload-preview" : ""
              }`}

              style={
                hasExerciseHud && videoAspectRatio
                  ? { aspectRatio: videoAspectRatio }
                  : undefined
              }

            >

              <video

                ref={videoRef}

                autoPlay={mode === "live"}

                playsInline

                muted={mode === "live"}

                onPlaying={handleWorkoutPlaying}

                onPause={handleWorkoutPaused}

                onEnded={handleWorkoutEnded}

                onSeeking={handleWorkoutSeeking}

                onSeeked={handleWorkoutPlaying}

                controls={
                  mode === "upload" &&
                  Boolean(videoName)
                }

                onError={handleVideoError}

                className={`camera-video ${
                  mode === "upload"
                    ? "uploaded-video"
                    : ""
                }`}

              />


              <canvas

                ref={canvasRef}

                className="pose-overlay"

                aria-hidden="true"

              />


              {/* Live Camera Placeholder */}

              {mode === "live" && !cameraOn && (

                <div className="camera-placeholder">

                  <Camera size={48} />

                  <h3>Camera is off</h3>

                  <p>

                    Enable your camera to preview
                    your workout.

                  </p>

                </div>

              )}


              {/* Upload Video Placeholder */}

              {mode === "upload" && !videoName && (

                <div className="camera-placeholder">

                  <FileVideo size={48} />

                  <h3>No video selected</h3>

                  <p>

                    Choose a prerecorded workout video
                    from your device.

                  </p>

                </div>

              )}

            </div>

          </div>


          {/* Right Side Metrics */}

          {isBicepsCurl && (

            <BicepsRightMetrics

              tracking={Boolean(exerciseMetrics?.tracking)}

              stage={exerciseMetrics?.stage}

              side={exerciseMetrics?.side}

            />

          )}


          {isSquat && (

            <SquatRightMetrics

              metrics={exerciseMetrics}

            />

          )}


          {isPushup && (

            <PushupRightMetrics

              metrics={exerciseMetrics}

            />

          )}


          {isShoulderPress && (

            <ShoulderPressRightMetrics

              metrics={exerciseMetrics}

            />

          )}

        </div>


        {/* =====================================
            AI POSE DETECTION STATUS
        ===================================== */}

        <div className="pose-status-panel">

          <div className="pose-status-item">

            <span>AI Model</span>

            <strong
              className={`pose-status-value ${poseStatus}`}
            >

              {poseStatus === "idle"
                ? "Inactive"
                : poseStatus === "loading"
                  ? "Loading..."
                  : poseStatus === "ready"
                    ? "Ready"
                    : "Error"}

            </strong>

          </div>


          <div className="pose-status-item">

            <span>Body Detection</span>

            <strong
              className={`pose-status-value ${
                poseDetected ? "ready" : "waiting"
              }`}
            >

              {poseDetected
                ? "Pose Detected"
                : "No Pose Detected"}

            </strong>

          </div>


          <div className="pose-status-item">

            <span>Landmarks</span>

            <strong>{landmarkCount} / 33</strong>

          </div>


          <div className="pose-status-item">

            <span>Inference Time</span>

            <strong>

              {inferenceTime > 0
                ? `${inferenceTime.toFixed(2)} ms`
                : "--"}

            </strong>

          </div>

        </div>


        {poseError && (

          <p className="error-message" role="alert">

            {poseError}

          </p>

        )}


        {/* =====================================
            LIVE CAMERA ACTIONS
        ===================================== */}

        {mode === "live" && (

          <div className="camera-actions">

            {!cameraOn ? (

              <button

                type="button"

                className="primary-button"

                onClick={startCamera}

                disabled={loading}

              >

                <Camera size={18} />

                {loading
                  ? "Starting..."
                  : "Start Camera"}

              </button>

            ) : (

              <button

                type="button"

                className="secondary-button"

                onClick={stopCamera}

              >

                <CameraOff size={18} />

                Stop Camera

              </button>

            )}

          </div>

        )}


        {/* =====================================
            UPLOAD VIDEO ACTIONS
        ===================================== */}

        {mode === "upload" && (

          <>

            <input

              ref={fileInputRef}

              type="file"

              accept="video/*"

              onChange={handleVideoUpload}

              hidden

            />


            <div className="camera-actions">

              <button

                type="button"

                className="primary-button"

                onClick={() =>
                  fileInputRef.current?.click()
                }

              >

                <Upload size={18} />

                {videoName
                  ? "Change Video"
                  : "Choose Video"}

              </button>


              {videoName && (

                <button

                  type="button"

                  className="secondary-button"

                  onClick={removeVideo}

                >

                  <X size={18} />

                  Remove Video

                </button>

              )}

            </div>


            {videoName && (

              <div className="uploaded-file-info">

                <FileVideo size={20} />

                <span>{videoName}</span>

              </div>

            )}


            <p className="video-format-note">

              Recommended formats: MP4 and WebM.
              Playback depends on browser support.

            </p>

          </>

        )}


        {/* Error Message */}

        {error && (

          <p className="error-message" role="alert">

            {error}

          </p>

        )}


        {/* =====================================
            AI TEXT AND VOICE FEEDBACK
        ===================================== */}

        <ExerciseMetrics

          exerciseId={workoutPlan.exerciseId}

          metrics={exerciseMetrics}

          plan={workoutPlan}

          active={
            poseStatus === "ready" &&
            (
              mode === "live"
                ? cameraOn
                : Boolean(videoName)
            )
          }

          videoRef={videoRef}

          sourceVersion={sourceVersion}

        />


        {/* =====================================
            PROFESSIONAL WORKOUT SUMMARY — NEW
        ===================================== */}

        {workoutSummary && (

          <WorkoutSummary

            key={`${workoutSummary.started_at}-${workoutSummary.ended_at}`}

            summary={workoutSummary}

            onClose={clearSummary}

          />

        )}


        {/* =====================================
            PRIVACY AND INFORMATION
        ===================================== */}

        <div className="fo-workout-information">

          {/* Privacy Protection */}

          <div className="fo-info-card">

            <div className="fo-info-icon">

              <ShieldCheck
                size={24}
                strokeWidth={1.8}
              />

            </div>

            <div className="fo-info-content">

              <h3>Your Workout. Your Privacy.</h3>

              <p>

                Your camera and workout videos stay
                on your device.

              </p>

            </div>

          </div>


          {/* Intelligent Movement Tracking */}

          <div className="fo-info-card">

            <div className="fo-info-icon">

              <ScanLine
                size={24}
                strokeWidth={1.8}
              />

            </div>

            <div className="fo-info-content">

              <h3>Intelligent Movement Tracking</h3>

              <p>

                Real-time pose detection and automatic rep counting
                for dumbbell biceps curls, squats, push-ups and
                shoulder presses, with exercise-specific coaching.

              </p>

            </div>

          </div>

        </div>

      </div>

    </section>

  );
}
