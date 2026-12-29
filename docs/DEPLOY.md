# Wapas · Render deployment

## Stage 11B · Update the existing public service

1. Open [Render Dashboard](https://dashboard.render.com/) → **wapas** → **Deploys**. Note the last healthy deploy SHA. Before updating GitHub, confirm **Settings → Build & Deploy → Auto-Deploy → Edit → Off → Save Changes**. Allow active rooms to finish. Deploying or rolling back loses rooms and resets in-memory usage counters. Check remaining credits privately and leave billing and top-ups off.
2. Keep the existing Free Node service, one instance, repository `abhijithbhat/wapas`, branch `main`, blank root and pre-deploy command, build `npm ci --include=dev && npm run build`, start `npm start` and health path `/healthz`. In **Environment**, verify `NODE_VERSION=24.22.3`, `NODE_ENV=production`, `HOST=0.0.0.0`, `WAPAS_HOSTED_LIVE=https://wapas-cu1d.onrender.com` and `WAPAS_PUBLIC_LIVE=true`. Leave the existing secret settings, room limits, credit caps and Render-managed port unchanged. No new variables or migrations.
3. After reviewing and making the complete revision available on main, choose **Deploys → Manual Deploy → Deploy a specific commit**. Select its SHA and click **Deploy Commit** ([Render instructions](https://render.com/docs/deploys)). Include both new files `src/server/diagnostics.ts` and `src/client/voice-feedback.tsx`. Wait for **Live** on that SHA. Check [health](https://wapas-cu1d.onrender.com/healthz) for HTTP 200 and `{"ok":true}`.
4. In two new browser sessions open [Wapas](https://wapas-cu1d.onrender.com/), pair, and check original playback both ways. Use the [Stage 11B check](TESTING.md#stage-11b) for processing only with a fresh operator allowance. The Stage 11B verification budget is exhausted. For failures, open **Logs** and filter for `Wapas service`. Keep just the stage, issue and numeric upstream status if present. Never share request headers, room links, traces or audio.
5. To revert, choose **Deploys → Rollback** beside the recorded healthy release → **Rollback to this deploy**. If it is ineligible, manually deploy its SHA. Recheck the environment, health, caps and fresh-room playback ([Render rollback guide](https://render.com/docs/rollbacks)).

## Public Live on Render

**Stage 11A.1 · Operator instructions.** The owner reports Stage 11A is on [the existing service](https://wapas-cu1d.onrender.com/). This revision is local. No deployment or environment change has been performed here. One Render Free Node instance handles HTTPS, WebSockets and authenticated WAV transfers. There is no new service or storage account.

### Enable public access

1. Open [Render Dashboard](https://dashboard.render.com/) → existing workspace → **wapas**. Verify the generated URL above, **Free**, one instance, previews off. Record the last healthy revision in **Events**. In **Settings → Build & Deploy** check **Auto-Deploy → Edit → Off → Save Changes**. Keep GitHub `abhijithbhat/wapas`, `main`, **Node**, root blank, build `npm ci --include=dev && npm run build`, start `npm start`, blank pre-deploy and health path `/healthz`.
2. Open **Environment → Environment Variables → Edit**. Keep the existing private `SARVAM_API_KEY` and `WAPAS_OWNER_TOKEN` unchanged. Confirm `WAPAS_HOSTED_LIVE=https://wapas-cu1d.onrender.com` exactly, `NODE_ENV=production`, `NODE_VERSION=24.22.3` and `HOST=0.0.0.0`. Leave Render's port and platform variables managed by Render. No `VITE_*` keys, debug logs, personal voice, private files, custom origin or client secrets. **Add variable** for each missing row below. Initially set public Live to `false` and choose **Save only**. See [Render environment changes](https://render.com/docs/configure-environment-variables).
3. Once the reviewed Stage 11A.1 commit is available on the branch, select **Manual Deploy → Deploy a specific commit**, select its SHA and confirm [deployment](https://render.com/docs/deploys). Check the revision in **Events**, the `Wapas · HTTPS` startup message and [health](https://wapas-cu1d.onrender.com/healthz). Check that the one-device Practice story works with the switch off.
4. Privately check the [Sarvam balance and shared usage](https://docs.sarvam.ai/api/platform/billing). Keep automatic payments and top-ups off. With the settings below, leave at least 100 existing credits untouched, allow 300 estimated public credits plus up to 30 separately for private owner trials, and leave headroom for other usage and reporting delays. Reduce the public allowance or keep it off if that margin is unavailable.
5. **Environment → Edit**, change `WAPAS_PUBLIC_LIVE` to `true`, then **Save and deploy**. Wait for **Live** on the correct revision. Open the homepage in two fresh browsers and follow the [visitor check](TESTING.md#public-visitor-check). No owner action is needed per public room. Monitor actual Indus usage and the [Render Free allowance](https://render.com/docs/free) during the judging window. A sleeping service can delay the first page load.

| New server setting | Recommended value | Effect |
| --- | --- | --- |
| `WAPAS_PUBLIC_LIVE` | `true` | Exactly this spelling enables ordinary public rooms. False or absent restores the earlier Practice and private owner paths. A missing key, preview or origin mismatch blocks public provider use. |
| `WAPAS_PUBLIC_ROOMS` | `8` | Concurrent public Live pairs, 1–32. Other pairs can use text and originals and retry. Total room cap remains 32. |
| `WAPAS_PUBLIC_CREDITS` | `300` | Aggregate estimated provider allowance per process, 1–10,000. Zero disables new guest charges. Invalid limits fail closed. |

**Operating limits.** One 20-minute room can reserve up to 120 attempts or 120 estimated credits, whichever comes first. Consent changes and reconnects do not refill it. Gateways reserve before dispatch including errors and cancellations. Each Saaras, Prism and 105B request reserves one unit. Translation and stock speech use UTF-8 bytes rounded up at two units per thousand, minimum one. These are conservative operational estimates. Actual charges depend on [provider pricing](https://www.sarvam.ai/api-pricing). Per 30 seconds, the gateway allows 24 starts per room and 90 across guests. Each seat has a 16-action processing limit and 40 voice endpoint requests per 30 seconds. Temporary throttling requires a deliberate retry. One guest can consume multiple rooms. Anonymous access cannot guarantee fair use.

**Important budget boundary.** Free hosting has no durable counter here. Restarts, redeploys and spin-downs destroy rooms and reset all process counters. A new process with the switch on can spend again. The allowance is shared within one process and cannot enforce an account-wide balance floor across restarts or other keys. Check spending after restarts. Leave public Live off when unmonitored if a hard reserve is essential. Avoid scaling out or automatically redeploying.

### Disable or roll back

- **One room** — either person chooses **Stop Live**. Pending work stops, grants rotate and private provider results clear. Text and delivery of original audio remain available in that connected public room. A dispatched request may still be billed.
- **All public rooms** — **Environment → Edit → WAPAS_PUBLIC_LIVE → false → Save and deploy**. The new process starts in Practice and existing sessions end. Verify **Create room** no longer offers public Live. To stop private trials too, remove `WAPAS_HOSTED_LIVE` from the service environment. For urgent abuse, suspend the service immediately in **Settings → Suspend Web Service**, or revoke a compromised provider credential in Indus. Resume only with safe settings.
- **Code rollback** — keep the public flag off. In **Events**, select the last known healthy Stage 11A deploy (local baseline `c473596`, verify the deployed SHA), select **Rollback → Rollback to this deploy** and confirm. [Render rollback behavior](https://render.com/docs/rollbacks) can restore earlier configuration. Recheck Environment, health, Practice, the two-device text exchange and Auto-Deploy. A rollback cannot recover room memory or reverse provider charges.
- **Private owner path** — when public rooms are enabled, the owner alone can open [the owner entry](https://wapas-cu1d.onrender.com/#owner), select **Create room** and follow the [private invitation steps](#3-activate-exactly-one-pair). The fragment only reveals the form. Server authorization still requires the owner token. Never share this token or put it into a URL. The old one-room, three-activation limits apply only to the private path.

## Earlier deployment modes

The following procedures describe public Practice, the private owner trial and local alternatives. Keep `WAPAS_PUBLIC_LIVE` absent or false when following these sections independently.

**Stage 09B decision for judges — [one Render Free Web Service](#public-practice-on-render-free) in a cardless Hobby workspace.** Judges open the public HTTPS home page without an account. One Node process serves the walkthrough, room API and [WebSockets](https://render.com/docs/websocket) on one port. Keep the generated hostname. No changes to the app, database or domain are needed.

Anyone can create rooms and use up the 32 room slots or free hosting allowances. Only holders of a valid invitation or session can access a particular exchange. Share only the home page publicly. Use fictional text. The host terminates TLS and the Wapas server handles conversation content. There is no end-to-end encryption. Public Practice never uses the provider. Hosted rooms cannot access a personal voice reader.

Keep the [offline fallback](#offline-fallback-and-live-evidence) ready. For the current public release use [Public Live on Render](#public-live-on-render).

## Stage 11A on the existing Render service

This section covers the separate **owner-operated, two-person trial**. Anonymous visitors can use the ordinary room and the [prerecorded Practice story](PRACTICE-AUDIO.md) without logging in. A key by itself gives nobody Live access. The separate [local recording procedure](LIVE-DEMO.md) still requires the terminal and has its own five-credit limit.

### 1. Prepare the service without secrets

1. Open [Render Dashboard](https://dashboard.render.com/). Choose the workspace containing the existing **Web Service** with URL [wapas-cu1d.onrender.com](https://wapas-cu1d.onrender.com/). Confirm **Free**, one instance, existing region and no billable extras. Keep previews off. Do not create another service. Check workspace usage and do not add a payment method, upgrade, or enable overages.
2. Go to **Settings → Build & Deploy → Auto-Deploy → Edit → Off → Save Changes**. Confirm repository `abhijithbhat/wapas`, branch `main`, runtime **Node**, blank root directory, build command `npm ci --include=dev && npm run build`, start command `npm start` and health check path `/healthz`. Keep the pre-deploy command empty. Record the current healthy deploy privately for rollback.
3. Under **Environment → Environment Variables → Edit**, use **Add variable** for missing entries. For the first deploy set only the first three rows below. Choose **Save only**. Do not import .env files, link a shared environment group or add secret files. See [Render's save options](https://render.com/docs/configure-environment-variables) and [platform variables](https://render.com/docs/environment-variables).
4. When the owner has reviewed the changes and made the Stage 11A revision available on the connected branch, open **Deploys → Manual Deploy → Deploy a specific commit**, select that revision and confirm deployment. Check the revision, successful build, `Wapas · HTTPS` in Logs and [health](https://wapas-cu1d.onrender.com/healthz). Complete the [Practice smoke test](#two-window-smoke-test) before entering secrets. [Render manual deployment options](https://render.com/docs/deploys).

| Variable | Value or action | Purpose |
| --- | --- | --- |
| `NODE_VERSION` | `24.22.3` | Tested runtime |
| `NODE_ENV` | `production` | Production HTTP and Live configuration |
| `HOST` | `0.0.0.0` | Bind on Render. Wapas also enforces this for Render. |
| `PORT`, `RENDER`, `RENDER_EXTERNAL_URL` | Leave Render-managed. Expect port supplied by Render, `true`, and `https://wapas-cu1d.onrender.com` respectively. | Port, platform and exact HTTPS origin |
| `WAPAS_HOSTED_LIVE` | **Live only** · `https://wapas-cu1d.onrender.com` without a trailing slash | Explicitly opts in this origin. A different hostname or missing setting keeps the owner feature off. |
| `WAPAS_OWNER_TOKEN` | **Live only** · private 64-character lowercase hex value generated below | Authenticates the room creator. Must differ from the API key. |
| `SARVAM_API_KEY` | **Live only** · existing private Sarvam key, entered in this service's Environment panel | Authorizes server-to-Sarvam requests. Never enter it on either Wapas screen. |
| `WAPAS_ORIGIN`, `WAPAS_PERSONAL_VOICE`, `DEBUG`, `NODE_DEBUG`, `VITE_*` | Leave unset | Use the generated hostname, avoid sensitive logs and keep client builds free of credentials. No hosted personal voice. |

### 2. Enable the private trial

1. In [Indus](https://indus.sarvam.ai/) check the correct account, service access and usage. Require **at least 110 spendable existing credits** before every activation, including **100 kept in reserve**, no competing usage, no automatic payment or top-up and unchanged prices. Reconcile prior use first. If uncertain, keep Practice. Wapas cannot inspect the account balance.
2. On a trusted Mac, generate the separate owner token directly onto the clipboard without displaying it. Keep it in your private password manager for the owner step. Avoid clipboard sharing, terminal recording and screen sharing.

   ```sh
   openssl rand -hex 32 | tr -d '\n' | pbcopy
   ```

3. On the same Render service, open **Environment → Environment Variables → Edit → Add variable**. Add the three **Live only** variables above individually. Paste the owner token in `WAPAS_OWNER_TOKEN` and the existing key only in `SARVAM_API_KEY`. Clear the clipboard. Choose **Save and deploy** to apply these to the already verified build. Wait until healthy. No frontend rebuild or new infrastructure is needed. Never put either secret in a URL, issue, chat, log or repository.
4. Verify a fresh public room still says **Practice · Text replies**. Only a collapsed owner option is new before pairing. `/api/health` reports the public default, never the existence of a private grant. [Render Free](https://render.com/docs/free) can sleep after 15 minutes idle. Open the homepage early and wait for a healthy response before inviting anyone.

### 3. Activate exactly one pair

1. **Owner on the replying device** — go to the [home page](https://wapas-cu1d.onrender.com/), select **Create room → Owner · Invite to Live**. In **Owner token**, enter only your private owner token. Choose **Create Live invitation**. Wait for **Live invitation** and a refreshed link. Only now choose **Copy link** or privately show the refreshed QR. The original Practice link is invalid.
2. **Other person on the asking device** — open that link in a separate browser within five minutes. Select the display language. To participate in Live, explicitly check **Allow synthetic voice replies in Live mode** and choose **Join as family**. Leaving the checkbox clear joins in Practice. The link works once. Anyone who redeems it first occupies the family seat, so keep the link private.
3. **Both people** — privately compare the six digits using a trusted channel before sharing anything. If they differ or the wrong person joined, use **Stop Live** and **End room**. The digits are for comparison only. They cannot authorize another room.
4. **Owner** — after the code and Indus checks, tick the confirmation and select **Activate Live** before the invitation expires. Both screens should say **Live · Sarvam voice**. **Family** — select **Allow translation of questions and checks** only if willing to share submitted questions and checks with Sarvam. Suggestion consent is separate and optional. Either person can stop Live at any time. No automatic renewal.

| English | ಕನ್ನಡ | മലയാളം |
| --- | --- | --- |
| Owner · Invite to Live | ಮಾಲೀಕರು · ಲೈವ್‌ಗೆ ಆಹ್ವಾನಿಸಿ | ഉടമ · ലൈവിലേക്ക് ക്ഷണിക്കുക |
| Join as family | ಕುಟುಂಬದವರಾಗಿ ಸೇರಿ | കുടുംബാംഗമായി ചേരുക |
| Activate Live | ಲೈವ್ ಆರಂಭಿಸಿ | ലൈവ് തുടങ്ങുക |
| Allow translation of questions and checks | ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ವಿನಂತಿಗಳ ಅನುವಾದಕ್ಕೆ ಅನುಮತಿಸಿ | ചോദ്യങ്ങളും അഭ്യർഥനകളും പരിഭാഷപ്പെടുത്താൻ അനുവദിക്കുക |
| Ask by voice → Transcribe | ಮಾತನಾಡಿ ಕೇಳಿ → ಪಠ್ಯಕ್ಕೆ ಪರಿವರ್ತಿಸಿ | സംസാരിച്ച് ചോദിക്കുക → എഴുത്താക്കുക |
| Read question in | ಪ್ರಶ್ನೆ ಓದುವ ಭಾಷೆ | ചോദ്യം വായിക്കുന്ന ഭാഷ |
| Send in | ಕಳುಹಿಸುವ ಭಾಷೆ | അയയ്ക്കുന്ന ഭാഷ |
| Speak → Play → Stop audio | ಮಾತನಾಡಿ → ಕೇಳಿ → ಧ್ವನಿ ನಿಲ್ಲಿಸಿ | സംസാരിക്കുക → കേൾക്കുക → ശബ്ദം നിർത്തുക |
| Stop Live | ಲೈವ್ ನಿಲ್ಲಿಸಿ | ലൈവ് നിർത്തുക |

### 4. Verify with consent and monitor

Use voluntary, fictional speech in private. Keep real names, private recordings and personal history out. Stop at the first unexpected result or uncertain cost. The following is a proposed owner check, not evidence of a real call.

1. **Family** — select **Ask by voice**. Leave **Detect language automatically** on or uncheck and select Hindi. Consent to the microphone, tap **Start recording**, say “मैं कल आ रही हूँ।” and tap **Stop recording**. Alternatively hold **Hold to talk** and release. **Listen to clip**, retry or cancel locally. Only **Transcribe** uploads the reviewed WAV to Saaras (one request). Check the actual editable words and language, correct them if needed and choose **Send question**. Verify nothing appeared on the other screen before sending.
2. **Owner** — confirm the original Hindi remains visible. Under **Read question in**, choosing **తెలుగు** requests one direct translation. Check the meaning against “నేను రేపు వస్తున్నాను.” Exact wording can vary. Use **Original** to discard the private reading. An unavailable result never becomes a generated example.
3. **Owner** — choose Kannada as the reply language, type “ನಾನು ಕಾಯುತ್ತೇನೆ.” and choose **Send in → हिन्दी → Translate** (one request). Compare, edit or discard with **Use my original words**. Select **Change voice** and a listed Hindi speaker. Check meaning, natural wording and exact approval only if satisfied. **Send text** uses no Bulbul call. For the audio test deliberately select **Speak** once (one request).
4. **Family** — verify the right earlier question, exact approved reply, synthetic label and selected speaker. Choose **Play**, **Stop audio**, then **Replay**. Replay temporarily reuses local audio without a new request or delivery. Starting another question must stop playback and remove replay. Already heard words cannot be recalled.
5. For the second cycle use an unrelated question, for example “मेरी किताब कहाँ है?” with a Kannada reply such as “ಮೇಜಿನ ಮೇಲೆ ಇದೆ.” If prompted, select **Reply to this** beside the new question. Two short four-request cycles fit in one fresh allowance without retries or suggestions. Do not approve text you cannot check. Use **Stop Live** and **End room** afterwards.
6. Monitor **Requests · Estimated credits reserved** on the owner's screen. Compare Indus usage and the balance before and after each cycle. Account for reporting delays. Never use restart as a budget reset. Do not save network traces, clips, invite links or transcripts as evidence.

### Spending and recovery

- [Sarvam pay-as-you-go prices](https://www.sarvam.ai/api-pricing) and [model rates](https://docs.sarvam.ai/api/getting-started/pricing) checked for this stage, before applicable taxes. Speech recognition ₹0.49/minute, formal Translate and real-time Bulbul v4 Flash each ₹2/1,000 characters. Prism ₹4/million input tokens. Sarvam 105B introductory ₹10/million uncached input and ₹25/million output tokens. Recheck before enabling. A suggestion may use two calls.
- One pending or active room per process. Live lasts at most five minutes inside the 20-minute room. Ten provider attempts **or** ten estimated reserved credits per room, shared by both seats. One request at a time, six starts per rolling ten seconds across sessions, three activations per process (at most 30 reserved credits). Six failed owner checks in a minute block further checks until the window clears. The public room pool still has 32 slots.
- Reservations round speech and translation input **bytes** up at ₹2/1,000, with at least one credit per operation. Saaras, Prism and 105B each reserve one per call. Long text can use several. Translation and suggestions leave capacity for Speak. Failed, aborted and uncertain requests retain reservations. No automatic retries or refunds. A rate limit or rejected candidate can be retried deliberately while authorized. A provider HTTP error or uncertain timeout closes Live. Check Indus before trying a new room.
- These are process limits, **not a durable account cap**. Disconnect, expiry, room end or Stop Live removes authorization. Render sleep, replacement, restart and deploy lose all seats, reservations and grants. Every subsequent session needs a fresh owner credential check, private pairing and balance confirmation. Keep one service, no replicas, no previews and no overlapping deployments during Live. Do not offer unrestricted public Live.
- **Immediate stop** — either device selects **Stop Live**. It cancels pending work, stops clips and returns the room to Practice. A request already dispatched may still be charged. Without either device, use **Suspend** for the service or revoke a compromised key in [Indus](https://indus.sarvam.ai/). For ongoing shutdown delete all three Live-only settings in **Environment → Edit → Save and deploy**. Verify a new room has no owner option and still handles text.
- **Rollback** — after shutdown, go to **Deploys → Rollback** beside the last known healthy Practice revision, then **Rollback to this deploy**. Check active environment settings again, keep Auto-Deploy off and repeat the health and two-browser Practice tests. If the artifact is unavailable, use **Manual Deploy → Deploy a specific commit** for that known-good revision with Live settings removed. If no safe revision exists, leave the service suspended. [Render rollback behavior](https://render.com/docs/rollbacks).

## Public Practice on Render Free

For a **new Practice-only service**. Use the [existing service procedure](#stage-11a-on-the-existing-render-service) for this project.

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

4. When authorized to publish, check the [Node version](https://render.com/docs/node-version) and leave [Render-provided variables](https://render.com/docs/environment-variables) untouched. Confirm **Free** and $0 before clicking **Deploy web service**. Under **Deploys** check the commit and healthy status. **Logs** should show `Wapas · HTTPS`. Verify **Settings → Auto-Deploy → Off**, **Health Checks → /healthz** and **Billing**. Open the assigned [HTTPS address](https://render.com/docs/tls) in a signed-out window. Run the [smoke test](#two-window-smoke-test) before sharing. A green health check alone cannot verify room connections. Avoid deployments during exchanges.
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

5. Expect **Wapas · HTTPS**. In a fresh private browser, first verify the base URL and `/healthz` require Cloudflare sign-in before showing any app content. An unlisted address must not get access. If the gate is missing, stop terminal A immediately. Each tester should open the **base URL** in their own browser and complete the email PIN check **before** creating a room. Open the family invitation in that same authenticated browser. Use no third-party link shortener or QR service.
6. Run the [smoke test](#two-window-smoke-test). Stop the connector when finished. The hostname changes on every start. Use a fresh app process, updated origin and new invitation each time.

Cloudflare documents [WebSocket proxy support](https://developers.cloudflare.com/cloudflare-one/faq/cloudflare-tunnels-faq/), [HTTPS forwarding](https://developers.cloudflare.com/fundamentals/reference/http-headers/#x-forwarded-proto) and [connection resets and idle timeouts](https://developers.cloudflare.com/network/websockets/). Quick Tunnels have no uptime guarantee, a 200 in-flight request ceiling, no SSE and interactive browser authentication. Email sessions last at most four hours and end when the connector stops. They do not extend Wapas's room lifetime. The PIN gate, header forwarding and authenticated upgrade on a real hostname still need a supervised test. If authentication or WSS fails, take the tunnel offline. Keep the checks enabled.

## Architecture and trust boundary

- [Node entry point](../src/server/index.ts) serves `dist/client`, session POSTs and Socket.IO on one port. A static-site upload cannot run this server. `GET /healthz` returns only `{"ok":true}`, including for an internal health probe. It does not test pairability or provider availability.
- [Hosted configuration](../src/server/hosting.ts) requires one exact HTTPS origin. Static and API traffic require the configured Host and `X-Forwarded-Proto: https`. Room creation, joins and socket handshakes additionally require the exact Origin. Keep the raw HTTP listener isolated behind a TLS terminator that overwrites the [forwarded scheme](https://render.com/tutorials/web-service-vs-static-site/web-services). A header is not authentication. No catch-all CORS, request-derived allowlist or blanket Express proxy trust. The client uses relative requests and same-origin WSS.
- [Client](../src/client/session.ts) and [server](../src/server/practice.ts) use WebSocket only, with no HTTP polling fallback. Check for HTTP 101 at `/socket.io/`. A blocked upgrade means reconnect or switch networks. Pings run every 3 seconds with a 5-second timeout. [Render routes connections independently](https://render.com/docs/websocket) and can replace an instance. Both roles plus all HTTP, upgrade and reconnect traffic must reach the **same live process**, even without polling.
- Up to 32 rooms live in memory. Each has two seats, 32 questions, 64 deliveries and a hard 20-minute lifetime. The family invitation is a single-use bearer credential valid for at most five minutes. It lives in a URL fragment stripped by the app, is redeemed in a POST body and can be revoked before use. Anyone who gets the link and passes the outer gate can redeem it first. Tab sessions authenticate socket connections. No secrets belong in paths or query strings.
- Only the participant chooses a send. Reload can restore a tab's role and confirmed exchange while that process and session survive. Unsent drafts are page memory only. A connection interruption preserves them in the open tab and pauses approval. A sleep, restart, deploy or replacement discards all room state. Expect expiry, return home and create a fresh room. No conversation files, persistent disk or backup recovery.
- The [hosted gate](../src/server/hosted-live.ts) requires explicit Render configuration, authenticated invitation and separate activation. There is no hosted terminal grant, personal reference reader or arbitrary proxy. Typed Practice and fixed local examples use zero provider credits. Optional Practice mic clips stay on the device. Use typing for this demo. The app does not log requests, bodies, socket payloads or credentials. Keep debug and tracing off. Providers can still collect operational metadata. Never export a network trace, link, QR, token or private terminal.

### Why keep Node instead of porting to Workers?

[Cloudflare Containers](https://developers.cloudflare.com/containers/platform/pricing/) require a paid plan. [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) depend on the local computer and have no uptime guarantee.

[Workers](https://developers.cloudflare.com/workers/) can serve assets and HTTP. Their [Node HTTP adapter](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/) uses virtual ports and lacks the server `upgrade` event used by this Socket.IO stack. A [Worker WebSocket](https://developers.cloudflare.com/workers/runtime-apis/websockets/) implementation would need compatible transport handling and an authenticated route to one [Durable Object](https://developers.cloudflare.com/durable-objects/) per room, including invitation redemption and reconnects. Hibernation can retain sockets while dropping JS state after about 10 eligible idle seconds. Existing timers complicate [hibernation](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/). Session recovery, expiry and private-data lifetime would need redesign. No such port or storage was added.

[Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) includes 100,000 requests/day and 10 ms CPU per invocation. [Durable Objects Free](https://developers.cloudflare.com/durable-objects/platform/pricing/) allows SQLite-backed objects, 100,000 requests and 13,000 GB-s/day. Exceeding free limits can cause failures. Workers [advertises a no-card start](https://www.cloudflare.com/products/workers/), but separate [Access protection](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) via [Zero Trust onboarding](https://developers.cloudflare.com/cloudflare-one/setup/) asks for payment details even on Free. The protected Quick Tunnel uses its own accountless flow.

## Stage 10C · Public Live decision

Stage 10C intentionally restricted all hosted rooms to Practice. Stage 11A keeps the public default and adds the [bounded owner trial](#stage-11a-on-the-existing-render-service). Unattended or public paid access would still require durable aggregate reservations across restarts and workers, account controls and separate abuse protection.

## Two-window smoke test

1. Verify `/healthz` returns `{"ok":true}` and `/api/health` returns `{"mode":"practice"}`. From the home page try **ಅಪ್ಪನಾಗಿ ಉತ್ತರಿಸಿ ನೋಡಿ · അച്ഛനായി മറുപടി നൽകൂ · Try replying as Appa**. Follow the [one-device check](PRACTICE-AUDIO.md). Expect a labelled stock clip only after approving the matching Kannada reply to Sunday and choosing Play. Confirm the text-only option, listener check and independent message. No room, microphone or provider request should be needed.
2. Return home and use **Create room**. Privately pass the family link to a second independent browser and choose **Join as family** within five minutes. Check **Connected** and **Practice · Text replies** on both. In a third window the used invitation must be rejected. No operator code, active Live badge, personal voice or real upload should appear in this pair.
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
