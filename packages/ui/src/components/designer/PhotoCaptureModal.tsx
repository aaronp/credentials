import { useEffect, useRef, useState } from 'react';
import { compressDataUrl } from '../card/artwork/card-image-utils.js';

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function PhotoCaptureModal({
  open,
  onClose,
  onCapture,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onCapture: (dataUrl: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const stop = () => {
      for (const track of streamRef.current?.getTracks() ?? []) {
        track.stop();
      }
      streamRef.current = null;
    };

    if (!open) {
      stop();
      return;
    }

    setError('');
    setReady(false);

    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 720, height: 540, facingMode: 'user' },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setReady(true);
      } catch (captureError) {
        setError(captureError instanceof Error ? captureError.message : "Couldn't access the camera.");
      }
    })();

    return stop;
  }, [open]);

  const snap = () => {
    const video = videoRef.current;
    if (!video) return;
    const width = video.videoWidth || 720;
    const height = video.videoHeight || 540;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    void compressDataUrl(canvas.toDataURL('image/jpeg', 0.82)).then((dataUrl) => {
      onCapture(dataUrl);
      onClose();
    });
  };

  if (!open) return null;

  return (
    <div className="vc-scrim" onClick={onClose}>
      <div className="vc-modal pc-modal" onClick={(event) => event.stopPropagation()}>
        <div className="vc-head">
          <div>
            <div className="vc-eyebrow">Image style</div>
            <div className="vc-title">Take a photo</div>
          </div>
          <button type="button" className="ex-close" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div className="pc-stage">
          <video ref={videoRef} muted playsInline autoPlay className="pc-video" />
          {error && <div className="vc-err">{error}</div>}
        </div>
        <div className="vc-foot">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <div className="iw-spacer" />
          <button type="button" className="btn-primary" onClick={snap} disabled={!ready}>
            <span className="vc-rec-dot" /> Capture
          </button>
        </div>
      </div>
    </div>
  );
}
