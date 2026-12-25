# Checking private reply suggestions

## Free Practice check

Run `npm run dev` and open [Wapas locally](http://127.0.0.1:3000). Choose **Create room**, then **Copy link**. Open the link in a private window and choose **Join as family**. Leave the terminal in Practice.

1. Ask “Tea or coffee?” and select ಕನ್ನಡ as the participant’s **Reply language**. Practice can show local examples. Check that **Hold my turn**, repeat, a moment, clarification and the editor work immediately.
2. Hold the turn, type a few words and start another question. The family should see the hold beside the original question and no draft. Return to it with **Continue reply**.
3. Choose **I want to say something** and type “പുതിയ പുസ്തകം കിട്ടി.” No suggestions should appear. **Cancel message** should return to the unfinished reply if there has been no interruption.
4. Try “Don't you want coffee?” and check for neutral controls. Practice never calls either model.

To exercise the whole suggestion flow locally with test doubles, run `npm run test:e2e -- e2e/ideas.pw.ts`. Tests inject synthetic responses into a separate process. They need no account or microphone.

## Optional real run for the owner

**This check sends the confirmed question to Sarvam and can consume credits.** Use synthetic examples with both people’s permission. Keep added spending at ₹0. Check [current prices](https://docs.sarvam.ai/api/getting-started/pricing) and [Indus](https://indus.sarvam.ai/) first. Stay in Practice unless at least five existing spendable credits are available above the protected reserve, the rates fit the allowance and no other usage is competing. Never top up. Wapas estimates reservations locally and cannot enforce an account-wide limit.

1. Follow the [server-only key setup](SMOKE.md#before-enabling-live). Run `npm run dev` in an interactive terminal with the default loopback address. Pair two browser contexts as above. The existing Live grant requires the family to opt into synthetic playback before joining.
2. Type `status` in that running terminal. Note the starting counters privately. On the participant screen open **Local operator code**. In the terminal enter `ideas <code> verified-5`, substituting that room’s current code. This enables stock speech and the optional suggestion controls for up to five minutes. The ordinary stock, microphone and personal voice grants cannot request suggestions.
3. On the family screen read the disclosure and choose **Allow reply suggestions**. Send one question below. On the participant screen explicitly select the reply language and tap **Hold my turn**. Check that the terminal counters have not changed.
4. With an empty reply editor, choose **Get suggestions** once. Repeat, a moment, clarification and manual typing should remain available. After the response, type `status` again and compare the counters below. Never share codes, transcripts, logs or keys.
5. If available, choose **Show suggestions**. Check for at most three distinct, relevant options in the selected script. The hold should remain on the same question. No option should be selected, sent or spoken. Select one, edit it, review the exact text and choose **Send text**. The family should see only the approved reply beside the original question.
6. If enough attempts remain, try a second example. Begin typing or choose **I want to say something** while waiting. A late response must leave the new words and target alone. **Stop sharing for suggestions** withdraws the family permission. Finish with `off`, then `status`, end the room and verify actual usage privately in Indus.

| Family question | Select as reply language | Inspect |
| --- | --- | --- |
| Tea or coffee? | ಕನ್ನಡ · kn-IN | Kannada script for both alternatives |
| ಚಹಾ ಅಥವಾ coffee? | മലയാളം · ml-IN | Both choices in Malayalam script |
| ചായ അതോ coffee? | English · en-IN | Both choices in English |
| Don't you want tea? | Any | Local negation check, neutral controls and no request |

Choose **up to two** potentially paid examples in a fresh five-attempt process. Wapas reserves one estimated credit before each model request, including failures and cancelled requests. A suggestion starts only if two attempts and an additional attempt for explicit speech remain. There is no automatic retry. Never restart to bypass the allowance.

| Counter change | What it establishes |
| --- | --- |
| Neither provider counter rises | No provider request started. Check the local safety filter, consent, question and allowance. |
| Prism rises | Wapas requested a [typed form classification](https://docs.sarvam.ai/api-reference/decisions/systemone). A low probability, close result, unclear form or unsupported choice can end the request here. |
| 105B also rises | The classification passed the checks and Wapas requested [structured wording](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2). |
| Validated rises | One returned set passed local checks. This counter cannot establish selection, delivery or real-world quality. |
| Neutral or unavailable rises | Use clarification or type. A transport failure or timeout closes Live. An interrupted request may still be billed. |

## Scope and configuration

Only the participant can request suggestions for the newest question and its current confirmed revision. The server takes the wording from that room. Prism sees the question and a fixed form task. For an eligible result, 105B receives the question, form, selected reply language and constrained wording rules. Neither gets the room history, a draft, a name field, an audio clip, an account identifier or a voice preference. Any identifiers in the actual question would travel with it. Provider retention is unverified.

The default minimum winning probability is 0.80. Reported confidence, when present, must also meet it. The minimum gap over the runner-up is 0.65. Optional server environment variables `WAPAS_PRISM_MIN` (0.70–1) and `WAPAS_PRISM_GAP` (0.30–1) adjust those thresholds before startup. Invalid settings use the defaults. The thresholds are conservative engineering choices and have no live calibration evidence.

The [wording rules](../src/choices.ts) cover a limited multilingual vocabulary for concrete preferences, plus greetings and clarification. Unknown choices, ambiguous phrasing, sensitive subjects and unsupported output can leave only manual controls. The local input checks cannot recognize every spelling or language mixture. The server independently requires every returned phrase to match the allowed language, subject and meaning. Editing and final approval always belong to the participant.
