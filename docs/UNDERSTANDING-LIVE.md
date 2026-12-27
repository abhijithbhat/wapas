# Listener checks with Sarvam · owner procedure

**Prepared for a later, deliberate Live test. No part of this procedure ran with real services in Stage 10A.** Use two browser contexts on the owner's computer, fictional words and headphones. Keep Render in Practice. The one-device story never calls Sarvam.

## Before starting

1. Privately check the key's account in [Indus](https://indus.sarvam.ai/), the [current rates](https://www.sarvam.ai/api-pricing) and service access. Require at least five spendable credits above the protected reserve, no competing usage, no top-ups and no new monetary charge. Follow the [owner checks](SMOKE.md#before-enabling-live). The local estimate assumes at most two credits per thousand characters for translation and stock speech and one per minute for recognition. If unsure, stop in Practice.
2. On Node 24, use the existing private server key or the ignored project-root `.env.local` entry `SARVAM_API_KEY`. Preserve existing entries. Never paste a key into the browser, terminal history, screenshots or chat. Leave hosting variables and personal voice off. Use an interactive terminal in the project root and run `HOST=127.0.0.1 PORT=3000 npm run dev`. Do not tunnel or share this server.
3. In that running terminal enter `status`. Expect Practice and check the counters. Each grant lasts up to five minutes. All grants share five attempts and five estimated credits per process, including failed and cancelled provider attempts. Do not restart to extend the allowance. If the remaining allowance is uncertain, stop.
4. Open [loopback Wapas](http://127.0.0.1:3000), select **Create room** and open its one-use link in a private window. On the family screen, opt into **Allow synthetic voice replies in Live mode** only if willing, then **Join as family**. Use the English interface for these control names. The languages of the messages can differ.

## One private reading and one approved stock reply

1. In Practice, family chooses **New question**, types “Shall I come on Sunday?” in English and presses **Send question**. The speaker types “Yes, after lunch.” and chooses **Send text**.
2. Family selects **Check my understanding** under that reply. Choose Kannada in the editor and type “ನೀವು ಹೇಳಿದ್ದು ಸೋಮವಾರ ಊಟದ ನಂತರವೇ?” Select **Review**, compare the original and the interpretation, then **Send my understanding**. The speaker should see the Sunday question, the answer and the Kannada text. No provider request is needed yet.
3. On the speaker screen expand **Local operator code**. In the running terminal enter `translate <code> verified-5`, substituting this room's current 12 characters without brackets. Verify both screens show **Live · Sarvam voice**. Family chooses **Allow translation of questions and checks**. This grants access to submitted family wording for private translation.
4. Speaker opens **Read in another language**, chooses English and presses **Translate** once. Only the submitted interpretation and language codes should go to Translate. Check that the private result still asks about **Monday after lunch**. The original should remain visible. The family window should get no translation. If unavailable or uncertain, keep the original, stop Live and do not approve a guess.
5. Speaker chooses **Let me clarify**, selects English and types “I meant Sunday after lunch. Monday is still undecided.” Leave **Spoken language** on the original. Review the linked source, listener wording, exact reply, recipient and labelled synthetic stock voice. Only if correct, press **Speak** once. Family checks the preview, then presses **Play**. Verify both histories show the clarification separately and neither claims confirmation. **Stop audio** can interrupt playback. Words already heard cannot be recalled.
6. Enter `status`, then `off`, then `status`. If successful, expect two additional attempts, one Translate and one Bulbul, and a return to Practice. Compare account usage privately with Indus. Local counters are estimates. If anything fails, stop Live, inspect the counters and use text. Do not retry automatically.

## Optional microphone check in the remaining allowance

Only with fresh owner approval and sufficient allowance, use the same process and an additional original message. After `off`, get the current operator code again. Enter `listen <code> verified-5` and verify Live. This grant enables Saaras and stock speech. It has no Translate permission.

1. Speaker chooses **I want to say something**, enters “Please do not come at 5:30.” and presses **Send text**.
2. Family selects **Check my understanding** on that message, then **Ask by voice**. Select English, consent and use **Start recording** and **Stop recording** with only your own voice saying “So no visit at five thirty?” Use **Listen to clip** privately. Cancel if unsure. Only **Transcribe** uploads the recording and language to Sarvam. Press it once if authorised.
3. Correct any error, especially a missing negative. Verify the speaker sees no private transcript. Choose **Review** and **Send my understanding**. Only if it accurately represents the original, the speaker chooses **That’s right**. Confirm the first clarification remains separate.
4. Expect one additional recognition attempt. Enter `off` and `status`, end the room, stop the server and reconcile usage. Record only direction, control path, pass/fail and aggregate attempt counts. Omit audio, personal details, wording, codes, credentials and logs.

For a later language rotation, choose one row at a time within the same allowance. Have a fluent reader check the result. These are authored examples, never expected provider output.

| Listener language | Example to review | Choose either reading language |
| --- | --- | --- |
| ಕನ್ನಡ | ನೀವು ಹೇಳಿದ್ದು ಸೋಮವಾರ ಊಟದ ನಂತರವೇ? | മലയാളം or English |
| മലയാളം | തിങ്കളാഴ്ച ഉച്ചഭക്ഷണത്തിന് ശേഷമാണോ ഉദ്ദേശിച്ചത്? | ಕನ್ನಡ or English |
| English | You mean Monday after lunch? | ಕನ್ನಡ or മലയാളം |

A different outgoing language still requires checking meaning, naturalness and exact wording in the existing translation review. A private reading never approves a reply. No 105B prompt predicts the intended day. Personal voice is outside this run. Any separate owner-authorised evaluation must follow the [private voice procedure](PERSONAL.md) including language checks and revocation.
