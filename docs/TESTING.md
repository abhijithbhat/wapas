# Stage 11C.1

## Received voice translation

**Physical observation supplied by the owner.** After 11B, a Kannada original from the participant played on the family phone. Kannada processing worked. Read and Listen failed for all ten other targets. The opposite direction worked. No physical recording, transcript or incident log was collected.

**Reproduction and cause.** In two Chrome contexts, the complete supplied Sunday question and answer worked even on the unmodified build. A controlled transcript reproduced the asymmetric symptom. A positive Kannada reply containing the quantifier ಎಲ್ಲ was treated as negative because its last letters also end some negative verbs. Read rejected a valid translation and Listen stopped before synthesis. Kannada reused the transcript. Moving the same fixture to the other role moved the failure with it. A separate test reproduced rejection of the Tamil affirmation ஆமாம் when the guard expected only ஆம். Both defects were in the shared validator. We found no direction-specific discrepancy in consent checks, note ownership, recognition, grant rotation, caching or speaker selection. These findings do not establish the exact wording or cause of every physical failure.

## Genuine Live evidence

Two isolated Chrome contexts used the production bundle, public Live Render configuration and HTTPS origin routed to a loopback server. This allowed checking upstream status and validation results without deploying. Chrome MediaRecorder recorded non-sensitive stock speech through a synthetic input. Each party granted Live separately. The sender allowed processing, the recipient played the original and opted into processing, and translated playback required a tap. These were real [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Translate](https://docs.sarvam.ai/api-reference/text/translate-text) and [Bulbul](https://docs.sarvam.ai/api-reference/text-to-speech/convert) calls.

| Check | Observed |
| --- | --- |
| Before changes, automatic detection | Daughter's Kannada Sunday question was recognized, read and played in Tamil. The wording varied slightly after recognition. Father's full Kannada reply was recognized, read and played in Tamil, English, Hindi and Malayalam. |
| Before changes, text question and original reply | An explicit Kannada short affirmative translated to Tamil. The spoken positive example was transcribed with different wording and passed in English and Tamil. The alternate Tamil affirmation was exercised separately with a fixture. |
| Exact text isolated from recognition | Direct Kannada → English with the supplied positive phrase returned HTTP 200. Before changes Wapas rejected it. On a second real call, the old validator rejected the same provider result accepted by the new one. The only failing check was source negation. |
| Repaired build, explicit Kannada | Both transcriptions matched the requested scripts after punctuation and spacing normalization. Father read the question in Tamil. Daughter transcribed the original answer and read and played it in Tamil, English, Hindi and Malayalam. One recognition for the reply, one direct translation and one synthesis per target. |
| Repaired build, text questions | A short Kannada negative was transcribed, translated and played in English. A separate original reply recorded from English stock speech was transcribed and read in Kannada. The English check verified the direct route and day, with wording variation. |

The stage reserved **40/40 estimated credits** including stock source creation. No further Live calls under this allowance. Playback was checked by browser state. No human language evaluation, physical microphone retest, deployment or billing change. The remaining pairs have fixture coverage only in this stage.

## Offline checks

- The guest store matrix covers 121 source/target pairs for each sender. It checks same-language bypass, request metadata, one translation per new target, stock speaker, audio reuse, original bytes and consent reset. Polarity tests cover regional variants, reversed answers and expanded short replies.
- Browser fixtures cover automatic and explicit language selection, switching across four listening languages, the original after a typed question, distinct failure stages and recovery without re-recording. A rejected candidate never reaches the reading cache or Bulbul. After Read, Listen for the same target uses one authenticated synthesis request. Limits and consent checks remain active.
- Next physical check after a separately authorized release and allowance — use only fictional plans. Repeat an identical reply from each device. Try Read followed by Listen, then Listen directly on a different target. On failure record only the direction, language codes, step, issue and numeric status. Do not share audio, words, tokens or room links.

# Stage 11B

## Incident and diagnosis

The owner reported three delivered and playable recordings of 6.8, 11.4 and 14.9 seconds. The last contained audible human Kannada. Transcribe, Read and Listen all failed across automatic detection and explicit Kannada. No original audio, incident-time status or provider error was available for this investigation.

The confirmed defect was loss of the reason for failure. The old gateway collapsed failures to null, the voice route returned a generic failure and the browser showed the same message even for a rejected request. Both Read and Listen first need the same transcript. A failure there stops the chain before translation or synthesis. The browser had no received-clip language override. An unsupported detection fixture reproduced the generic error before the fix. **The trigger of the three historical failures remains unknown.** The simulated error is one reproducible path to that symptom.

## Live evidence with non-sensitive stock audio

| Boundary | Observation |
| --- | --- |
| Before changes, local store → real Saaras | Repeated the public Kannada sample at 6.8 s with automatic detection and 11.4 and 14.9 s with explicit Kannada. All returned HTTP 200 with Kannada script in 629, 497 and 667 ms respectively. Stored WAV bytes remained identical. |
| Unchanged [Render service](https://wapas-cu1d.onrender.com/) | Paired two socket clients, enabled both permissions, sent a 14.9 s Kannada clip and processed it as the recipient. Upload 204, authenticated playback reads 200 with identical bytes before and after, processing 200 in 1.32 s with Kannada script. A separate two-context Chrome test recorded about 6.8 s from a synthetic input using MediaRecorder, sent, played and transcribed with automatic detection. A transcript appeared with Kannada script and no error. |
| Local production build, two independent Chrome contexts | Family recorded a synthetic Hindi message, sent the original with consent, and Appa played it, transcribed using auto, read in Telugu and played Telugu synthetic audio. Appa recorded a Kannada reply with explicit Kannada, sent the original, and family played it, transcribed, read English and played English synthetic audio. Both chains showed the expected scripts. The six provider operations returned HTTP 200. |
| Separate pre-send trials | Recorded the generated Telugu audio on the family side and English audio on the participant side. Both returned HTTP 200 from Saaras with editable private text in the expected script. Neither was sent. |
| Suggestions | For “Would you like tea or coffee?” Prism accepted alternatives. The initial 105B HTTP 200 contained a third phrase outside the approved groups. Strict validation rejected the batch. Two subsequent constrained runs including the final schema each returned the two permitted meanings. For the Kannada Sunday visit question and “Actually, Monday?” the real Prism responses were below the confidence gate. They intentionally led to clarification with no drafting request. |
| Translation | For the supplied Kannada waiting sentence, an omitted preference produced feminine Hindi. Explicit masculine and feminine preferences each produced the corresponding Hindi ending. All three were HTTP 200. This checks one sentence only. |

Stage ledger reached **25 of 25 estimated credits**. Three baseline recognitions, two hosted recognitions, four initial suggestion requests, four constrained suggestion requests, three wording checks and nine local browser requests including creation of one stock source clip. This is a conservative request estimate. No billing settings changed. No personal audio, voice cloning, stored provider payloads or human language review. Browser playback was verified by the playing state. Physical microphones, audibility to a human listener and deployment of this revision remain untested.

## Contract and offline regression coverage

- The browser decodes the native recording to mono 16 kHz, 16-bit PCM WAV. At the reported lengths the canonical files are 217644, 364844 and 476844 bytes. The upload validator and recognition adapter clear their own copies. Processing uses a fresh copy of the room's original. [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) accepts multipart WAV within this 15 s cap. Wapas uses `file`, `model`, `language_code` and `mode`, with `unknown` for detection, `codemix` for auto and Indic input and `transcribe` for explicit English. No format or model change was indicated.
- [Translate](https://docs.sarvam.ai/api-reference/text/translate-text) accepts optional `speaker_gender`. Only the author can choose it on an outgoing translation request. It is omitted by default and unavailable on received-note processing. Editing and approval remain separate. [Bulbul](https://docs.sarvam.ai/api-reference/text-to-speech/convert) uses the existing v4-flash stock personas. [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) still gates [105B](https://docs.sarvam.ai/api/token-factory/chat-completions) using the existing confidence and margin checks.
- Offline tests inject provider 422, 429, 503, malformed responses, empty text, unsupported detection, timeout and network failure. Assertions cover safe logs, consent, unauthorized roles, replay and room isolation, byte-identical retry at all three durations, deduplicated processing, consent reset and stale work. Browser fixtures exercise language retry before and after sending, both speakers' optional preferences, private edits and required review. A fixture is never returned for a failed Live call.
- Production logs use fixed service and issue codes and optionally provider HTTP status. Examples include `saaras/empty`, `saaras/language`, `saaras/http`, `saaras/timeout`, `saaras/rate`, `voice/consent`, `voice/stale`, `voice/validation`, `voice/busy`, `voice/limit`, `prism/uncertain` and `drafts/unsafe`. The browser receives an issue code via `X-Wapas-Issue`. Do not collect raw logs, credentials, headers, recordings, transcripts or room identifiers.

## Next physical-device check

Use a separate approved allowance after deployment. With two willing adults on different phones, choose **Create room**, join privately and both choose **Allow Live**. Use only a fictitious Sunday visit question. Record 7–15 seconds in Kannada, preview, explicitly permit listener processing and send. Play the original first, then allow processing, transcribe and try Read and Listen in a second language. If recognition fails, verify original playback and explicitly select Kannada before **Retry**. Reverse the roles and try pre-send transcription, edit privately, cancel and end the room. Note only direction, duration, language setting, step, issue code and numeric status. Do not share audio or chat content.

# Stage 11A.1 · Public rooms and voice

**Baseline supplied by the owner.** Ordinary Stage 11A links opened Practice. The microphone offered a sample and unfamiliar Hindi and Kannada sentences could not use Translate. A disconnect revoked the private grant. These are reported observations, separate from local tests. No production traffic was needed for the regression checks.

## Public visitor check

Allow about two minutes after the [service](https://wapas-cu1d.onrender.com/) wakes and the operator has [enabled public Live](DEPLOY.md#public-live-on-render). Use two willing people or separate browser profiles. Use fictional words only. Transcription, translation and synthetic voice use the operator’s credits. Skip recording if anyone prefers typing.

1. **0–25 seconds.** On the replying phone choose **Start a family conversation**. Share the one-use link privately with the asking phone. Select **Join as family**. Both choose **Allow Live**. Check **Connected** and **Live** on both screens. There should be no owner prompt.
2. **25–55 seconds.** On the asking phone use **Ask by voice**, allow the microphone and record “मैं कल आ रही हूँ।” Stop and listen. Nothing should have arrived yet. Select **Transcribe**, correct the text or language if needed, then **Send question**. Typing the same line works too. On the replying phone choose **Read question in → తెలుగు**. Check that both the Hindi original and a Telugu reading meaning “నేను రేపు వస్తున్నాను.” are visible.
3. **55–90 seconds.** Type “ನಾನು ಕಾಯುತ್ತೇನೆ.” Choose **Send in → हिन्दी → Translate**. Check the wording, revise it if necessary, review the stock voice and approve the exact words. Use **Speak** only when ready. The asking phone chooses **Play**, then **Replay**. The answer should stay attached to the first question.
4. **90–120 seconds.** Choose **Stop Live**. Send a short fictional original recording with **Ask by voice → Stop recording → Send voice**. On the other phone use **Play original** and reply with **Record voice → Stop recording → Send voice**. Check playback on the first phone, then **End room**. A person can also cancel or remain silent. Silence establishes nothing.

**Optional second pass.** With Live on, allow listener processing before sending each original. On the receiving phone expand the transcript controls, consent to processing and choose **Read in my language** and **Listen in my language**, first Kannada and then Hindi in the other direction. Compare original and synthetic playback. Try Sunday, begin recording a reply, interrupt with Monday, then stop. Delivery must remain paused until the sender reselects Sunday. Check the source on both screens. Test a short offline interval and renew both permissions without reloading. Record only outcomes, never links, audio or private words.

## Local browser and server evidence

The final run passed 624 Vitest checks and 14 Live cases each in system Chrome and Playwright WebKit. A separate earlier full WebKit run passed 257 cases. These counts overlap. The final Live cases include delayed generation, the private owner workflow, an incorrect owner credential and eleven display languages on a 320 px viewport.

[Public browser cases](../e2e/public-live.pw.ts) use the compiled client, independent contexts, local sockets, a fake microphone with temporary WAV samples and a scripted provider. The recordings contain no human speech. The named languages describe the selected or scripted provider inputs and outputs. These checks can establish the route, request content, controls, metadata and browser playback events. They cannot establish acoustic quality or successful paid browser traffic.

| Scenario | Observed in local tests |
| --- | --- |
| Custom speech and translation | A private Hindi transcript could be edited and sent. Choosing Telugu requested the submitted text immediately and kept the original visible. A new English flower-pot question used its own input and the remembered Telugu shortcut. |
| Nonspeaking reply | A Kannada draft stayed private. Hindi speech waited for exact approval. The labelled playback and replay used one generation and kept the selected question. |
| Two-way originals | Stopping did not send. Either person could initiate, send the recording or use an edited transcript. The received player showed duration and progress, paused, resumed and replayed. Stock listening used the selected speaker. Reusing the reading for listening did not retranscribe or retranslate. |
| Independent permissions | Both guests had to allow Live. Original exchange with Live stopped made zero provider calls. A speaker who omitted processing consent did not offer the listener a transcription action. Family suggestions needed separate consent. Scripted Prism and 105B choices stayed private. |
| Recovery and cancellation | Two rooms were active independently. Monday interrupted an active Sunday recording. Send stayed blocked until Sunday was selected and both histories showed Sunday. On reconnect the draft was still private and needed deliberate continuation. Both devices consented again. |
| Provider faults | A failed transcription left an unsent preview. Translation and synthesis failures preserved original playback, with a readable translation where one had succeeded. No example or automatic paid retry appeared. |
| Isolation | [HTTP and Socket.IO tests](../tests/practice.test.ts) compared the delivered WAV with the uploaded bytes, denied a second room with the correct recording ID, rejected a stale token, wrong origin, duplicate upload and oversized body, and denied access after closure. [Store tests](../tests/public-live.test.ts) checked memory bounds, cached audio clearing, expiry, capacity, repeat activations and a shared non-refundable allowance. |

A WebKit check exposed a pause action before audio actually played. The control now waits for the browser’s playing event. After adding playback to paused cards, a position-based test clicked playback instead of **Continue reply**. The check now targets that named action and verifies both controls. A narrow-phone review also caught an inferred interface-language label on an untranscribed recording. The language now appears with the transcript.

## Genuine provider evidence

One bounded local adapter check used five existing-credit requests and fictional content. The [Bulbul](https://docs.sarvam.ai/api-reference/text-to-speech/convert) Hindi input and output both produced non-silent PCM. [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) detected Hindi in the generated 16 kHz input and returned the expected words. [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) returned the expected Telugu line from Hindi after punctuation and spacing normalization. The Kannada → Hindi response passed the adapter checks and supplied the second speech request. All five returned HTTP 200. The gateway reserved five estimated units. No balance or exact debit was verified. No personal audio was supplied.

The provider check ran independently of the browser fixtures. A deployed end-to-end exchange, actual microphone, human intelligibility, native-language review, code-mixed recording quality, real [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) and [105B](https://docs.sarvam.ai/api/token-factory/chat-completions) output and sustained public traffic still require independent verification. See [current results and limitations](STATUS.md).

# Stage 11A · Hosted Live fixtures

**Reported by the owner on the public Practice deployment.** Recording offered a sample instead of a transcript. A custom Hindi message did not translate on choosing Telugu. Rooms delivered text only. No recording or account data was collected. [Root causes and audit](STATUS.md#stage-11a--controlled-hosted-live).

**Local simulations.** [Browser checks](../e2e/hosted-live.pw.ts) run the compiled client in two independent contexts against a loopback server with an injected Render configuration. The microphone uses a synthetic signal. A substitute returns scripted JSON and silent PCM. The checks inspect requests, state changes, playback events and delivery. They cannot establish accuracy, pronunciation, intelligibility, real spend, or actual Render connectivity.

| Check | Expected and observed |
| --- | --- |
| Reported case and a different question | Hindi arrival and book prompts used automatic then manual language selection. Only the asking tab received the editable transcript. The corrected question reached the other device only after Send. Direct Hindi → Telugu reading kept the Hindi source visible. |
| Outgoing words | Typed Kannada → Hindi. Re-selecting the stock speaker kept the editable preview and invalidated review. The edited and approved Hindi, selected Kavya ID and language reached the Bulbul fixture. Play, Stop and Replay produced one delivery per question and no extra provider call. Two cycles made eight fixture requests. Starting another question removed Replay. |
| Failure and cancellation | Cancelled recognition and interrupted reading did not surface late data. A bad target script showed Unavailable and Retry on the original question. A 503 ended Live. Stopping during synthesis prevented the late clip, preserved the draft and allowed deliberate text delivery. No service failure substituted an example. |
| Authorisation | [HTTP and socket checks](../tests/practice.test.ts) rejected missing and incorrect owner credentials, wrong origin, old or consumed invitations, unverified codes, family activation, wrong-role translation and duplicate attempts. Decline stayed in Practice. Disconnect, expiry and fresh server instances could not restore a prior grant. [Origin checks](../tests/hosting.test.ts) cover the TLS proxy assumptions separately. |
| Spending | [Meter checks](../tests/hosted-live.test.ts) rejected simultaneous dispatch, extra calls beyond a shared rate and session cap, and a fourth grant in a process. A failed attempt still used a reservation. No provider, personal voice or billing system was contacted. |

The first two-question test expected automatic selection. Wapas correctly required **Reply to this**. The test now deliberately chooses the intended question. A separate test exposed a translated Retry control labelled Reconnect. The button now uses the recording workflow's localised Retry wording. The [owner script](DEPLOY.md#4-verify-with-consent-and-monitor) is unexecuted. There was no new human language or real-device evaluation.

# Stage 10D · Multilingual Practice

[Language and voice matrix](../README.md#language-capabilities) · [Local configuration](../src/languages.ts) · [Practice phrases](../src/local-examples.ts)

## Observed locally

The [final run](STATUS.md#verification-on-node-24223-and-npm-1151) passed 612 Vitest checks, 248 WebKit cases and 45 targeted Chrome cases. The Chrome subset repeats scenarios from WebKit.

All conversations were fictional. The browser runs used local production assets, separate contexts and synthetic microphone input. No real family session, physical mobile device, native-speaker review or real Sarvam request took place in this stage. Some interface text was drafted offline with [IndicTrans2](https://huggingface.co/zaidwhys/indictrans2-en-indic-dist-200M-ct2-int8) and edited, including the story, review and permission wording. There is no translation model in the app or build. Treat new copy as provisional.

| Check | Expected and observed |
| --- | --- |
| First expansion | Added Hindi, Tamil and Telugu first. Initially WebKit exposed overflow from the language picker at 320 px with doubled text. After constraining the select and keeping its visible label compact, all 31 targeted browser cases and 321 unit cases passed before expansion continued. |
| Translation matrix | [Browser pairs](../e2e/translation.pw.ts) exercised all 121 ordered screen combinations at 320 px and 200% text. For 110 different-language pairs, the original question remained beside the reading. Confirmation of the exact outgoing words was required. The family received those words. Same-language pairs kept the original. No translation socket request was emitted in Practice. |
| Content guards | [Fixture checks](../tests/translation.test.ts) kept the name, day, negation and 5:30 time across each direction. Changed days, times, lost negation and provider rejection left the draft available. The language sweep exposed a Tamil inflection of Sunday and different ways of saying Monday is undecided. Both now pass the [full Practice phrase check](../tests/multilingual.test.ts). Native decimal digits compare without rewriting input. These checks cannot prove meaning. |
| Interrupted reply | [Room cases](../e2e/room.pw.ts) used both editable Sunday and Monday questions in each language. Draft text stayed private. Deliberate resumption attached the answer to Sunday, including after family reload. [Guided examples](../e2e/first-use.pw.ts) also exercised interface changes, mixed text and fresh review. |
| Two people | For each participant language, tested with the same language and with the original Kannada, Malayalam and English family interfaces. [Holding and initiating](../e2e/initiative.pw.ts), [Correct Me](../e2e/correct-me.pw.ts), [confirmation and clarification](../e2e/understanding.pw.ts) and [editable sample transcripts](../e2e/question.pw.ts) kept recipients and source links separate. No Practice clip upload was observed. Silence never confirmed a meaning. |
| Audio | Every locale exercised the same labelled Kannada recording on the exact Sunday receipt, explicit Play and a deliberately blocked WAV. Text and meaning checks remained available when audio failed. Stock speech fixtures checked two speaker IDs per language and a failed request. Personal synthesis was rejected for the eight additions. |
| Rendering | Checked browser layout across 320, 360, 390, 430, 768 and 1440 px on the recorded reply, including enlarged text at 320. Chrome captured the home, interruption and paired reply for every language at 390 and 1440 px, plus a two-browser Hindi–Kannada review and delivery. The 68 PNGs are outside Git. Browser dimensions simulate phones. Font availability, IMEs, assistive speech and pronunciation need device checks. |

## Documented contracts and evidence boundary

- [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) lists all 11 language codes. Wapas requests `codemix` for the Indian languages and `transcribe` for English. Tests inject a response and check the request. Recognition accuracy is unknown.
- [Sarvam Translate v1](https://docs.sarvam.ai/api-reference/text/translate-text) lists the 11 codes for both source and target. The [guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation) documents English to Indic, Indic to English and Indic to Indic. Wapas sends one formal request with explicit codes and international numerals. No pivot, automatic retry or mock fallback in Live.
- [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) supports the configured languages. The [voice catalogue](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) contained all 22 selected speaker IDs. Odia speaker IDs contain `_or_` and the API expects `od-IN`. The page language is `or-IN`.
- [Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) and [105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) describe multilingual coverage in aggregate. The fixtures exercise classification, language-constrained options and the neutral path. The new scripts admit only a small set of exact prompts for suggestions. Unrecognised input stays editable. No per-language provider success is inferred.
- Earlier Live evidence is limited. One Kannada transcript needed editing, a Kannada stock reply played and Kannada → Malayalam and Kannada → English each returned a translation in separate sessions. The recorded Prism request led to no suggestions and no 105B request. See [Stage 10B](#stage-10b--live-recording). The Practice understanding check is simulated.

## Optional owner-only language check

**Prepared only.** The owner chooses one pair and explicitly authorises one local check. Skip it if any condition is uncertain. Never use the hosted room, an external tester’s recording, personal synthesis, billing or top-ups.

1. Privately check [Indus](https://indus.sarvam.ai/), [pricing](https://www.sarvam.ai/api-pricing) and account access. Require at least 105 existing spendable credits, 100 protected, no concurrent usage and no automatic payment. Follow [local key handling](SMOKE.md#before-enabling-live). The five-credit process estimate cannot enforce an account-wide spending cap.
2. Use one interactive `npm run dev` process on loopback. Check `status` for Practice and zero attempts. Create one room and join it yourself in a separate private window with synthetic playback permission. Keep the operator code private.
3. Enter `translate <code> verified-5` once in that terminal. On the family side separately allow translation of questions and checks. Send the fictional Hindi question “पापा, क्या मैं रविवार को आऊँ?”. Request one private Kannada reading. Check Sunday and compare with the original.
4. Type “ಭಾನುವಾರ ಬಾ.” in Kannada. Request one Hindi translation. Verify the day, meaning and address and explicitly approve the exact words only if correct. Optionally use **Speak** once with the selected Hindi stock voice, then **Play** on the family device. Otherwise send text or stop. This path uses at most two translations and one synthesis. Do not expect an exact provider response.
5. **Check status after every request.** Stop on failure, questionable wording, unexpected usage or any doubt. Type `off`, then `status`. Confirm Practice, end the room and reconcile the balance privately. Stop within five minutes. No retries or counter resets. Record only language direction, pass or failure and whether correction was needed.

For a separately chosen recognition or suggestions check, replace steps 3–4 with **one** [listen check](QUESTIONS.md) using a short voluntary fictional question or **one** [ideas check](SUGGESTIONS.md) using the local tea/coffee prompt. Use only the corresponding grant and permissions. Skip these when doing the translation check. Never repeat across all languages under one authorisation.

**Next voluntary check.** On two phones in Practice, invite a fluent reader to inspect the provisional prompts, type a fictional Sunday invitation and interrupt with Monday. Have the other person keep or change the day, decline or stay silent. Ask which question the received reply answered and whether the other plan is still open. Check the listener can ask for clarification. Do not collect names, audio or message text.

# Stage 10C · One-device Practice audio

## Evidence reviewed locally

The [Stage 10B table](#stage-10b--live-recording) records the original outcomes. The sanitised export summary agreed with the recorder’s endpoint, model and voice restrictions. FFprobe identified the 60-second and 30-second H.264/AAC cuts. Both subtitle tracks mark a synthetic Kannada reply. Comparing their decoded audio with the receiver PCM gave normalised correlations above 0.998 at about 41.26 s and 20.47 s respectively. The new WAV reproduces all 33,516 PCM samples exactly. The English narration was generated offline. Neither that narration nor the Malayalam translation is a Sarvam speech sample.

The only historic Content Studio match in tracked changes across local refs was a Stage 09A note reporting no integration. The current private voice path uses `/voices/clone`. No Studio client, fixture, request or removal was found. Use of a separate dashboard outside the project cannot be established from this evidence.

## Automated checks on the local production build

| Expected | Observed |
| --- | --- |
| Choose the Sunday reply deliberately | The original text route takes four actions. The recorded route takes five including Play. Sunday, the exact Kannada line and the labelled stock voice appeared before approval. The receipt followed Sunday directly, leaving Monday pending. |
| No stale or unrelated sound | [Unit checks](../tests/recording.test.ts) rejected a changed revision, voice, manual language, added space, independent message, tea and Monday. The immutable review became unusable after a change. A pending listener check retired the clip. |
| Real WAV in all three display languages | [Browser checks](../e2e/recording.pw.ts) saw no audio fetch before Play. The browser decoded the same 1.52 s local Kannada recording, paused, resumed, reached Replay and stopped. The optional check and clarification still worked. No live synthesis or human comprehension test occurred. |
| Blocked or delayed sound | Aborting the WAV request left the reply and listener controls usable. Simulated delayed playback promises settled after Stop, guide, locale, page exit and correction without retaining a source or starting overlapping audio. |
| Keep manual options available | An early version hid the quick replies when an injected suggestion failure ended the grant. A second check caught permission arriving after the question. Initial disclosure now follows the presence of the suggestion controls, independent of when the family opts in or the grant ends. The cases passed on rerun. |
| Two-device Practice | Separate contexts exercised all nine display pairings, the six translation directions with local examples or fixtures, mixed scripts, holding, returning, changing the day, correction, silence, independent messages, reconnect, duplicate sends and listener checks. Local 10B rehearsal used test responses. |
| Narrow layouts | At 390 × 844 with the same short English question and draft, the top of the send row moved from 1,206 to 779 CSS px. The full row ended at 833 px. Longer native-script messages still need vertical scrolling. Checks included 320, 360, 390, 430, 768 and 1440 px, keyboard input, a reduced viewport, touch and 200% text. |
| Hosted Practice stays local | A temporary loopback harness ran the production server with a fixed test HTTPS origin, forwarded headers and hosted CSP. Server fetch and outbound sockets were blocked and counted. The browser routed only that origin to loopback. Across three guided journeys, zero off-origin requests, zero server egress attempts, zero browser API requests or room sockets, and three same-origin WAV loads after Play. A separate health check reported Practice. The built client contained one WAV and no Sarvam endpoint, key name or auth-header marker. |
| Automated accessibility | axe reported zero violations on 27 guided views across ಕನ್ನಡ, മലയാളം and English at 360 px, plus 12 English desktop and phone views including the connected editor. This does not establish accessibility certification or real-device usability. |

The expanded keyboard suite initially left rooms reserved for reconnect. The tests now end their own rooms and wait for the final send acknowledgement before confirming closure. An early Chrome run missed that acknowledgement during teardown at 320 px. The corrected check passed. Production limits are unchanged. Before and after screenshots are outside the repository in `~/Desktop/Wapas-10C-Review/`. Only the fictional screens were captured.

## Next voluntary check

Give a new visitor ten seconds on the home page. Ask who the product helps and which problem they expect it to solve. Without prompting a day, invite them to reply as Appa, listen if they choose, and explain what the daughter knows and what remains open. Ask them to change the wording, pause or decline, and try Quick replies in a two-phone Practice room. Use only fictional plans. Do not record people, assume understanding from silence or count automated actions as human completion times. Repeat in each preferred language.

# Stage 10B · Live recording

**One scripted exchange on loopback with genuine provider calls.** Two independent Chrome sessions ran the compiled client. A locally synthesised Kannada line entered Wapas through a virtual microphone and the browser’s native recorder. The input was auditioned before submission. A local prompt mismatch during setup was corrected before any dispatch. The four real requests below were each made once, with no provider retries. No physical microphone, participant interview, real family data or personal voice was involved.

| Step | Expected | Actual |
| --- | --- | --- |
| Saaras | Produce a private editable transcript. | HTTP 200 in 449 ms to headers. The 3.36-second synthetic input yielded the Sunday term. Word correction was needed before sending. The film shows reviewed wording. |
| Sarvam Translate | Retain Kannada and read the visit question privately in Malayalam. | HTTP 200 in 1,361 ms to headers. The reading asked about coming on Sunday. No outgoing translation was needed for the Kannada draft. |
| Prism and optional 105B | Withhold suggestions unless classification and validation allow them. | Prism HTTP 200 in 134 ms to headers. Wapas recorded one neutral result. No 105B request or accepted suggestion. A separate scripted reply was chosen. The specific cause of the neutral result is unknown. |
| English interruption | Preserve the original target and keep the unsent words private. | The family view lacked the draft. The held card matched the original Kannada Sunday question and reply. Review again showed Sunday, exact Kannada words and the named stock voice before Speak. |
| Bulbul | Deliver only after approval and a separate Play action. | HTTP 200 in 330 ms to headers. Chaitra’s 1.52-second stock clip matched the approved ticket. The receiving session reported playback start and finish. The played audio was checked before export. |
| Listener check | Avoid assuming that the listener understood the day. | After Live ended, the listener explicitly checked Monday in English. The speaker chose to clarify Sunday after lunch. Both histories showed the clarification and left Monday undecided. This segment is labelled Practice. |

Four attempts and four estimated credits were reserved. No observed HTTP errors. No actual account debit or remaining balance is claimed. The figures above exclude body parsing, user review and playback. The private export summary contains aggregate counts, product, status, timing and outcome only.

**Edited evidence.** The full cut uses the 13 consented fictional application crops and the home illustration. The social cut condenses them. Synthetic English narration is separate from the original Kannada Bulbul audio. Both destination videos passed full decoding, stream and frame checks, with valid English subtitle intervals and a 1920 × 1080 thumbnail. No raw transcript, browser link, terminal, room code or stock question recording was included. The local edit adds tap markers and a waveform outside the application logic. Editorial timing cannot measure application latency.

**Product follow-up.** The result suggests a useful integration check for Sarvam developers. Provide a worked Kannada visit-question example mapping Prism’s choice and probabilities to a conservative abstention rule. On the Wapas side, distinguish a schema rejection, ambiguous form and confidence veto using aggregate counters. The present data cannot attribute the neutral outcome to a provider defect. One corrected synthetic recording cannot establish recognition accuracy for people.

# Stage 10B · Controlled recording rehearsal

**Evidence boundary.** Playwright used a compiled loopback app, two independent browser contexts, actual room sockets, artificial microphone input, local provider fixtures and a short alternating PCM test signal. This verifies the browser, server and editing path. No real audio quality, language fidelity, provider latency, physical device or user comprehension was assessed. [Owner procedure](LIVE-DEMO.md) describes the interactive alternative.

## Expected and observed

| Condition | Expected behaviour | Observed in automated checks |
| --- | --- | --- |
| Visit question in ಕನ್ನಡ, മലയാളം or English | Allow a context-specific time question while rejecting an invented commitment. | Three new tests failed on the previous suggestion rules. All passed with the visit rule shared across the three languages. This was a Wapas validation gap. |
| Two-window owner rehearsal | Review the transcript privately, read in Malayalam and offer editable options. | Simulated Saaras returned the wrong day. Review corrected it to Kannada Sunday before sharing. A private Malayalam reading and a validated Prism/105B fixture set were displayed. No automatic draft selection. |
| Monday interrupts the draft | Only Appa can resume Sunday, approve exact Kannada words and select the voice. | Both the held text and its Sunday source matched. The family window lacked the draft. Play offered Chaitra and received the exact fixture PCM. One each of Saaras, Translate, Prism, 105B and Bulbul used the five simulated reservations. |
| Listener understood Monday | Playback leaves understanding open. A correction requires deliberate review and send. | The listener submitted an English interpretation in text-only Practice. The linked clarification appeared on both sides with Monday still undecided. Separate tests covered confirmation, waiting, dismissal, changed sources and reconnect. |
| Unrelated tea/coffee choice | A different question can produce different editable options. | A duplicate click triggered one classification and one draft request. The edited tea preference stayed private until Send text and survived listener reload. |
| Delayed transcription, permission withdrawal or language change | Keep the latest manual edit, invalidate old approval and discard the old result. | Late transcripts and suggestions could not overwrite a new edit or silently change the recipient or speech. Cancelled and interrupted recording paths stopped tracks. |
| Interruption during translation or synthesis, stale clip, lost connection | Protect the original draft and never replay old audio. | Stale work and waiting Play were invalidated. Playback already started could be stopped. Previously heard words cannot be recalled. The recorder requires the matching stock clip and both start and finish events. |
| Provider error, translation timeout, unsupported audio | Keep manual text usable. Avoid retries and synthetic success. | The original and editable draft remained available, fresh approval was required and text could be sent. A failed request did not silently become a fixture. |
| Recorder budget and privacy | Disable the combined grant outside the recorder. Reject duplicate, unexpected and changed requests before transport. | Ordinary operator refused the grant. Transport tests rejected a repeated call, changed language content, unrelated model, different voice and post-speech request. A failed transport reported only product, response status and elapsed time. |

Chrome encoded 13 application crops in an edited sequence. The temporary **SIMULATED TEST · FIXTURES** files were kept outside the repository and the Live export folder. FFprobe reported 1920 × 1080, H.264/AAC, 1,800 and 900 video frames. FFmpeg decoded both. Reviewed the English subtitles, transcript crop, contact sheets and thumbnail visually. The new rehearsal initially timed out on outdated helper text. After correcting its locator the complete WebKit run passed. No fixture recording is a Live deliverable.

## Remaining manual checks

The completed Live take used scripted roles and synthetic input. Real microphone quality, listener comprehension on physical devices, Live 105B output and the actual account debit still require separate evidence. Do not repeat requests to obtain a more favourable result.

# Stage 10A · Did I understand you correctly?

**Local automated evidence.** The earlier visitor report is recorded under Stage 10 below. There was no new interview, physical-device trial or assessment of how well people understood one another. Browser runs used separate sessions with real room sockets, fictional text and local provider substitutes. No real Sarvam request, personal recording or public change.

## Workflow and interaction count

Count one deliberate button activation by touch, click or keyboard. Exclude typing, scrolling, setup and changing preferences. The one-device example is labelled Practice, uses a fixed daughter question and offers editable speaker wording. No prompt is added to routine sending.

| Path | Stage 10 | Stage 10A |
| --- | --- | --- |
| Home to the Sunday answer on the daughter's screen | 4 | 4 in each language. Try replying as Appa → Yes → Review Sunday reply → Send text |
| Optional guided misunderstanding after that answer | Absent | 6 more. Open the Monday example → send the displayed interpretation → Let me clarify → select sample wording → Review → Send text. Back to Appa adds one optional perspective switch. |
| Family checks an eligible room message | Absent | 3 plus typing. Check my understanding → Review → Send my understanding |
| Speaker handles a room check | Absent | 1 to confirm or ask for time, 2 plus typing to clarify by text. Dismiss is local. Silence takes no action. Translation and speech have their own controls. |

## Regression evidence

Before implementation the socket test timed out waiting for a rejection and the Sunday browser test could not find the listener action. A later guard test reproduced confirmation between Play permission and actual playback. It passed after retaining the in-flight ticket until playback, cancellation or expiry. The shared browser suite initially exhausted room slots. New Practice tests explicitly end rooms instead of leaving disconnected seats reserved. The existing 32-room limit remains in force.

| Condition | Expected and observed after the changes |
| --- | --- |
| Sunday reply, mistaken Monday check, unrelated tea question | Listener draft stayed private through review. Both screens retained the original question, answer, interpretation and separate correction. Give me a moment remained visible. The held tea turn survived and the speaker resumed the private tea draft. |
| Independent negative message about a 5:30 pickup | Editing the interpretation returned focus to the field. Dismissal left it pending through another question. Reopening and explicitly confirming affected only the selected delivery. |
| Interruption, revised source and multiple checks | New input paused the request. An unrelated question left it available again. Revising the source closed it without changing the history. Only one card expanded at a time. Switching cards kept the other interpretation pending. |
| Duplicate, stale, cross-room or wrong-role events | The server rejected replayed sends, stale generation or moment state, mismatched originals, interim targets and unauthorised actions. A second socket in another room could not confirm. Expiry cleared checks and originals. |
| Lost connection | A submitted check survived reconnection without automatic agreement. A private listener edit survived an offline/online cycle in the same tab and required resume, review and send again. The existing disconnect rule releases a hold. Reload is not private draft storage. |
| Synthetic microphone, translation and speech fixtures | Edited transcript stayed private through review. A late translation could not overwrite an edit. Consent withdrawal cleared the private reading. Changing language or editing outgoing words required fresh approval. A queued stock clip left the check pending until playback started. Personal voice revocation withdrew the queued clip and allowed an explicit text correction. |
| 05A and 07A | Existing independent message, Hold My Turn, interrupted draft and Correct Me cases passed alongside the new linked flow. A clarification leaves the original intact. No playback or delivery receipt counts as confirmation. |

The [room checks](../e2e/understanding.pw.ts), [microphone cases](../e2e/question.pw.ts), [Correct Me cases](../e2e/correct-me.pw.ts), [socket checks](../tests/practice.test.ts) and [binding checks](../tests/correct-me.test.ts) use fixtures only. See [status](STATUS.md) for the commands and final totals.

## Language and layout

Each speaker interface was paired with all three listener interfaces at 320 × 820 with root text at 200%. The same-language case kept the original. Six directed readings used authored Practice examples. The optional walkthrough also completed by keyboard in every language.

| Interface | Listener example | Speaker choices |
| --- | --- | --- |
| ಕನ್ನಡ | ಹಾಗಾದರೆ ನಾನು ಸೋಮವಾರ ಬರಬೇಕೇ? | ಅದು ಸರಿ · ನಾನು ಸ್ಪಷ್ಟಪಡಿಸುತ್ತೇನೆ · ನನಗೆ ಸ್ವಲ್ಪ ಸಮಯ ಕೊಡಿ |
| മലയാളം | അപ്പോൾ ഞാൻ തിങ്കളാഴ്ച വരണോ? | അതെ, ശരിയാണ് · ഞാൻ വിശദീകരിക്കാം · കുറച്ച് സമയം തരൂ |
| English | So I should come on Monday? | That’s right · Let me clarify · Give me a moment |

At 390 × 844 the English review and three speaker actions fit without scrolling. Opening a translation or reviewing a full clarification can require vertical scrolling. At 1366 × 880 the speaker sees the source and interpretation side by side. Automated checks found no horizontal page overflow or undersized tested controls (48 CSS pixels minimum) on the enlarged check path. Axe 4.14.1 reported zero violations for the selected WCAG A/AA tags across 17 Chrome screen states. These checks do not assess actual screen-reader comprehension, native phrasing or physical reach. Eleven synthetic screenshots are outside the repository in `$HOME/Desktop/Wapas-10A-Review/`.

## Two-device Practice check

1. Use a trusted private Wi-Fi network, fictitious plans and typed text only. From a local shell without hosting or provider configuration run `npm run build`, then `HOST=0.0.0.0 PORT=3000 npm start`. Open `http://<computer-LAN-IP>:3000` using the computer’s Wi-Fi IPv4 address. Use **Create room**. On a second device scan the QR and select **Join as family**. Verify Practice on both. Keep this plain HTTP test off the public internet.
2. Family asks about Sunday. Speaker sends “Yes, after lunch.” Family opens **Check my understanding**, types “You mean Monday after lunch?” and presses **Review**. Verify the speaker cannot see those words yet. Family presses **Send my understanding**.
3. Speaker tries **Give me a moment**, then **Let me clarify**, types a correction and checks the exact words before **Send text**. Confirm both screens retain all four items. Ask the listener which day is settled and which is open, without supplying the answer. Record only whether they could tell, what was unclear and their interface languages. They may decline or stay silent.
4. Repeat with a new independent message about a cancelled pickup. Dismiss the check and confirm no agreement appears. Reopen from history and choose **That’s right** only for an accurate interpretation. End the room and stop the server.

The [separate owner-only procedure](UNDERSTANDING-LIVE.md) is for a future real-service check. Keep it off the LAN.

# Stage 10 · Can the listener tell which day?

## Checkpoint 3 · Reported feedback

One first-time visitor reported friction, difficulty grasping the problem immediately, an impression that the project looked basic for a hackathon and an expectation of something more advanced. This is a paraphrase of the report supplied by the owner. The step that caused friction, device, language, completion time and listener’s interpretation were not reported. There was no follow-up interview.

## First visit

**Working hypotheses.** Showing Sunday as the answer on arrival could hide the ambiguity. The extra editor step could slow people who want the sample. The generic help link could hide how language support works. None of these causes was attributed to the visitor.

**Method.** Before editing, Playwright drove the deployed Stage 09A landing page and one-device example in Chrome with only same-origin static GETs allowed. After editing, it drove the local production build. Both room comparisons used separate local browser contexts. Viewports were 1440 × 900, 390 × 844 and 360 × 800. These are browser observations. There were no new physical-device or human trials.

| Question | Before | Revised local build |
| --- | --- | --- |
| Can a visitor identify the person and problem in five seconds? | The headline showed a delay. The illustration supplied the answer. The introduction described broad benefits. | The page says why Appa types, shows his unfinished “Yes…” and asks which day he means. Five-second recall remains unmeasured. |
| Can they choose the right experience? | “Experience Wapas” and two room entry points gave limited guidance about the roles. | “Try replying as Appa” sits beside a one-device Practice label. The family path names two devices. The header still opens room creation directly. |
| Why might an ordinary chat be ambiguous? | The sample opened the editor and waited for another action. | Monday arrives on selecting the sample. The example explains how the newest question could change the apparent meaning. The draft stays on Sunday until the visitor chooses. Typed replies keep their own next step. |
| Can they see what Sarvam does? | The explanation sat behind “How Wapas works”. | The guide names Sarvam, shows the three authored Practice examples for the same question and gives the two-device translation steps. It distinguishes the earlier Kannada-to-English Live check from fixture evidence. No new provider verification. |

### Interaction count

Count one click, tap or keyboard activation per control, from the loaded home screen. Exclude language setup, reading, scrolling and optional branches. Use the suggested answer and leave its wording unchanged. All nine language and viewport combinations gave the same counts.

| Milestone | Deployed before | Local after |
| --- | ---: | ---: |
| Monday interrupts the private draft | 3 | 2 |
| Daughter’s screen shows the Sunday answer | 6 | 4 |
| Appa also sends the sample interview question | 10 | 8 |

The earlier path was Experience Wapas → Yes → See what she asks next → Finish answering Sunday → Review → Send text. The revised path is Try replying as Appa → Yes → Review Sunday reply → Send text. The review still shows the target, exact words and language. Edit and Change question remain available. Only Send text delivers. The 30-second estimate needs a human trial.

### Regression evidence

Three new browser tests failed against the unchanged build. After two actions only one question appeared. On both swapped room runs the first family card was Monday and the heading still said “Waiting for a reply”, even though the correct Sunday pair was already in history. All three passed after the change.

On the 390 × 844 family screen the latest answer now appears above pending questions. The card starts at about 511 px, previously 675 px. The family control names the question it corrects. The participant’s review identifies the other room seat separately from any private phrase profile. These were potentially confusing places in inspection. No listener mistake was observed or inferred.

A 390 px double-click on Review also landed on the newly displayed Change question action during development. Moving the action and ignoring repeated pointer clicks in the walkthrough fixed the regression. At 360 × 800, the Malayalam choice and Send controls initially extended past the bottom. After tightening the copy and spacing their lower edges measured 703 and 733 px at default size.

Screenshots are kept outside this repository in the local **Wapas-10-Review** folder. Compare the `before-` and `after-` versions of `desktop-landing-en`, `phone-interruption-kn`, `phone-review-ml` and `room-family`. The guide, hold, clarification and resumed reply have additional captures.

## Local conversation checks

The compiled client used temporary Practice rooms on loopback. Provider paths used an injected HTTP substitute, controlled delays, simulated microphone streams and synthetic test audio. No personal voices or real Sarvam requests. A delivered text means the application accepted it. A playback start does not establish what a listener heard.

| Expected behavior | Observed result and evidence |
| --- | --- |
| Protect the original question across languages | Kannada Sunday → English Monday → Malayalam answer, then Malayalam Sunday → English Monday → Kannada answer. Both screens showed the original with the chosen answer and Monday remained pending. Source and reply language tags matched. `room.pw.ts` |
| Change the day or decline to answer | English Sunday interrupted by a Kannada–English Monday question. Switching opened a blank draft. A Malayalam answer went to Monday only. The Sunday draft could be resumed. Stay silent produced no answer. No response means no decision. `room.pw.ts`, `first-use.pw.ts` |
| Keep correction and cancellation private | The family edited a deliberately wrong fixture transcript before confirming. Only the corrected text arrived. Cancelling, backgrounding or losing access stopped the simulated capture. A delayed first transcript did not replace a later edit. `question.pw.ts` |
| Reject stale translation and synthesis | Injected a pending job for the Kannada Sunday question and Malayalam draft. Starting Monday aborted each job. Releasing the delayed result produced no delivery, translation approval or Play action. Resuming preserved the original and required a deliberate send. `translation.pw.ts` |
| Drop stale audio before Play | Starting input removed the waiting clip. Resuming the draft did not play it. A stale or repeated playback grant failed. `speech.pw.ts`, `delivery.test.ts`, `practice.test.ts` |
| Stop speech that already started | Either device’s **Stop audio** and new family input stopped the active test source. History retained the labelled delivery. Stopping cannot retract words already heard. Reload did not replay them. `correct-me.pw.ts`, `speech.pw.ts` |
| Survive disconnect and repeated actions | The draft survived a temporary connection loss in the same tab. Reconnect did not send. Repeated text sends yielded one pair. Repeated Speak produced one fixture request. `room.pw.ts`, `speech.pw.ts`, `practice.test.ts` |
| Refuse a third seat and end safely | A third browser with the used invitation saw no questions or drafts. Ending mid-reply cleared both interfaces. Closing during delayed synthesis suppressed the result. `room.pw.ts`, `practice.test.ts` |
| Hold, comment, clarify and resume (05A and 07A) | The family saw the held question without the private Malayalam draft. A separate fictional picnic comment and a clarification changing four to five stayed linked to each other. The resumed “അതെ” arrived with Kannada Sunday on both screens. English Monday stayed pending. Local Chrome walkthrough and `initiative.pw.ts`, `correct-me.pw.ts`. |
| Keep language and review independent | All nine display preference pairs and six directed Practice translation routes covered. Changing language or wording invalidated review. Mixed-script composition and 200% text exercised. `first-use.pw.ts`, `translation.pw.ts`, `accessibility.pw.ts` |

Automated layout and axe checks do not establish usability with a screen reader, native language fluency or accessibility certification. Real audio comprehension, network performance on physical phones and the new visitor’s intended recipient and day remain untested.

## Five-minute voluntary test

**Facilitator.** Use the revised local build in two independent browser profiles, one for each person. Start on the home page. Do not show this script to the listener or reveal which day the participant chose. Use only fictional plans and typed Practice. Do not record the session, copy invitations or collect names, audio, personal information or medical history. Anyone may skip a step, stay silent or stop.

**Invitation.** Would you try a five-minute fictional family conversation? You can stop at any time. Please use text only. We want to learn where the screens make you hesitate.

| Time | Ask the visitor or listener |
| --- | --- |
| First 5 seconds | Show the opening, then hide it. Who might use this? What could go wrong in their conversation? Avoid hints. |
| Next 30 seconds | Reopen it. Try responding as Appa without inviting anyone. Stop when you can tell what the daughter sees. What did she learn? What, if anything, did Sarvam process? Record elapsed time, actions, hesitations and any help. Allow extra time without pressure. |
| Until 2 minutes | Create a Practice room. Have the listener join with the temporary link. Each person chooses a display language. Ask about Sunday in Kannada. Start a private Malayalam “അതെ” and hold the turn. Ask about Monday in English while the draft is still private. What can each person see? |
| Until 3½ minutes | Ask the participant to make a **new comment** about a fictional picnic at four, **correct the sent comment** to five and **resume the paused draft**. Before each send ask privately who will receive it and what it refers to. They can switch days, edit, decline or leave both questions open. |
| Until 5 minutes | If they sent a reply, ask the listener independently which day it answered, what remains open and which time changed. What on screen told them? Ask which step they would remove. End the room. In a second run swap Kannada and Malayalam. |

Use the following prompts as needed **after** the unaided attempt. The words are examples, never an assumed decision.

| Task | ಕನ್ನಡ · kn-IN | മലയാളം · ml-IN | English · en-IN |
| --- | --- | --- | --- |
| Invitation | ಐದು ನಿಮಿಷ ಬರೆಯುವ ಮೂಲಕ ಅಭ್ಯಾಸ ಮಾಡೋಣವೇ? ಯಾವಾಗ ಬೇಕಾದರೂ ನಿಲ್ಲಿಸಬಹುದು. | അഞ്ച് മിനിറ്റ് എഴുതി പരിശീലിക്കാമോ? എപ്പോൾ വേണമെങ്കിലും നിർത്താം. | Try for five minutes using text? Stop whenever you like. |
| Ask | ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ? | അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ? | Dad, shall I come on Sunday? |
| Interrupt | ಅಥವಾ ಸೋಮವಾರ ಬರಲಾ? | അതോ തിങ്കളാഴ്ച വരട്ടേ? | Or should I come on Monday? |
| Hold | ನನ್ನ ಸರದಿ ಕಾಯ್ದಿರಿಸಿ | എന്റെ ഊഴം നിലനിർത്തുക | Hold my turn |
| Comment | ನಾನು ಏನಾದರೂ ಹೇಳಬೇಕು · ಪಿಕ್ನಿಕ್ ನಾಲ್ಕು ಗಂಟೆಗೆ. | എനിക്കൊരു കാര്യം പറയാനുണ്ട് · പിക്‌നിക് നാല് മണിക്ക്. | I want to say something · The picnic is at four. |
| Clarify | ನನ್ನ ಮಾತನ್ನು ತಿದ್ದುತ್ತೇನೆ · ಐದು ಗಂಟೆಗೆ. | എന്റെ വാക്കുകൾ തിരുത്താം · അഞ്ച് മണിക്കാണ്. | Correct Me · I meant five. |
| Return | ಉತ್ತರ ಮುಂದುವರಿಸಿ | മറുപടി തുടരുക | Continue reply |
| Check | ಯಾರಿಗೆ ಉತ್ತರ? ಯಾವ ದಿನ? ಯಾವ ಪ್ರಶ್ನೆ ಬಾಕಿ ಇದೆ? | ആർക്കുള്ള മറുപടി? ഏത് ദിവസം? ഏത് ചോദ്യമാണ് ബാക്കി? | Who received it? Which day? What is still open? |

**Record only anonymous outcomes.** Capture the interface languages, five-second explanation, time and action count, first point of uncertainty, intended recipient, intended day, listener’s independently identified day, correction target and whether help was needed. Use “unclear”, “skipped” or “no reply” where appropriate. Silence never means agreement. No volunteer results are available yet.
