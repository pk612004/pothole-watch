import { useEffect, useRef, useState } from 'react';

/**
 * DepthMeasurement
 *
 * HOW DEPTH IS DERIVED (read this before touching the math below):
 *
 * A single ordinary 2D photo has no absolute scale — a phone camera
 * cannot, by itself, tell you that a dark patch in an image is
 * "8 cm deep" versus "80 cm deep" and 2 m away, because it has no
 * independent notion of real-world distance. True depth-from-camera
 * requires either (a) a hardware depth/LiDAR sensor, (b) stereo/
 * multi-view triangulation, or (c) a known real-world reference
 * placed in the same frame to establish a pixel-to-centimeter scale.
 *
 * This component implements option (c): "reference-object scale
 * measurement". The user places an object of known length (a ruler,
 * a card, a stick marked at a known height) vertically in the
 * pothole so it spans from the road surface down to the bottom,
 * photographs it, and then marks:
 *   1) two points on the reference object a known distance apart
 *      (this fixes a pixel→cm scale for that photo), and
 *   2) the road-surface point and the pothole-bottom point along
 *      that same object.
 * Depth = (pixel distance between the two measurement points) ÷
 *         (pixel distance between the two reference points) ×
 *         (known reference length in cm).
 *
 * This is a real geometric estimate, not a random or simulated
 * number — but it is still an ESTIMATE. Camera angle, lens
 * distortion, and how precisely the reference object is placed and
 * clicked all introduce error. It is labelled "estimated" throughout
 * the UI for that reason. A tape measure read by hand (the "Manual
 * entry" tab) will usually be more accurate than the photo method,
 * and should be preferred when practical.
 *
 * A note on phone AR/LiDAR depth sensing: some recent Android
 * devices expose a WebXR "depth-sensing" feature that can provide
 * real per-pixel depth inside an AR session. It is detected below
 * (see `arDepthSupported`) and surfaced to the user, but a full
 * WebXR AR capture flow is a substantial addition (immersive
 * session, 3D anchors, a rendering loop) that is out of scope for
 * this version — it is called out here rather than faked.
 */

const STAGE_EMPTY = 'empty';
const STAGE_LIVE = 'live';
const STAGE_CAPTURED = 'captured';

