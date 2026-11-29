import {
  CircleCheck,
  Scan,
  TriangleAlert,
  Volume2,
  VolumeX,
} from "lucide-react";

import useVoiceFeedback from "../hooks/useVoiceFeedback.js";
import "../../../styles/voice-feedback.css";

export default function WorkoutCoach({
  message,
  type,
  status,
  active,
  videoRef,
  sourceVersion,
}) {

  // Speak only red warnings.
  const priority = type === "error";

  const {
    enabled,
    available,
    supported,
    error,
    toggleVoice,
  } = useVoiceFeedback({
    message,
    priority,
    active,
    videoRef,
    sourceVersion,
  });

  const Icon =
    type === "error"
      ? TriangleAlert
      : type === "success"
        ? CircleCheck
        : Scan;

  const voiceOn = enabled && available;

  return (
    <div className={`fv-coach-message ${type}`}>

      <div className="fv-coach-heading fv-coach-heading--voice">

        <Icon size={20} aria-hidden="true" />

        <h3>AI Personal Coach</h3>

        <span className="fv-coach-status">
          {status}
        </span>

        <button
          type="button"
          className={`fv-voice-toggle${voiceOn ? " active" : ""}`}
          onClick={toggleVoice}
          disabled={!available && !enabled}
          aria-pressed={voiceOn}
          title={
            available
              ? "Toggle local voice feedback"
              : "Local English voice unavailable"
          }
        >

          {voiceOn ? (
            <Volume2 size={17} aria-hidden="true" />
          ) : (
            <VolumeX size={17} aria-hidden="true" />
          )}

          {voiceOn ? "Voice ON" : "Voice OFF"}

        </button>

      </div>

      <p>{message}</p>

      {!available && (
        <small className="fv-voice-notice">
          {supported
            ? "No local English voice available."
            : "Voice feedback is not supported."}
        </small>
      )}

      {error && (
        <small className="fv-voice-notice" role="status">
          {error}
        </small>
      )}

    </div>
  );
}