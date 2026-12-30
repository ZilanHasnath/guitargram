# Guitargram

Pull glowing strings out of thin air with your webcam and play them as an electric guitar.

## How to play

| Gesture | Result |
| --- | --- |
| Pinch with both hands close together, then pull apart | Stretches a string like gum |
| Open your fingers | Leaves the string in the air |
| Flick a fingertip through a string | Plays it |

Longer strings sound lower. Keys: `Z` undo, `C` clear, `H` tracking panel.

## Recording

Press **Record** (or `R`) to capture the camera, hands, strings and guitar sound. Press **Stop** and the video downloads automatically, as MP4 where the browser supports it and WebM otherwise. The microphone is not recorded. Leaving the tab stops and saves the recording.

## Devices

Works in current browsers on desktop, tablet and phone. On a phone, prop it up so both hands are free. An upright phone gets a vertical picture and records a vertical video. In-app browsers such as those in social apps may block the camera; open the link in Chrome or Safari.

## Run locally

Requires Node 22 or newer.

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New → Project** and import it.
3. Keep the detected settings and press **Deploy**.

No environment variables or server are needed. Camera access requires HTTPS, which Vercel provides.

## Pages

| Path | Content |
| --- | --- |
| `/` | Landing page (`index.html`, `src/styles/landing.css`) |
| `/play/` | The instrument (`play/index.html`) |

Canonical links, social tags, `robots.txt` and `sitemap.xml` use the Vercel production domain automatically. Set a `SITE_URL` environment variable to override it, for example for a custom domain.

Made by [Zilan Hasnath Lithon](https://zilanhasnathlithon.vercel.app/).

## Structure

```
src/
  app/        composition and configuration
  audio/      guitar synthesis, effects and tone presets
  camera/     webcam access
  gestures/   pinch and pluck detection
  math/       geometry helpers
  music/      scales and note mapping
  render/     canvas drawing and particles
  strings/    string model and lifecycle
  tracking/   MediaPipe hand tracking
  ui/         controls and tracking panel
  styles/     stylesheet
tests/        unit tests
```

## Notes

Video is processed in the browser and is not uploaded. The hand tracking model is downloaded from Google's model storage on first load. MediaPipe Tasks sends performance and usage metrics to Google; keep the notice on the start screen if you publish the app.

The tracking panel shows whether hand tracking runs on the GPU or CPU. Gesture sensitivity is set in `src/app/config.ts`.
