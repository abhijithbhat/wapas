# Checking a spoken family question

**Practice is free.** Only the family member uses the microphone. Opening **Ask by voice** pauses the earlier reply before recording starts. The other screen gets a notice that a question is in progress. It receives no sound or unfinished transcript.

## Try the controls in Practice

1. Run `npm run dev` and open [Wapas locally](http://127.0.0.1:3000). Create a room. Open the family link in a separate private window and join. Use **New question** for typing at any time between turns.
2. Ask a typed Sunday question. Start a private reply on the participant screen. On the family screen choose **Ask by voice**. Check that the reply pauses and its words stay on the participant screen.
3. Choose the spoken language separately from the display language. For Kannada with English choose ಕನ್ನಡ. For Malayalam with English choose മലയാളം. Read the disclosure and tick the microphone box. Use **Start recording**, allow the browser prompt if you agree, then **Stop recording**. The separate **Hold to talk** button also works with a pointer or the Space key. Releasing it while permission is pending cancels the question. Recording stops after 15 seconds.
4. **Listen to clip** plays the clip locally. Use **Retry** to discard it and record again, **Type instead** to write, or **Cancel** to abandon the question. Check that the old reply stays available through **Continue reply** and that no audio restarts.
5. In Practice, **Use example** opens editable sample words in the selected language. The words come from a fixture. The recording stays on the family device. Change the day and choose **Send question**. Only the reviewed words should appear on the participant screen. After sending, use **Correct** and **Save correction** to create a revision. Check the earlier reply still belongs to Sunday.

Microphone capture needs a secure context. Use localhost on the device running Wapas. A plain HTTP link over Wi-Fi supports typing only. Phone microphone testing on a separate device needs HTTPS. This stage does not provide remote Live access.

## Optional owner-only Saaras check

**Each Live transcription uses credits and sends your voice to Sarvam.** Use only your own voice and fictional questions. Keep both tabs under your control. Skip this check if the balance, price or permission is uncertain.

1. Follow steps 1–4 of [Before enabling Live](SMOKE.md#before-enabling-live). Check the [current real-time speech-to-text rate](https://www.sarvam.ai/api-pricing) and your available balance in Indus, protect the reserve and allow no top-ups. The calculation assumes at most one credit per minute for this check. A fresh process permits up to five attempts and five estimated credits across all adapters. Each attempt reserves a whole credit even on failure or cancellation.
2. In the participant tab, expand **Local operator code**. In the interactive server terminal enter `listen <code> verified-5` with the displayed code. This five-minute grant enables family transcription and participant stock speech. The regular `live` and `personal` commands do not enable microphone uploads. Both screens should show **Live**. Only the family tab should offer **Transcribe** after recording.
3. Repeat the recording and review for each row. Listen to your clip before choosing **Transcribe** once. Wait for the editable transcript. Check each word yourself. These are prompts to speak, with no predicted recognition result.

| Spoken language | Fictional phrase | Listen and check |
| --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | ಭಾನುವಾರದ ಬದಲು Monday ಬರಲಾ? | Both days and the switch into English |
| മലയാളം · `ml-IN` | ചായ വേണോ, അതോ coffee മതിയോ? | Both choices and the English word |
| English · `en-IN` | Which train should I take? | The question and the word “train” |

4. **Send question** shares the text. **Retry** returns to recording without making another request. **Cancel** drops the unconfirmed question. If recognition is unavailable, type instead. Check the terminal with `status` after each attempt. Stop if the counters or balance are unexpected. An upload that already left the server can still be billed.
5. Type `off`, then `status`. Confirm Practice on both screens, end the room, and compare usage privately in Indus. Three transcription attempts alone should reserve three estimated credits. Avoid saving clips, real conversations, screenshots of codes or logs.

## Contract and limits

The [Saaras REST reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) describes the multipart fields and response. Wapas uses `saaras:v4`, a single reviewed WAV and the chosen `language_code`. Kannada and Malayalam use `codemix` to allow English words alongside native script. English uses `transcribe`. The family reviews the returned `transcript`. There is no translation step.

The browser checks available [recording formats](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static) and decodes WebM or MP4 locally. The server accepts only a bounded, mono 16 kHz PCM16 WAV, checks its signal and derives duration from the samples. A silent, too short, undecodable or oversized clip cannot produce a paid recognition request. Wapas clears temporary buffers and releases the clip after use. This makes no claim about provider retention or deletion.
