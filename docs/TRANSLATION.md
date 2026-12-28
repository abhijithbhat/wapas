# Languages and family phrases

## Try it in Practice

The table below uses the three original languages. The [capability matrix](../README.md#language-capabilities) covers all 11. For another language, choose one of the two editable Practice questions on the family screen or use a matching [fictional line](../src/local-examples.ts).

Use two windows in one room. Keep Practice on for this entire check. The examples run on the participant’s device and delivery is text only.

1. On the family screen, set the question language and send one of the questions below. On the participant screen, choose **Read question in**, pick another language and press **Try a Practice example**. The original stays with the private, editable question translation.
2. Choose an input language in **Reply language**. Type the corresponding line below. **Auto** can identify the input locally. For mixed words or an uncertain match, choose the source yourself. The two display preferences are independent.
3. Choose a different language under **Send in** (**Spoken language** in Live) and try the example. Compare the words and check the voice preference. Change the outgoing language again. The previous preview and checks should disappear. Type your own version or request a fresh example. If unsure, select **Use my original words**.
4. Review names, days, times, intent and tone. Approve the exact text before selecting **Send text**. The family should see only those words and the question being answered. You can also start a **New message** with its own input and spoken language.

| | ಕನ್ನಡ · kn-IN | മലയാളം · ml-IN | English · en-IN |
| --- | --- | --- | --- |
| Question | ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ? | അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ? | Dad, shall I come on Sunday? |
| Reply | ಭಾನುವಾರ ಬಾ. | ഞായറാഴ്ച വാ. | Come on Sunday. |
| Negative | ಸೋಮವಾರ ಬರಬೇಡ. | തിങ്കളാഴ്ച വരരുത്. | Do not come on Monday. |
| Time | ಮಾಯಾ ಭಾನುವಾರ 5:30ಕ್ಕೆ ಬರುತ್ತಾಳೆ. | മായ ഞായറാഴ്ച 5:30ന് വരും. | Maya will come on Sunday at 5:30. |
| Short answer | ಹೌದು | അതെ | Yes |

The [Practice examples](../src/translation.ts) cover a small set of phrases. Try an unfamiliar sentence too. **Translation unavailable** leaves the source and manual editor available. Matching languages use the exact original without a translation request. Changing a language never starts speech.

## Make a phrase yours

Open **My family phrases**. Add a label such as “Daughter”. For each language you use, enter an optional form of address and up to three phrases. You might approve “ಮಗಳೇ”, “മോളേ” or “dear” individually. Save the profile. A shortcut adds its exact words only when tapped in the matching language. You can edit punctuation and wording freely.

Add a second profile and switch between them. Each profile and **No profile** keep separate drafts in memory. Switching clears the preview and checks. It changes the vocabulary available on this tab. The connected device and messages already delivered in this room stay the same. Use a new room for a different person. Reloading or ending the room clears the profiles.

For the interruption test, approve “Come on Sunday, dear.” as an English shortcut. Draft “അതെ” for Sunday and preview it in English. Ask “ಭಾನುವಾರದ ಬದಲು Monday വരട്ടേ?” from the family window. Continue the Sunday reply and request the example again. It should still read “Yes”. To say more, clear the preview, deliberately choose the longer shortcut, check the original Sunday question and approve the new wording.

### Participant checklist

| Language | Check before sending |
| --- | --- |
| ಕನ್ನಡ | ಹೆಸರು, ದಿನ, ಸಮಯ ಮತ್ತು ಅರ್ಥ ಸರಿಯಾಗಿವೆಯೇ? ನಿರಾಕರಣೆಯ ಅರ್ಥ ಉಳಿದಿದೆಯೇ? ಈ ಸಂಬೋಧನೆ ಮತ್ತು ಮಾತು ನನಗೆ ಸಹಜವಾಗಿದೆಯೇ? ಈ ಪದಗಳನ್ನೇ ಕಳುಹಿಸಬೇಕೇ? |
| മലയാളം | പേരും ദിവസവും സമയവും അർഥവും ശരിയാണോ? നിഷേധം നിലനിൽക്കുന്നുണ്ടോ? ഈ വിളിയും വാക്കുകളും എനിക്ക് സ്വാഭാവികമായി തോന്നുന്നുണ്ടോ? ഈ വാക്കുകൾ തന്നെ അയയ്ക്കണോ? |
| English | Are the name, day, time and intent right, including any “no”? Would I naturally address this person this way? Do I want to send these exact words? |

These questions are for the participant. No human review or translation quality is implied.

## Direct requests and privacy

The [Sarvam reference](https://docs.sarvam.ai/api-reference/text/translate-text) lists all 11 configured codes as source and target options. The [translation guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation) describes English to Indic, Indic to English and Indic to Indic translation. The [adapter](../src/server/translate.ts) sends one `POST /translate` using `sarvam-translate:v1`, formal mode, international numerals and explicit `source_language_code` and `target_language_code`. There is no third-language request, automatic retry or live-to-example substitution. All 110 directed routes have local fixture coverage. The [earlier checkpoint](STATUS.md#hackathon-checkpoint-2--live-translation-recording) observed Kannada → English and [Stage 10B](TESTING.md#stage-10b--live-recording) observed Kannada → Malayalam. These individual questions do not establish general quality. The 108 remaining directions lack Live evidence. The original brief lists Mayura as a target. The implemented model is Sarvam Translate, with no Mayura fallback.

The owner-only loopback grant is `translate <code> verified-5`. It shares the existing five-minute, five-attempt and five-estimated-credit limits with stock speech. A key or a normal voice grant alone cannot enable translation. The server conservatively counts input bytes at the [published translation rate](https://docs.sarvam.ai/api/getting-started/pricing), rounds up per attempt and leaves room for one stock Speak. A long input can exceed the remaining allowance. Failed and cancelled calls keep their reservation. These limits cannot verify billing. Keep the grant off for the ₹0 check.

- Family playback opt-in is required for Live. **Allow translation of questions and checks** separately permits the participant to request a translation of a confirmed question or a pending understanding check. The server reads the exact question revision or the submitted interpretation tied to its original delivery. Withdrawal cancels the pending request.
- **Translate** explicitly shares the displayed source words and language codes with Sarvam. An inserted phrase becomes part of those words. The provider receives no profile, room history, speaker choice or question ID. The response goes to the requesting participant only. **Speak** is a separate action using the approved outgoing words.
- A timeout, unavailable direction or rejected result keeps the original. Basic checks catch some script, time, weekday, negation and address errors. They can reject good wording or miss a wrong name or meaning. Manual edits also require review. Interruptions keep the source draft with its question and discard translation previews. An edit, target or voice change invalidates prior approval.
