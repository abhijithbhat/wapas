# Wapas status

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
