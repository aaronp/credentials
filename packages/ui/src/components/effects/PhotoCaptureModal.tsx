import { useEffect, useRef, useState } from 'react';

function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

type Props = {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onCapture: (dataUrl: string) => void;
};

export function PhotoCaptureModal({ open, onClose, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) {
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
      return;
    }
    setErr('');
    setReady(false);
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 720, height: 540, facingMode: 'user' },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setReady(true);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Couldn't access the camera.");
      }
    })();
    return () => {
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
    };
  }, [open]);

  const snap = () => {
    const v = videoRef.current;
    if (!v) return;
    const w = v.videoWidth || 720;
    const h = v.videoHeight || 540;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, w, h);
    const url = canvas.toDataURL('image/jpeg', 0.82);
    onCapture(url);
    onClose();
  };

  if (!open) return null;
  return (
    <div className="vc-scrim" onClick={onClose}>
      <div className="vc-modal pc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vc-head">
          <div>
            <div className="vc-eyebrow">Image style</div>
            <div className="vc-title">Take a photo</div>
          </div>
          <button type="button" className="ex-close" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 16 16">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="pc-stage">
          <video ref={videoRef} muted playsInline autoPlay className="pc-video" />
          {err && <div className="vc-err">{err}</div>}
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
