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
