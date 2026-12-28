# A three-reply Bulbul check on one computer

**Owner only. This optional check sends text to Sarvam and can use credits.** Room replies in Practice are text only. The separate [one-device walkthrough](PRACTICE-AUDIO.md) has a fixed Kannada recording. Use two browser contexts on the same computer and the synthetic examples below. Keep this session separate from other account activity. Use no personal information, voice samples or recordings. For family speech input, see the [separate microphone check](QUESTIONS.md).

## Check Auto for free in Practice

1. Run `npm run dev` and open [Wapas](http://127.0.0.1:3000). Select **Create room** and **Copy link**. Paste the link in a private window, select **Join as family** and send any test question. Keep both screens in Practice.
2. On the participant screen, leave the header in English and **Reply language** on **Auto**. Replace the draft with each [example reply below](#run-once-per-language). Check the language and voice below the editor each time. The family should see no draft.
3. With “ചായ മതി.” in the editor, select **Change voice** and choose **Midhun**. Replace the text with “The morning train.” and then “ചായ മതി.” again. Midhun should return for Malayalam. Choose Anagha again to restore the default.
4. Try “OK” for the preferred-language fallback. Select Kannada manually and type “The morning train.” The preview should stay Kannada until you choose **Auto** again. Check that the words stay intact and nothing plays. You can end the room here.

## Before enabling Live

1. Check the [Indus dashboard](https://indus.sarvam.ai/) for the key's account. Privately note credits used and remaining. Confirm at least five spendable credits **above the protected reserve** and no competing usage. Check [Sarvam pricing](https://www.sarvam.ai/api-pricing) for Bulbul v4 Flash real-time conversion. The guide assumes at most two credits per 1,000 characters, with one credit per rupee. If the balance, rate or reserve is uncertain, stay in Practice. Do not top up.
2. Use Node 24 LTS and run `npm ci` if needed. For development, create a private `.env.local` in the repository root using the blank [template](../.env.example). If that file already exists, preserve it. Set only `SARVAM_API_KEY` using a private editor. Never put its value in chat, terminal commands, the browser or a client-prefixed variable. A server environment variable takes precedence. Only a development server reads this file, on local activation. A compiled server uses only its environment.
3. Run `npm run dev` in an interactive terminal with the default loopback host. Leave the terminal running. Type `status` there and press Enter. Check for Practice and zero attempts on a fresh process. There is no browser or HTTP switch. Live stays disabled on a LAN bind, without a terminal or after a restart.
4. Open [Wapas](http://127.0.0.1:3000) and **Create room**. Keep the participant tab under your control. Open the one-use family link in a private window. On the family screen, check **Allow synthetic voice replies** and click **Join as family**. Without that gesture the pair stays text only. Both people can independently choose a display language. The button names below use English.
5. In the participant tab, expand **Local operator code**. Use only the code from your own paired room. In the running server terminal type `live <code> verified-5`, replacing `<code>` with the displayed 12 characters and omitting the brackets. The final word confirms you just checked the price and the available five-credit allowance in Indus. The room code is temporary. Never type the API key here.
6. Confirm both screens say **Live · Sarvam voice**. Type `off` and press Enter at any time to stop.

### If activation says Unavailable

Activation checks local settings before any Sarvam request. It cannot validate a key with the provider. The local terminal explains which check failed. Empty lines are ignored.

- **Cannot load SARVAM_API_KEY** means the server could not find or read a usable value. On macOS, open a separate Terminal in the folder containing `package.json` and run `nano .env.local`. Enter `SARVAM_API_KEY=` with your key immediately after the equals sign. Preserve any other entries. Save with Control+O, Return, then Control+X. Check that the filename has no extra extension. The development server reads the file on the next activation unless a server environment variable already overrides it.
- **Use the current code** means both people must be connected and the family must have allowed playback when joining. Check the participant's **Local operator code** again after a reconnect. A server restart requires a new room, invitation and code.
- **Local test limit reached** means stop the test and check Indus. Do not restart to bypass the limit. Share only the error description when asking for help. Omit keys, room codes, invitation links and terminal history.

## Run once per language

For each row, the family selects **New question**, chooses the question language, types the question and selects **Send question**. The first question opens automatically. For subsequent questions, the participant selects **Reply to this** beside the new question.

| Language | Family question | Exact participant reply | Default stock speaker | Alternative |
| --- | --- | --- | --- | --- |
| ಕನ್ನಡ · `kn-IN` | ಭಾನುವಾರ ಬರಲಾ? | ಭಾನುವಾರ ಬನ್ನಿ. | Chaitra · `chaitra_kn_conversation` | Chetan · `chetan_kn_conversation` |
| മലയാളം · `ml-IN` | ചായ വേണോ? | ചായ മതി. | Anagha · `anagha_ml_companion` | Midhun · `midhun_ml_companion` |
| English · `en-IN` | Which train? | The morning train. | Sanchita · `sanchita_en_companion` | Dev · `dev_en_conversational` |

1. Keep **Reply language** on **Auto**. Type the reply. Check **Replying to**, the exact words, detected language, preferred speaker for that language and **Synthetic · Sarvam stock voice**. Stop before speaking if any choice is unexpected. Suggestions remain fixed Practice examples. Only the owner should press **Speak**, once per row.
2. In the family window, check the labelled words and activate **Play** by click, tap or keyboard for each new reply. Do not press Speak again. Verify the language and pronunciation and check that both screens show the same original question, exact reply and synthetic label. Wait for playback to finish before the next question.
3. Type `status` in the server terminal after each reply. Expect one additional attempt and one additional reserved credit per row. Compare against Indus. If usage is uncertain, unexpectedly high, or speech fails, type `off` immediately and stop the test. The participant can still edit and deliberately **Send text** after checking what the other person received. Never retry automatically.

## Disable and reconcile

Type `off`, then `status`. Check for **Practice** in the terminal and on both screens. Three attempts should show **3/5 credits reserved (estimate)**. End the room and stop the server with Ctrl+C. Refresh Indus and privately compare the starting remaining credits minus the ending remaining credits with the change in credits used. Allow for reporting lag and rounding. Keep Live off if the numbers cannot be reconciled. Keep balances, codes, credentials, clips and transcripts out of evidence.

## What the limits mean

| Scope | Local control |
| --- | --- |
| Access | One operator-selected pair, two authenticated roles, up to five minutes within a 20-minute room. Disconnect, room end, expiry or `off` revokes access. An API error, timeout or malformed response disables Live. |
| Each request | One in flight for the process. At most 80 Unicode code points and 240 UTF-8 bytes of text, a 1,024-byte JSON request, a 10-second provider timeout and a 1,500,000-byte response limit. Approval expires after 45 seconds including time waiting for Play. |
| First session | At most five provider attempts and five **estimated** credits across the process. Before each attempt the server counts UTF-8 bytes as characters at two credits per thousand and rounds up to a whole credit. It retains reservations on cancellation, timeout and failure. No retries, refunds or new allowance from toggling Live or changing rooms. |
| Accounting | The terminal shows local counters. Only Indus can confirm actual charges. Wapas cannot read the balance or set an account-wide billing cap. Restart clears the counters and disables Live. Do not restart to extend a test. Recheck Indus before any new activation. |

**Speak** sends only the approved reply, language, matching speaker and synthesis settings to Sarvam. No question, history or draft is included. The app decodes the returned WAV audio in memory and delivers samples only to the joined family socket. A new question, cancellation or shutdown can stop pending playback. Words already heard cannot be retracted and a request already sent could still be billed. No claim is made about provider retention.

The adapter follows Sarvam's [conversion reference](https://docs.sarvam.ai/api-reference/text-to-speech/convert), [speaker values](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md), [voices guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) and [authentication guide](https://docs.sarvam.ai/api-reference/authentication).
