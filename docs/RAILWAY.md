# Deploy the fictional-credit demo on Railway

This repository can run as a single static web service. All game logic, reel animations, sound and 3D features execute in the player's browser. The server only supplies the compiled files. No database, persistent volume, payment integration, accounts or API keys are required. The balance resets to £10,000 on reload.

## First deployment

1. In Railway, create a project and select **Deploy from GitHub repo**. Select `rhysllwydlewis/Casino` (grant the Railway GitHub App access if necessary).
2. Use the repository root and select the branch containing this Dockerfile (normally `main` after merge). Railway detects the root Dockerfile automatically. Leave custom build and start commands empty.
3. In the service settings, set the healthcheck path to `/healthz` (HTTP 200). The Caddy server listens on Railway's injected `PORT`, or port 8080 when run locally. No manual PORT variable is normally necessary.
4. Once the service is healthy, open **Settings → Networking → Public Networking → Generate Domain**. Railway supplies an HTTPS URL ending in `.up.railway.app`. Open the generated address in a browser and select Enter the table.
5. If the service is connected to the selected GitHub branch with automatic deployments enabled, subsequent commits to that branch deploy automatically. You can inspect deploy logs and roll back via Railway.

The production image is built with Node 22 and uses Caddy to serve only the built `dist` files. It is not a Vite development or preview server. There is no deprecated railway.toml/railway.json configuration; the Dockerfile and dashboard settings work for new services.

## Local container verification

```sh
docker build -t grand-fortune .
docker run --rm -e PORT=8765 -p 8765:8765 grand-fortune
# Open http://localhost:8765/ in a browser
curl -fsS http://localhost:8765/healthz
```

The Railway container smoke workflow verifies the Docker build, custom port, health response, entry HTML, built JavaScript, missing asset status, cache headers and preview query string. The existing browser and game-engine CI remains separate.

## Personal demo and cost

This is an unofficial, non-affiliated fictional-credit game. Keep the existing notices and do not add deposits, withdrawals or redeemable prizes. Review Railway's acceptable-use rules and rights to all artwork before making a deployment available. A generated public domain is accessible to anyone who knows it; the noindex header is a request to search engines, not access control. If personal-only access is required, use appropriate authentication or an access gateway. Railway hosting may incur charges depending on the account plan and resource use.
