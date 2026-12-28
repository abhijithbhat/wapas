# Wapas · HTTPS Practice

**Stage 09B decision for judges — [one Render Free Web Service](#public-practice-on-render-free) in a cardless Hobby workspace.** Judges open the public HTTPS home page without an account. One Node process serves the walkthrough, room API and [WebSockets](https://render.com/docs/websocket) on one port. Keep the generated hostname. No changes to the app, database or domain are needed.

Anyone can create rooms and use up the 32 room slots or free hosting allowances. Only holders of a valid invitation or session can access a particular exchange. Share only the home page publicly. Use fictional text. The host terminates TLS and the Wapas server handles conversation content. There is no end-to-end encryption. Hosted Practice has no Sarvam gateway, key, owner controls or personal voice reader.

The owner reported [public Practice on Render](https://wapas-cu1d.onrender.com/). The Stage 10C changes are local only. Keep the [offline fallback](#offline-fallback-and-live-evidence) ready.

## Public Practice on Render Free

Use [Free compute](https://render.com/docs/free) for the hackathon demo. Render [describes a no-card signup](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026). Eligibility for any particular account is unverified. [A payment method permits overage charges](https://render.com/docs/faq). Stop if a card, authorization hold, paid trial, upgrade or other charge is required.

1. Open the [Render Dashboard](https://dashboard.render.com/). Sign up or sign in with **GitHub**. Choose **Hobby**. Open **Billing → Monthly Included Usage** and confirm $0, no payment method and sufficient allowances. Keep the workspace cardless.
2. Choose [**+ New → Web Service → Git Provider**](https://render.com/docs/web-services). If GitHub is missing, open [**Account Settings → Account Security → Git Deployment Credentials → Add credential → GitHub**](https://render.com/docs/git-provider). In GitHub choose the owner, [**Only select repositories → Select repositories**](https://docs.github.com/en/apps/using-github-apps/installing-a-github-app-from-a-third-party), choose only `wapas`, review permissions and install or authorize. Return to **Web Service**, select the owner's `wapas` repository and click **Connect**.
3. Use **Branch → main** with Stage 09A included. Leave **Root Directory** blank. Choose **Name → wapas** or an available suffix, **Language → Node**, [**Region → Singapore**](https://render.com/docs/regions) if available on Free and **Instance Type → Free ($0)**. Keep one process, one instance and the default build tier. Use **Environment Variables → Add variable** for the three explicit settings below. Open **Advanced** for the health check and [**Auto-Deploy → Off**](https://render.com/docs/deploys).

   | Setting | Value |
   | --- | --- |
   | Build command | `npm ci --include=dev && npm run build` |
   | Start command | `npm start` |
   | Health check path | `/healthz` |
   | Pre-deploy command, preview services, disk and datastore | Leave empty or disabled |
   | `NODE_VERSION` | `24.22.3` (locally tested) |
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` |
   | `PORT` | Leave platform-supplied, normally `10000` |
   | `WAPAS_ORIGIN` | Leave unset on Render. The server pins the exact HTTPS `RENDER_EXTERNAL_URL` when `RENDER=true`. |
   | Secrets, files and environment groups | None. Never import an environment file. Leave `SARVAM_API_KEY`, `WAPAS_PERSONAL_VOICE`, `DEBUG`, `NODE_DEBUG` and `VITE_*` unset. |

4. When authorized to publish, check the [Node version](https://render.com/docs/node-version) and leave [Render-provided variables](https://render.com/docs/environment-variables) untouched. Confirm **Free** and $0 before clicking **Deploy web service**. Under **Deploys** check the commit and healthy status. **Logs** should show `Wapas · HTTPS Practice only`. Verify **Settings → Auto-Deploy → Off**, **Health Checks → /healthz** and **Billing**. Open the assigned [HTTPS address](https://render.com/docs/tls) in a signed-out window. Run the [smoke test](#two-window-smoke-test) before sharing. A green health check alone cannot verify room connections. Avoid deployments during exchanges.
5. [Free limits](https://render.com/docs/free) are shared across the workspace. Check the actual dashboard in case the plan changes. The documented monthly limits are 750 running hours, [5 GB outbound on Hobby](https://render.com/docs/outbound-bandwidth) and [500 Starter build minutes](https://render.com/docs/build-pipeline). Without a payment method, exhausting hours or bandwidth can suspend services and exhausting minutes blocks new builds. Avoid paid overages by keeping the workspace cardless.
6. After 15 minutes without inbound HTTP or WebSocket messages the service can sleep. New traffic wakes it in about a minute. Open the base page **before** starting the timed demo. If a 10-second create/join request times out, wait for the page to be ready and check the participant screen before retrying. A consumed link cannot be redeemed twice. Start over if pairing cannot be confirmed. Do not run keep-awake jobs.

## Private demo on a Mac

The earlier Stage 09 procedure is for two invited testers only. An [email-protected Cloudflare Quick Tunnel](https://blog.cloudflare.com/protected-quick-tunnels/) requires a running Mac and a PIN. Use the [Render instructions](#public-practice-on-render-free) for public judging.

1. Use Node 24 LTS (24.11 or newer within 24.x) and npm. From the project root in a clean checkout or copy, with no private files or provider configuration, build **before** setting the hosting environment. `npm ci` replaces that copy's dependency directory.

   ```sh
   node --version
   npm ci --include=dev
   npm run build
   ```

2. Use [Cloudflare's installer](https://developers.cloudflare.com/tunnel/downloads/) or `brew install cloudflared`. For an older Homebrew installation use `brew upgrade cloudflared`. Check `cloudflared --version` and `cloudflared tunnel --help`. Require **2026.9.2 or later** and the [documented `--allowed-mail` flag](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). If unavailable, stop and use two local windows. Never drop the flag.
3. In **terminal A** check `lsof -nP -iTCP:4309 -sTCP:LISTEN`. Proceed only if the port is unused. This must be a dedicated port, never a development or operator server. Start the protected connector first to learn the random hostname. The backend will be unavailable until step 4. In macOS zsh, type the two approved addresses at the prompts. This keeps them out of shell history, though local process listings can still show the arguments. Keep both terminals off camera.

   ```sh
   read -r "first?Participant email: "
   read -r "second?Family email: "
   cloudflared tunnel --url http://127.0.0.1:4309 \
     --allowed-mail "$first" --allowed-mail "$second"
   ```

4. In **terminal B** at the project root, paste just the assigned `https://…trycloudflare.com` origin at the prompt, without a trailing slash, path, query or fragment. Leave the Host header intact. No wildcard domains. The app forces loopback binding for this hostname even in a terminal.

   ```sh
   read -r "site?Exact HTTPS origin: "
   env -u SARVAM_API_KEY -u WAPAS_PERSONAL_VOICE NODE_ENV=production \
     HOST=127.0.0.1 PORT=4309 WAPAS_ORIGIN="$site" npm start
   ```

5. Expect **Wapas · HTTPS Practice only**. In a fresh private browser, first verify the base URL and `/healthz` require Cloudflare sign-in before showing any app content. An unlisted address must not get access. If the gate is missing, stop terminal A immediately. Each tester should open the **base URL** in their own browser and complete the email PIN check **before** creating a room. Open the family invitation in that same authenticated browser. Use no third-party link shortener or QR service.
6. Run the [smoke test](#two-window-smoke-test). Stop the connector when finished. The hostname changes on every start. Use a fresh app process, updated origin and new invitation each time.

Cloudflare documents [WebSocket proxy support](https://developers.cloudflare.com/cloudflare-one/faq/cloudflare-tunnels-faq/), [HTTPS forwarding](https://developers.cloudflare.com/fundamentals/reference/http-headers/#x-forwarded-proto) and [connection resets and idle timeouts](https://developers.cloudflare.com/network/websockets/). Quick Tunnels have no uptime guarantee, a 200 in-flight request ceiling, no SSE and interactive browser authentication. Email sessions last at most four hours and end when the connector stops. They do not extend Wapas's room lifetime. The PIN gate, header forwarding and authenticated upgrade on a real hostname still need a supervised test. If authentication or WSS fails, take the tunnel offline. Keep the checks enabled.

## Architecture and trust boundary

- [Node entry point](../src/server/index.ts) serves `dist/client`, session POSTs and Socket.IO on one port. A static-site upload cannot run this server. `GET /healthz` returns only `{"ok":true}`, including for an internal health probe. It does not test pairability or provider availability.
- [Hosted configuration](../src/server/hosting.ts) requires one exact HTTPS origin. Static and API traffic require the configured Host and `X-Forwarded-Proto: https`. Room creation, joins and socket handshakes additionally require the exact Origin. Keep the raw HTTP listener isolated behind a TLS terminator that overwrites the [forwarded scheme](https://render.com/tutorials/web-service-vs-static-site/web-services). A header is not authentication. No catch-all CORS, request-derived allowlist or blanket Express proxy trust. The client uses relative requests and same-origin WSS.
- [Client](../src/client/session.ts) and [server](../src/server/practice.ts) use WebSocket only, with no HTTP polling fallback. Check for HTTP 101 at `/socket.io/`. A blocked upgrade means reconnect or switch networks. Pings run every 3 seconds with a 5-second timeout. [Render routes connections independently](https://render.com/docs/websocket) and can replace an instance. Both roles plus all HTTP, upgrade and reconnect traffic must reach the **same live process**, even without polling.
- Up to 32 rooms live in memory. Each has two seats, 32 questions, 64 deliveries and a hard 20-minute lifetime. The family invitation is a single-use bearer credential valid for at most five minutes. It lives in a URL fragment stripped by the app, is redeemed in a POST body and can be revoked before use. Anyone who gets the link and passes the outer gate can redeem it first. Tab sessions authenticate socket connections. No secrets belong in paths or query strings.
- Only the participant chooses a send. Reload can restore a tab's role and confirmed exchange while that process and session survive. Unsent drafts are page memory only. A connection interruption preserves them in the open tab and pauses approval. A sleep, restart, deploy or replacement discards all room state. Expect expiry, return home and create a fresh room. No conversation files, persistent disk or backup recovery.
- Hosted mode never creates a gateway, terminal grant or personal reference reader. There is no remote Live switch, personal upload or arbitrary proxy. Typed Practice and fixed local examples use zero provider credits. Optional Practice mic clips stay on the device. Use typing for this demo. The app does not log requests, bodies, socket payloads or credentials. Keep debug and tracing off. Providers can still collect operational metadata. Never export a network trace, link, QR, token or private terminal.

### Why keep Node instead of porting to Workers?

[Cloudflare Containers](https://developers.cloudflare.com/containers/platform/pricing/) require a paid plan. [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) depend on the local computer and have no uptime guarantee.

[Workers](https://developers.cloudflare.com/workers/) can serve assets and HTTP. Their [Node HTTP adapter](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/) uses virtual ports and lacks the server `upgrade` event used by this Socket.IO stack. A [Worker WebSocket](https://developers.cloudflare.com/workers/runtime-apis/websockets/) implementation would need compatible transport handling and an authenticated route to one [Durable Object](https://developers.cloudflare.com/durable-objects/) per room, including invitation redemption and reconnects. Hibernation can retain sockets while dropping JS state after about 10 eligible idle seconds. Existing timers complicate [hibernation](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/). Session recovery, expiry and private-data lifetime would need redesign. No such port or storage was added.

[Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) includes 100,000 requests/day and 10 ms CPU per invocation. [Durable Objects Free](https://developers.cloudflare.com/durable-objects/platform/pricing/) allows SQLite-backed objects, 100,000 requests and 13,000 GB-s/day. Exceeding free limits can cause failures. Workers [advertises a no-card start](https://www.cloudflare.com/products/workers/), but separate [Access protection](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) via [Zero Trust onboarding](https://developers.cloudflare.com/cloudflare-one/setup/) asks for payment details even on Free. The protected Quick Tunnel uses its own accountless flow.

## Stage 10C · Public Live decision

**Keep public access in Practice.** The [one-device recording](PRACTICE-AUDIO.md) plays without a key. The [hosted entry point](../src/server/index.ts) creates no provider gateway. A visitor cannot spend Sarvam credits through this build. The room link gives someone a seat. It is unsuitable as permission to spend. People can still fill room slots or use hosting allowances.

Private Live uses one short-lived local operator grant. The [gateway](../src/server/gateway.ts) serialises requests and reserves estimated credits before dispatch. Its counters live in one process. [Render Free](https://render.com/docs/free) can sleep after 15 minutes without inbound traffic, restart at any time and lose local file changes. An in-memory counter, a file on that disk or a per-browser quota cannot enforce a lasting account cap.

A future restricted pilot would need all of the following before a real request.

- Authenticate on the server, issue a short-lived owner-approved session and bind it to one room, role and permitted operation. Keep the key server-side. Allow only selected fictional inputs and stock speakers. Retain receiver opt-in and explicit approval for each request.
- Bound session attempts, input size, rate and concurrent calls. Throttle session creation as well as requests. Reject duplicates and replays. IP throttling alone cannot identify a person.
- Atomically reserve a conservative upper bound across **all** sessions and workers in durable storage before dispatch, with idempotency across restarts. Keep reservations on cancellation, timeout or uncertain outcome. Reconcile against actual provider usage and protect the reserved balance across other key users.
- Deny requests when the ledger, price, owner grant or remaining allowance cannot be verified. Require a hard account limit, an owner shutoff and no automatic payments. Test restarts, concurrent attempts and loss of storage first.

No such public path, storage or Render change was added. With the current single free service, leave real calls in owner-controlled local sessions.

## Two-window smoke test

1. Verify `/healthz` returns `{"ok":true}` and `/api/health` returns `{"mode":"practice"}`. From the home page try **ಅಪ್ಪನಾಗಿ ಉತ್ತರಿಸಿ ನೋಡಿ · അച്ഛനായി മറുപടി നൽകൂ · Try replying as Appa**. Follow the [one-device check](PRACTICE-AUDIO.md). Expect a labelled stock clip only after approving the matching Kannada reply to Sunday and choosing Play. Confirm the text-only option, listener check and independent message. No room, microphone or provider request should be needed.
2. Return home and use **Create room**. Privately pass the family link to a second independent browser and choose **Join as family** within five minutes. Check **Connected** and **Practice · Text replies** on both. In a third window the used invitation must be rejected. No operator code, Live control, personal voice or upload should appear.
3. On the family screen open the examples below the question controls. Pick one, edit or cancel, then deliberately send Sunday. The participant must see only confirmed wording. Each person can pick a different display language.

   | Display | Examples | First question | Interruption |
   | --- | --- | --- | --- |
   | ಕನ್ನಡ | ಅಭ್ಯಾಸದ ಪ್ರಶ್ನೆಗಳು | ನಾನು ಭಾನುವಾರ ಬರಲಾ? | ಸೋಮವಾರ ಹೇಗೆ? |
   | മലയാളം | പരിശീലന ചോദ്യങ്ങൾ | ഞായറാഴ്ച ഞാൻ വരട്ടേ? | തിങ്കളാഴ്ച ആയാലോ? |
   | English | Practice questions | Shall I come on Sunday? | What about Monday? |

4. Start a private “Yes.”, then ask Monday. Check the family cannot see the draft. Disconnect and reconnect the participant. Check that no reply arrived. Choose **Continue reply** on Sunday, **Review**, then **Send text**. One reply belongs to Sunday. Monday stays pending. Reload each tab and verify the same confirmed history.
5. In **DevTools → Network → WS**, check the secure `/socket.io/` upgrade on both browsers (HTTP 101), no polling and no external model requests. Do not save traffic. End the room. If the site or socket receives a 403, check the assigned hostname and HTTPS forwarding. Keep the origin checks intact. Withhold the link and [suspend or roll back](#shut-down-roll-back-or-rotate) if the hosted checks fail.

## Offline fallback and Live evidence

Stop all connectors first. In a **fresh shell** without hosting variables or keys, run the built app with `HOST=127.0.0.1 PORT=3000 npm start` and open [loopback Practice](http://127.0.0.1:3000) in two independent windows. Keep the operator off. For **recorded Live evidence**, show the local `Wapas-Live-Demo.mp4` from the [Stage 10B exports](LIVE-DEMO.md) separately. The listener check at the end used Practice. There is also an earlier local `Wapas-Checkpoint-02.mp4`. The [checkpoint record](STATUS.md#hackathon-checkpoint-2--live-translation-recording) documents one real Kannada → English Sarvam Translate request. It demonstrates neither remote Live nor other language directions. No new call is required.

## Shut down, roll back or rotate

- **Cloudflare** — end the room, stop terminal A with Ctrl+C, then stop terminal B. If access is suspect stop A immediately. Verify the old URL no longer reaches Wapas. A new connector gives a different URL. To roll back, use a separate reviewed source copy, rebuild and smoke-test locally before any new session. Never send traffic to an older build missing the HTTPS protections.
- **Render** — for an unsafe or first deployment with no safe prior build, select only Wapas in the dashboard service list, click [**Suspend**](https://render.com/changelog/suspend-and-resume-services-in-bulk-from-the-render-dashboard) and verify the app is offline. For a regression with a known good hosted Practice build, end rooms and choose [**Deploys → Rollback → Rollback to this deploy**](https://render.com/docs/rollbacks) on that build. A Free service's previous artifacts expire seven days after creation. Rollback cannot restore rooms or all saved settings. Recheck the three variables, no secrets, Free, $0 and Auto-Deploy Off. Repeat the smoke test in fresh rooms before sharing.
- **Local Live** — type `off` in the owner terminal, verify `status` shows Practice, end the room and stop Node. Remove the key and personal voice flag from that environment. Restarting loses the grant **and** its process counters. Never restart to replenish an allowance. If a key was exposed, [revoke it in Sarvam's API Keys dashboard](https://docs.sarvam.ai/api-reference/authentication), check usage privately, generate a replacement if needed and update only the owner's private server configuration. Never paste it into the demo host, browser, video, source or chat.