export default function DepthMeasurement({ onConfirm }) {
  const [tab, setTab] = useState('photo'); // 'photo' | 'manual'

  // ---- manual entry ----
  const [manualDepth, setManualDepth] = useState('');

  // ---- photo/reference-scale flow ----
  const [stage, setStage] = useState(STAGE_EMPTY);
  const [imageSrc, setImageSrc] = useState(null);
  const [refPoints, setRefPoints] = useState([]); // up to 2 {x,y}
  const [refLengthCm, setRefLengthCm] = useState(8.56); // default: bank-card long edge
  const [depthPoints, setDepthPoints] = useState([]); // up to 2 {x,y}
  const [cameraError, setCameraError] = useState(null);
  const [arDepthSupported, setArDepthSupported] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const stageRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    if (navigator.xr && navigator.xr.isSessionSupported) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((supported) => {
          if (!cancelled) setArDepthSupported(!!supported);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function startCamera() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setStage(STAGE_LIVE);
      // Wait a tick for the <video> element to mount.
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 0);
    } catch (err) {
      console.error(err);
      setCameraError(
        'Could not access the camera (permission denied or no camera available). You can upload a photo instead, or use manual entry.'
      );
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setImageSrc(canvas.toDataURL('image/jpeg', 0.9));
    stopStream();
    setStage(STAGE_CAPTURED);
    resetPoints();
  }

  function handleUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result);
      setStage(STAGE_CAPTURED);
      resetPoints();
    };
    reader.readAsDataURL(file);
  }

  function resetPoints() {
    setRefPoints([]);
    setDepthPoints([]);
  }

  function retake() {
    setImageSrc(null);
    setStage(STAGE_EMPTY);
    resetPoints();
    stopStream();
  }

  function handleStageClick(e) {
    if (stage !== STAGE_CAPTURED) return;
    const rect = stageRef.current.getBoundingClientRect();
    const point = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (refPoints.length < 2) {
      setRefPoints((prev) => [...prev, point]);
    } else if (depthPoints.length < 2) {
      setDepthPoints((prev) => [...prev, point]);
    }
  }

  function pixelDist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  const hasReference = refPoints.length === 2;
  const hasDepthPoints = depthPoints.length === 2;
  const refPixelLength = hasReference ? pixelDist(refPoints[0], refPoints[1]) : 0;
  const depthPixelLength = hasDepthPoints ? pixelDist(depthPoints[0], depthPoints[1]) : 0;

  const estimatedDepth =
    hasReference && hasDepthPoints && refPixelLength > 0 && refLengthCm > 0
      ? (depthPixelLength / refPixelLength) * refLengthCm
      : null;

  function currentStepLabel() {
    if (stage !== STAGE_CAPTURED) return null;
    if (refPoints.length < 2) {
      return refPoints.length === 0
        ? 'Step 1 of 2: tap one end of your reference object (e.g. top of the ruler).'
        : 'Step 1 of 2: now tap the other end of the reference object.';
    }
    if (depthPoints.length < 2) {
      return depthPoints.length === 0
        ? 'Step 2 of 2: tap the road-surface level (rim of the pothole).'
        : 'Step 2 of 2: now tap the bottom of the pothole.';
    }
    return null;
  }

  function confirmPhotoDepth() {
    if (estimatedDepth == null) return;
    onConfirm(Number(estimatedDepth.toFixed(1)), 'photo-reference', imageSrc);
  }

  function confirmManualDepth() {
    const val = parseFloat(manualDepth);
    if (!Number.isFinite(val) || val < 0) return;
    onConfirm(Number(val.toFixed(1)), 'manual');
  }

  return (
    <div>
      <div className="tabs">
        <button
          type="button"
          className={`tab ${tab === 'photo' ? 'is-active' : ''}`}
          onClick={() => setTab('photo')}
        >
          Photo + reference scale
        </button>
        <button
          type="button"
          className={`tab ${tab === 'manual' ? 'is-active' : ''}`}
          onClick={() => setTab('manual')}
        >
          Manual entry
        </button>
      </div>

      {tab === 'manual' && (
        <div>
          <p className="helper-text" style={{ marginTop: 0 }}>
            Measure the pothole with a tape measure or ruler and enter the depth directly. This
            is usually the most accurate option.
          </p>
          <div className="number-input-row">
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="e.g. 6.5"
              value={manualDepth}
              onChange={(e) => setManualDepth(e.target.value)}
            />
            <span>cm</span>
          </div>
          <div className="depth-tool__controls">
            <button
              type="button"
              className="btn btn-primary btn-block"
              disabled={!manualDepth || parseFloat(manualDepth) < 0}
              onClick={confirmManualDepth}
            >
              Use this depth
            </button>
          </div>
        </div>
      )}

      {tab === 'photo' && (
        <div>
          <p className="helper-text" style={{ marginTop: 0 }}>
            Place a ruler or object of known length vertically in the pothole, touching the
            bottom, then photograph it. This gives an <strong>estimate</strong>, not a lab-grade
            measurement — accuracy depends on camera angle and how precisely you mark the points.
          </p>

          {arDepthSupported && (
            <div className="helper-text">
              Your browser reports AR depth-sensing support, but that capture flow isn't built
              into this version yet — use the reference-scale method below instead.
            </div>
          )}

          <div className="depth-tool__stage" ref={stageRef} onClick={handleStageClick}>
            {stage === STAGE_EMPTY && (
              <div className="depth-tool__empty">
                No photo yet. Use the camera or upload one below.
              </div>
            )}
            {stage === STAGE_LIVE && <video ref={videoRef} muted playsInline />}
            {stage === STAGE_CAPTURED && imageSrc && (
              <>
                <img src={imageSrc} alt="Captured pothole with reference object" draggable={false} />
                <PointOverlay refPoints={refPoints} depthPoints={depthPoints} />
              </>
            )}
          </div>

          {cameraError && <div className="error-text">{cameraError}</div>}

          {stage === STAGE_EMPTY && (
            <div className="depth-tool__controls">
              <button type="button" className="btn btn-outline" onClick={startCamera}>
                📷 Open camera
              </button>
              <button type="button" className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
                Upload photo
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleUpload}
              />
            </div>
          )}

          {stage === STAGE_LIVE && (
            <div className="depth-tool__controls">
              <button type="button" className="btn btn-primary" onClick={capturePhoto}>
                Capture
              </button>
              <button type="button" className="btn btn-outline" onClick={retake}>
                Cancel
              </button>
            </div>
          )}

          {stage === STAGE_CAPTURED && (
            <>
              {currentStepLabel() && (
                <div className="depth-tool__step">
                  <strong>{currentStepLabel()}</strong>
                </div>
              )}

              {hasReference && (
                <div className="field-group" style={{ marginTop: 10, marginBottom: 0 }}>
                  <label className="field-label">Known reference length</label>
                  <div className="number-input-row">
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={refLengthCm}
                      onChange={(e) => setRefLengthCm(parseFloat(e.target.value) || 0)}
                    />
                    <span>cm (the real length between your two reference points)</span>
                  </div>
                </div>
              )}

              {estimatedDepth != null && (
                <div className="depth-summary" style={{ marginTop: 12 }}>
                  <div>
                    <div className="depth-summary__value">{estimatedDepth.toFixed(1)} cm</div>
                    <div className="depth-summary__meta">Estimated depth — photo &amp; reference scale</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <button type="button" className="btn btn-outline" onClick={resetPoints}>
                      Recalculate
                    </button>
                  </div>
                </div>
              )}

              <div className="depth-tool__controls">
                <button type="button" className="btn btn-outline" onClick={retake}>
                  Retake photo
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={estimatedDepth == null}
                  onClick={confirmPhotoDepth}
                >
                  Confirm depth
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Draws small markers over the clicked reference/depth points, purely visual. */
function PointOverlay({ refPoints, depthPoints }) {
  const allPoints = [
    ...refPoints.map((p) => ({ ...p, color: '#f5b700' })),
    ...depthPoints.map((p) => ({ ...p, color: '#e03131' })),
  ];

  return (
    <svg
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      {refPoints.length === 2 && (
        <line
          x1={refPoints[0].x}
          y1={refPoints[0].y}
          x2={refPoints[1].x}
          y2={refPoints[1].y}
          stroke="#f5b700"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      )}
      {depthPoints.length === 2 && (
        <line
          x1={depthPoints[0].x}
          y1={depthPoints[0].y}
          x2={depthPoints[1].x}
          y2={depthPoints[1].y}
          stroke="#e03131"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      )}
      {allPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="6" fill={p.color} stroke="#fff" strokeWidth="2" />
      ))}
    </svg>
  );
}
