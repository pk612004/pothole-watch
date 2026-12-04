# Pothole Watch

A GPS-based pothole mapping app. Report potholes on a real OpenStreetMap map,
measure their depth, and let severity be calculated from that depth — all
persisted locally in the browser, no backend or API key required.

## Tech stack

- React 19 + Vite
- Leaflet + React-Leaflet 5, tiles from OpenStreetMap (no API key)
- Nominatim (OpenStreetMap) for place search
- Plain CSS (design tokens in `src/index.css`)
- `localStorage` for persistence (structured so a backend can replace it later)

## Run it locally

```bash
npm install
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`). For
geolocation and camera access to work, use `localhost` or an HTTPS URL —
browsers block both APIs on plain HTTP.

Build for production:

```bash
npm run build
npm run preview   # serve the production build locally
```

## How GPS works

`src/hooks/useGeolocation.js` wraps the browser's native
`navigator.geolocation.getCurrentPosition`. Clicking **Locate Me**:

1. Requests a one-time high-accuracy position from the browser.
2. On success, stores `{ latitude, longitude, accuracy }` in state and the
   map flies to that point with a distinct blue marker.
3. On failure, a specific message is shown for permission-denied,
   position-unavailable, and timeout — the app never fabricates a location.

Latitude/longitude are shown live in the header's GPS readout chip and in the
user-location marker's popup.

## How potholes are stored

`src/utils/storage.js` reads/writes a single JSON array under one
`localStorage` key. `src/hooks/usePotholes.js` owns the in-memory list, and
persists to `localStorage` on every add/delete, so a page refresh doesn't
lose data. Each record:

```js
{
  id: string,
  latitude: number,
  longitude: number,
  depthCm: number,       // measured/estimated depth in centimeters
  severity: 'low' | 'medium' | 'high',
  measurementMethod: 'manual' | 'photo-reference',
  createdAt: number,     // epoch ms
}
```

Because storage is isolated behind `storage.js`, swapping `localStorage` for
a real API later only means rewriting that one file (`loadPotholes` /
`savePotholes`) — nothing else in the app needs to change.

## How the map works

`src/components/MapView.jsx` renders a normal Leaflet map with OpenStreetMap
tiles — panning, zooming, and the base map are untouched. On top of it:

- A blue dot for the user's current GPS position.
- A colored droplet marker per pothole (green/orange/red by severity),
  clickable for a popup with depth, severity, coordinates, timestamp, and a
  delete button.
- A click-capture layer that's only active in "select a location" mode
  (after pressing **+ Report Pothole**), so normal map interaction isn't
  hijacked the rest of the time.
- A `FlyToController` that smoothly recenters the map when you use
  **Locate Me** or pick a place from search.

## How depth measurement works — and its limits

This is the part worth reading carefully before relying on it.

**A single ordinary phone photo cannot, by itself, give an absolute depth
measurement.** A 2D image has no built-in sense of real-world scale or
distance — that requires either a hardware depth/LiDAR sensor, multi-view
stereo, or a known reference object in the frame. This app does **not**
generate a fake number and present it as a real measurement.

Two ways to get a depth value, both in `src/components/DepthMeasurement.jsx`:

1. **Manual entry** (recommended when practical) — measure the pothole with
   a tape measure or ruler and type the number in. This is the most
   accurate option and is always available.
2. **Photo + reference scale** — place an object of known length (a ruler, a
   card, anything with a known measurement) vertically in the pothole,
   spanning from the road surface to the bottom, and photograph it (live
   camera via `getUserMedia`, or upload an existing photo). Then mark:
   - two points on the reference object a known distance apart (sets a
     pixel-to-centimeter scale for that photo), then
   - the road-surface point and the pothole-bottom point.

   Depth is computed as
   `(pixel distance between the two measurement points) / (pixel distance
   between the reference points) × (known reference length in cm)` — a real
   geometric calculation, not a placeholder. It is still labeled
   **"Estimated"** throughout the UI, because camera angle, lens distortion,
   and how precisely the points are placed all introduce error.

Every saved pothole records `measurementMethod` (`manual` or
`photo-reference`) so the source of the number is never hidden.

