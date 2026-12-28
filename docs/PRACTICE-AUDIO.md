# The Sunday reply in Practice

**One prerecorded line.** On the home page select **ಅಪ್ಪನಾಗಿ ಉತ್ತರಿಸಿ ನೋಡಿ · അച്ഛനായി മറുപടി നൽകൂ · Try replying as Appa**. Choose the green Kannada reply. When Monday interrupts, select Sunday, review the exact words and choose Send reply. On the daughter’s screen choose **ಕೇಳಿ · കേൾക്കുക · Play**. She sees the reply under Sunday. Monday stays unanswered. She can ask what Appa meant and he can clarify, start a new message or leave the question open.

| Display language | What the line means | Audio |
| --- | --- | --- |
| ಕನ್ನಡ | ಹೌದು, ಊಟದ ನಂತರ. | Kannada · Sarvam Bulbul v4 Flash · Chaitra |
| മലയാളം | അതെ, ഉച്ചഭക്ഷണത്തിന് ശേഷം. | Text meaning. The optional recording is in Kannada. |
| English | Yes, after lunch. | Text meaning. The optional recording is in Kannada. |

A display change stops playback and cannot change the reply language. A manual English or Malayalam draft stays text only. The four-action text example is still available. Two-device Practice rooms never use this recording. Optional family microphone practice in rooms remains local.

## What ships

[The WAV](../src/client/sunday-kn.wav) contains only the synthetic stock response from the [completed Stage 10B take](TESTING.md#stage-10b--live-recording). The approved voice ID is `chaitra_kn_conversation`. The line is fictional. Chaitra is a stock voice, with no claim to reproduce the father’s voice. No input recording, video, narration, reference voice, request ID or metadata accompanies it.

The WAV has 33,516 mono samples at 22,050 Hz, signed 16-bit PCM. The [regression test](../tests/recording.test.ts) pins its SHA-256 and checks the script. The filename is the only WAV exception to Git’s ignore rules. Vite serves its content-hashed copy from the same origin. Keep all other media from the original take outside the repository.

The [example](../src/client/example.ts) binds the sample to the exact Sunday question, revision, draft source, words, voice, language and approved delivery ID. The [player](../src/client/recording.tsx) loads only on a gesture. It supports Pause, Resume, Replay after completion and Stop. Switching views, checking the meaning, starting a correction, hiding the tab or leaving releases pending or playing audio. Sound already heard cannot be retracted. A failed request leaves the words and clarification actions in place.

## Owner procedure for the two missing recordings

**Prepared only.** Neither candidate has been generated or verified. No action is needed for the current demo. Keep the Wapas server in Practice. The [Stage 10B recorder](LIVE-DEMO.md) is fixed to the Kannada take. Running it again would request other services and would not create these files.

1. Before authorising anything, review the fictional line and the proposed stock voice in each language. Check your account privately in [Indus](https://indus.sarvam.ai/). Require at least 105 spendable existing credits, preserve 100, exclude concurrent usage, and confirm billing and automatic top-ups are off. Stop if uncertain. Never enter an API key into Wapas in the browser, a script, chat or a recording.
2. Recheck [Sarvam’s pay-as-you-go price](https://www.sarvam.ai/api-pricing) and [pricing conditions](https://docs.sarvam.ai/api/getting-started/pricing). At review, Bulbul v4 Flash real-time speech cost ₹2 per 1,000 characters before GST. The two lines contain 43 Unicode code points in total. A simple proportional estimate is ₹0.086 before tax or rounding if each code point counts once. Only the account statement establishes the debit. Allow one request per approved line, up to one existing credit each. No retries, new plans or payments.
3. Open the [official TTS playground](https://indus.sarvam.ai/api-playground/text-to-speech?ref=docs) in the owner’s private session. Check the [voice catalogue](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) and [request settings](https://docs.sarvam.ai/api-reference/text-to-speech/convert). Use `bulbul:v4-flash`, stock speech, WAV, 22,050 Hz, default pace. Confirm the dashboard offers the exact voice, price and a downloadable credit-backed generation on this account. Signed-in availability was not inspected. If any field, charge or export is unclear, stop before generating. Do not use a catalogue preview.

   | Candidate | Exact input | Proposed speaker ID | Private filename |
   | --- | --- | --- | --- |
   | മലയാളം · `ml-IN` | അതെ, ഉച്ചഭക്ഷണത്തിന് ശേഷം. | Anagha · `anagha_ml_companion` | `sunday-ml.wav` |
   | English · `en-IN` | Yes, after lunch. | Sanchita · `sanchita_en_companion` | `sunday-en.wav` |

4. The owner must explicitly approve the wording, voice, price and generation **for that row**. Generate once, download the original WAV outside the repository, check actual usage and listen before considering the other row. If the result fails or usage is uncertain, stop. A failed attempt still counts against the limit.
5. Ask a fluent listener to check the language, exact words, intelligibility and tone against the question. Retain only the approved response. Verify mono PCM and duration, strip metadata, record a checksum and repeat the exact-match, interruption, failure and mobile checks before any future release. Keep unverified samples private. Never substitute microphone input, a clone, operating-system speech or a fixture.

[Sarvam’s production terms](https://docs.sarvam.ai/api/getting-started/commercial-licensing) cover managed audio generated while account credits are consumed, including eligible free credits, subject to the applicable terms. Before publication the owner should confirm the generation and rights in the account for each file, including the Stage 10B clip. Local reservations do not prove the account debit.
