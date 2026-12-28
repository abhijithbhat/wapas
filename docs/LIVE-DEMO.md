# One local Sarvam recording · Stage 10B

**A scripted Live take is already complete.** See the [recording evidence](TESTING.md#stage-10b--live-recording). This page describes the optional interactive workflow for a separately authorised session. The existing take used synthetic input and a separate local narration edit. Preserve its files and do not restart the recorder to extend its allowance.

Use your own computer, your own voice, headphones and only the fictional lines below. This is a guided recording with two private Chrome windows. The public Render site stays in Practice. The owner makes every provider request and every send. Close the windows or type `off` in the recording terminal to stop.

## Start once

1. In [Indus](https://indus.sarvam.ai/), privately check the key's account, service access and spendable balance. Require at least **105 existing credits**, 100 reserved, no competing usage, no automatic top-ups and no extra billing. Check the [rates](https://docs.sarvam.ai/api/getting-started/pricing) below. If the balance, grant or price is uncertain, press Enter to cancel. Never restart to gain another allowance.
2. If the owner prompt is already open, use it. Otherwise run `npm run demo:live` in an interactive Terminal at the project root with Node 24 LTS, the existing dependencies, Chrome, FFmpeg and FFprobe. Keep the server-only `SARVAM_API_KEY` in the existing private environment or ignored root `.env.local`. Leave hosted settings, debug logging and personal voice off. Do not tunnel the server. No key goes into a command, browser, recording or chat.
3. Only after checking the above and agreeing to recording, type `verified-5` and press Return. The launcher opens the compiled app on loopback and pairs two windows. Follow the green prompts in order. Do not rush ahead of a prompt. The family playback opt-in starts the five-minute window once joined. `status` shows aggregate local reservations.

## Follow the prompts

| Window | Your action |
| --- | --- |
| Family | If willing, check **Allow synthetic voice replies** and **Join as family**. Read and allow translation and suggestions separately. Verify Live. |
| Family | With Kannada selected, consent to the mic. **Start recording**, allow access and say **ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?** Then **Stop recording**. Listen privately. **Transcribe** sends the clip to Saaras. Only proceed if it contains your own fictional line. |
| Family | Compare the editable transcript with what you said. **Use reviewed line** fills the exact script where necessary. Check it and choose **Send question**. The film shows the reviewed wording. |
| Appa | **Translate** once. Verify that the Malayalam reading asks about Sunday (ഞായറാഴ്ച), with the right person and meaning. If correct, **Get suggestions** once. Read any validated options. **Use draft** selects the separate scripted Kannada answer **ಹೌದು, ಊಟದ ನಂತರ.** (“Yes, after lunch.”). **Hold my turn**. |
| Family → Appa | Check “Actually, should I come on Monday instead?” and **Send question**. Verify the private draft stayed with Sunday. Choose **Continue reply** for Sunday. Check the original, outgoing Kannada, exact text and Chaitra stock voice. Only then **Speak** once. No outgoing translation is needed. |
| Family | Check the labelled clip and press **Play**. Let it finish or use **Stop audio** to cancel. Anything already heard cannot be recalled. A stopped clip prevents export. Live ends before the text check. |
| Family → Appa | In Practice, **Review** “You mean Monday after lunch?” and choose **Send my understanding**. Appa chooses **Let me clarify**. Review “I meant Sunday after lunch. Monday is still undecided.” and choose **Send text**. Check the clarified thread and choose **Approve local export** only if the screens and speech were correct. |

The recorder prepares fields and switches windows. The scripted draft is independent of 105B. A neutral result can skip 105B. An unvalidated set cannot become a draft. If a step is wrong or unavailable, stop. Silence never confirms a plan. **That’s right** is reserved for accurate interpretations. No provider retry, substitute speech or personal voice is part of this recording.

## Allowance and evidence

One paired room, one in-flight request, five minutes, **five attempts and five estimated credits** at most. The server reserves before dispatch, including failed or cancelled calls. One activation covers Saaras → Translate → Prism → optional 105B → Bulbul. The recording restricts endpoint, order, model, languages and scripted text for outgoing operations. The original speaker records at most 15 seconds. The script uses the original Kannada reply to keep one slot for Speak.

The [published pay-as-you-go rates](https://docs.sarvam.ai/api/getting-started/pricing) checked for this run exclude GST. Speech recognition costs ₹0.49/minute. Formal Translate and Bulbul v4 Flash cost ₹2/1,000 characters each. Prism input costs ₹4/million tokens. 105B costs ₹10/million uncached input and ₹25/million output tokens, with this request limited to 256 output tokens. [Credits and rates](https://www.sarvam.ai/api-pricing) can change. Local estimates cannot enforce account-wide billing or check other key usage.

After any attempt, privately reconcile Indus against the terminal and `Wapas-Live-Usage.txt` in the export folder. The summary contains product, HTTP status if available, milliseconds to response headers, outcome and aggregate estimates. A 200 response still needs application validation. No caller audio, contact information, transcript, credential, token or raw response belongs in evidence.

## Exports and stopping

The target is `~/Desktop/Wapas-Demo-Exports/`. Keep previous files safe. The recorder refuses to overwrite any of its outputs. Review prior usage before considering any new grant. A missing key, non-interactive terminal, unavailable encoders, existing output, failed request or incomplete approval can stop the run. A waiting prompt may time out after 95 seconds. Use the normal text controls in Practice if a provider is unavailable.

- `Wapas-Live-Demo.mp4` and `Wapas-Live-Social.mp4` use 1920 × 1080 H.264 at 30 fps with AAC and English captions. The target durations are 60 and 30 seconds. A longer clip can extend a scene to preserve the speech.
- `Wapas-Live-Demo.srt`, `Wapas-Live-Social.srt` and `Wapas-Live-Thumbnail.png` accompany the edits.
- These are edited application crops from both perspectives. The only soundtrack is the stock PCM delivered to and played by the family window. No microphone track, room link, operator code, desktop or browser chrome is included. Check the exports privately before sharing. No automatic upload.
