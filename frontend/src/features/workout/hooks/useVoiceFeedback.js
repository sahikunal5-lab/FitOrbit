import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

const COOLDOWN = 2000;
const STABILITY_DELAY = 200;

// Select local English voice.
// Prefer Indian English.
function getLocalVoice() {
  const voices = window.speechSynthesis
    .getVoices()
    .filter(
      (voice) =>
        voice.localService === true &&
        /^en(?:[-_]|$)/i.test(voice.lang)
    );

  return (
    voices.find(
      (voice) =>
        voice.lang.toLowerCase().replace("_", "-") === "en-in"
    ) ??
    voices[0] ??
    null
  );
}

function isPlaying(video) {
  return Boolean(
    video &&
    !video.paused &&
    !video.ended &&
    !video.seeking &&
    video.readyState >= 2
  );
}

export default function useVoiceFeedback({
  message,
  priority,
  active,
  videoRef,
  sourceVersion,
}) {

  const [enabled, setEnabled] = useState(false);
  const [voice, setVoice] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");

  const enabledRef = useRef(false);
  const playbackRef = useRef(false);
  const utteranceRef = useRef(null);

  const lastSpeech = useRef({
    message: "",
    time: -Infinity,
    priority: false,
  });

  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

  // ==========================================
  // STOP SPEECH
  // ==========================================

  const stop = useCallback(() => {
    if (!supported || !utteranceRef.current) return;

    utteranceRef.current = null;
    window.speechSynthesis.cancel();

  }, [supported]);

  // ==========================================
  // RESET SPEECH
  // ==========================================

  const reset = useCallback(() => {
    stop();

    lastSpeech.current = {
      message: "",
      time: -Infinity,
      priority: false,
    };

  }, [stop]);

  // ==========================================
  // LOAD LOCAL VOICES
  // ==========================================

  useEffect(() => {
    if (!supported) return;

    const synth = window.speechSynthesis;

    const load = () => setVoice(getLocalVoice());

    load();

    synth.addEventListener("voiceschanged", load);

    return () => {
      synth.removeEventListener("voiceschanged", load);
      stop();
    };

  }, [supported, stop]);

  // ==========================================
  // LIVE CAMERA AND VIDEO PLAYBACK
  // ==========================================

  useEffect(() => {
    const video = videoRef?.current;

    reset();

    function sync() {
      const running = Boolean(active && isPlaying(video));

      playbackRef.current = running;
      setPlaying(running);

      if (!running) reset();
    }

    function suspend() {
      playbackRef.current = false;
      setPlaying(false);
      reset();
    }

    const resumeEvents = [
      "playing",
      "seeked",
      "loadeddata",
      "canplay",
    ];

    const stopEvents = [
      "pause",
      "ended",
      "seeking",
      "emptied",
      "waiting",
      "error",
    ];

    sync();

    resumeEvents.forEach((event) =>
      video?.addEventListener(event, sync)
    );

    stopEvents.forEach((event) =>
      video?.addEventListener(event, suspend)
    );

    return () => {

      resumeEvents.forEach((event) =>
        video?.removeEventListener(event, sync)
      );

      stopEvents.forEach((event) =>
        video?.removeEventListener(event, suspend)
      );

      playbackRef.current = false;

      reset();
    };

  }, [active, videoRef, sourceVersion, reset]);

  // ==========================================
  // TEXT TO SPEECH
  // ==========================================

  const speak = useCallback(
    (text, important) => {

      // Speak only red warnings.
      if (!important) return;

      if (
        !supported ||
        !enabledRef.current ||
        !active ||
        !playbackRef.current ||
        !isPlaying(videoRef?.current) ||
        !text
      ) {
        return;
      }

      const localVoice = getLocalVoice();

      // Never use a cloud voice.
      if (!localVoice) {
        enabledRef.current = false;
        setEnabled(false);
        setVoice(null);
        reset();
        return;
      }

      stop();

      const utterance =
        new window.SpeechSynthesisUtterance(text);

      utterance.voice = localVoice;
      utterance.lang = localVoice.lang;
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.volume = 1;

      utteranceRef.current = utterance;

      function fail() {
        if (utteranceRef.current !== utterance) return;

        utteranceRef.current = null;
        enabledRef.current = false;

        setEnabled(false);
        setError("Voice unavailable. Try Voice ON again.");
      }

      utterance.onend = () => {
        if (utteranceRef.current === utterance) {
          utteranceRef.current = null;
        }
      };

      utterance.onerror = fail;

      lastSpeech.current = {
        message: text,
        time: performance.now(),
        priority: important,
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        fail();
      }
    },

    [supported, active, videoRef, stop, reset]
  );

  // ==========================================
  // SPEAK ONLY DIFFERENT RED WARNINGS
  // ==========================================

  useEffect(() => {

    // Green and waiting feedback remain silent.
    if (!priority) {
      stop();

      // Allow the same mistake to be spoken again
      // after the user corrects their form.
      lastSpeech.current.message = "";

      return;
    }

    if (
      !enabled ||
      !active ||
      !playing ||
      !voice ||
      !message
    ) {
      stop();
      return;
    }

    const previous = lastSpeech.current;

    // Prevent repeated warnings.
    if (previous.message === message) return;

    const urgent = priority && !previous.priority;

    const remaining = Math.max(
      0,
      COOLDOWN - (performance.now() - previous.time)
    );

    const delay = urgent
      ? STABILITY_DELAY
      : Math.max(STABILITY_DELAY, remaining);

    const timer = window.setTimeout(() => {
      if (lastSpeech.current.message !== message) {
        speak(message, priority);
      }
    }, delay);

    return () => window.clearTimeout(timer);

  }, [
    enabled,
    active,
    playing,
    voice,
    message,
    priority,
    sourceVersion,
    videoRef,
    speak,
    stop,
  ]);

  // ==========================================
  // VOICE ON / OFF
  // ==========================================

  function toggleVoice() {

    if (enabledRef.current) {
      enabledRef.current = false;
      setEnabled(false);
      reset();
      return;
    }

    if (!supported || !voice) return;

    setError("");

    reset();

    enabledRef.current = true;
    setEnabled(true);

    // Only speaks if the current feedback is red.
    speak(message, priority);
  }

  return {
    enabled,
    available: supported && Boolean(voice),
    supported,
    error,
    toggleVoice,
  };
}