**On AR/LiDAR depth sensing:** some Android devices expose a WebXR
`depth-sensing` feature that can give true per-pixel depth inside an AR
session. The app detects support for this (`navigator.xr.isSessionSupported`)
and tells the user when it's available, but a full WebXR AR capture flow
(immersive session, anchors, render loop) is a substantial separate feature
and is intentionally not implemented in this version rather than faked.

### Severity is derived from depth, not picked freely

`src/config/severityConfig.js` is the single place that maps a depth in cm to
a severity level:

```js
export const SEVERITY_THRESHOLDS_CM = {
  low:    { max: 2.5, ... },
  medium: { max: 5,   ... },
  high:   { max: Infinity, ... },
};
```

Change those two numbers to recalibrate the whole app — every component
(map markers, popups, dashboard, form) reads from this file. The form shows
the computed severity and lets you override it manually if you disagree with
a specific case, but it is never an arbitrary, unrelated field.

## Project structure

```text
src/
├── components/
│   ├── MapView.jsx          # Leaflet map, markers, click-to-select, fly-to
│   ├── LocationButton.jsx   # "Locate Me" button + status
│   ├── PotholeForm.jsx      # Modal: location, depth tool, severity, save
│   ├── DepthMeasurement.jsx # Manual entry + photo/reference-scale tool
│   ├── Dashboard.jsx        # Stat cards (total, avg/max depth, by severity)
│   ├── Legend.jsx           # Severity + GPS marker legend
│   └── SearchBox.jsx        # Nominatim place search
├── hooks/
│   ├── useGeolocation.js
│   └── usePotholes.js
├── utils/
│   ├── storage.js           # localStorage read/write (swap for API later)
│   └── id.js
├── config/
│   └── severityConfig.js    # Depth → severity thresholds (single source)
├── App.jsx
├── main.jsx
└── index.css
```

## Deploying

This is a static Vite app — `npm run build` produces `dist/`, which can be
hosted anywhere that serves static files:

- **Vercel / Netlify**: connect the repo, build command `npm run build`,
  output directory `dist`.
- **GitHub Pages**: build, then push the `dist/` contents to a `gh-pages`
  branch (or use an action that does this).
- **Any static host** (S3, Cloudflare Pages, Render static site): upload the
  contents of `dist/` after building.

Serve over **HTTPS** in production — browsers require a secure context for
`navigator.geolocation` and `getUserMedia` (camera) to work.

## Known limitations

- Photo-based depth is an estimate, not a certified measurement (see above).
- Nominatim search is rate-limited by OpenStreetMap's usage policy; this app
  only searches on explicit submit, not on every keystroke, to respect that.
- Data lives in one browser's `localStorage`, so it isn't shared across
  devices — that's the intentional v1 scope; `utils/storage.js` is the single
  seam to swap in a real backend.

## Demo data (fake potholes)

For presentations, the app ships with ~40 **fake** potholes along major
Patiala roads (Nabha Road, Sirhind Road, Rajpura Road, Sangrur Road,
Mall Road, Devigarh Road, Bypass, etc.) — see `src/data/demoPotholes.js`.

- On the first visit they load automatically (only if no potholes are saved yet).
- Each pin is then snapped to the nearest real road via the free OSRM
  `nearest` API (`src/utils/snapToRoad.js`), and the popup shows the real
  OpenStreetMap road name plus a **DEMO** tag.
- Use the **🧪 Load demo data / 🧹 Clear demo data** button on the map to
  toggle them. Your own reports are never touched.
- To turn auto-loading off, set `VITE_DEMO_DATA=false` in `.env`.

## Pothole photos

- Clicking a pin shows the pothole photo at the top of the popup (zoomed onto
  the pothole, marked with a yellow box). Click it to see the full dashcam
  frame with the box and its size/depth label (Esc or click outside to close).
- Demo pins use real photos from the `pothole_yolo_v2` dataset: one pin per
  pothole (55), using the closest frame of each. Files are in
  `public/demo-potholes/` (`pothole-N.jpg` zoomed, `pothole-N-full.jpg` full
  frame); size and depth come from the dataset's `manifest.csv` and are listed
  in `src/data/demoPhotos.js`. Pin *locations* are still demo positions.
- New reports save the photo from the depth tool's camera/upload step, or an
  optional photo added on the form. Photos are compressed (~640px JPEG) so
  they fit in localStorage.
