# Mission Control

Homelab ops dashboard pulling live data from free public APIs.

![nginx](https://img.shields.io/badge/nginx-alpine-green)
![APIs](https://img.shields.io/badge/APIs-free%20%26%20keyless-blue)

## Data Sources

| Panel | Source | Refresh |
|-------|--------|---------|
| Weather (Sofia) | [Open-Meteo](https://open-meteo.com/) | 5 min |
| ISS Live Tracker | [Where the ISS at?](https://wheretheiss.at/w/developer) | 10 sec |
| Humans in Space | [corquaid ISS APIs](https://github.com/corquaid/international-space-station-APIs) (updated by its maintainer, not real time) | 6 hours |
| Seismic Activity | [USGS](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php), M2.5+ in the last 24 hours | 5 min |
| Space Weather | [NASA DONKI](https://api.nasa.gov/), through our cache | 1 hour |
| Next SpaceX Launch | [The Space Devs](https://thespacedevs.com/llapi), through our cache | 15 min |
| Solar Times (Sofia) | [Sunrise-Sunset](https://sunrise-sunset.org/api) | 1 hour |
| Near-Earth Objects | [NASA NeoWs](https://api.nasa.gov/), through our cache | 1 hour |
| Astronomy Picture of the Day | [NASA APOD](https://api.nasa.gov/), through our cache | 1 hour |
| ISS Passes (Sofia) | Orbit data from [Where the ISS at?](https://wheretheiss.at/w/developer), computed in the browser | 1 hour |
| Aurora Forecast | [NOAA SWPC](https://www.swpc.noaa.gov/) Kp index | 1 hour |
| World Clock, Space Fact | Computed in the browser | live |

### API cache

The NASA and launch APIs allow few requests, so the page asks our own nginx (`/api/...`) and all visitors share the answers.
nginx asks NASA again after 4 hours, or 3 hours after a failure, which stays under the 50 requests a day of NASA's public `DEMO_KEY`.
When an API fails, the last good copy is served and the panel shows STALE with its age. A restart empties the cache.

To use your own [free NASA key](https://api.nasa.gov/), set the `NASA_API_KEY` environment variable on the container. The key never reaches the browser.
`nginx/test.sh <image>` tests the cache against a mock API. It needs Docker and curl.

## Wall display

The FULL SCREEN button hides the browser and keeps the screen awake where the browser allows it. From 1700 px wide the panels form three rows, and in full screen they all fit on a 1920x1080 display.

## Develop

Needs Node 22.22.2 or newer.

```bash
npm ci
npm run dev        # dev server with live reload; /api comes from a container on port 8080
npm test           # unit tests
npm run build      # production build in dist/
npm run test:e2e   # browser tests against the build, with every API mocked
```

`node scripts/build-coastline.mjs` rebuilds the map outlines from Natural Earth data.
The browser tests need Chromium once: `npx playwright install chromium`.

Each panel is one file in `src/panels/`, and `src/App.jsx` puts them on the page.
Location and refresh times are in `src/config.js`. The version shown in
the app comes from `package.json`.

## Deploy

### Quick local test
```bash
docker build -t mission-control .
docker run --rm -p 8080:80 mission-control
```

### k3s + ArgoCD
```bash
# 1. Create the repo on GitHub
# 2. Push this code
# 3. Apply the ArgoCD app:
kubectl apply -f argocd-app.yaml

# 4. Set Ingress host in k8s.yaml to your domain
```

### CI/CD
On a push to `main` that changes the image:

1. GitHub Actions builds it and pushes `dporkov/mission-control` to Docker Hub, tagged `latest` and with the commit SHA.
2. The same run writes the new image digest into `k8s.yaml` and commits it to `main`.
3. Argo CD sees the changed manifest and rolls out the new pods.

To roll back, revert the `k8s: deploy …` commit.

Set these repo secrets:
- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`
