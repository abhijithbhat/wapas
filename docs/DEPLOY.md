# Wapas · Stage 09 HTTPS demo

**Recommended for two invited testers at ₹0** — run the compiled Practice server on the owner's Mac and use an **email-protected Cloudflare Quick Tunnel** only for the session. The Mac must stay awake. This keeps the working Node server and needs no account, card, domain, DNS change or cloud database. [Cloudflare confirms that both the tunnel and email protection are free](https://blog.cloudflare.com/protected-quick-tunnels/).

For a separately hosted **public Practice** URL, [Render Free](#optional-public-practice-on-render-free) fits the single-process app if the workspace qualifies without a card. Anyone can create rooms there. Only holders of a valid invitation or session can access a particular exchange. Use fictional text in either setup. These services terminate TLS and the Wapas server handles conversation content. There is no end-to-end encryption.

This is a manual plan. Only the local build and a loopback HTTPS proxy were exercised. No tunnel or hosted service has been started. Keep the [offline fallback](#offline-fallback-and-live-evidence) ready.

## Private demo on a Mac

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

## Optional public Practice on Render Free

**Use only for a public, fictional demo.** Render [describes a no-card free path](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026). Account eligibility is unverified. A [Free web service](https://render.com/docs/free) has no equivalent private email gate here. [Web-service IP restrictions](https://render.com/docs/inbound-ip-rules) require a higher plan.

1. Proceed only with a Hobby workspace showing no payment method, enough included usage and a total of $0. Stop at a card, authorization hold, paid feature, trial requiring billing or quota warning. Do not add payment details. Check Billing before and after. Avoid shared workspaces with other services.
2. The selected source must already include these Stage 09 changes. Render cannot read uncommitted laptop edits. Use **New → Web Service** with the reviewed Git repository and branch, using least-privilege repository access. A public repository URL also supports manual deploys. No repository publication is needed for the private Cloudflare route.
3. Set the repository root as the working directory. Choose a unique name, nearest available Free region, Node runtime and **Free** instance. Set **Auto-Deploy → Off**. Use one instance and one Node process. No disk, datastore, custom domain, preview service, external monitor or paid build tier.

   | Setting | Value |
   | --- | --- |
   | Build command | `npm ci --include=dev && npm run build` |
   | Start command | `npm start` |
   | Health check path | `/healthz` |
   | `NODE_VERSION` | `24.22.3` (locally tested) |
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` |
   | `PORT` | Leave platform-supplied, normally `10000` |
   | `WAPAS_ORIGIN` | Leave unset on Render. The server pins the exact HTTPS `RENDER_EXTERNAL_URL` when `RENDER=true`. |
   | Secrets, environment groups and debug flags | None. Never provide provider keys, owner files or personal voice flags. |

4. Check the [Node version](https://render.com/docs/node-version), [service settings](https://render.com/docs/web-services) and [Render-provided variables](https://render.com/docs/environment-variables). If the cost is still zero, choose **Create Web Service**. Wait for healthy status, then open the assigned HTTPS `onrender.com` URL. Verify the browser uses [managed TLS](https://render.com/docs/tls) and run the smoke test. Do not enable scaling or deploy during an exchange.
5. [Free limits](https://render.com/docs/free) are shared across the workspace. Check the actual dashboard in case the plan changes. The documented monthly limits are 750 running hours, [5 GB outbound on Hobby](https://render.com/docs/outbound-bandwidth) and [500 Starter build minutes](https://render.com/docs/build-pipeline). Without a payment method, exhausting hours or bandwidth can suspend services and exhausting minutes blocks new builds. Avoid paid overages by keeping the workspace cardless.
6. After 15 minutes without inbound HTTP or WebSocket messages the service can sleep. New traffic wakes it in about a minute. Open the base page **before** starting the timed demo. If a 10-second create/join request times out, wait for the page to be ready and check the participant screen before retrying. A consumed link cannot be redeemed twice. Start over if pairing cannot be confirmed. Do not run keep-awake jobs.

## Architecture and trust boundary

- [Node entry point](../src/server/index.ts) serves `dist/client`, session POSTs and Socket.IO on one port. A static-site upload cannot run this server. `GET /healthz` returns only `{"ok":true}`, including for an internal health probe. It does not test pairability or provider availability.
- [Hosted configuration](../src/server/hosting.ts) requires one exact HTTPS origin. Static and API traffic require the configured Host and `X-Forwarded-Proto: https`. Room creation, joins and socket handshakes additionally require the exact Origin. Keep the raw HTTP listener isolated behind a TLS terminator that overwrites the [forwarded scheme](https://render.com/tutorials/web-service-vs-static-site/web-services). A header is not authentication. No catch-all CORS, request-derived allowlist or blanket Express proxy trust. The client uses relative requests and same-origin WSS.
- [Client](../src/client/session.ts) and [server](../src/server/practice.ts) use WebSocket only, with no HTTP polling fallback. Check for HTTP 101 at `/socket.io/`. A blocked upgrade means reconnect or switch networks. Pings run every 3 seconds with a 5-second timeout. [Render routes connections independently](https://render.com/docs/websocket) and can replace an instance. Both roles plus all HTTP, upgrade and reconnect traffic must reach the **same live process**, even without polling.
- Up to 32 rooms live in memory. Each has two seats, 32 questions, 64 deliveries and a hard 20-minute lifetime. The family invitation is a single-use bearer credential valid for at most five minutes. It lives in a URL fragment stripped by the app, is redeemed in a POST body and can be revoked before use. Anyone who gets the link and passes the outer gate can redeem it first. Tab sessions authenticate socket connections. No secrets belong in paths or query strings.
- Only the participant chooses a send. Reload can restore a tab's role and confirmed exchange while that process and session survive. Unsent drafts are page memory only. A connection interruption preserves them in the open tab and pauses approval. A sleep, restart, deploy or replacement discards all room state. Expect expiry, return home and create a fresh room. No conversation files, persistent disk or backup recovery.
- Hosted mode never creates a gateway, terminal grant or personal reference reader. There is no remote Live switch, personal upload or arbitrary proxy. Typed Practice and fixed local examples use zero provider credits. Optional Practice mic clips stay on the device. Use typing for this demo. The app does not log requests, bodies, socket payloads or credentials. Keep debug and tracing off. Providers can still collect operational metadata. Never export a network trace, link, QR, token or private terminal.

### Why keep Node instead of porting to Workers?

[Workers](https://developers.cloudflare.com/workers/) can serve assets and HTTP. Their [Node HTTP adapter](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/) uses virtual ports and lacks the server `upgrade` event used by this Socket.IO stack. A [Worker WebSocket](https://developers.cloudflare.com/workers/runtime-apis/websockets/) implementation would need compatible transport handling and an authenticated route to one [Durable Object](https://developers.cloudflare.com/durable-objects/) per room, including invitation redemption and reconnects. Hibernation can retain sockets while dropping JS state after about 10 eligible idle seconds. Existing timers complicate [hibernation](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/). Session recovery, expiry and private-data lifetime would need redesign. No such port or storage was added.

[Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) includes 100,000 requests/day and 10 ms CPU per invocation. [Durable Objects Free](https://developers.cloudflare.com/durable-objects/platform/pricing/) allows SQLite-backed objects, 100,000 requests and 13,000 GB-s/day. Exceeding free limits can cause failures. Workers [advertises a no-card start](https://www.cloudflare.com/products/workers/), but separate [Access protection](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) via [Zero Trust onboarding](https://developers.cloudflare.com/cloudflare-one/setup/) asks for payment details even on Free. The protected Quick Tunnel uses its own accountless flow.

## Two-window smoke test

1. In two independent browsers verify the same HTTPS site, a healthy `/healthz`, and **Practice · Text replies**. Use **Create room**, privately pass the family link, then **Join as family**. Check Connected on both. In a third allowed window the used invitation must be rejected. No operator code, Live control, personal voice or upload should appear.
2. On the family screen open the examples below the question controls. Pick one, edit or cancel, then deliberately send Sunday. The participant must see only confirmed wording. Each person can pick a different display language.

   | Display | Examples | First question | Interruption |
   | --- | --- | --- | --- |
   | ಕನ್ನಡ | ಅಭ್ಯಾಸದ ಪ್ರಶ್ನೆಗಳು | ನಾನು ಭಾನುವಾರ ಬರಲಾ? | ಸೋಮವಾರ ಹೇಗೆ? |
   | മലയാളം | പരിശീലന ചോദ്യങ്ങൾ | ഞായറാഴ്ച ഞാൻ വരട്ടേ? | തിങ്കളാഴ്ച ആയാലോ? |
   | English | Practice questions | Shall I come on Sunday? | What about Monday? |

3. Start a private “Yes.”, then ask Monday. Check the family cannot see the draft. Disconnect and reconnect the participant. Check that no reply arrived. Choose **Continue reply** on Sunday, **Review**, then **Send text**. One reply belongs to Sunday. Monday stays pending. Reload each tab and verify the same confirmed history.
4. Check WSS, no polling and no external model requests without saving traffic. End the room. For a local rehearsal, restart Node with a second test room open. Verify expiry, rejected old credentials and a fresh empty Practice pairing.

## Offline fallback and Live evidence

Stop all connectors first. In a **fresh shell** without hosting variables or keys, run the built app with `HOST=127.0.0.1 PORT=3000 npm start` and open [loopback Practice](http://127.0.0.1:3000) in two independent windows. Keep the operator off. Use the existing local `$HOME/Desktop/Wapas-Demo-Exports/Wapas-Checkpoint-02.mp4` separately as **recorded Live evidence**. The [checkpoint record](STATUS.md#hackathon-checkpoint-2--live-translation-recording) documents one real Kannada → English Sarvam Translate request. It demonstrates neither remote Live nor other language directions. No new call is required.

## Shut down, roll back or rotate

- **Cloudflare** — end the room, stop terminal A with Ctrl+C, then stop terminal B. If access is suspect stop A immediately. Verify the old URL no longer reaches Wapas. A new connector gives a different URL. To roll back, use a separate reviewed source copy, rebuild and smoke-test locally before any new session. Never send traffic to an older build missing the HTTPS protections.
- **Render** — end rooms, keep [automatic deploys off](https://render.com/docs/deploys), select only this service and choose [Suspend](https://render.com/changelog/suspend-and-resume-services-in-bulk-from-the-render-dashboard). Verify the public URL no longer serves the app. To restore a known safe version, use [Deploys → Rollback](https://render.com/docs/rollbacks) on a verified Stage 09 or newer deployment. Recheck settings and zero cost, then resume and retest with fresh rooms. If no safe build exists, stay offline. Never roll back to a loopback-only build on a public host.
- **Local Live** — type `off` in the owner terminal, verify `status` shows Practice, end the room and stop Node. Remove the key and personal voice flag from that environment. Restarting loses the grant **and** its process counters. Never restart to replenish an allowance. If a key was exposed, [revoke it in Sarvam's API Keys dashboard](https://docs.sarvam.ai/api-reference/authentication), check usage privately, generate a replacement if needed and update only the owner's private server configuration. Never paste it into the demo host, browser, video, source or chat.
