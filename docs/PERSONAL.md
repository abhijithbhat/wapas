# Private personal voice check

**Owner only · optional · off by default.** Every **Play private check** and every **Speak** in personal mode sends the recording again, together with the exact displayed words and language, to Sarvam. Each request can cost credits. The check plays on your participant device. Your family device hears only deliberately spoken replies. Use headphones if both windows share a computer.

Use only your own clean, single-speaker recording. You must have the right to record, process, clone and use it. This demo excludes recordings of family members and other speakers. Never send recordings, keys or room codes in chat. Keep both browser windows under your control. The server checks the file format and your consent. It cannot establish speaker identity or judge intelligibility.

## Prepare privately

1. On your Mac, create an owner-only folder outside the project with `mkdir -m 700 "$HOME/.wapas"`. If it already exists, verify it is a private directory you own. Keep the file out of shared or synced folders.
2. Export a **10–15 second** clip of just your own voice to `~/.wapas/owner.wav`. Listen privately first. Use natural speech without music, other voices, clipping, background noise or sensitive details. Use a regular file and avoid links. Choose mono 16-bit PCM WAV at 22,050 Hz. The validator also accepts 16,000, 24,000, 32,000, 44,100 or 48,000 Hz, up to 1,500,000 bytes. Run `chmod 600 "$HOME/.wapas/owner.wav"`. The server reads this one file after opt-in. No browser can upload or choose a reference.
3. Follow the [key and allowance checks](SMOKE.md#before-enabling-live) in steps 1–2 only. Verify access to Instant Voice Cloning, both real-time rates on [Sarvam pricing](https://www.sarvam.ai/api-pricing) and five spendable credits **above the protected reserve** in [Indus](https://indus.sarvam.ai/). Privately note usage and remaining credit. Proceed only if each service costs at most two credits per 1,000 characters, your conversion is confirmed and the test fits the remaining allowance. Stay in Practice if unsure. Do not top up or restart to extend a test.
4. From the project root, in an interactive terminal using Node 24 LTS, run

   ```sh
   WAPAS_PERSONAL_VOICE=1 npm run dev
   ```

   The flag is a server startup setting. The default host must remain `127.0.0.1`. Never expose or tunnel this server. The flag alone starts **Practice**. Type `status` in the running terminal.
5. Open [Wapas](http://127.0.0.1:3000) in Safari as the participant. Choose **Create room** and **Copy link**. Open the link in Chrome as the family member. Allow synthetic playback and choose **Join as family**. Send a fictional question such as “When should I visit?” The controls below use English. Either person can change the display language independently.
6. On the participant screen expand **Local operator code**. In the running server terminal, type `personal <code> verified-5 own-voice` with your current 12-character code in place of `<code>`. This attests to the owner and budget checks. Only this pair can use the grant. A normal `live <code> verified-5` grant permits stock speech alone.
7. Check the disclosure. Leave the box unchecked to decline. To opt in, tick the owner consent and choose **Allow for this room**. This loads the reference into the server's memory. No provider request happens yet. Both screens still show stock mode. **Revoke personal voice** stops local use at any time.

## Listen before choosing a personal voice

Check each language independently on an open question. Set **Reply language** manually for each row. Verify the displayed line and choose **Play private check** once. This sends the fixed line and your reference, even if your draft contains other words. If autoplay is blocked, use **Play** for the same output. Leave at least two seconds between requests.

| Language | Exact test line | What to listen for |
| --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | ಭಾನುವಾರ ಬನ್ನಿ. | The day and the full ending of “ಬನ್ನಿ” should be distinct. |
| മലയാളം · `ml-IN` | ഞായറാഴ്ച വരൂ. | Listen for the day and the long final vowel in “വരൂ”. |
| English · `en-IN` | Come on Sunday. | Both “Come” and “Sunday” should be clear. |

Only choose **I understood every word** after hearing the complete line in the intended language without missing, added or garbled words. Check that it sounds like your voice. If unclear or uncertain, choose **Unclear · revoke** and stop. Approval applies only to that language in this grant. It leaves stock selected until you explicitly choose **Use my synthetic voice**. A new language still needs its own check. Keep Kannada and Malayalam in their native scripts. For mixed or Romanized text, choose labelled stock or text. Script checks cannot identify every transliteration.

## One-minute comparison

Use **one** row from the table for the comparison. Three private checks above plus the two sends below exhaust the five-attempt allowance. If you only check one language, the comparison takes three requests including that check. Do not repeat a request on uncertainty.

| Time | Action |
| --- | --- |
| 0–20 s | Confirm **Synthetic · Stock voice**, the question, the chosen language and the exact line. Type the line, press **Speak** once and listen in Chrome. |
| 20–45 s | Ask the same fictional question again in Chrome. In Safari select **Reply to this** if needed. Enter the identical line and select the same checked language. Choose **Use my synthetic voice**. Confirm **Synthetic · Personal voice** on both screens before pressing **Speak** once. |
| 45–60 s | Compare the words, intelligibility and comfort at the same volume. Revoke if still active. Type `off`, then `status`. Verify Practice on both screens. End the room and stop the process with Control+C. |

Compare actual usage in Indus with your starting values. Reporting may lag. The local limit covers both adapters together, with one in flight, at most five attempts, five estimated credits per process and at most two clone starts per two seconds. Each request is limited to 80 Unicode code points and 240 UTF-8 bytes of text. The server reserves a whole credit for each permitted attempt, even on cancellation or failure. These counters cannot enforce the account balance. Stop immediately if costs are unclear.

## Failure and revocation

- **Unavailable** after consent can indicate a missing or unsafe file, invalid audio or permissions. No personal request is made from an invalid file. Choose **Change voice** and explicitly select a labelled stock speaker, or **Send text**. A provider error closes Live. Check Indus and access before any fresh stock grant. A new request always requires deliberate approval.
- Revoke, terminal `off`, disconnect, room end or expiry stops local use. Wapas clears the in-memory reference, invalidates pending work and tells the player to stop. A grant lasts up to five minutes. Only one personal activation is allowed per process. Reconnecting cannot restore it. The original file remains under your control. Remove it privately after the demo if you no longer need it.
- A request already transmitted may be billed. Playback already heard cannot be retracted. The app neither saves a voice in a provider library nor promises provider-side deletion. A recipient with control of their device can capture audio. Use only a trusted local pair.

## Reference contract

Sarvam’s [overview](https://docs.sarvam.ai/api/api-guides-tutorials/voice-cloning/overview) and [consent guidance](https://docs.sarvam.ai/api/getting-started/commercial-licensing) describe the beta and required rights. The [generation reference](https://docs.sarvam.ai/api-reference/voice-cloning/clone) documents the inline alternative. Wapas uses only `POST /voices/clone` with multipart `ref_audio`, `text` and explicit `language_code`. It reads `audio_b64` and rejects a conflicting deprecated `audio` value. The decoder expects the documented default 22,050 Hz WAV and requires mono PCM16. Unsupported output fails closed. No saved voice ID, clone creation, list operation or public upload is available.
