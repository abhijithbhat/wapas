# Wapas

*Your voice. Your words. Your turn.*

Wapas is a proposed assistive communication prototype for adults who can read and tap but cannot rely on speech. Two people join a temporary browser link on separate phones. The participant chooses what to say, when to say it and which voice to use. Wapas makes no clinical claims.

**A new question must never silently change what a reply means.** A reply stays attached to the question the participant chose, even when another question arrives while they are typing or waiting for a suggestion.

## Three languages from day one

Kannada (ಕನ್ನಡ, `kn-IN`), Malayalam (മലയാളം, `ml-IN`) and English (`en-IN`) have equal standing. The participant and family member each select their own preferred language. Each phone uses that choice for controls, instructions, errors and voice labels. Neither choice changes the other phone, the original question, a private draft or the language the participant approves for delivery.

| Original language | Required translation targets |
| --- | --- |
| Kannada | Malayalam, English |
| Malayalam | Kannada, English |
| English | Kannada, Malayalam |

All three languages must support speech recognition, mixed-language conversation, question classification, editable contextual suggestions, approved relationship vocabulary, stock speech synthesis and consent-based voice cloning. A phrase approved for one relationship does not authorize a translated term of address. The participant chooses the wording in each language.

Both interfaces must render native scripts legibly at enlarged text sizes. Preserve vowel signs and conjuncts, wrap text without clipping and mark the language of each passage for screen readers.

## The Sunday and Monday test

1. **Ask about Sunday.** A daughter asks “അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ?” The original stays visible with an optional translation, “Dad, shall I come on Sunday?” Dad chooses “വാ, മോളേ.” (“Come, dear.”) as a private draft. He has approved “മോളേ” for this relationship. His daughter sees no draft.
2. **Interrupt before Speak.** She asks “Actually, should I come on Monday instead?” The Sunday draft remains visible under Sunday. Its Speak action pauses immediately, including while an AI request is unfinished. An eventual result cannot undo the pause.
3. **Let Dad choose.** He can finish the Sunday reply, switch to a blank Monday draft or discard the Sunday draft. Switching never copies Sunday’s words to Monday. He can also ask for a repeat, decline or stay silent.
4. **Review and speak.** He chooses Sunday and edits his reply to “ഞായറാഴ്ച വാ, മോളേ.” (“Come on Sunday, dear.”) He reviews the Sunday question, exact outgoing wording, language and labelled synthetic voice. If sending a translation, he approves those exact words too. Only his deliberate tap on Speak can send audio.
5. **Check both phones.** His daughter receives the approved reply paired with the Sunday question. Both people can tell the voice is synthetic. Monday remains pending.

Repeat with a new question of either person's choosing, then with a provider failure and a lost connection. Keep the draft editable and its target clear. Show what is unavailable, never report an unconfirmed delivery and never send automatically on reconnect.

### Kannada and mixed-language demonstration

With the daughter's interface in Kannada and Dad's in Malayalam, she asks “ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?” (“Dad, shall I come on Sunday?”). Dad can read a Malayalam translation alongside the original. He chooses a Kannada draft, “ಬಾ, ಮಗಳೇ.” (“Come, dear.”), having approved “ಮಗಳೇ” for this relationship.

She follows up with “ಭಾನುವಾರದ ಬದಲು Monday ಬರಲಾ?” (“Shall I come on Monday instead?”). Speak pauses. Dad can return to Sunday, edit the reply to “ಭಾನುವಾರ ಬಾ, ಮಗಳೇ.” (“Come on Sunday, dear.”), review the Kannada wording and voice, then deliberately tap Speak. His daughter receives the Sunday reply and Monday stays pending.

Cover all three languages in demonstrations and documentation. Test both roles across all nine language preference pairs and all six translation directions, including a change of language while a reply is pending.

## Conversation controls

- Accept speech and typing in Kannada, Malayalam, English and mixtures of the three, including switches within a question. Family members can hold to talk, tap to start and stop, or type.
- Offer up to three short, editable suggestions, a repeat request, free typing and participant-approved phrases scoped to the chosen relationship. Never infer gender, kinship, consent, beliefs or commitments.
- Keep the original question available alongside any translation. Allow correction at the participant's pace. The family device receives no draft content.
- Clearly distinguish simulated **Practice**, explicitly enabled **Live** and **Unavailable**. A failed live request must be visible.

## Planned Sarvam roles

| Capability | Intended service |
| --- | --- |
| Transcribe the family member's speech | Saaras v4 |
| Classify the question to shape reply controls | Prism |
| Propose editable wording | Sarvam 105B |
| Translate when requested | Mayura |
| Speak approved wording with a labelled stock voice | Bulbul v4 Flash |
| Explore an optional consented personal voice privately | Instant Voice Cloning |

These are integration targets. Verify each service for all three languages, including mixed-language transcription and all six translation directions where applicable. Stock voice must work independently of personal voice. If a service cannot handle a requested language, show **Unavailable** and preserve manual controls and the private draft.

The scope ends at the temporary browser conversation. It excludes telephony, messenger call integration, native apps, feeds, archives, reminders, automatic replies, dashboards and medical features.
