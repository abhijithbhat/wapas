# Wapas status

## Stage 12 · GitHub README

- Reworked the [README](../README.md) around the Sunday interruption, guided Practice and a two-phone Live walkthrough. The [banner](assets/wapas.svg) adapts the existing family illustration. Provider and test claims use earlier [recorded evidence](TESTING.md).
- Offline checks passed for the static SVG, 34 local links and asset references, both legacy README anchors and both Mermaid diagrams. Local Chromium previews at 320, 390 and 932 px showed no horizontal overflow with the details expanded. `git diff --check` passed.
- Documentation only. No application tests, builds, provider calls or deployment. No public demo video URL was available. GitHub’s hosted rendering and external links remain unchecked. Next, preview the two diagrams and the mobile walkthrough on GitHub.

## Stage 11C.1 · Voice translation in both directions

**Local changes on main, base `9d0173f`.** No commit, push, deployment or billing change. See [test evidence](TESTING.md#stage-11c1) for the owner's observation, controlled reproduction and Live checks.

- The shared candidate check incorrectly treated a positive Kannada quantifier as negative. A real English translation returned HTTP 200 and was discarded. A separate fixture reproduced rejection of a valid short Tamil affirmative. Swapping the same fixture between senders moved the error with the words. Same-language processing reused the transcript. The complete Sunday exchange also passed on the unmodified build. There is no evidence that one role lacked access.
- Both directions use the updated checks for short forms, negation, weekday preservation, script and numbers. Rejected candidates cannot be cached or synthesized. A stage and category identify failure without exposing content. Listen reuses the current reading and still requires an authenticated request to the server. Room isolation, sender permission, listener consent, playback gesture, limits and interruption checks remain active.
- In two isolated Chrome contexts using a local public Live replica and genuine provider responses, Father received the Kannada question in Tamil. Daughter read and played Father's reply in Tamil, English, Hindi and Malayalam. The isolated false rejection passed after correction. A short Kannada negative played in English and an English voice reply was read in Kannada. The stage reached **40/40 estimated credits** with stock audio only.
- Offline verification passed 751 Vitest cases across 19 files, including all 121 language pairs for each sender. Playwright passed 41 WebKit checks. Chrome passed all 21 hosted and public checks with a clean exit using one worker. The initial parallel Chrome run passed its assertions but timed out during worker shutdown. `npm run lint`, `npm run typecheck`, `npm run build` and `git diff --check` passed. The existing Vite bundle-size advisory remains.
- Open risks include unseen wording, mixed speech and ambiguity outside the lexical checks. The physical symptom across all ten targets could not be reproduced verbatim. The matrix uses fixtures and has no native-speaker review. A separately authorized two-phone check should repeat a short and a complete reply in both directions and capture only stage, issue and status if processing fails. Use a fresh allowance for any Live calls.

## Stage 11B · Received voice, suggestions and translation wording

**Local revision on main, base `6aa7e52`.** No commit, push, deployment or billing change. The existing deployment was exercised with non-sensitive stock audio. It still runs the earlier behavior.

- **Finding.** The old processing path hid the failing operation and reason. Both Read and Listen depend on recognition. Failed detection could leave the listener unable to correct the input language. The original human-audio incident could not be attributed to a single trigger. All three reported lengths passed real recognition with a public sample before edits. On the unchanged hosted service both a paired HTTP check and a Chrome recording check succeeded.
- **Repair.** Preserved the 16 kHz PCM format, room-scoped original, per-role grants, consent, counters, interruption checks and explicit Play. Guest recognition has a 20 s provider deadline and a longer client deadline. Production diagnostics use fixed stage, reason and optional numeric upstream status. Manual retry can use the same recording with its original setting, automatic detection or a chosen language. Successful reprocessing discards previous derived readings and audio. No automatic provider retry.
- **Suggestions.** A rejected extra phrase explained the reproduced tea/coffee failure. The structured request now restricts choices to the permitted groups. Both the final real check and fixtures passed. Sunday and Monday triggered intentional uncertainty. Confidence thresholds and output checks stand.
- **Wording.** Optional grammatical form for each author's outgoing translation only. No inference or stored identity. The original and editable candidate remain separate. Confirmation is still required. Unspecified wording can still yield a gendered result.
- **Live evidence.** The local production build completed original playback, real recognition, translation and stock playback in both directions, Hindi → Telugu and Kannada → English. Pre-send Telugu and English text was editable. A three-way Kannada → Hindi test checked default, masculine and feminine endings. The stage used **25/25 estimated credits**. No further Live attempts under this allowance.
- **Offline checks.** `npm test` passed 628 tests in 18 files. Playwright passed 17 Chrome public/hosted checks and 74 WebKit public/hosted, suggestions, microphone and translation checks. `npm run lint`, `npm run typecheck`, `npm run build` and `git diff --check` passed. Vite still warns about bundle size.
- **Next check.** Physical devices, human speech, human assessment of language quality and a post-deploy retest are outstanding. Under a separate allowance follow the [two-phone procedure](TESTING.md#next-physical-device-check) and [release instructions](DEPLOY.md#stage-11b--update-the-existing-public-service). If the symptom recurs, collect only the failing operation, category and numeric status. [Detailed evidence](TESTING.md#stage-11b).

## Stage 11A.1 · Public Live and two-way voice

**Local implementation only.** The owner reports Stage 11A on Render. Public access requires deploying this version and setting the [server opt-in and limits](DEPLOY.md#public-live-on-render). The ordinary Stage 11A route had only Practice capabilities. An owner key in Render did not authorize that route. No production settings, credentials, paid plan, billing, Git history or deployment changed in this stage.

### Changes

- With public Live enabled, either entry button opens a regular room. The linked devices get separate room permissions. They can use text and original voice immediately. Both must consent before provider use. The owner invitation stays separate and personal cloning stays disabled on hosting. The Practice story remains independent.
- Both people can start a conversation, record up to 15 seconds, preview, retry, cancel, send an original or transcribe privately and edit. Synthetic speech requires the displayed words, chosen stock voice and deliberate action. Incoming recordings need the sender’s permission and the listener’s opt-in before any provider processing. Reading and listening preferences stay per tab.
- Authenticated HTTP carries audio, with the Socket.IO ceiling unchanged at 16 KiB. Only opaque note metadata goes in shared history. The room keeps up to 24 delivered clips and 6 MiB of audio plus 2 MiB of private listening audio. End and expiry drop the store. A disconnect cancels in-flight work and rotates credentials. Rejoining preserves delivered originals and open-tab text drafts. Both people must grant Live again. A reload can lose unsent work.
- Public defaults are eight active Live pairs, 120 provider attempts or estimated units per room and 300 estimated units across one server process. Rate limits protect each seat, room and process. Public consent cannot refill the room allowance. **Restarts reset the public allowance.** Anonymous callers can occupy capacity or use up the enabled allowance. The app cannot protect a durable account-wide reserve across deployments, other keys or repeated restarts.

### Evidence and limits

| Check | Result |
| --- | --- |
| `npm test` | 624 passed in 18 files, including transfer isolation, stale permission, duplicate delivery, consent, memory, expiry, concurrent rooms and usage limits. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check` | Passed. Vite warned about a 895.68 kB minified client bundle. Only the existing approved Kannada Practice WAV was packaged. A client marker scan found no provider endpoints, key names or server-only environment flags. |
| WebKit full local regression run | 257 passed at the first checkpoint, before the final public failure, layout, permission and suggestion cases were added. |
| Chrome and WebKit Live checks | 14 passed in each browser on the final build. The 11 [public](../e2e/public-live.pw.ts) and 3 [owner](../e2e/hosted-live.pw.ts) tests use independent contexts and local provider substitutes. The phone layout check covers all eleven display languages at 320 px and an independent 1280 px desktop. |
| Genuine provider check | Five HTTP 200 responses from the real adapters with fictional content. Hindi stock input → automatic Hindi transcript → Telugu text, plus Kannada text → Hindi text → Hindi stock audio. Non-silent PCM and expected Hindi and Telugu wording were checked programmatically. Five estimated units reserved. The actual Indus debit is unknown. |

**Reproduce offline** with `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` for the full suite. For the two hosted paths run `npm run test:e2e -- e2e/public-live.pw.ts e2e/hosted-live.pw.ts` and repeat with `WAPAS_TEST_BROWSER=webkit`. Keep local provider credentials unset. These tests use synthetic microphone samples. [Detailed checks](TESTING.md#local-browser-and-server-evidence) distinguish fixture results from [real provider results](TESTING.md#genuine-provider-evidence).

**Open risks.** No deployed Live visitor, physical phone microphone, human listening or native-speaker assessment was tested. Real Prism and 105B responses, mixed speech and all other language combinations were outside the five-request smoke check. Simultaneous provider operations in one room can require a retry. Outgoing speech stays bounded at 80 characters and 240 bytes. Private listening accepts up to 240 characters and 720 bytes and a bounded provider response. Long or unsupported results can fail. Keep the original or send text. No end-to-end encryption, provider deletion guarantee or accessibility certification is claimed.

**Next manual check.** After operator deployment, use [two fresh devices and fictional plans](TESTING.md#public-visitor-check). Confirm the actual cold start, original voice playback, Telugu reading, Hindi speech and credit usage, then verify the public disable switch. No Stage 11B work.

## Stage 11A · Controlled hosted Live

**Local implementation ready for a supervised Render trial.** The existing deployment is unchanged. No credentials were read from the owner's account, no provider requests or billing changes were made, and no Git staging, commits, push, publishing or deployment took place. [Owner setup, limits, verification and rollback](DEPLOY.md#stage-11a-on-the-existing-render-service).

### Diagnosis

The owner reported successful recording followed by **Use example**, a custom Hindi question offering a Practice translation in Telugu, and no custom spoken response. All three came from the same hosting boundary. Previously the [entry point](../src/server/index.ts) constructed a gateway only on loopback with a terminal. The family recorder had no upload grant, the [translation handler](../src/client/session.ts) selected a finite local phrase table, and the paired room had no speech lease or family playback consent on Render. Recording support alone never enabled Saaras. The Kannada storytelling audio is a separate approved recording. These are owner observations and code findings. No fresh production traffic was generated.

### Practice and hosted Live audit

| Feature | Public Practice | Owner-authorised Live room |
| --- | --- | --- |
| Microphone and Saaras | Hold or tap, review locally and optionally insert clearly marked sample text. No transcription. | Family chooses Transcribe after reviewing. [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) receives a validated 16 kHz mono WAV up to 15 seconds. Only that tab receives the editable result. Sending or correcting is separate. |
| Language detection | Local script and word clues for reply drafts. Manual selections win. | Same, with hints for new typed family questions. Speech uses `unknown` for detection or an explicit language. Unsupported detections fail closed. Check the displayed language, especially for Hindi and Marathi. |
| Read question in | Fixed fictional examples and manual notes. No custom provider translation. | Family permission required. Selecting a different language explicitly requests [Sarvam Translate v1](https://docs.sarvam.ai/api-reference/text/translate-text) on the actual confirmed revision. Original, private reading, loading, correction, retry and original-language controls remain available. |
| Send in | Editable examples or manual wording. | Translate the actual private draft on demand. Compare originals, edit or discard, choose speaker and approve exact words. Same-language sends bypass translation. No pivot language. [Direct Indic translation guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation). |
| Quick replies, Prism and 105B | Local examples and editable neutral controls. | Neutral choices stay local. With separate family consent, an explicit request can call [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) on an eligible latest question, then [105B](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) only for a sufficiently clear, supported plan. Validation may discard all options. No automatic send. |
| Speech and stock voice | Rooms deliver text. Guided demo plays the single matching prerecorded Kannada reply on Play. | [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) uses the exact approved words and [selected stock ID](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices). Play requires a fresh server check. Stop silences remaining audio. Replay reuses the local clip for up to 30 seconds after the first finish or stop, with a fresh validity check and no new delivery or synthesis. |
| Hold My Turn, Correct Me, listener confirmation and independent messages | Real two-seat state transitions with earlier-question binding, opt-in checks, explicit decisions, private drafts and no implicit agreement. | Same controls. Incoming input aborts stale work and invalidates queued playback. An already heard word cannot be recalled. Corrections preserve the original record. |
| Family phrases | Optional, human-approved local profiles. | Same. No automatic relationship inference, cloud phrase store or provider training workflow. |
| Personal speech and Content Studio | Neither is enabled. | Neither is enabled. [Content Studio](https://docs.sarvam.ai/creative/studio-overview) is a separate Sarvam workspace. The existing consent-gated local adapter uses the voice cloning API. There is no Studio client or Studio output in Wapas. |

The eleven [configured languages](../README.md#language-capabilities) retain the same provider contract coverage. Messages and translation candidates are limited to 1,000 UTF-16 units. Stock speech is limited to 80 code points and 240 UTF-8 bytes. The server checks language, generation, revision, permissions, attempt order and active seats. The public story and normal room links stay in Practice. The new copy explains both limits and the Connected badge stays on one line.

### Authorisation and residual risk

[Hosted configuration](../src/server/hosted-live.ts) checks production Render settings, an exact hostname, a separate owner credential and a server-side key. The current connected creator trades an unused Practice invitation for a single-use Live invitation. Neither that link nor the six-digit comparison alone enables spending. Family playback opt-in, pairing and a separate owner confirmation are required. The password field clears on submission. The owner token is never put in a link, socket event or browser storage by Wapas. Only short-lived room access and the existing preferences may persist in the browser.

A five-minute grant shares ten attempts and ten estimated credits across the pair. One request runs at a time. Six starts per ten seconds and three grants per process limit aggregate use. Only the owner's screen shows the estimated reservations. See [rates, assumptions and shutdown](DEPLOY.md#spending-and-recovery). These limits do not measure the account balance. The owner must check and reconcile Indus each time. Restarting destroys the room and needs fresh authentication. There is no cross-process ledger, protection against other applications spending the same credits or guarantee of uptime on Free. A leaked invitation can take a seat. A leaked owner token must be rotated immediately. The server and Sarvam can process authorised content. No end-to-end encryption or provider deletion claim.

### Verification and next manual check

| Command or check | Result |
| --- | --- |
| `npm test` | 619 passed across 17 files. Includes authorisation, session isolation, cancellation, expiry, rates, restart, provider substitutes and the existing multilingual suite. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 251 passed with two-context room checks, the three new hosted scenarios, all 121 display pairs in the existing Practice suite and the original recording experience. |
| Chrome with the filter below | 30 passed. The Chrome worker processes hung during shutdown after all results and were stopped. The reporter exited successfully. A separate one-worker Chrome run completed all three hosted cases normally. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- e2e/first-use.pw.ts e2e/hosted-live.pw.ts --workers=2` | 35 passed again after updating the first-use explanations in all eleven locales. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check` | Passed. Vite warns about the 857.52 kB JavaScript chunk (229.11 kB gzip). The four client artifacts had no API key or owner variable names, provider URL, subscription header or cloning route. The only audio asset was the approved Sunday Kannada WAV. |

```sh
npm run test:e2e -- --workers=2 -g 'hosted |native recording|Monday interrupts|reading needs consent|blocked clip|double tapping|manual language|pointer cancellation|private independent translation|a translated clarification|denied microphone|unsupported microphone|the paired recording'
```

The [two-browser checks](TESTING.md#stage-11a--hosted-live-fixtures) corrected a Retry button initially labelled Reconnect. The earlier Chrome attempt containing that case was interrupted. Passing totals above come from completed runs. No regression was observed in the completed checks. Browser fixtures used independent local contexts, synthetic input and silent PCM. The two custom conversations exercised eight provider-shaped requests including edited text, with zero outbound provider traffic. This does not establish live model accuracy, sound quality or Render proxy behavior. Stage 10B evidence remains historical.

**Next manual check** — the owner can follow the [bounded procedure](DEPLOY.md#4-verify-with-consent-and-monitor) with a consenting second person and fictional examples. Compare the actual Hindi transcript, Telugu reading and spoken Hindi against the approved wording. Check both physical Chrome and Safari devices, mic permission/codec behavior, audio output, actual Indus debits and restart behavior on Render. Native review and genuine provider testing across the eleven languages remain outstanding. No accessibility certification or provider retention claim.

Suggested commit message — `feat: gate hosted Sarvam Live behind owner-approved two-person rooms`

## Stage 10D · Eleven-language family conversations

**Local only, ₹0 additional spend.** No live provider requests, billing changes, voice cloning, publishing, deployment, Git staging, commit or push. Render remains unchanged. The [capability matrix](../README.md#language-capabilities) lists each language, voice pair and public audio limit. [Testing](TESTING.md#stage-10d--multilingual-practice) separates simulated, historical Live and outstanding human checks.

### Implementation

- Retained Kannada, Malayalam and English. Hindi, Tamil and Telugu passed the six-language checkpoint before adding Marathi, Bengali, Gujarati, Punjabi and Odia. The shared configuration drives accepted codes, native and English labels, script checks and two documented stock speakers per language. HTML uses `or-IN` for Odia and the API uses `od-IN`.
- Both screens and the guided story use native text. Display, input, reading and delivery remain separate. Manual selection survives edits. Hindi and Marathi use conservative word clues alongside script detection. Ambiguous input can fall back to the participant’s preference.
- A participant can review a private reading, keep the source, correct the wording or approve an exact translation. Same-language replies skip translation. Practice matches a finite set of fictional lines directly. Novel phrasing may be unavailable. Visit and drink prompts demonstrate local editable suggestions. No new public audio. The exact approved Stage 10C Kannada receipt still requires Play.
- Room access, consent grants, spending limits, stale-event checks and the two-person delivery protocol remain in place. Personal speech is unavailable for the eight additions. A scan of the built client found only the existing Kannada WAV and no Sarvam endpoint, provider key name, subscription header or reference-audio field.

### Verification on Node 24.22.3 and npm 11.5.1

| Local command | Result |
| --- | --- |
| `npm test` | 612 passed across 16 files, including 110 direct directions, 11 bypasses, native numerals, mocked Saaras, Prism, 105B, stock speech and failure cases |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 248 passed. All 121 ordered display pairs exercised in the translation suite with two browser contexts. Other controls used the per-language sample described in Testing. |
| `npm run test:e2e -- --workers=2` with the Chrome filter below | 45 passed, covering the same full matrix, room interruptions, picker layout, recording controls and listener clarification. |
| `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check` | Passed. Vite warned about the single 838.54 kB minified JS bundle, 222.75 kB gzip estimate. All locale text loads together. Slow-network cost has not been measured. |

```sh
npm run test:e2e -- --workers=2 -g 'Practice reading and output|editable Practice examples|language pickers|optional Sunday continuation|the paired recording stays'
```

Chrome captured 68 local PNGs in the owner’s Desktop folder `Wapas-10D-Review`, outside the repository. The Hindi question, Kannada private reading and draft, approved Hindi reply and original question were visually inspected. No external browser requests or page errors were observed during capture.

### Limits and next manual check

No regression was observed in the tested paths. Human language quality, screen-reader pronunciation, device keyboards, real speech quality, provider acceptance across languages and slow connections remain unverified. The eight new interfaces include machine-assisted text. The negative, script, day and time checks are incomplete by design and cannot replace review. Public Practice never contacts the providers. Only the two earlier Kannada-source translation examples have Live evidence.

Next, use two phones on local Practice with a willing fluent reader. Try Hindi → Kannada → Hindi. Interrupt a Sunday answer with Monday and check the draft stays private. After deliberate review, verify both people identify the same original day and that Monday stays open. Declining or not answering is valid. Use the [bounded owner check](TESTING.md#optional-owner-only-language-check) only under separate approval.

## Stage 10C · A prerecorded reply in public Practice

**Local changes only, ₹0.** The owner’s Render deployment is unchanged. No provider calls, microphone recordings, personal voice access, credentials, new dependencies, billing changes, deployment, Git staging, commit or push in this stage.

### What changed

- The opening keeps the family illustration and explains why a slow “Yes” needs the right question. It distinguishes the one-device example, a two-device conversation and the separate recorded Live evidence. No accessible video URL was provided, so the site has no Watch link.
- **Try replying as Appa** → **ಹೌದು, ಊಟದ ನಂತರ.** → **Review Sunday reply** → **Send reply** → **Play**. The daughter sees Sunday immediately above the reply and Monday still open. A listener check is optional. The four-action text path, private edits, holding, changing targets, silence, independent messages and correction remain available.
- [The only shipped recording](PRACTICE-AUDIO.md) is the fictional Stage 10B Kannada stock reply in Chaitra’s synthetic voice. All three interfaces offer the same explicitly labelled choice. Malayalam and English meanings are written aids. Their own replies remain text only. Source, wording, language, stock voice, review and delivery must match. Play is deliberate, with Pause, Resume, Replay, Stop and a text fallback.
- On phones, **Quick replies** opens beside Review. The original question, private draft, **Send in** and exact delivery text take priority over future voice preferences. Live still shows voice and approval before Speak. In the 390 × 844 short English case the delivery row moved up 427 CSS px. No consent or review gate was removed.

### Live evidence reconciled

The [Stage 10B results](#stage-10b--live-recording) agree with the local usage summary, both MP4s, subtitles and original PCM. Saaras returned a transcript that needed correction. [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) retained Sunday in Malayalam. [The adapter](../src/server/translate.ts) uses `POST /translate` with `sarvam-translate:v1` in formal mode. Mayura was a planning target. An earlier checkpoint observed Kannada → English. Four other translation directions have fixture evidence only.

Prism responded successfully, but Wapas took its neutral branch. The reason was not logged. No 105B request followed. Bulbul v4 Flash produced the Kannada line heard in both cuts. English narration was offline. The listener repair used Practice. 105B suggestions and personal cloning have fixture coverage only.

[Sarvam Content Studio](https://docs.sarvam.ai/creative/studio-overview) is a separate dashboard workflow. The app has a consent-gated `/voices/clone` adapter. A search of available Git refs for Content Studio found only the prior Stage 09A absence note. No integration, removal, failure or Studio-generated asset is evidenced here. External dashboard activity is unknown.

### Verification and limits

- On Node 24.22.3, `npm test` passed 222 tests across 15 files. `npm run typecheck`, `npm run lint`, `npm run build` and `git diff --check` passed. Vite still warns about one large minified JavaScript chunk (509.89 kB, 154.59 kB gzip). The 67,076-byte WAV loads separately.
- `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` and the equivalent Chrome run each reported 150 passes. The final Chrome run needed one idle worker stopped during shutdown after all results. The runner exited successfully. No test was skipped. After the final teardown wait, a targeted WebKit rerun of `e2e/accessibility.pw.ts` passed all 14 checks.
- [Sanitised test evidence](TESTING.md#stage-10c--one-device-practice-audio) includes local hosted-mode checks, the failed conditions corrected during development and before/after measurements. The guided path made zero browser API requests and zero server egress attempts. All three languages used only the local WAV after Play.
- 39 automated axe scans reported zero violations. Checked 320, 360, 390, 430, 768 and 1440 px, enlarged type, touch, keyboard navigation and a shortened viewport. Review images are in `~/Desktop/Wapas-10C-Review/{before,after}/`, outside the project.
- [Keep Render in Practice](DEPLOY.md#stage-10c--public-live-decision). A restart clears process counters. Restricted public Live would require server-side authorisation and durable atomic spending limits across sessions, retries and restarts. No public gateway was added.
- Still untested are real phone keyboards, assistive technology, native listener comprehension, the ten-second first impression, the new build on Render and the two missing speech languages. The account statement and production rights check remain private to the owner. No timing or accessibility certification is claimed.
- **Next manual check.** With a willing new visitor, ask which day Appa meant and what remains undecided after one unaided try. Then try a different answer and verify no recording plays. Use only fictional plans. The [owner procedure](PRACTICE-AUDIO.md#owner-procedure-for-the-two-missing-recordings) is prepared for later review. No further stage has begun.

## Stage 10B · Live recording completed locally

**One scripted take, two isolated Chrome sessions.** Four real requests returned HTTP 200. The gateway reserved four estimated credits out of five and returned to Practice. No retries. Actual charges and remaining account balance were not measured. No deployment, Render settings, billing, top-ups, personal voice, posting or Git writes.

| Product and contract | Observed in this take | Time to HTTP headers |
| --- | --- | --- |
| [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | Transcribed 3.36 seconds of synthetic Kannada input. Sunday was present. The transcript needed correction before sharing. | 449 ms |
| [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) | Kannada → Malayalam preserved the visit question and Sunday. Private reading appeared beside the original. Mayura is a separate model and is not connected. | 1,361 ms |
| [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) | The request succeeded. Wapas took its neutral path and offered manual wording. The precise validation or confidence condition was not recorded. | 134 ms |
| [105B](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) | Skipped by the existing suggestion gate. The speaker used an independently scripted Kannada draft. Editable model options have fixture evidence only. | No request |
| [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | The receiver played a 1.52-second Chaitra stock reply in Kannada tied to Sunday. The exported sound came from that completed playback. | 330 ms |
| Content Studio | No adapter or fixture coverage. | No request |

These are single observations to response headers. The earlier Kannada → English check measured 916 ms from browser request to acknowledgement, a different interval. [Testing evidence](TESTING.md#stage-10b--live-recording) distinguishes this take from the rehearsal.

### Recording and controls

- The [interactive launcher](LIVE-DEMO.md) uses the existing server-only key loader, paired-room operator and consent controls. The combined grant is unavailable to the ordinary dev operator and hosted Practice. The recorder checks request order, models, languages, scripted text and stock voice. Five minutes, five attempts, five estimated credits and one request at a time remain in force. The owner check protects the 100-credit reserve. Only Indus can verify actual account usage.
- For this delegated recording, a temporary local controller operated the two fictional roles with separate decisions for transcription, send, translation, suggestions, speech, Play and clarification. A stock Kannada file supplied the browser’s virtual microphone. No physical microphone or cloned voice was used. The reply was already in Kannada. The interruption was English. The listener question and deliberate correction ran in **Practice · Text only** after Live ended.
- Saved the 60-second demo, 30-second social cut, two English SRTs, 1080p thumbnail and sanitised usage summary outside Git in `~/Desktop/Wapas-Demo-Exports/`. Both videos are edited app crops with the Wapas illustration, editorial tap highlights, open captions and separately labelled synthetic English narration generated locally with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). No narration service or additional Sarvam call. The manual launcher produces the simpler guided edit.
- Node 24.22.3 · `npm test` passed 217 tests across 14 files. `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` passed 133 checks. The separate Chrome fixture rehearsal passed. `npm run build` including typecheck, `npm run lint` and `git diff --check` passed. Vite warned about the 502.52 kB minified chunk, 152.59 kB gzipped.
- FFprobe verified 1920 × 1080 H.264 at 30 fps with AAC, 1,800 and 900 frames. FFmpeg decoded both destination files. Verified 15 and 10 subtitle cues respectively, the thumbnail dimensions, and selected frames and audio.

**Open checks.** Reconcile the actual account debit in Indus. A future voluntary trial could assess Kannada word recognition, Malayalam phrasing, pronunciation and the intended day with a listener on separate hardware. Live 105B suggestions, other language combinations, physical microphones and real-world comprehension remain unverified here.

## Stage 10A · Listener understanding confirmation

**Local only · ₹0.** No deployment, public setting change, provider request, billing change or personal recording. Render remains on the previously deployed Practice build. The new experience is in this working tree.

### What changed

- Family can privately type or use the existing consent-based microphone editor on an eligible delivered answer or independent message. Review shows the source, exact interpretation and language before the separate send. Starting input pauses an unsent turn without sharing its text.
- The speaker sees the original question when applicable, delivered words and interpretation together. **That’s right** confirms only that interpretation. **Give me a moment** leaves it open. **Let me clarify** opens the editable Correct Me flow. Dismissal is local and reversible. No reply, delivery, playback, timeout or disconnect signifies agreement.
- Room identity, role, generation, source delivery, revision and check identity are validated server-side. Pending work cannot cross a changed target. History retains explicit responses. Temporary room limits and expiry remain in force. One check per eligible original bounds the history. A delivered clarification or changed question retires the prompt.
- The optional continuation after the sample Sunday “Yes” shows the daughter's Monday question and the speaker's editable clarification. The base demonstration remains **4 → 4 actions**. The optional path takes six more through the daughter's result. No additional composer button or compulsory confirmation.
- Kannada, Malayalam and English include private reading, manual language selection and exact outgoing review. The existing owner grant and family permission gate translation of submitted checks. The original stays visible. Reused Saaras, Translate, stock Bulbul and private consent paths were exercised with fixtures. Clarifications start with a neutral prompt. No 105B request guesses a speaker's intent.

### Verification on Node 24.22.3

| Local check | Observed result |
| --- | --- |
| `npm test` | 211 passed across 13 files, including the new room, ownership and playback regressions. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 132 passed on the compiled application. Two independent contexts, all nine interface pairs, all six private Practice reading directions, 200% text, interrupted work, correction, holding, consent and playback. |
| `E2E_BASE_URL=http://127.0.0.1:43112 npm run test:e2e -- --workers=1 e2e/understanding.pw.ts e2e/question.pw.ts e2e/first-use.pw.ts` | 43 selected Chrome tests passed with normal timeouts. A prior 15-second test deadline was too short for a 15-second recording plus setup. |
| `npm run build`, including `npm run typecheck`, and `npm run lint` | Passed. Vite warns about the 502.42 kB minified JavaScript chunk (152.53 kB gzip). |
| `git diff --check` and visual checks | Passed. Eleven PNGs in `$HOME/Desktop/Wapas-10A-Review/`. Selected axe checks across 17 Chrome states reported zero violations. |

[Testing evidence and two-device steps](TESTING.md#stage-10a--did-i-understand-you-correctly) include the failing cases and control counts. The [owner-only Live procedure](UNDERSTANDING-LIVE.md) is prepared and unexecuted.

### Scope, limits and next manual check

- **Room and server** changes are in `src/{protocol,room,turn,guard,translation}.ts` and `src/server/{practice,speech}.ts`.
- **Client** changes are in `src/client/` under `conversation.tsx`, `conversation-thread.tsx`, `example.ts`, `main.tsx`, `session.ts`, `story.tsx`, `translation-copy.ts`, `understanding.tsx`, `understanding-copy.ts` and `understanding.css`.
- **Evidence** includes `tests/{practice,correct-me}.test.ts`, `e2e/{understanding,correct-me,initiative,question,room}.pw.ts`, this status, `TESTING.md`, `TRANSLATION.md` and `UNDERSTANDING-LIVE.md`.

This gives a listener a way to expose a wrong day even when the original reply is correctly linked. Only a person can judge whether the repair helped. Multiple checks are accessible from history with one expanded at a time. The optional example is scripted. A second misunderstanding of the same delivery needs a new conversation turn. Private reading previews reset on interruption. Larger scripts, long answers and outgoing review require vertical scrolling.

**Next manual check** — with a willing pair on two physical devices, try the fictional Sunday example and a negated pickup time. Ask which plan is settled and whether dismissal could be mistaken for agreement. Observe discoverability, reach, language and focus. No new human feedback, assistive technology session, native-language validation, real audio or provider quality evidence is claimed.

## Stage 10 · Which day did Appa mean?

**Local changes only · ₹0.** The public Render page was inspected in Practice before editing. Only the home page and static assets were permitted for the deployed walkthrough. Paired sessions and the revised experience ran on loopback. No new Live verification, personal audio, publishing or deployment. The [test record and voluntary five-minute script](TESTING.md) separate the supplied Checkpoint 3 observations from hypotheses and browser evidence.

### Changes and evidence

- The opening now presents an unfinished answer and asks which day it means. The one-device sample takes **4 activations** through deliberate delivery, previously **6**. Including the independent interview question takes **8**, previously **10**. Counts match across three languages at three sizes. Five-second comprehension and human completion within 30 seconds remain open.
- The sample interruption preserves the private draft. Returning to the first question opens exact review. Switching opens the other question’s own editor. Editing, changing the target, holding, silence and deliberate sending are available. The guide identifies the two-device Practice translation steps and the limits of prior Sarvam evidence.
- On the family screen the newest received message and its source now precede pending questions. The family correction control describes the question. Participant review separates the room recipient from the private phrase profile. No room protocol, provider, consent or billing changes.
- Three new tests reproduced the extra step and the misleading family ordering before the fix. Additional checks cover switching days, rejecting a third browser, ending mid-draft and interrupting a Sunday translation or synthesis with Monday. The 05A and 07A walkthrough retained a private answer across a separate message and its linked correction.

| Interface | Start | First reply | Interruption coverage |
| --- | --- | --- | --- |
| ಕನ್ನಡ · kn-IN | ಅಪ್ಪನಾಗಿ ಉತ್ತರಿಸಿ ನೋಡಿ | ಹೌದು | Kannada Sunday, English interruption, Malayalam reply |
| മലയാളം · ml-IN | അച്ഛനായി മറുപടി നൽകൂ | അതെ | Malayalam Sunday, English interruption, Kannada reply |
| English · en-IN | Try replying as Appa | Yes | English Sunday, mixed Kannada–English interruption, switch to Monday in Malayalam |

### Verification on Node 24.22.3

| Check | Observed result |
| --- | --- |
| `npm run build`, `npm run typecheck`, `npm run lint`, `git diff --check` | Passed |
| `npm test` | 209 passed in 13 files |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 117 passed. Includes nine interface preference pairs, all six directed Practice translations, mixed input, stale audio, Stop, reconnect and 200% text. |
| Chrome with `E2E_BASE_URL` on loopback and `npm run test:e2e -- --workers=1` | 20 selected cases passed across first use, paired day changes, profile switching and delayed jobs. |
| Chrome visual checks and locally cached axe-core 4.14.1 | All four main controls fit at default text size in each tested home-to-reply path. No violations reported in the selected WCAG A/AA rules on 18 one-device states. 52 synthetic screenshots and an offline comparison page are outside the repository in the Desktop folder `Wapas-10-Review`. |

One intermediate Chrome run exposed a double-click landing on Change question. The control moved and the walkthrough ignores repeated pointer clicks on its actions. A separate WebKit run with a shortened 14-second test limit timed out twice. Both delayed-job cases passed under the normal limit in the full suite and in Chrome.

**Open risks.** A real room still has a long editor on a small phone. Voice selection can raise expectations of speech in text-only Practice. Displaying a question beside a reply cannot establish what the listener understood. Rooms still depend on one running server process. Physical keyboards and screens, screen-reader announcements, native-speaker review, actual speech quality and the revised build on Render are untested. No accessibility or clinical certification is implied.

**Next manual check.** Invite a first-time visitor and an independent listener to [try the five-minute script](TESTING.md#five-minute-voluntary-test). Keep the intended day private until the listener identifies it or says it is unclear. Log only anonymous outcomes. A skipped or silent turn is never agreement.

### Product assessment · proposals only

The strongest opportunity is to let both people check their understanding of a plan after an interruption. The current thread preserves what was sent. It cannot tell Appa whether someone read “Yes” as Sunday. These rankings are design judgments, with priority given to preventing misunderstandings, then reducing repeated effort. None has been implemented or validated with users.

| Rank and proposal | User value | Feasibility | Originality |
| --- | --- | --- | --- |
| 1. Optional listener check-back on a specific reply | Very high. The listener can ask if they understood the day correctly. Appa may confirm, clarify or leave it open. | Medium. Needs an explicit link to the delivered reply and handling for later corrections. | High. Connects the listener’s interpretation to the exact interrupted turn. |
| 2. Editable day and time slots in private family phrases | High. Someone who types slowly could change a plan without retyping the entire sentence. | High. Extends the existing approved phrases and exact review. Each language needs its own wording. | Medium. Adds contextual editing to familiar shortcuts. |
| 3. In-person conversation on one phone | High when a second device or connection is unavailable. Show only the chosen question and approved answer in large text. | Medium. Requires a reliable privacy boundary between public display and private editing. | Medium. Carries the question link into a face-to-face exchange. |

## Stage 09B · Public Practice hosting decision

**Ready for a manual Render Free demo, subject to a cardless Hobby workspace and a hosted smoke test.** See the [deployment steps](DEPLOY.md#public-practice-on-render-free) and [rollback procedure](DEPLOY.md#shut-down-roll-back-or-rotate). The local `main` and `origin/main` references both pointed to Stage 09A. Only documentation changed. No service, tunnel, billing, remote test, recording or Live request. Spending was ₹0.

One [Render Web Service](https://render.com/docs/web-services) supports the existing [HTTP and WebSocket traffic](https://render.com/docs/websocket) on the same port. One process holds both seats and validates every send. Cloudflare's [Node HTTP adapter](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/) lacks the upgrade event, [Containers](https://developers.cloudflare.com/containers/platform/pricing/) cost money and the earlier protected tunnel requires an awake Mac and email verification.

| Local verification | Observed result |
| --- | --- |
| Node 24.22.3, npm 11.5.1 | `npm run build` passed. In a temporary copy of tracked build inputs, `npm ci --include=dev` installed 262 packages from the offline cache. A production build with synthetic Render settings reproduced the three client files byte for byte. |
| `npm test` | 209 passed in 13 files. Includes Render URL and binding, session and origin restrictions, hosted speech denial, interruptions, late results, consent and fixture failures. |
| Compiled `npm start` behind a temporary HTTPS proxy on loopback | Practice-only startup. Both health responses matched. Incorrect Host, scheme, request origin and unauthorised transcription returned 403. The tested environment, server, reference audio and cloning paths returned 404. The HTML, JS and CSS contained none of 17 tested server, credential or provider markers. No tracked private file patterns matched. |
| WebKit through the local HTTPS proxy | 25 passed across the first-use, room and Practice translation scenarios. Observed 32 successful WebSocket upgrades, zero polling and only create/join API requests from the browsers. Checked two independent browser contexts, private drafts, interrupted sends, revocation, reconnect, reload and a question outside the example. |

The first HTTPS run passed 18 cases. Content Security Policy blocked the tests' injected inline stylesheet in seven enlarged-text checks. Temporary test copies set the root font size through the browser's style property and asserted a twofold increase. All 25 cases then passed under the same security policy. The repository tests and application were unchanged.

**Language coverage.** ಕನ್ನಡ (`kn-IN`), മലയാളം (`ml-IN`) and English (`en-IN`) each covered the labelled walkthrough, editable replies and paired Practice. The room checks covered all nine preference pairs, all six translation directions with examples, mixed-language interruption and 200% text. Live recognition, suggestions, translation and synthetic voices remain unavailable to public visitors in all three languages.

**Limits.** [Free hosting](https://render.com/docs/free) can sleep after 15 idle minutes and take about a minute to wake. Sleep, restarts and deploys lose in-memory rooms. Visitors can fill the 32 room slots or exhaust free hosting quotas. Public Practice has no Sarvam gateway or personal recording reader. Use fictional data and share only the base URL. HTTPS terminates at the host. Account eligibility, actual proxy headers, external WSS, cold starts, remote rollback and physical devices remain unverified. Before sharing, run the [signed-out and two-device checks](DEPLOY.md#two-window-smoke-test) on the assigned origin.

## Stage 09A · The conversation moved on

**Local Practice · ₹0.** The old landing page led to room creation with a static example. Paired rooms already supported private replies tied to questions, interruption, Hold my turn, Correct Me, independent messages and deliberate review. The new landing page lets one visitor try those choices before opening a room. Create room, invitation links and returning sessions still work directly.

### One device, two perspectives

| Interface | Begin | Resume the first question | Start a message |
| --- | --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | Wapas ಅನುಭವಿಸಿ | ಭಾನುವಾರದ ಉತ್ತರ ಮುಗಿಸಿ | ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಕೇಳಿ |
| മലയാളം · `ml-IN` | Wapas പരീക്ഷിക്കൂ | ഞായറാഴ്ചയുടെ മറുപടി പൂർത്തിയാക്കൂ | സ്വന്തമായി ഒരു ചോദ്യം ചോദിക്കൂ |
| English · `en-IN` | Experience Wapas | Finish answering Sunday | Ask your own question |

- The illustrated thread follows Appa’s answer back to “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” The visitor types or picks an editable answer and chooses when to see Monday. Sending pauses. Sunday keeps its draft, Monday starts blank, and the visitor can switch, hold, cancel or stay silent. The daughter’s preview shows confirmed questions, holds and delivered words only.
- **Review** shows the target, exact text and language. **Send text** delivers once inside the example. Correct Me links a clarification to the original without replacing it. Appa can ask his own question, including before replying. The second example offers tea in Malayalam and then coffee in English. Leaving, replaying or reloading clears the example.
- **How Wapas works** explains Saaras, Prism, 105B, Sarvam Translate, Bulbul and the optional consent checks for personal speech. The existing private voice adapter uses the cloning API. No Content Studio integration or configured public demo URL was found. Only the earlier Kannada → English translation has Live evidence. No Live requests, new dependencies, recordings, uploads or deployment in this stage.

### Verification

| Local check on Node 24.22.3 | Observed result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm run build`, `npm start`, `git diff --check` | Passed. The built app ran on loopback. None of 12 tested server or provider strings appeared in the client assets. |
| `npm test` | 209 passed in 13 files, including five new tests for interruption, stale review, isolation, duplicate sends, clarification and cancellation. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 111 passed. Includes two independent browser contexts, all nine preference pairs, six Practice translation directions, mixed input, delayed results, disconnects, draft privacy on reconnect, consent and provider failures with local fixtures. |
| Chrome against the compiled app, `e2e/first-use.pw.ts --workers=1` | 13 passed with a clean exit. An earlier three-worker run reported 13 passes but stalled during shutdown and required an interrupt. |
| Chrome offline after loading | Completed the example with no further requests. The new browser tests also detected no API calls, room sockets, off-site traffic, microphone access, playback or browser storage entries during the example. |
| Real Practice room after the example | Two fresh browser contexts paired with empty history. A separate check through the landing page kept Kannada and Malayalam preferences independent through reloads. |

Inspected desktop and phone screenshots before editing and reviewed the new flow in all three languages. Saved 23 synthetic PNGs, including both earlier views, outside Git at `$HOME/Desktop/Wapas-09A-Review/`. Full-page captures include content below the fold. Chrome checked seven views per language at 360 × 800, 390 × 844, 768 × 1024, 1280 × 800, 1440 × 900 and 1920 × 1080. All 126 checks passed for horizontal fit and sampled controls of at least 48 × 48 CSS px. Offline axe-core 4.14.1 reported zero violations in 36 views at 390 × 844.

Refined hover contrast and header wrapping. Separated Review and Send to avoid a second tap sending a message. At 320 px with 200% root text, long labels now stack and the language picker fits. Double-clicking Review delivered nothing in all three languages. Checked keyboard focus, Escape, touch, text composition and reduced motion. The thread draws once and stays still with reduced motion.

### Files and limits

- Entry and artwork in `src/client/` — `main.tsx`, `first-use.tsx`, `first-use-copy.ts`, `first-use.css`, `family-art.tsx`.
- Walkthrough in `src/client/` — `story.tsx`, `story-copy.ts`, `story.css`, `conversation-thread.tsx`, `example.ts`. It reuses the original-message link in `conversation.tsx` and hold rules used by `session.ts`.
- Shared logic in `src/turn.ts`, `src/translation.ts` and `src/guard.ts`. The same guard validates both delivery paths. `src/server/guard.ts` retains server-generated IDs and the 20-minute room lifetime.
- [Unit tests](../tests/example.test.ts), [browser checks](../e2e/first-use.pw.ts) and this status entry. Existing tests were unchanged.

The build remains compatible with the [Stage 09 single-process Practice setup](DEPLOY.md). Remote hosting was not exercised. The example is a fictional, in-memory text exchange. Thirty seconds is an estimate. Enlarged text can require substantial vertical scrolling. Physical phones, native keyboards, native-speaker review, VoiceOver and TalkBack remain unverified. The next manual check is to repeat the interruption and linked clarification in each language on a phone with enlarged text and a screen reader, then open a separate paired Practice room.

## Stage 09 · HTTPS Practice and production rehearsal

**Local only, ₹0.** The [demo runbook](DEPLOY.md) recommends an email-restricted Cloudflare Quick Tunnel for a supervised private demo. It also describes a conditional public Render Free option and the local fallback. No tunnel, account, cloud resource, DNS change, hosted test, upload or provider request was made. The existing single-process room architecture is unchanged.

### What changed

- One compiled server serves the UI, session endpoints, a minimal no-store `/healthz` and WebSocket-only Socket.IO. Hosted startup pins one HTTPS origin. It uses the platform port and binds to `0.0.0.0` on Render or loopback for a protected Quick Tunnel. Hosting disables the operator, gateway and personal reference reader. Loopback Live retains its existing explicit consent and terminal checks.
- **ಅಭ್ಯಾಸದ ಪ್ರಶ್ನೆಗಳು · പരിശീലന ചോദ്യങ്ങൾ · Practice questions** on the family device opens editable examples in the selected display language. Picking Sunday or Monday starts input and pauses any pending send. Only confirmation shares a question. The participant reviews and sends separately.

### Checks

| Local check | Observed result |
| --- | --- |
| Clean source copy, Node 24.22.3 LTS and npm 11.5.1 | `npm ci` installed 262 packages from the offline cache with audit and funding checks off. No existing build, dependency folder, private material or environment file was copied. `npm run build` and `npm start` worked. The default shell Node 24.7.0 is below the package minimum. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check` | Passed. The compiled client scan did not find the tested key name, API header, provider hostname, personal voice flag, hosting variable or private environment filename. |
| `npm test` | 204 passed in 12 files, including hosted defaults, invalid configuration, wrong origins, missing or insecure proxy metadata, rejected polling, invalid credentials and denied speech. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 98 passed in the clean copy. Includes three editable examples tests, all nine interface pairs, six Practice directions, local provider fixtures, interruptions and expiry. |
| `E2E_BASE_URL=http://127.0.0.1:43179 npm run test:e2e -- e2e/room.pw.ts --workers=2 --fully-parallel` | 9 Chrome scenarios passed through Vite. The same file also passed in WebKit against the built server. |
| Local TLS proxy, compiled `npm start`, two independent Chrome contexts | Ten HTTP 101 upgrades across the rehearsal, no polling or off-site page requests. Tested an exact HTTPS origin and a temporary test certificate on loopback. Wrong Host, scheme and Origin failed. Probe returned only `{"ok":true}`. No public operator, Live, voice upload or proxy was available, even with dummy provider settings. No tested credentials or private text appeared in collected app output or request URLs. |
| Disconnect, both reloads, then full process replacement | A private offline edit survived reconnect, with no early delivery. One “Yes.” went to Sunday and Monday remained pending. Both reloads restored that exchange. Restart expired both sessions and invalidated an unused invitation. A fresh room paired in Practice with empty history. |
| `ffprobe` and full FFmpeg decode of the existing Checkpoint 2 clip | H.264, 1920 × 1080, 15 seconds, 2,339,439 bytes. The earlier recorded Kannada → English result remains the Live evidence. |

The first full WebKit run passed 95 cases. Three later room creations showed Unavailable. The new tests had closed tabs without ending rooms, leaving three extra reservations against the 32-room cap. Explicit room teardown fixed the rerun without increasing capacity. An initial HTTPS check inspected the URL before the join screen mounted. Waiting for that screen confirmed fragment removal.

**Outstanding.** Real Cloudflare PIN delivery, authenticated upgrades, actual Render signup eligibility, quotas, ingress headers, suspension and cold starts remain untested. No external listener was exposed. Render binding was checked through configuration. Phones, screen readers, native-language review and live billing remain unverified.

**Next manual check.** With two browsers in local Practice, choose the Kannada Sunday example, draft “വാ.” privately, then pick English Monday. Resume Sunday, review and send. Check that Monday stays pending after a reload. Before any remote demonstration, verify that an unauthenticated browser cannot reach the protected site.

## Stage 08 · Accessible conversations

**Local checks only.** Practice rooms and injected providers used fictional conversations and synthetic audio fixtures. No live requests, new dependencies or spending. The room protocol, approvals, voice consent, budget and delivery checks remain in place.

### What changed

- The entry screens distinguish the person replying from the person opening a family link. In the room, the active question, private editor and exact words come before less frequent controls. The participant can jump to the editor, review the wording without sending, and hide drafts and phrases when the devices are side by side. Hiding pauses pending work. It cannot conceal words already delivered.
- Pending replies name their own question in the accessibility tree. A polite announcement gives the participant the new question number. The family sees the hold and the confirmed question. The private editor is outside the shared conversation history. Choosing a reply or cancelling a separate message restores keyboard focus. Suggestion completion keeps focus and positions stable.
- Each spoken reply requires **Play** on the opted-in family device, even after another clip played. **Stop audio** remains available on both sides during playback. A failed speech request can leave the original wording available for a deliberate text send. The Live-ended notice makes no assumption about the account balance.
- The layout uses ivory, forest green, coral, visible focus, larger targets, native script spacing and safe-area padding. The family can type or tap start and stop instead of holding the mic button. Invitation expiry is still enforced without a ticking countdown.

| Interface | Cover private drafts | Check outgoing text | Start family playback |
| --- | --- | --- | --- |
| ಕನ್ನಡ | ಕರಡು ಮರೆಮಾಡಿ | ಪರಿಶೀಲಿಸಿ | ಕೇಳಿ |
| മലയാളം | കരട് മറയ്ക്കുക | പരിശോധിക്കുക | കേൾക്കുക |
| English | Hide drafts | Review | Play |

### Evidence

The [two-window checks](../e2e/accessibility.pw.ts) used 320, 390, 768 and 1366 CSS px widths, including long Kannada and Malayalam questions, a 340 px viewport height to approximate keyboard space, 200% root text and reduced motion. They checked accessible names and descriptions, 48 px targets, horizontal fit, cancellation, an interruption, focus on return, exact delivery to Sunday, and Monday still pending. The speech scenarios exercised blocked playback, explicit Play, Stop and an injected HTTP 402 followed by manual text delivery. Existing tests covered the nine language preference pairs, six translation directions, independent messages, linked clarifications, IME simulation, delayed suggestions and revocation.

Inspected both roles in local Chromium screenshots. Compared the same held Sunday reply and Monday interruption before and after. Also inspected hidden drafts, a separate message, editable translation, clarification before and after delivery, waiting for Play, active playback, enlarged Indic text and text fallback. Captures stayed outside Git. The fixture views labelled Live inside the app used a local substitute, with no off-site requests. Offline axe-core 4.14.1 initially reported a missing top-level heading on active participant screens. The final scan reported zero violations across 30 rendered views. This automated result does not establish screen-reader usability.

| Local command | Observed result |
| --- | --- |
| `npm test` | 202 passed in 11 files |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- --workers=3` | 95 passed in Playwright WebKit |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e -- e2e/accessibility.pw.ts --workers=2 --fully-parallel` | 8 passed after the keyboard test timing fix |
| `npm run test:e2e -- --workers=2` | 95 Chrome scenarios passed. Shutdown stalled after the last result on Node 24.7.0 and required an interrupt (exit 130). |
| `npm run test:e2e -- --workers=3` on Node 24.22.3 LTS | 95 Chrome scenarios passed. Shutdown again required an interrupt (exit 130). The build and all 202 unit tests also passed on this runtime. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check` | Passed |

An early expiry check looked for a status role on the heading itself. The revised check verifies a level-one heading and a separate status. The macOS WebKit keyboard check uses Option-Tab after a focused control test confirmed that Tab alone skips buttons. A three-worker Chrome run logged all 95 passes but stalled at shutdown. The two-worker repeat exposed a test that tabbed before Discard was re-enabled. The keyboard check now waits for the release acknowledgement before testing tab order.

### Remaining checks

Still unverified on physical iOS and Android phones, including safe areas, software keyboards, native IMEs, OS text enlargement and pinch zoom. VoiceOver and TalkBack announcements, native-speaker review, real audio and live providers were not tested. A short viewport and a doubled root font size simulate only part of those conditions.

**Next manual check at ₹0.** Put two phones side by side in Practice with large text. Ask “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” and type “ഞായറാഴ്ച വാ.” on the participant phone. Hold the turn, hide the draft and ask about Monday. Show drafts, continue Sunday, then choose Review. Check that the keyboard clears the controls, the family heard no private draft and the only words delivered after Send text stay with Sunday. Repeat with the phones’ screen readers enabled.

## Stage 07A · Correct Me

**Local verification only.** Practice and injected provider fixtures, with two independent browser contexts. No live requests, personal recordings, new dependencies or additional spend (₹0).

### What changed

- A participant can add a **Clarification** to a delivered reply or independent message. Both screens keep the original in place and show a link to it, including the question as it was answered. The family’s **Correct** action still edits a question separately.
- A clarification gets a fresh delivery ID. The room checks the active participant and family seats, generation, original delivery ID and single-use message ID. Only text accepted by the server and speech whose playback started enter the existing 64-delivery history. Clarifications cannot themselves be targets. The room expires after 20 minutes. After expiry the participant can explicitly create a fresh room to send a separate message.
- The private editor preserves other drafts and an unrelated hold. It offers the existing language, phrase and voice controls without guessed wording. The original question can be translated for reading with family permission. A translated outgoing message needs fresh checks. Only **Send text** or **Speak** initiates delivery.
- New input, a source correction or reconnect pauses the clarification for review. Reconnect still clears the hold and Live permission. Both devices can stop active family playback. Stopping cannot undo speech already heard. History contains no replay control.

### Evidence

| Local check | Final result |
| --- | --- |
| `npm test` | 202 passed in 11 files |
| `npm run test:e2e` | 87 passed in Chromium, including 11 Correct Me scenarios |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e` | 87 passed in WebKit |
| `npm run typecheck`, `npm run lint`, `npm run build` | All passed |
| `git diff --check` | Passed |

The two initial browser tests failed at the missing **Correct Me** action before implementation. The Sunday/Monday exchange and a separate library-books example then passed three consecutive Chromium runs. Both kept the pending draft and hold, and double activation produced one linked delivery. Browser checks examined incoming family socket frames for private text. A deliberately invalid target failed and preserved the editor for explicit retry.

The new tests exercise all nine interface language pairs at 320 CSS pixels and 200% text, all six direct Practice translation directions and same-language bypass. They also cover IME input, keyboard focus, cancellation, a corrected source, delayed translation and speech, an independent message, voice revocation, audio stop, retry, reconnect and expiry. Socket tests reject cross-room, wrong-role, missing, nested and stale targets. An additional local Chromium check switched between two profile workspaces while a reply was held. The shortcut and clarification drafts stayed separate, the hold remained visible and the family socket received none of the private words. Inspected the English editor and Malayalam family view at phone width.

### Next manual check

Use two real devices in Practice. Answer a Sunday question, then leave a Monday reply unfinished with **Hold my turn** active. Choose the earlier reply, write a clarification and cancel once. Reopen it and send deliberately. Check that both people can identify the original, only one clarification appears and Monday stays pending with the private words intact.

| Interface | Participant action | Example wording for review |
| --- | --- | --- |
| ಕನ್ನಡ | ನನ್ನ ಮಾತನ್ನು ತಿದ್ದುತ್ತೇನೆ | ನಾನು ಹೇಳಿದ್ದು ಭಾನುವಾರ, ಸೋಮವಾರ ಅಲ್ಲ. |
| മലയാളം | എന്റെ വാക്കുകൾ തിരുത്താം | ഞാൻ ഉദ്ദേശിച്ചത് ഞായറാഴ്ചയാണ്, തിങ്കളാഴ്ചയല്ല. |
| English | Correct Me | I meant Sunday, not Monday. |

Native-speaker review, physical phone keyboards, VoiceOver and TalkBack, real audio output and live provider behavior remain unverified for this stage. Drafts are tab memory only and do not survive a full page reload.

## Hackathon checkpoint 2 · Live translation recording

**One live request succeeded.** After the owner confirmed the Indus allowance, the existing local operator enabled translation in one paired room. The family opted into playback and explicitly allowed question translation. Two isolated Chromium sessions used the real app. The family confirmed the synthetic Kannada question “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” The participant selected English and pressed **Translate** once.

The Stage 07 gateway sent one direct `POST /translate` to Sarvam Translate (`sarvam-translate:v1`, `kn-IN` → `en-IN`). The transport reported HTTP 200. The private acknowledgement matched the unedited preview “Dad, can I come on Sunday?” The browser measured 916 ms from request to acknowledgement in this session. The original stayed visible. **Hold my turn** appeared on the family side without sending a reply. No retries, speech, additional model requests or top-ups. Live was disabled and the room ended. The gateway reserved one estimated credit. Actual billing remains unverified.

**Export.** The 15.000-second silent MP4 contains 450 H.264 frames at 1920 × 1080 and 30 fps. The 2,339,439-byte Desktop copy matched the render. FFmpeg decoded the complete video. Apple AVFoundation reported it playable and decoded five samples including the last frame. Inspected the Kannada text, English preview, processing state, controls and privacy across the edit. Captions, pointer emphasis and a close-up were added to the captured screens. The loading state and returned words came from Wapas.

**Scope.** Only Kannada → English was exercised live. English → Kannada and both directions involving Malayalam still have fixture coverage only. One result does not establish general translation quality. The next manual check is to review the exported file at phone size and privately reconcile the single request in Indus. Nothing was uploaded.

## Stage 07 · Translation review and family phrases

**Implemented locally.** Practice uses a small set of labelled examples and manual editing. All provider and speech tests used fixtures. Additional spend was ₹0. No live requests, human language review, personal recordings or new dependencies. See the [trilingual Practice guide and participant checklist](TRANSLATION.md).

### What changed

- The participant can choose an input language, a reading language for the confirmed question and a spoken language for replies or independent messages. Auto identifies input only. The original remains visible. The outgoing comparison shows the question or independent message, original words, target text, language and voice. A translation needs three deliberate checks and a separate **Send text** or **Speak**. Keeping the original bypasses translation.
- One or two optional relationship profiles live in the participant tab. Each language has an optional form of address and up to three explicitly saved phrases. Tapping a shortcut inserts the selected wording. Switching profiles parks the original drafts separately, drops previews and clears approval. It does not change the connected device. Reload and room end clear the profiles.
- The [server adapter](../src/server/translate.ts) follows the [Sarvam API reference](https://docs.sarvam.ai/api-reference/text/translate-text) and [translation guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation). Every supported request targets `POST /translate` with `sarvam-translate:v1`, formal mode, explicit `source_language_code` and `target_language_code`. The app never routes through a third language. Same-language selections make no request.
- The separate `translate` grant uses the existing loopback, owner, paired-room, playback and spending controls. Reading a confirmed question also requires family permission. An explicit translation of a draft sends the selected words and language settings. Profiles stay local. Only the requesting participant receives the result. A failed request keeps manual editing and the original available.

### Evidence

| Input | Direct targets tested separately | Local observations | Live verification |
| --- | --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | `ml-IN`, `en-IN` | Positive and negative fixtures, question reading, editable output, same-language bypass | Neither direction tested live |
| മലയാളം · `ml-IN` | `kn-IN`, `en-IN` | Positive and negative fixtures, question reading, editable output, same-language bypass | Neither direction tested live |
| English · `en-IN` | `kn-IN`, `ml-IN` | Positive and negative fixtures, question reading, editable output, same-language bypass | Neither direction tested live |

| Local command | Observed result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed on Node.js 24.7.0. The installed runtime is below the package's declared 24.11 minimum. |
| `npm test` | 194 passed in 10 files. Checked one direct request per pair, refusal of unsupported responses, numerals, time, Sunday versus Monday, negation, name correction, timeout, edit races, permission withdrawal, disconnect, profile isolation and stale approvals. |
| `npm run test:e2e` | 76 passed in Google Chrome. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e` | 76 passed in Playwright WebKit. |
| `npm run test:e2e -- e2e/translation.pw.ts e2e/ideas.pw.ts` | After the comparison layout and shortcut fixes, 22 passed in Chrome and 22 with `WAPAS_TEST_BROWSER=webkit`. Rechecked the phone-width review and Kannada shortcuts visually with Malayalam selected for output. |

The sandbox initially denied loopback binding. The local tests passed with loopback access. Two separate browser contexts exercised all nine interface combinations at 320 CSS pixels and 200% text. Checks covered language tags and horizontal fit. Sampled family socket frames and reconnect snapshots excluded private drafts, profiles and pending translations. A mixed-language interruption paused the earlier answer. Returning to Sunday preserved a bare yes. Only a deliberately chosen longer phrase was sent, and Monday stayed pending.

In a separate fixture exchange, the participant previewed Kannada in Malayalam, switched to English, changed voice and corrected a time. Each change cleared the previous approval. Only the final explicit Speak led to a synthetic playback request. A manual visual inspection of a Kannada question and Malayalam answer showed native script on both screens and exposed a clarification shortcut following the spoken language. The shortcut and the suggestion language tag now follow the input language.

**Open checks.** The docs list the languages and direction categories. Real access, output quality, latency, pronunciation, provider handling and billing are unverified for all six directions. Automated checks can miss a wrong name, form of address or meaning and can reject valid wording. Physical phones, native input methods, assistive technology announcements and native-speaker judgments remain untested in all three languages.

**Next manual check at ₹0.** In Practice, type “ಭಾನುವಾರ ಬಾ.” in Kannada, preview Malayalam and check “ഞായറാഴ്ച വാ.”. Switch the spoken language to English. Confirm that approval is gone, review “Come on Sunday.” and send only those words. Check the original question and the single English answer on the family screen.

## Stage 06A follow-up · Second X post

**Local Practice capture.** In a fresh room, two independent Playwright contexts joined using the real invitation. Before any family question, Appa selected **I want to say something**, typed “How did your interview go?” and selected **Send text**. The question was absent from the daughter's view and the monitored socket traffic before send. Both screens then showed exactly one separate **New message** and zero replies. The capture recorded two socket connections and no off-site page requests. The room was closed.

Both English graphics use a crop of the daughter's received message. The square also shows Appa's actual composer before sending. The family illustration, phone frame and typography are presentation artwork. Both designs label Practice. No live provider, voice, personal recording or in-app translation was used.

- Verified the 1600 × 2000 portrait and 1600 × 1600 square PNGs in the Desktop export folder. Checked decoding, dimensions, native-size and 400-pixel previews, spelling, margins and visibility of the question. No invitation, browser chrome, personal information or text metadata was visible in the exports. The four earlier demo files retained their original checksums.
- Separately checked independent sends across all nine interface combinations of ಕನ್ನಡ (`kn-IN`), മലയാളം (`ml-IN`) and English (`en-IN`). Each recipient saw the expected original text, language tag and localized message heading. Physical phones, assistive technology and X's processing remain untested. Nothing was uploaded or published.

## Stage 06A · Automated Day 1 demonstration

**Recorded locally in Practice.** Playwright used two isolated Chromium contexts with touch input, 440 × 956 CSS pixel viewports and 2× capture. The participant created a temporary room and the family joined through its real invitation. Recording started after both screens showed a connection and the invitation was gone. The room was closed after capture. Only the status document changed in the repository.

| Language | Visible in the recording |
| --- | --- |
| ಕನ್ನಡ · `kn-IN` | Typed and confirmed Sunday question, local visit options, private draft, edited reply and delivery to Sunday. |
| മലയാളം · `ml-IN` | Appa's initial controls, incoming-question notice and original Kannada question in the Malayalam interface. Appa then switched his display to English. |
| English · `en-IN` | Daughter's controls, Monday interruption, deliberate return to Sunday, separate interview question and editorial captions. |

**Observed exchange.** The family saw the hold on Sunday. Starting Monday removed Send text and disabled Continue reply. The original draft reappeared under Sunday and stayed absent from the family view. After Continue reply, the participant edited the Kannada text and chose Send text. Both screens showed one Sunday reply and Monday pending. Starting and sending a separate message left Monday pending. The recording run observed two socket connections, no sampled private wording in the monitored traffic before send and no off-site page requests.

**Export checks.** The four files are in the Desktop folder `Wapas-Demo-Exports` outside Git. Both MP4s have burned-in English captions, no audio stream, constant 30 fps, 1920 × 1080 H.264 High video, 4:2:0 colour and fast start. FFmpeg decoded both files completely. Apple AVFoundation reported both playable and decoded a frame from each. Final copies matched the verified files byte for byte.

| Export | Observed result |
| --- | --- |
| `Wapas-Demo-Day1.mp4` | 49.2 seconds, 1,476 frames. Includes the independent message. |
| `Wapas-Social-Day1.mp4` | 29.9 seconds, 897 frames. Focuses on the interrupted reply. |
| `Wapas-Thumbnail.png` | 1920 × 1080, using the recorded participant view with both questions pending. |
| `Wapas-Demo-Day1.srt` | 15 English cues parsed with no overlapping times or cues past the video end. |

The two recordings share one clock. At the checked question, hold, pause and delivery events, the exported views changed within one frame of each other. An initial crop missed Send text. Reframing and aligning the crop to the captured scroll position kept the editor and action visible. Inspected frames across both cuts showed readable native scripts and captions with no visible missing glyphs, invitation, QR code, credentials or desktop content.

**Separate regression checks.** With the local Node.js 24.7.0 runtime, `npm test` passed 160 tests in nine files. A selected Chrome run of `room`, `initiative` and `ideas` passed 16 scenarios, including all nine display pairs at 320 CSS pixels and 200% text, interruption across languages, unrelated questions, draft privacy, delayed suggestions, provider failure and reconnection. Model tests used fixtures separate from the recording. An earlier run with a bundled Node runtime could not load the Vitest native binding and its Playwright worker stalled during shutdown. No dependencies were changed.

**Limits.** Practice provides local wording and text delivery. The English subtitles are editorial reading aids. No live recognition, model generation, speech, personal recording, paid request or in-app translation was used. All six translation directions, native-speaker review, physical phones, assistive technology and playback after platform transcoding remain unverified. No upload or publication was attempted.

## Stage 06 · Private question classification and reply suggestions

**Implemented and checked locally with fixtures.** No live model or speech request, credential, personal recording, new dependency or additional spending was needed. See the [Practice steps and owner-only real-run checklist](SUGGESTIONS.md).

### What changed

- Repeat, a moment, clarification and the editor work immediately in Kannada, Malayalam and English. Practice uses local examples. Independent messages have no suggestion controls. Holding a turn stays independent of the model request.
- The separate `ideas` terminal grant uses the existing loopback, paired-room, playback opt-in and five-minute controls. The family explicitly permits sharing confirmed questions and can withdraw permission. Only the participant can request suggestions, for an empty reply to the newest question. The server checks the permission, room, generation, question ID, revision and attempt. It reads the confirmed text from the room. Suggestions return only to the requesting socket and never enter room history.
- Checked the official [Decisions contract](https://docs.sarvam.ai/api-reference/decisions/systemone). The [Prism adapter](../src/server/prism.ts) sends one typed `choice` to `POST /v2/systemone`. It requires a consistent winner and normalized probabilities for yes/no, alternatives, open, greeting and unclear. Defaults are 0.80 minimum probability and 0.65 minimum lead. Both are [configurable](SUGGESTIONS.md#scope-and-configuration). Negation, sensitive wording, suspicious instructions, uncertainty and conflicting forms keep neutral controls available. Classification has no role in approving delivery.
- Checked the [Chat Completions V2 contract](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) and [structured output guide](https://docs.sarvam.ai/api/token-factory/chat-completions). The [105B adapter](../src/server/drafting.ts) uses `POST /v2/chat/completions`, no tools, a strict JSON schema and 256 output tokens. It treats the question as data. The server independently checks the entire set against language-specific wording and question context. Concrete options require both sides of an offered choice. Unknown terms, wrong scripts, repeated meanings, unrelated claims, extra actions or malformed output cannot become a draft.
- A fixed-size control announces completion. Revealing options, selecting one, editing it and sending are separate actions. Typing, switching to an independent message, a language or voice change, incoming input, correction, consent withdrawal or disconnection invalidate pending work. A result cannot select a question, restore approval or trigger playback.
- Checked [token pricing](https://docs.sarvam.ai/api/getting-started/pricing). Each model attempt reserves one estimated credit before dispatch. The two services share the existing five-attempt, five-estimated-credit ceiling with speech. Suggestions leave at least one attempt for explicit Speak. Prism and 105B have 2.5 and 5 second deadlines respectively. Transport failures and timeouts close Live. There is no automatic retry or Practice substitution for failed requests. The terminal reports aggregate counts only.

### Observed checks

| Command | Result |
| --- | --- |
| `npm test` | 160 passed in nine files. Includes low probability gaps, incorrect winners, negation, injection, malformed output, both timeouts, consent, room isolation, replay, cancellation and the shared allowance. |
| `npm run test:e2e` | 66 Chrome scenarios passed. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e` | 66 Playwright WebKit scenarios passed. |
| `npm run test:e2e -- e2e/ideas.pw.ts --grep '200%'` in both engines | Three scenarios per engine passed again after adding manual reply-language overrides across the nine display pairs at 320 CSS pixels and 200% text. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check` | Passed. The compiled client scan found none of the tested authentication strings, provider host, model IDs, operator confirmation or server threshold names. |

The [browser scenarios](../e2e/ideas.pw.ts) checked that hold status and button positions survived delayed suggestions, editing required an explicit send, and no private options appeared in family socket traffic or on reload. Separate runs delayed 105B until after typing, starting an independent message, interruption, correction, revocation and changing the reply language. The last available speech attempt delivered the approved text after an unsafe batch was rejected.

| Language | Local input and output coverage |
| --- | --- |
| ಕನ್ನಡ · `kn-IN` | Native Kannada and Kannada–English choices, Kannada-only option text, manual selection, clarification and interruption. |
| മലയാളം · `ml-IN` | Native Malayalam and Malayalam–English choices, Malayalam-only option text, manual selection, clarification and correction. |
| English · `en-IN` | Tea or coffee, unrelated colour and transport choices, negative and sensitive turns, manual selection and edited delivery. |

**Limitations.** Both adapters were exercised with synthetic responses. Real model availability, probability calibration, latency, multilingual naturalness, billing and provider retention remain unverified. The allowed vocabulary and patterns deliberately limit coverage. Unfamiliar alternatives can yield no options. Local filters can miss unusual phrasing. Physical devices, native-speaker review, screen readers and native keyboards still need hands-on checks. Changing the reply language does not translate the question. All six translation directions remain outside this stage.

**Next manual check.** Try the [free two-window check](SUGGESTIONS.md#free-practice-check). For an optional real run, follow the [owner checklist](SUGGESTIONS.md#optional-real-run-for-the-owner) and compare the Prism, 105B and validated counters before and after a single request. Stop if the available credit allowance is uncertain.

## Stage 05A · Hold my turn and independent messages

**Implemented locally.** Practice uses the existing room and text delivery path. No new service, dependency or spending is required. All speech checks used stubs and generated audio. No live requests, credentials or personal recordings were used.

### What changed

- **Hold my turn** shares a status on the selected question. The family sees the original question and a neutral indication that a reply is being prepared. Typing and microphone controls remain available. **Give me a moment** remains an editable interim reply that requires a separate send.
- Only the connected participant can change a hold. The server checks the room, question, revision and hold version. New holds also require the current room generation. New input pauses sending and keeps the original hold visible. The participant can release that same hold while input is in progress. Delivery, release, discard, switching away, correction of the held question, disconnection, closure and expiry clear it. A reconnect never restores a hold.
- **I want to say something** opens one private, blank message with a separate ID. An unfinished reply keeps its wording, language and voice. **Cancel message** returns to it if uninterrupted. After incoming input the participant deliberately chooses **Continue my message** or a reply. A delivered **New message** leaves every pending question open.
- Messages reuse Auto, manual language selection, voice checks, consent, revocation and explicit **Send text** or **Speak**. Text commits on server acceptance. Spoken history updates when family playback starts. Independent IDs can be delivered once. Confirmed history reconciles a lost acknowledgement while preserving later edits. Audio is never replayed on reconnect.

### Observed checks

| Check | Evidence |
| --- | --- |
| `npm test` | 135 tests passed in eight files. Includes room and role validation, malformed payloads, stale holds, correction, expiry, missed acknowledgements, late approvals, message identity and single-use playback. |
| `npm run test:e2e` | All 54 Chrome scenarios passed, including 11 new two-context scenarios. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e` | All 54 Playwright WebKit scenarios passed. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check` | Passed locally. |

Both engines covered all nine display-language pairs at 320 CSS pixels and 200% text, with touch and keyboard input. Initial Chrome checks exposed a timing issue in the keyboard test and a silent personal-voice fixture. The test now waits for the participant’s history to update and uses a non-silent synthetic sample. A shortened diagnostic run timed out during a locale switch. Both complete suites passed with the repository’s standard timeout.

The [two-context tests](../e2e/initiative.pw.ts) use separate participant and family sessions. Both the Kannada Sunday / English Monday sequence and an unrelated Malayalam book-storage / English shelf question keep the first reply attached to its source. The tests inspect socket traffic for private draft and suggestion text. They also exercise release, discard, switching, offline recovery, a first question during independent composition, delayed synthesis, duplicate Speak, blocked playback, reload and revocation before Play.

| Language | Local coverage |
| --- | --- |
| ಕನ್ನಡ · `kn-IN` | Hold, release, private drafts, standalone text, Auto, manual language and mocked Chaitra speech. |
| മലയാളം · `ml-IN` | Hold, release, private drafts, standalone text, Auto, manual language and mocked Anagha speech. |
| English · `en-IN` | Hold, release, private drafts, standalone text, Auto, manual language, mocked Dev speech and private voice revocation. |

### Next manual check in Practice

1. Run `npm run dev` and open [localhost](http://localhost:3000). Select **Create room** and **Copy link**. Open the link in a private window, then select **Join as family**. Leave the operator controls alone.
2. On the family screen select **New question**, choose ಕನ್ನಡ, type “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” and select **Send question**.
3. On the participant screen draft “ಭಾನುವಾರ ಬೆಳಿಗ್ಗೆ” and tap **Hold my turn**. Check that the family sees the status on Sunday, with no draft. Ask “Actually, should I come on Monday instead?” in English. Verify the status stays on Sunday and both family input options remain usable.
4. On Sunday choose **Continue reply**, edit to “ಭಾನುವಾರ ಬಾ, ಮಗಳೇ.”, check Kannada and select **Send text**. Verify the hold clears and Sunday has the reply.
5. Choose **I want to say something**, type “How was your interview today?”, check English and select **Send text**. Verify **New message** appears separately and Monday is still pending.
6. Draft a Monday reply. Open a separate message, type “നമുക്ക് തോട്ടത്തിൽ പോകാം.” and choose **Cancel message**. Verify the original draft returns unchanged. Repeat the interruption with your own unrelated questions.

**Limitations.** Drafts survive interruptions and temporary disconnection in the open tab. A full reload loses unsent work. Physical phones, Safari on iOS, native keyboards, assistive technology announcements, native-speaker review, real speech quality, live consent flows and provider billing remain unverified. Translation in all six directions is outside this stage. Stage 06 has not started.

## Stage 05 · Spoken family questions

**Implemented locally. Live recognition remains unverified.** The [family question guide](QUESTIONS.md) covers free Practice and the optional owner check. No live requests, owner recordings or credentials were used for verification.

### What changed

- **Ask by voice** starts the same protected incoming turn as typing. It stops active or waiting playback locally, invalidates the previous approval on the server and pauses sending before microphone access. Cancelling leaves the earlier draft available for a deliberate return.
- The family member chooses a spoken language, reads the disclosure and opts in before using **Hold to talk** or **Start recording** and **Stop recording**. The browser checks the secure context and supported WebM or MP4 recording types, stops tracks, decodes locally and offers clip review. Practice keeps the clip on that device and labels its sample wording.
- Checked the [Saaras REST contract](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) and [pricing](https://www.sarvam.ai/api-pricing). Only an explicit terminal `listen` grant enables family uploads. **Transcribe** sends the reviewed clip through the same-origin server. The server checks the family permission, room generation, active input and attempt. It verifies the WAV structure, maximum 480,044 bytes, mono 16 kHz PCM16, signal and up to 240,000 samples before reserving one estimated credit. Transcription shares the existing five-attempt, five-estimated-credit limit and the single in-flight request slot with speech.
- The adapter uses multipart `file`, `model`, `mode` and `language_code`. Only the requesting family tab receives the editable transcript. The app releases the preview, clears mutable clip buffers and keeps audio and unconfirmed text out of room snapshots. **Send question** shares the reviewed text. **Correct** creates a new revision. A failed live provider request closes Live and leaves typing available.

### Observed checks

| Local check | Result |
| --- | --- |
| `npm test` | 128 passed in eight files on three consecutive runs. Covered multipart fields, silence, byte and duration bounds, permissions, duplicate attempts, shared spending limits, stale responses, disconnect, expiry and shutdown. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check` | Passed. The compiled client assets contained no tested provider host, key name, subscription header, model ID, environment filename, clone path, personal flag or terminal confirmation string. |
| `npm run test:e2e` | All 43 Chrome scenarios passed with independent browser contexts. |
| `WAPAS_TEST_BROWSER=webkit npm run test:e2e` | All 43 Playwright WebKit scenarios passed. |

Both engines exercised native recording and decoding with a generated stream and a stubbed provider. Other cases used recorder fixtures. Tests covered pointer and keyboard hold, tap controls, delayed permission, cancelled gestures, the 15-second stop, hidden page, page exit, capture error, disconnect, denied access, insecure-context handling, unsupported recording, empty audio, playback interruption and private editing. A delayed first response did not replace a later edit. A stubbed 503 produced no sample transcript. Practice made no upload in the nine display-language pairs at 320 CSS pixels and 200% text.

| Spoken choice | Mode | Local evidence | Live recognition |
| --- | --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | `codemix` | Kannada and Kannada–English fixtures, private review and correction passed. | Untested |
| മലയാളം · `ml-IN` | `codemix` | Malayalam and Malayalam–English fixtures, retry and private review passed. | Untested |
| English · `en-IN` | `transcribe` | English fixture, editable review and typed fallback passed. | Untested |

**Test setup.** Used Node 24.22.3 LTS and npm 11.5.1. The sandbox blocked loopback listeners and a bundled runtime could not load the native build binding. The local LTS runtime with loopback access ran the checks. A repeat run exposed two tests reading a previous family snapshot before the transcription grant. The setup now waits for both sockets to receive the confirmed question.

**Limits and next manual check.** Real endpoint access, recognition accuracy, code switching, billing and provider retention are unverified. Physical phones, Safari itself, actual microphone permission dialogs, background behaviour on devices, LAN-to-HTTPS testing, native keyboards, screen readers and native-speaker review remain open. Translation is outside this stage. Try the [Practice interruption](QUESTIONS.md#try-the-controls-in-practice) and check that cancelling a recording preserves the earlier draft without restarting playback. The three optional live phrases are in the same guide.

## Stage 04 · Private personal voice

**Implemented behind a server flag. Real speech quality is unverified.** Practice remains the default. The [owner guide](PERSONAL.md) covers private setup, the separate terminal grant, the three listening checks, a one-minute comparison and shutdown. Standard stock speech works independently.

### Scope and safeguards

- Checked Sarvam’s [overview](https://docs.sarvam.ai/api/api-guides-tutorials/voice-cloning/overview), [generation example](https://docs.sarvam.ai/api-reference/voice-cloning/clone), [consent requirements](https://docs.sarvam.ai/api/getting-started/commercial-licensing) and [pricing](https://www.sarvam.ai/api-pricing). The inline beta request uses only multipart `ref_audio`, `text` and `language_code`. The decoder reads `audio_b64`, validates WAV samples and rejects conflicting aliases or silence. No saved voice, public upload, client voice ID or replay endpoint was added.
- One terminal grant per process can enable the personal option on the original paired participant socket. The participant separately consents to use of their own recording. The server loads an owner-private WAV from outside the project only after consent. Wapas checks permissions, size, actual PCM length, format, signal level and clipping and strips metadata. The operator must verify rights, speaker identity and recording quality.
- Only the participant hears a fixed private check. Completed playback, a separate intelligibility confirmation for the language and a deliberate voice selection precede a personal reply. Only **Speak** sends that approved reply to the family. Both screens label the synthetic mode. Failed checks leave text available and require a fresh stock choice. A provider failure closes Live.
- Both adapters share the five-minute grant, five-attempt and five-estimated-credit process limits. Private checks count. The server limits cloning to two starts per two seconds. Revocation clears the in-memory reference, invalidates pending sends and stops local audio. Disconnect, expiry, terminal disable and room closure also remove access. The original file remains owner-controlled. Requests already sent can cost credits and speech already heard cannot be withdrawn.

### Observed checks

| Command or check | Result |
| --- | --- |
| `npm test` | 111 passed across seven files. Includes file-system stubs, invalid references, exact multipart fields, rejected consent, cross-room and role violations, replay, stale results, mixed-language interruption, budget limits and cleanup. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check` | Passed. The compiled client scan found no provider key name, subscription header, API host, private environment filename, clone route, file name, server flag or terminal confirmation words. |
| `npm run test:e2e` | 28 Chrome scenarios passed with isolated browser contexts. The three checks followed by the identical Kannada line in stock and personal modes consumed five simulated attempts and returned both screens to Practice. |
| Playwright WebKit · Stage 04 subset | All 13 scenarios passed. The original Chrome fallback prevented WebKit launch. The test configuration now selects WebKit explicitly when requested. |

To repeat the WebKit subset with Playwright WebKit installed, run

```sh
WAPAS_TEST_BROWSER=webkit npm run test:e2e -- e2e/speech.pw.ts -g 'three language checks|Revoke stops active personal|owner approval|inaccessible clone|unclear check'
```

Chrome and WebKit covered all nine display-language pairs with 320-pixel views and 200% text, private checks, keyboard playback and matching family labels. Active revocation stopped the browser audio source and reload did not replay it. Rejection kept the draft available for a deliberate stock choice. A stubbed 403 closed Live and preserved **Send text**.

| Output | Fixed check | Local evidence | Owner listening result |
| --- | --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | ಭಾನುವಾರ ಬನ್ನಿ. | Multipart code, native script, confirmation gate and labelled delivery passed. | Untested |
| മലയാളം · `ml-IN` | ഞായറാഴ്ച വരൂ. | Multipart code, native script, confirmation gate and labelled delivery passed. | Untested |
| English · `en-IN` | Come on Sunday. | Multipart code, script, confirmation gate and labelled delivery passed. | Untested |

**Limits.** Generated PCM and stubbed requests verify control flow. No owner recording, private environment file or live provider call was used in these checks. Real endpoint access, pronunciation, resemblance, billing, provider retention or deletion, physical devices, Safari itself and assistive technology remain unverified. Script checks cannot detect every Romanized word. The six translation directions remain outside this stage.

**Next manual check.** Follow the [owner-only comparison](PERSONAL.md#one-minute-comparison) after consent and the Indus checks. Listen to each language privately before enabling it. Stop if any word is unclear or the balance is uncertain.

## Stage 03 · Local stock speech · 25 December 2026 IST

### Two-person Practice walkthrough

The open Chrome and Safari windows were unavailable to this chat. A separate local Playwright run paired Chromium 160 as the family member with WebKit 26.5 as the participant. Both interfaces stayed in English. The test used synthetic examples, a fresh room and a server without a speech gateway.

- Auto selected Chaitra for Kannada, Sanchita for English and Anagha for Malayalam, including a Romanized example. After the participant chose Midhun, switching to English and back restored Midhun.
- Starting Monday paused the unsent Sunday reply. No checked draft phrases appeared in outgoing participant or incoming family socket messages before the first send. Returning to Sunday preserved the words and voice. Sending the Malayalam answer left Monday pending.
- Both screens showed the Sunday, Monday and tea replies exactly once, paired with their original questions. Leaving closed both views. The test observed no page errors or external page requests.

The repeat run passed 91 Vitest tests, strict typechecking, lint and all 15 Playwright scenarios including the production build. The cross-engine test also passed all 15 captured steps. The next manual check is the same exchange in the actual Safari and Chrome apps. Live audio and billing were outside this check.

### Automatic reply language and speaker selection

The owner reported working playback with **English · Sanchita** on replies in different scripts. Previously, the outgoing language started at the interface preference and stayed there until changed manually. New replies now default to **Auto**. The participant can see the language and speaker in Practice and Live before sending. Each device keeps its own display language.

The [local detector](../src/detect.ts) uses scripts and a small vocabulary, including common Romanized forms. It checks a copy of the final wording after edits and phrase selection. A dominant language wins. Ties, “OK”, names without clear clues and other uncertain input use the participant’s preferred language. Manual selection holds for the draft until the participant returns to Auto. Edits, language changes and voice changes revoke approval and cancel pending speech.

The [registry](../src/languages.ts) contains two choices per language, checked against the [Bulbul v4 Flash speaker list](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md). The server validates the exact pair before reserving credits. Both screens show the speaker used for each spoken reply. Only explicitly chosen public stock IDs persist as browser preferences. With storage blocked, choices remain in memory. An unrecognized or future personal voice stays selected across language changes and questions. Stock synthesis is unavailable until a supported voice is explicitly chosen. No personal voice feature was enabled.

| Check | Result |
| --- | --- |
| `npm test` | 91 tests passed in five files, including mixed scripts, short replies, Romanized words, ambiguous input, manual choices, preference changes, all six mocked speaker contracts and rejection of mismatched voices. |
| `npm run test:e2e` | 15 Chrome scenarios passed with separate browser contexts and mocked speech. The English interface stayed in English while the three replies selected Chaitra, Anagha and Sanchita. Midhun appeared on both screens after explicit Speak. Preferences survived reload. Changing the voice cancelled a blocked clip without another request. |
| Practice and accessibility | With local storage blocked, “OK” used Kannada and “Njan varaam” selected Malayalam. The alternate voice stayed selected in memory and keyboard focus returned to the voice control. Send text shared no speaker. |
| Interruption regression | Before the fix, interrupting simulated keyboard composition preserved Malayalam words with a stale Kannada voice. The passing test recovered the same words with Malayalam and Anagha, with zero requests. |
| macOS WebKit | In isolated Practice views, Auto and both voice buttons worked in all three languages at 1,450 CSS pixels and at 320 pixels with 200% text. No horizontal overflow was observed. |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed. No provider key variable, header, host, private environment filename or model ID appeared in the compiled browser bundle. |

One enlarged-text layout test timed out while the participant still saw the typing notice. The test now scrolls the enabled **Send question** button into view and confirms receipt on both screens before measuring the picker. The check passed five times with keyboard submission, eight times with a click and again in the full suite. The original timeout did not recur.

**Limits and next manual check.** Short or mixed replies and unfamiliar Romanized spellings can be misclassified. No live provider request was made during this update. Live pronunciation, actual billing, physical devices, native keyboards and assistive technology remain unverified. In Safari, try the [free Practice check](SMOKE.md#check-auto-for-free-in-practice) with English controls. Replace a Kannada draft with Malayalam and then English and verify the preview changes without sending or playing anything.

### Follow-up on Safari and local activation

The macOS WebKit check reproduced the globe overlapping the English label on a 23-pixel-high control. The shared native select now reserves space for the globe and arrow, and the desktop Practice badge stays on one line. Isolated WebKit views passed the landing, question and reply checks in Kannada, Malayalam and English, at 1,450 CSS pixels and at 320 pixels with 200% text. The desktop picker measured 46 pixels high with a nine-pixel gap after the globe. The Safari app itself and physical phones still need a manual check.

The terminal now ignores blank lines and distinguishes a missing or unreadable key, command syntax, inactive room code, existing grant and exhausted allowance. A regression test reproduced the second **Unavailable** on an empty line before the fix. With a simulated missing key, activation stays in Practice with zero attempts and no provider request. See [activation help](SMOKE.md#if-activation-says-unavailable).

After the fixes, `npm test` passed 52 tests and `npm run test:e2e` passed 11 Chrome scenarios. Typecheck, lint and build passed. The [three-reply owner check](SMOKE.md) remains pending. The next manual check is to reopen the app in Safari, verify each picker and check the terminal response using a fresh room.

### Original Stage 03 verification

**Practice remains the default.** Live requires an interactive loopback server, a terminal grant for one paired room, an operator-confirmed allowance, authenticated roles and family playback consent. The grant lasts at most five minutes within the 20-minute room. Disconnect, room closure, expiry and the terminal command `off` revoke it. A restart starts in Practice. No live provider call was made and no private environment file was opened for verification.

Only the participant's **Speak** submits the exact approved words to the server-only Bulbul v4 Flash adapter. The server checks the turn and the participant tab again after synthesis and before playback. The family socket alone receives PCM samples. Both screens pair the exact words and synthetic label with the original question. A blocked browser offers **Play** for the same clip. The room records the labelled reply when the family client reports playback started. This cannot confirm what someone heard. Starting new input stops audio locally and invalidates the old turn.

The [conversion contract](https://docs.sarvam.ai/api-reference/text-to-speech/convert), [speaker list](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md), [voices guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) and [authentication instructions](https://docs.sarvam.ai/api-reference/authentication) were checked. The fixed HTTPS request uses `api-subscription-key`, `language_code` and one matching speaker. The decoder validates every base64 WAV in `audios` and accepts mono 16-bit PCM at 22,050 Hz. An unexpected format fails closed.

| Outgoing language | Catalog speaker | Observed locally |
| --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | `chaitra_kn_conversation` | Mocked request, exact text and labelled playback path passed. |
| മലയാളം · `ml-IN` | `anagha_ml_companion` | Mocked request, exact text and labelled playback path passed. |
| English · `en-IN` | `sanchita_en_companion` | Mocked request, exact text and labelled playback path passed. |

### Observed checks

| Check | Result |
| --- | --- |
| `npm test` | 51 tests passed in four files. Covered invalid or oversized audio, HTTP 401/402/403/429/500/503, delayed output, timeouts, disabled and exhausted grants, concurrent attempts, stale approval, wrong role and replay. |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed on Node 24.22.3 LTS with npm 11.5.1. The compiled browser bundle contained no provider key variable, authentication header, API host, private environment filename or model ID. |
| `npm run test:e2e` | 10 Chrome scenarios passed. Four exercised Practice, including all nine interface pairs. Six used the compiled client in two contexts with injected provider responses and silent WAV fixtures. Double tap made one mock request. Keyboard Play, interruption, editing, language change, immediate disable, reconnect without replay and deliberate text after failure passed. |
| Accessibility | Kannada review and Malayalam Play fit at 320 CSS pixels with 200% text. A blocked context required a gesture. Missing Web Audio showed an error to both people and preserved the editable draft. |
| Development proxy | `E2E_BASE_URL=http://localhost:3000 npm run test:e2e -- e2e/room.pw.ts` passed all four Practice scenarios. Cross-origin room creation, cross-origin health access and a server source request returned 403. An arbitrary TTS route returned 404. Terminal `status` showed zero attempts and reservations. |
| Spending controls | The process allows one request at a time, up to 80 code points and 240 UTF-8 bytes per reply. At the [published rate](https://www.sarvam.ai/api-pricing), the server conservatively reserves a whole credit per attempt before calling. Five attempts or five estimated credits exhaust the allowance. Cancellations and failures keep their reservation. Only Indus can verify actual usage. |

The first socket test setup read the input-started snapshot before confirmation. It now waits for a confirmed question. The first three-language browser run waited for the next editor to open automatically. The passing run explicitly selected **Reply to this** for each follow-up question.

### Still untested and next manual check

Real credentials, live responses, pronunciation, actual charges, physical devices, native IMEs and screen readers remain unverified. The local spending limit depends on the operator checking current pricing and available credits. It cannot enforce an account-wide ceiling. An interrupted request may still be billed, and words already heard cannot be retracted. Translation, speech recognition and cloning remain outside this stage.

**Next manual check.** Follow the [owner-only three-reply guide](SMOKE.md) with two local browser contexts. Verify the allowance in Indus first. After one short reply in each language, disable Live, check the terminal counters and compare the change in Indus privately. Stay in Practice if the allowance or rate is unknown.

## Stage 02 · Two-person text Practice · 25 December 2026 IST

Start with the [local run instructions](../README.md#run-locally). **Create room** opens a participant session. Share the family-only link with **Copy link**, the plain link or the QR code generated in the browser. The other person deliberately chooses **Join as family**. Both screens have their own display language. The participant chooses the outgoing language separately.

The participant can edit a local suggestion, type, discard or change questions. Only **Send text** submits a reply. Sending an unedited repeat or wait phrase keeps the question pending for a later answer. Corrections preserve the original wording beside any previously sent reply. The Stage 01 simulated Speak interface has been removed from Practice.

### Invitation and room lifetime

- Invitations use a random 32-byte credential in a URL fragment. The app removes the fragment from the address bar. Opening the page alone does not redeem it. An unused link can be revoked and expires within five minutes. The first successful exchange gets the family role.
- Each tab uses its own session credential for reconnects. A reload can recover the role and confirmed exchange from the temporary room. Private drafts live in the page, survive a connection interruption and are lost on a full reload.
- The server holds up to 32 rooms, 32 questions and 64 text replies per room. The 20-minute limit includes time spent waiting for the second person. Either **End room** or **Leave room** closes the room for both people, invalidates both sessions and clears the conversation. Closing a tab or disconnecting alone does not immediately close the room.

### Observed checks

| Check | Result |
| --- | --- |
| `npm ci --offline --no-audit --no-fund` | Clean install from the lockfile and local cache on Node v24.22.3 LTS and npm 11.5.1. |
| `npm test` | 23 Vitest tests passed across three files. Two simultaneous redemptions yielded one success. Revocation, controlled-clock expiry, role restrictions, revision checks, discard, late acknowledgements, duplicate sends and session invalidation passed. |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed for the strict TypeScript project, browser tests and compiled app. |
| `npm run test:e2e` | Four Playwright scenarios passed against the built Express server in Chrome. The exchange used separate contexts. Another test checked that new tabs on one device do not inherit roles. |
| `E2E_BASE_URL=http://localhost:3000 npm run test:e2e` | The same four scenarios passed through the development proxy for the API and sockets. |
| Language and input | Tested all nine display-language pairs. A Kannada Sunday question, private Malayalam draft and English Monday interruption kept the reply with Sunday and Monday pending. Enter during simulated IME composition did not submit either editor. A different question was corrected before and after a reply. |
| Disconnection | The initial offline test exposed delayed detection of a lost connection. The client now pauses sending on the browser offline event. A three-second server ping interval and five-second timeout handle half-open connections. In repeated checks, the draft remained editable offline, reappeared after reconnect and required a deliberate send. |
| Layout | Fixed an overflowing Malayalam invitation link. Rechecked landing, invitation and conversation views in all three languages at 320 CSS pixels with 200% text in Chrome. |

### Still untested and next manual check

No physical phones, real camera scan, system clipboard write, native keyboard IMEs, screen readers, native-speaker review or mobile network handoff were tested. Copy link was checked with a clipboard substitute. The local HTTP setup is for synthetic examples on a trusted network. No live provider, translation direction, speech or audio was exercised.

**Next manual check.** On two phones on the same trusted Wi-Fi, use the LAN instructions in the README. Scan the QR, ask “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?”, draft “വാ.” and interrupt with “Actually, should I come on Monday instead?” Return to Sunday, edit to “ഞായറാഴ്ച വാ.” and send. Verify that only Sunday has the reply, then end the room and try the original invitation again.

Earlier entries describe the behaviour at the time of each stage.

## Stage 01 · Local Practice · 25 December 2026 IST

The project runs on Node 24 LTS. From a fresh checkout, use `npm ci`, then `npm run dev` and open [Wapas locally](http://127.0.0.1:3000). For the compiled version use `npm run build`, then `npm start`. Both modes use the same loopback address. Stop one before starting the other.

**Practice is text only.** The participant opens the family view in another tab. Both people choose their interface language independently. The participant reviews the original question, draft, reply language and simulated stock voice. Approval sends those approved words to the local server. Only a separate Speak action can release them to the family view. No audio is generated.

### Interruption evidence

The tests were written first. The initial Sunday test exposed an approval that survived the start of new input. The same assertion passed after the reducer began invalidating approval on a newer room generation.

| Test observation | Room generation | Input active | Sunday draft | Approved question |
| --- | --- | --- | --- | --- |
| Before interruption | 2 | No | വാ, മോളേ. | Sunday |
| Failing result at input start | 3 | Yes | വാ, മോളേ. | Sunday |
| Passing result at input start | 3 | Yes | വാ, മോളേ. | None |
| Monday confirmed | 4 | No | വാ, മോളേ. | None |
| Explicit return and approval | 4 | No | വാ, മോളേ. | Sunday |

Editing the Sunday reply clears approval again. Monday stays pending. The server checks the room, generation, question ID, revision, draft version, language and voice. Each approved send has a unique ID and can pass the dispatch and playback checks once. The family view drops pending playback locally as soon as input starts, even before a server response. This cannot retract words already heard.

### Verification

| Check | Observed result |
| --- | --- |
| Node v24.22.3 LTS, npm 11.5.1 | Clean `npm ci --offline --no-audit --no-fund` succeeded from the lockfile and local npm cache. |
| `npm test` | 19 tests passed in three Vitest files. Includes corrections, cancellation, stale transcripts, late suggestions and simulated voice results, double taps, reconnect replay, expiry, terminal closure, Kannada to English during a draft, tea vs coffee and a two-client Socket.IO test. |
| `npm run typecheck`, `npm run lint`, `npm run build` | Strict TypeScript, ESLint and both production builds passed. |
| `npm run dev` and `npm start` | Both served the UI and Practice health endpoint. Two isolated Chromium sessions exercised the Sunday and Monday flow. The family connection received no private draft, saw one Sunday reply after Speak and received no replay on reload. |
| Language and access checks | All nine interface language pairs worked. Switching the participant interface from Kannada to English preserved the Kannada text and reply language, and required fresh approval. Both views fit a 320 CSS pixel viewport with 200% text in each language after resizing the illustration. |
| Repeated tap | A browser test initially sent a reply when the Approve button changed into Speak under the same tap position. With separate controls, the same two taps delivered zero replies. |

### Limits and next manual check

Rooms are in memory, limited to 32 simultaneous rooms, 32 questions per room, 1,000 text units per field and 20 minutes per room. The participant connection owns the room. Losing it ends the session. A returning family connection cannot resume pending playback. The expiry test used a controlled clock.

No provider calls, recording, speech recognition, AI suggestions, translation, voice cloning or audible playback were exercised. All six translation directions, real network conditions, physical phones, assistive technology and native-speaker review remain untested.

**Try the interruption.** Select **Open family view**. Ask about Sunday, draft and approve a reply in the first tab, then select **New question** in the family tab. Before typing Monday, check that Speak is gone and the Sunday words remain private. Confirm Monday, return to Sunday, edit the reply and check that Speak requires fresh approval. Only Sunday should receive the reply.

The earlier entries below describe setup at the time of each stage.

## Stage 00A · Three-language scope · 25 December 2026 IST

Kannada (ಕನ್ನಡ, `kn-IN`), Malayalam (മലയാളം, `ml-IN`) and English (`en-IN`) are permanent, equal day-one requirements. The participant and family member independently choose their interface languages. The participant retains control of the outgoing words, language and voice.

The scope now covers both interfaces, mixed-language speech recognition and typing, contextual suggestions, all six translation directions, approved relationship vocabulary, stock speech, consent-based voice cloning, native-script accessibility, documentation, testing and demonstrations.

**Documentation verification.** Checked the three locale codes and independent language choices in all four project documents. The [brief](BRIEF.md) lists two translation targets per source language and includes a Kannada interruption alongside the original Malayalam and English example.

**Still unverified.** No implementation or live requests in this stage. Provider support, translation quality, speech, accessibility and the two-phone flow remain untested across all three languages. Stage 01 has not started.

## Stage 00 · Repository setup · 25 December 2026 IST

The product contract and engineering rules are in place. There is no application code, dependency manifest or live integration yet.

| Check | Observed result |
| --- | --- |
| Initial directory and Git boundary | Zero entries. Git found no enclosing repository from either the project directory or its parent. |
| Local tools | Git 2.50.1, Node v24.7.0, npm 11.5.1 and optional GitHub CLI 2.96.0 |
| Repository | Initialized in the existing directory on `main`. No nested project. |
| Ignore rules | `git check-ignore` matched real environment filenames including `.env.local`, dependencies, builds, credentials, private material, recordings, transcripts, logs, traces and local data. |
| Public template | `.env.example` is zero bytes. `git check-ignore -q -- .env.example` returned 1, so Git can track it. |
| Working tree | `git status --short --branch --untracked-files=all` showed only the six requested files, all untracked. The index is empty and there are no commits. |

No packages were installed and no provider requests were made. No application behaviour, accessibility, voice quality or API contract has been tested.

## Next verification target

When requested in a later stage, prove the [Sunday and Monday exchange](BRIEF.md) in two independent browser sessions using Practice mode. The main risk is sending a reply against the wrong question after an interruption. Check a late response, a new question outside the example and loss of connectivity. Include mixed-language interruptions and verify draft privacy across all nine pairs of interface preferences. Track each translation direction separately.

No local tool prerequisite is missing for setup. Live testing still requires verified provider contracts and an explicitly enabled session with server-side credentials. Personal voice testing additionally requires an approved private clip.
