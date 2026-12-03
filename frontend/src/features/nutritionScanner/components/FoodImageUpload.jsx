import { useEffect, useRef, useState } from "react";
import { ImagePlus, UploadCloud, X, FileImage, CircleAlert } from "lucide-react";

const MAX_BYTES = 3 * 1024 * 1024;
const ACCEPT = ".jpg,.jpeg,.png,.webp,.bmp,.gif,.tif,.tiff,.avif";
const FORMATS = /\.(jpe?g|png|webp|bmp|gif|tiff?|avif)$/i;
const MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/bmp", "image/x-ms-bmp", "image/gif", "image/tiff", "image/avif"]);

export default function FoodImageUpload({ image, onChange, disabled }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  // The preview is local only. Release its URL whenever the file changes.
  useEffect(() => {
    if (!image) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    setPreviewFailed(false);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  function selectFiles(files) {
    if (disabled || !files?.length) return;
    if (files.length !== 1) {
      setError("Please select one image at a time.");
      return;
    }
    const file = files[0];
    if (!file.size) {
      setError("This image is empty. Choose another file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Choose an image no larger than 3 MB.");
      return;
    }
    if (!FORMATS.test(file.name) && !MIME_TYPES.has(file.type)) {
      setError("Choose a supported image format, such as JPG, PNG or WebP.");
      return;
    }
    setError("");
    onChange(file);
  }

  function removeImage() {
    setError("");
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="fo-ns-upload">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        disabled={disabled}
        className="fo-ns-file-input"
        tabIndex={-1}
        aria-label="Choose food image"
        onChange={(event) => {
          selectFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <div
        className={`fo-ns-dropzone${dragging ? " is-dragging" : ""}${image ? " has-image" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFiles(event.dataTransfer.files);
        }}
      >
        {image ? (
          <>
            {preview && !previewFailed ? (
              <img className="fo-ns-preview" src={preview} alt="Selected food for analysis" onError={() => setPreviewFailed(true)} />
            ) : (
              <div className="fo-ns-drop-content">
                <FileImage size={38} aria-hidden="true" />
                <strong>Image selected</strong>
                <span>Preview is unavailable for this file format.</span>
              </div>
            )}
            <button type="button" className="fo-ns-remove" aria-label="Remove selected image" disabled={disabled} onClick={removeImage}>
              <X size={17} />
            </button>
          </>
        ) : (
          <button type="button" className="fo-ns-drop-content fo-ns-browse" disabled={disabled} onClick={() => inputRef.current?.click()}>
            <span className="fo-ns-upload-icon"><ImagePlus size={29} /></span>
            <strong>Drop your food photo here</strong>
            <span>or click to browse files</span>
            <span className="fo-ns-format-tag">JPG, PNG, WebP & more · up to 3 MB</span>
          </button>
        )}
      </div>
      {image && (
        <div className="fo-ns-file-row">
          <FileImage size={19} aria-hidden="true" />
          <div className="fo-ns-file-name"><strong>{image.name}</strong><small>{(image.size / 1024).toFixed(0)} KB</small></div>
          <button type="button" className="fo-ns-text-button" disabled={disabled} onClick={() => inputRef.current?.click()}><UploadCloud size={15} /> Replace</button>
        </div>
      )}
      {error && <p className="fo-ns-inline-error" role="alert"><CircleAlert size={16} /> {error} {image ? "Your previous selection is unchanged." : ""}</p>}
    </div>
  );
}
