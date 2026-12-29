# Wapas — Your voice. Your words. Your turn.

**Sarvam Year-End Hackathon 2026** · **Track 06 — Call Family More**

**What does “yes” mean when the question changes?**

A daughter asks if she should visit on Sunday. Her father starts typing “Yes.” Before he finishes, she asks whether Monday would be better. A reply that took him a minute to write could now mean the opposite of what he intended.

Wapas is an assistive communication prototype for adults who can read and tap but cannot rely on speech. **Every reply stays with the question it answers.** When a new question starts, Wapas pauses sending and keeps the earlier draft. The participant can finish it, answer the new question separately or stay silent.

[Run locally](#run-locally) · [Try the Sunday test](#try-the-sunday-test) · [Render setup](docs/DEPLOY.md#public-live-on-render) · [Local voice check](docs/SMOKE.md) · [Verified results](#verified-results) · [Languages and family phrases](docs/TRANSLATION.md)

## What works today

**Stage 11A.1 · Public family rooms.** Once the operator [enables public Live](docs/DEPLOY.md#public-live-on-render), choose **Start a family conversation** or **Create room**. Share the single-use link privately. The second person selects **Join as family**. No visitor account, owner token or operator is needed. Either person can type or send an original voice message without a provider. Each can select **Allow Live** to use Sarvam once both consent. **Stop Live** keeps text and original recordings available. This change is local until deployed.

- **Speak or type.** Either person can start. On the asking device use **Ask by voice**. On the replying device choose a question or **I want to say something**, then **Record voice**. Hold to talk or tap start and stop. Listen, retry, cancel, send the original, or transcribe and edit. Stopping never sends. A second question pauses a recording’s delivery until you choose the earlier question again.
- **Read and listen.** Choosing **Read question in** requests a private translation of a submitted question after permission. For replies, choose **Send in**, translate, edit, check the meaning and approve the exact wording. Use **Send text** or **Speak** with the displayed stock voice. The listener chooses **Play**. Optional suggestions require separate family permission.
- **Original recordings.** **Play original** works independently of Sarvam. Allow processing on the sending screen before sending if the other person should be able to request a transcript, private reading or translated stock voice. The listener must also opt in. Read and listen preferences are independent. [Two-minute check and evidence](docs/TESTING.md#public-visitor-check).

**Try a 30-second example** opens the separately labelled Practice story. It never needs a room, credential or provider request.

**Try replying as Appa.** In the one-device Practice example, choose the Kannada reply, keep it with Sunday, check the exact words and send. Tap **Play** on the daughter’s screen to hear [one prerecorded Sarvam stock reply](docs/PRACTICE-AUDIO.md). Monday stays open. She can check her understanding, and Appa can clarify or leave it unanswered.

**Stage 11A adds [owner-authorised Live on Render](docs/DEPLOY.md#stage-11a-on-the-existing-render-service).** The owner creates a fresh private invitation, checks the pair and the available credit balance, then activates one room for at most five minutes. The asking device can request an editable Saaras transcript and allow private reading translations. The replying device can translate, edit, approve and send text or use a selected Bulbul stock voice. Both can stop Live. [Scope and fixture evidence](docs/STATUS.md#stage-11a--controlled-hosted-live) are local. The public deployment has not been changed by this work.

**With public Live off, Practice is the default.** Create a temporary room, share a single-use family invitation and exchange typed questions and replies. Private drafts survive interruptions, cancellations and corrections in the open tab. Practice needs no key, microphone or paid service.

### Earlier milestones and local operator modes

**Stage 03 adds optional stock speech.** With family playback consent and a short local operator grant, the participant can review the question, exact reply, language and speaker and select **Speak**. Both screens label the voice **Synthetic · Sarvam stock voice**. The Bulbul v4 Flash path has passed mocked checks in all eleven languages. [Stage 10B](docs/TESTING.md#stage-10b--live-recording) captured one live Kannada stock playback. Broader quality and account usage remain unverified.

**Stage 04 adds a private, optional [personal voice check](docs/PERSONAL.md).** It is disabled by default. Only the owner can enable it locally, consent to use their own recording, check a supported language and choose **Synthetic · Personal voice**. Every personal check and spoken personal reply sends the recording and displayed words to Sarvam. The flow has passed tests with stubs. Real intelligibility still needs an owner’s assessment in each language.

**Stage 05 adds [spoken questions](docs/QUESTIONS.md).** The family member can hold to talk or tap to start and stop. Opening **Ask by voice** pauses any unsent reply. After recording up to 15 seconds, review the clip. Practice keeps it on the device and offers labelled example text. A separate local owner grant enables **Transcribe** with Saaras v4. Check the editable words before **Send question**. You can always cancel or type. Real recognition quality remains unverified.

**Stage 05A lets the participant lead.** Tap **Hold my turn** to show which question you’re still answering. Your words stay private, and your family member can keep asking questions. **Release my turn** clears the signal and keeps your draft. **I want to say something** opens a blank message even before the first question. Check the exact words, language and voice before **Send text** or, when authorized, **Speak**. **Cancel message** returns to an uninterrupted reply. After an interruption, choose the draft to continue.

**Stage 06 adds optional [private reply suggestions](docs/SUGGESTIONS.md).** On narrow screens open **Quick replies** for the repeat, time and clarification options. Typing is always available. With a separate operator grant and family permission, **Get suggestions** requests a question-form check from Prism. For a clear, supported question, Sarvam 105B can draft up to three constrained options in the selected reply language. **Show suggestions** opens the private list. Select wording to edit it. Only your explicit send or Speak delivers it. Independent messages have no suggestions.

**Stage 07 adds [translation previews and family phrases](docs/TRANSLATION.md).** Choose the input language, how to read a question and which language to send or speak. Check the original alongside the translation, edit it and approve the exact words. Two optional profiles keep personally approved shortcuts separate on this tab. Practice uses local examples. A separate owner grant enables the Sarvam translation path.

**Stage 08 puts the conversation first.** Use **Write a reply** to reach the draft and **Review** to check the outgoing words. Neither action sends anything. **Hide drafts** covers the private workspace when the phones are side by side. **Show drafts** brings it back. For a voice reply, the family member selects **Play** each time.

**Stage 09 prepares HTTPS Practice.** On the family screen, open **ಅಭ್ಯಾಸದ ಪ್ರಶ್ನೆಗಳು**, **പരിശീലന ചോദ്യങ്ങൾ** or **Practice questions**. Pick Sunday or Monday, edit the example and choose **Send question**. The other screen can draft, review and send an answer independently. See the [no-card demo guide](docs/DEPLOY.md) for the private Cloudflare option, the public Render alternative and shutdown steps. With public Live off, ordinary rooms stay in Practice.

**Reply language starts on Auto.** Leave the interface in English and type “ചായ മതി.” The line below the editor shows **Detected · മലയാളം · Anagha** on a fresh browser. Replace the words with “ಚಹಾ ಸಾಕು.” and it switches to Kannada and Chaitra. You can check this in Practice without spending credits.

## Language capabilities

Choose the globe menu for the screen language. Each person controls their own device. The question or reply input, private reading and outgoing language have separate controls. The menu shows native and English names. The draft stays in its original wording. **Read question in** and **Send in** each use a single direct route. The listener receives only the approved wording.

| Language and code | Screen, guided Practice and family controls | Direct translation targets | Saaras | Bulbul stock voices | Public audio in that language |
| --- | --- | --- | --- | --- | --- |
| മലയാളം · Malayalam `ml-IN` | Tested | 10 · fixtures | Codemix | Anagha / Midhun | Text only |
| ಕನ್ನಡ · Kannada `kn-IN` | Tested | 10 · fixtures | Codemix | Chaitra / Chetan | One prerecorded reply |
| English `en-IN` | Tested | 10 · fixtures | Transcribe | Sanchita / Dev | Text only |
| हिन्दी · Hindi `hi-IN` | Tested | 10 · fixtures | Codemix | Aditya / Kavya | Text only |
| தமிழ் · Tamil `ta-IN` | Tested | 10 · fixtures | Codemix | Vijay / Meenakshi | Text only |
| తెలుగు · Telugu `te-IN` | Tested | 10 · fixtures | Codemix | Charan / Kavitha | Text only |
| मराठी · Marathi `mr-IN` | Tested | 10 · fixtures | Codemix | Nilesh / Ishita | Text only |
| বাংলা · Bengali `bn-IN` | Tested | 10 · fixtures | Codemix | Arnab / Roopa | Text only |
| ગુજરાતી · Gujarati `gu-IN` | Tested | 10 · fixtures | Codemix | Bhavik / Pooja | Text only |
| ਪੰਜਾਬੀ · Punjabi `pa-IN` | Tested | 10 · fixtures | Codemix | Anand / Harpreet | Text only |
| ଓଡ଼ିଆ · Odia `od-IN` | Tested | 10 · fixtures | Codemix | Niranjan / Rashmita | Text only |

**Tested** covers local browser and fixture checks of typing, question binding across interruptions, Hold My Turn, independent messages, Correct Me and listener checks. Practice offers local suggestions for familiar questions such as visits and tea or coffee. New scripts use a small set of exact prompts. Other wording can get no suggestions. Anyone can type, edit, decline or stay silent. Only an explicit confirmation counts.

**Speech and translation** columns show documented provider contracts tested with substitutes. All interfaces can play the same [prerecorded Kannada stock line](docs/PRACTICE-AUDIO.md) after approval and Play. Room replies in Practice are text. Practice transcription is labelled sample text. Public and private Live use Saaras, Translate and Bulbul only with the relevant grants and permissions. Prism and 105B returned scripted responses in these tests. Their behaviour in each language needs Live verification. Personal voice checks remain restricted to Kannada, Malayalam and English.

Odia uses `od-IN` with Sarvam and `or-IN` in HTML. Hindi and Marathi share Devanagari. Ambiguous words may keep the preferred language. Check the label and change it manually when needed. The eight new translations need human language review. See [test evidence and the optional owner check](docs/TESTING.md#stage-10d--multilingual-practice).

[Auto](src/detect.ts) checks the participant’s reply locally using native scripts and common words, including some Romanized Kannada and Malayalam. With mixed or ambiguous input such as “OK”, it uses the participant’s preferred language when there is no clear match. It preserves the exact wording.

Choose a language manually to keep it through edits to that draft. Select **Auto** to check the words again. **Change voice** remembers your stock choice separately for each language in this browser. Editing the text, language or voice cancels pending speech. Only **Speak** sends a spoken reply to the family.

## Run locally

Use **Node.js 24 LTS** (24.11 or newer in the 24.x line) and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [Wapas on localhost](http://127.0.0.1:3000). No environment file is required. To try the production build, stop the development server with Ctrl+C, then run

```sh
npm run build
npm start
```

Both modes use port 3000 by default. Set `PORT` to change it. For plain loopback HTTP leave `NODE_ENV`, `WAPAS_ORIGIN` and `RENDER` unset. Hosted production requires an exact HTTPS origin and a TLS proxy. Check `/healthz` for a minimal process health response.

For speech, follow the [owner-only three-reply check](docs/SMOKE.md). Local Live requires an interactive loopback server and a verified five-credit allowance. The server reads `SARVAM_API_KEY` from its environment or, in development, the private root `.env.local`. The [example](.env.example) has a blank value. A key alone cannot activate Live. Type `off` in the running terminal to stop.

## Try the Sunday test

Use two browser windows. In the current build, select **Create room**, then **Copy link**. Open the link in a private window and select **Join as family**. The plain **Open family link** also works in a second tab.

| Turn | What to do | What to check |
| --- | --- | --- |
| 1 · Family | Select **New question**, type “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” (Dad, shall I come on Sunday?) and select **Send question**. | The Kannada question appears on both screens. |
| 2 · Participant | Leave **Reply language** on **Auto**, draft “വാ.” (Come.) and tap **Hold my turn**. | The editor shows Malayalam and the selected voice. The family sees a status on the Sunday question. The draft stays private. |
| 3 · Family | Select **New question** and ask “Actually, should I come on Monday instead?” | Sending pauses as soon as input starts. The hold and the draft stay with Sunday. |
| 4 · Participant | Choose **Continue reply**, edit to “ഞായറാഴ്ച വാ.” (Come on Sunday.) and select **Send text**. | The family sees the reply beside Sunday. Monday stays pending. |
| 5 · Participant | Choose **I want to say something**, type “How was your interview today?” and select **Send text**. | The family sees a separate **New message**. Monday is still pending. |

For the Hindi and Kannada example, send “पापा, क्या मैं रविवार को आऊँ?” with Hindi selected on the family device. On the participant device, choose Kannada for reading and try the Practice preview. Type “ಭಾನುವಾರ ಬಾ.” in Kannada, choose Hindi for output and preview “रविवार को आओ।” Check the original, meaning, address and exact words before sending. The original Hindi question should still be attached.

To try the same interruption across languages, set the question language to Kannada in step 1. Choose **Read question in** and select Malayalam, then **Try a Practice example**. In step 4, choose English under **Send in** to [review the optional translation](docs/TRANSLATION.md).

<details>
<summary>Running the Stage 01 checkpoint?</summary>

Choose **Open family view**. On the family tab use **New question** and **Confirm question**. On the participant tab choose **Approve reply** before the interruption. After Monday arrives, select **Return and approve** for Sunday. Editing clears approval, so approve the exact words again and select **Speak (practice)**. The family tab displays the reply silently.

</details>

<details>
<summary>Trying the current build on two phones?</summary>

On a trusted Wi-Fi network, stop the local server and run `npm run build`, then `HOST=0.0.0.0 npm start` in a macOS or Linux shell. Open the computer’s LAN address on port 3000 in the participant browser. Scan the locally generated QR code on the family phone or share the plain link. A loopback address works only on the device running the server.

The local server uses plain HTTP. Use synthetic examples and keep the port off the public internet. Use typing on a phone connected over the LAN. Microphone capture needs localhost on the same device or a secure HTTPS context. LAN mode is Practice only. [Owner-authorised Render Live](docs/DEPLOY.md#stage-11a-on-the-existing-render-service) has a separate HTTPS gate.

</details>

## How Wapas protects a reply

| Layer | Responsibility |
| --- | --- |
| [React and TypeScript](src/client/main.tsx) | Separate participant and family views. Practice examples are local. The participant can select one, edit it or type an original reply. |
| [Suggestions](src/server/ideas.ts) | Checks family permission and the latest confirmed question. [Prism](src/server/prism.ts) and [105B](src/server/drafting.ts) share the operator allowance. Only the requesting participant receives validated wording. |
| [Translation](src/server/translate.ts) | Uses a direct request for the chosen pair. Replies and private question translations stay editable. Only the participant can approve outgoing words. |
| [Turn reducer](src/turn.ts) | Keeps a separate draft for each question and an independent message with its own ID. Each correction gets a new revision. Starting a new question advances the room generation and clears earlier approval. |
| [Delivery guard](src/server/guard.ts) | Checks the room generation, draft version and either the question revision or independent message ID. Each hold has a version, and each approved delivery has a unique send ID. Late work cannot silently replace a newer choice. |
| [Sarvam gateway](src/server/gateway.ts) | Shares the allowance among [Saaras](src/server/saaras.ts), [Bulbul](src/server/bulbul.ts) and [inline cloning](src/server/personal.ts). The [speech controller](src/server/speech.ts) checks the active turn before returning a transcript and before releasing speech. |
| [Node.js, Express and Socket.IO](src/server/index.ts) | One process serves the app and coordinates temporary rooms. Vite proxies the API and sockets during development. Express serves the compiled client in production. |

### Privacy and control

- The family never receives a private draft. **Send text** stays available without Sarvam. In Live, **Translate** sends the selected words and language codes to Sarvam. In an authorised Render room, choosing a different **Read question in** language does this directly after family permission. **Speak** separately sends the approved words for speech. **Please repeat** and **Give me a moment** are editable. Sending either unchanged leaves the question open.
- **Transcribe** sends the chosen recording and language setting to Sarvam through the server. An unsent transcript stays on the requesting screen. A separate **Send voice** deliberately shares the recording with the other seat. Wapas keeps delivered audio in room memory, up to 15 seconds per original, 24 items and 6 MiB total. Socket snapshots contain message metadata only for these clips. Each playback requires an authorized room request or the current in-memory player. Private readings and up to 2 MiB of listening audio are cleared on loss of Live consent. Provider retention is unverified. The host terminates TLS and the server handles plaintext.
- Only the opted-in family tab receives spoken reply audio. Each new reply waits for **Play**, even if the device played a previous reply. Starting a question stops pending or active audio. Words already heard cannot be retracted. Hosted stock replies can be replayed locally for up to 30 seconds after first playback finishes or stops, with fresh server permission. Reconnecting can recover the labelled text without replaying audio.
- **Play private check** uses a fixed line and plays only for the owner. A separate [consent gate](src/server/consent.ts) binds the reference to one session. Revoke clears the local reference and stops playback. The owner controls the original file. Provider deletion is unverified.
- The family invitation expires within five minutes and can be revoked before use. Share it privately. The first person to redeem it gets the family role.
- A connection loss keeps drafts editable in the open tab. Reconnecting never sends them automatically. A full reload can restore the session but loses unsent drafts.
- The browser remembers reading and listening language codes in this tab. It saves the selected public [stock speaker IDs](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md) as voice preferences. These can persist across rooms on the same browser profile. If storage is blocked, choices last for the open room.
- The server keeps rooms in memory for up to 20 minutes. **End room** or **Leave room** clears the conversation for both people. A server restart clears all rooms.

## Verified results

See [Stage 11A.1 evidence and remaining checks](docs/STATUS.md) for the current build. The earlier checkpoints below used Node.js 24.22.3 LTS and npm 11.5.1.

| Check | Stage 01 checkpoint | Stage 06 checkpoint |
| --- | --- | --- |
| `npm test` · Vitest | 19 passed | 160 passed |
| `npm run typecheck` · strict TypeScript | Passed | Passed |
| `npm run lint` · ESLint | Passed | Passed |
| `npm run build` · client and server | Passed | Passed |
| `npm run test:e2e` · Playwright | Added later | 66 passed in Chrome |
| [Stage 06 WebKit checks](docs/STATUS.md) | Added later | 66 passed |

The browser tests cover the Sunday interruption, all 121 display-language pairs, corrections, role restrictions, tab isolation and offline draft recovery. Speech tests use synthetic examples, mocked provider responses and generated PCM fixtures. They cover Auto, all 22 stock speakers, manual overrides, consent, private language checks, explicit Play, blocked playback, cancellation, provider failure and revocation. Physical phones, screen readers and native keyboard input methods still need hands-on testing.

The Playwright suite builds the app and starts a local production server on port 4173. The speech tests run their own loopback server with a test-only provider substitute. If neither Playwright Chromium nor Chrome on macOS is installed, run `npx playwright install chromium` once. To check Practice on a running development server, use `E2E_BASE_URL=http://localhost:3000 npm run test:e2e -- e2e/room.pw.ts`.

## Translation limits

Local tests cover all 110 directions using fictional examples. Earlier local sessions verified one Kannada → English and one Kannada → Malayalam request. Stage 11A.1 also verified Hindi → Telugu and Kannada → Hindi with fictional phrases through real adapters. Other directions and broader language quality still require verification. Unlisted Practice wording returns **Translation unavailable**. If the words look wrong, edit the translation or choose **Use my original words**.

The participant must approve the exact outgoing wording, including any translation. Both people must know when a voice is synthetic. AI must never send or speak on the participant’s behalf without their deliberate action.

[Product brief](docs/BRIEF.md) · [Test evidence and open questions](docs/STATUS.md) · [Engineering and privacy rules](AGENTS.md)
