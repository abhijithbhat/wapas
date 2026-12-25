# Wapas — Your voice. Your words. Your turn.

**Sarvam Year-End Hackathon 2026** · **Track 06 — Call Family More**

**What does “yes” mean when the question changes?**

A daughter asks if she should visit on Sunday. Her father starts typing “Yes.” Before he finishes, she asks whether Monday would be better. A reply that took him a minute to write could now mean the opposite of what he intended.

Wapas is an assistive communication prototype for adults who can read and tap but cannot rely on speech. **Every reply stays with the question it answers.** When a new question starts, Wapas pauses sending and keeps the earlier draft. The participant can finish it, answer the new question separately or stay silent.

[Run locally](#run-locally) · [Try the Sunday test](#try-the-sunday-test) · [Verified results](#verified-results) · [Planned Sarvam integrations](#planned-sarvam-integrations)

## What works today

**Stage 01 is complete.** The two-tab prototype protects drafts through interruptions, cancellations and corrections. It checks that a reply is still current at approval and again before delivery. **Speak (practice)** demonstrates delivery with text only.

The current **Stage 02** build adds single-use family invitations, resumable sessions and an explicit **Send text** button. Both versions run in **Practice** without an API key, microphone or paid service. Neither generates audio.

| Language | Native label | Locale |
| --- | --- | --- |
| Kannada | ಕನ್ನಡ | `kn-IN` |
| Malayalam | മലയാളം | `ml-IN` |
| English | English | `en-IN` |

Each person chooses their own display language. The participant chooses the reply language separately. Changing the interface preserves the original words. Both people can type in native scripts and mix languages within a message.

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

Both modes use port 3000 by default. Set `PORT` to change it.

## Try the Sunday test

Use two browser windows. In the current build, select **Create room**, then **Copy link**. Open the link in a private window and select **Join as family**. The plain **Open family link** also works in a second tab.

| Turn | What to do | What to check |
| --- | --- | --- |
| 1 · Family | Select **New question**, type “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” (Dad, shall I come on Sunday?) and select **Send question**. | The Kannada question appears on both screens. |
| 2 · Participant | Choose Malayalam for the reply and draft “വാ.” (Come.) | The family screen shows no draft. |
| 3 · Family | Select **New question** and ask “Actually, should I come on Monday instead?” | Sending pauses as soon as input starts. The draft stays under Sunday. |
| 4 · Participant | Choose **Continue reply**, edit to “ഞായറാഴ്ച വാ.” (Come on Sunday.) and select **Send text**. | The family sees the reply beside Sunday. Monday stays pending. |

The English explanations above are reading aids. The app does not translate messages yet. Try the same interruption with two questions of your own.

<details>
<summary>Running the Stage 01 checkpoint?</summary>

Choose **Open family view**. On the family tab use **New question** and **Confirm question**. On the participant tab choose **Approve reply** before the interruption. After Monday arrives, select **Return and approve** for Sunday. Editing clears approval, so approve the exact words again and select **Speak (practice)**. The family tab displays the reply silently.

</details>

<details>
<summary>Trying the current build on two phones?</summary>

On a trusted Wi-Fi network, stop the local server and run `npm run build`, then `HOST=0.0.0.0 npm start` in a macOS or Linux shell. Open the computer’s LAN address on port 3000 in the participant browser. Scan the locally generated QR code on the family phone or share the plain link. A loopback address works only on the device running the server.

The local server uses plain HTTP. Use synthetic examples and keep the port off the public internet.

</details>

## How Wapas protects a reply

| Layer | Responsibility |
| --- | --- |
| [React and TypeScript](src/client/main.tsx) | Separate participant and family views. Practice suggestions are fixed examples. Selecting one fills the editor and leaves sending to the participant. |
| [Turn reducer](src/turn.ts) | Stores drafts by question ID. Each correction gets a new revision. Starting a new question advances the room generation and clears earlier approval. |
| [Delivery guard](src/server/guard.ts) | Checks the question, revision, room generation and draft version. A unique send ID protects against duplicate delivery. Late work cannot silently replace a newer choice. |
| [Node.js, Express and Socket.IO](src/server/index.ts) | One process serves the app and coordinates temporary rooms. Vite proxies the API and sockets during development. Express serves the compiled client in production. |

### Privacy and control

- The family never receives a draft. In the current build, only **Send text** submits the participant’s words. **Please repeat** and **Give me a moment** are editable. Sending either unchanged leaves the question open.
- The family invitation expires within five minutes and can be revoked before use. Share it privately. The first person to redeem it gets the family role.
- A connection loss keeps drafts editable in the open tab. Reconnecting never sends them automatically. A full reload can restore the session but loses unsent drafts.
- The server keeps rooms in memory for up to 20 minutes. **End room** or **Leave room** clears the conversation for both people. A server restart clears all rooms.

## Verified results

Local checks used Node.js 24.22.3 LTS and npm 11.5.1. Each column reports a separate run.

| Check | Stage 01 checkpoint | Current build |
| --- | --- | --- |
| `npm test` · Vitest | 19 passed | 23 passed |
| `npm run typecheck` · strict TypeScript | Passed | Passed |
| `npm run lint` · ESLint | Passed | Passed |
| `npm run build` · client and server | Passed | Passed |
| `npm run test:e2e` · Playwright | Added later | 4 passed in Chrome |

The browser tests cover the Sunday interruption, all nine display-language pairs, corrections, role restrictions, tab isolation and an offline draft that requires a deliberate send after reconnecting. They use synthetic conversations. Physical phones, screen readers and native keyboard input methods still need hands-on testing.

The Playwright suite starts a local production server on port 4173. If neither Playwright Chromium nor Chrome on macOS is installed, run `npx playwright install chromium` once. To test a running development server, use `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`.

## Planned Sarvam integrations

These are integration targets. Provider contracts, language coverage and output quality still need verification.

| Service | Intended role |
| --- | --- |
| Saaras v4 | Transcribe a family member’s speech, including mixed-language questions. |
| Prism | Classify the question to help choose reply controls. |
| Sarvam 105B | Offer up to three short, editable suggestions. |
| Mayura | Translate on request across all six language directions while preserving the original. |
| Bulbul v4 Flash | Speak the participant’s approved words in a labelled stock voice. |
| Instant Voice Cloning | Explore an optional personal voice with explicit consent and an approved private recording. |

The participant must approve the exact outgoing wording, including any translation. Both people must know when a voice is synthetic. AI must never send or speak on the participant’s behalf without their deliberate action.

[Product brief](docs/BRIEF.md) · [Test evidence and open questions](docs/STATUS.md) · [Engineering and privacy rules](AGENTS.md)
