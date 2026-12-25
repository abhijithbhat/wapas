# Working on Wapas

## Stage discipline

- Run only the stage named in the current prompt. Read [the brief](docs/BRIEF.md) and [the status](docs/STATUS.md) first. Preserve unrelated work.
- Verify the stage against its acceptance criteria. Record the checks, observed results, open risks and anything untested in `docs/STATUS.md`. Use synthetic examples and remove identifying details. Stop after that stage.
- Do not stage, commit, push, publish or deploy unless explicitly requested. Keep the project in this directory. Use `wapas` for the package and repository name.
- Report only observed results. Never invent user feedback, working integrations or outcomes.

## Permanent language requirements

- From day one, give Kannada (ಕನ್ನಡ, `kn-IN`), Malayalam (മലയാളം, `ml-IN`) and English (`en-IN`) equal support in every stage. Apply this to both interfaces, documentation, tests and demonstrations.
- Each person selects their preferred language independently. Localize controls, errors, review prompts and synthetic voice labels on each device. Changing a preference must never change the other person's settings, rewrite a draft or silently select a different outgoing language.
- Cover all three languages in speech recognition, mixed-language speech and typing, question classification, contextual suggestions, relationship-specific vocabulary, stock text-to-speech and consent-based voice cloning. Use terms of address only when approved for the chosen relationship. Never infer a relationship from language.
- Support translation in both directions for Kannada ↔ Malayalam, Kannada ↔ English and Malayalam ↔ English. Preserve the original question and require participant approval of the exact outgoing translation.
- Use native scripts, language tags and fonts with proper script shaping. Check conjuncts, vowel signs, line wrapping, text enlargement and screen-reader language on both interfaces.
- In relevant stages, test all nine pairs of interface preferences, all six translation directions and mixed-language interruptions. Record coverage and gaps by language and capability. Verify each provider's actual support before claiming it works. Show **Unavailable** for unsupported operations and keep manual controls usable.

## Protect the participant's turn

- Bind each draft, suggestion, translation, voice preview and outgoing reply to a stable question ID. Keep draft content off the family device, including socket events and reconnect payloads.
- A newer question immediately pauses Speak on the earlier draft. Preserve its text and question. Late responses must never overwrite edits, switch targets, restore approval or trigger delivery. Enforce the pause at the server as well as in the interface.
- Show the question, exact outgoing words, language and labelled voice before Speak. A change to any of them requires a fresh review. Only the participant can deliberately send. Keep typing, correction, declining and silence available without AI.
- Design for adults who read and tap. Support keyboard and touch input, visible focus, readable text, large controls and status cues that work without colour or sound. Offer tap and typing alternatives to holding a button.

## Engineering and verification

- Prefer one npm project with React, Vite, TypeScript, Node, Express and Socket.IO. Serve the built client and API in one process. Bound in-memory room size and lifetime. Avoid archives.
- Use Vitest for state transitions and two independent browser sessions for the family exchange. Check privacy, a second question during an in-flight request, delayed results, disconnection and provider failure. Include a question outside the example.
- Default to **Practice** with zero-charge mocks. **Live** requires explicit owner enablement and owner-initiated real requests. Keep provider access server-side and restricted. Never spend money, enable top-ups or consume the reserved credits. Show **Unavailable** on failure. Never substitute mock output for a failed live request.
- Verify contracts in the [official Sarvam documentation](https://docs.sarvam.ai/) before writing adapters. Keep stock voice usable independently. Test personal voice only with the owner's approved, private recording. No public cloning. Label synthetic audio for both people. Make no unsupported retention or deletion claims.
- Never ask for secrets in chat, display them or commit them. Keep keys on the server. Keep private clips, personal identifiers, transcripts, raw logs, traces and consent records out of Git and public evidence.
