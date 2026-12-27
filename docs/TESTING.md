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
