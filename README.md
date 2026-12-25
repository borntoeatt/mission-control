# Mission Control

Homelab ops dashboard pulling live data from free public APIs.

![nginx](https://img.shields.io/badge/nginx-alpine-green)
![APIs](https://img.shields.io/badge/APIs-free%20%26%20keyless-blue)

## Data Sources

| Panel | API | Refresh |
|-------|-----|---------|
| Weather (Sofia) | [Open-Meteo](https://open-meteo.com/) | 5 min |
| Crypto Ticker | [CoinGecko](https://www.coingecko.com/en/api) | 5 min |
| NASA APOD | [NASA API](https://api.nasa.gov/) (DEMO_KEY) | on load |
| Humans in Space | [corquaid ISS APIs](https://github.com/corquaid/international-space-station-APIs) (updated by its maintainer, not real time) | on load |
| World Clock | Browser JS | 1 sec |
| Uptime | Simulated (swap with real monitoring) | static |

## Deploy

### Quick local test
```bash
docker build -t mission-control .
docker run --rm -p 8080:80 mission-control
```

### Kubernetes (k3s + Argo CD)
The manifests in `k8s/` are what runs in the cluster. The Argo CD Application that syncs them lives in the private `k3s-apps` repo, in `apps/mission-control.yaml`.

Change the cluster through git only. Argo CD reverts manual `kubectl` edits.

| File | What it does |
|------|--------------|
| `k8s/deployment.yaml` | Runs the nginx container, with health probes and resource limits. CI writes the image digest here. |
| `k8s/service.yaml` | Gives the pods one stable address inside the cluster |
| `k8s/ingress.yaml` | Routes `mission-control.dporkov.tech` to the Service through Traefik, and adds the Homepage tile |
| `k8s/networkpolicy.yaml` | Lets only Traefik reach the pods |

### CI/CD
On a push to `main` that changes the image:

1. GitHub Actions builds it and pushes `dporkov/mission-control` to Docker Hub, tagged `latest` and with the commit SHA.
2. The same run writes the new image digest into `k8s/deployment.yaml` and commits it to `main`.
3. Argo CD sees the changed manifest and rolls out the new pods.

To roll back, revert the `k8s: deploy …` commit. A commit that changes only `k8s/` or Markdown files doesn't start a build.

Set these repo secrets:
- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`
