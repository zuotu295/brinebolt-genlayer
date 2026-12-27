# Brinebolt · v2

A two-player maritime challenge with a separate host, semantic scoring, an objection round and a solo escape campaign.

Studionet 61999 · `0xACa2E1114467e7cCe20d9826E855aB97c9A1876e`

[Contract](contracts/main.py) · [Transaction hashes, arguments and state snapshots](evidence.json)

[Open Brinebolt](https://zuotu295.github.io/brinebolt-genlayer/)

![Interface](preview.png)

### Local launch

With Node 24, npm and Python 3, run `npm ci` and `npm start`. Open http://127.0.0.1:4173. Use a separate browser profile for each participant. Default keys live in session storage. Closing the tab can lose access. Connect Wallet uses MetaMask on Studionet. Use test-only accounts. Stop if the wallet displays any security warning. A public Pages origin previously triggered a MetaMask warning during testing. Never override it or send real funds.

Use Resume to recover an interrupted confirmation in the same tab. An accepted decision can still be appealed. Reload before retrying a failed broadcast.


## Play

The upper deck is solo. Call `attempt(turn, item, action)` with the current log length and zero-based tool index. Each accepted attempt consumes one tool. Three passes rescue the sailor. An impossible remaining run ends adrift. `restart(turn)` clears only a finished solo run.

Below deck, the host publishes one puzzle with `host(goal, tool)`. Share the host address. Two other wallets open it and each call `compete(owner, action)` once. The host cannot compete or assign points. Entries are public, so the second player can see the first. Exact repeats are rejected, paraphrases may still be possible.

Validators evaluate physical feasibility, full goal coverage, extra equipment and concrete safeguards. A legal solution scores one, a robust one scores two, all other moves score zero. A tie is a draw. A non-winning participant can call `challenge(owner, objection)` once per duel. Validators compare the rival action against the actual puzzle and objection. A sustained fatal flaw zeroes the score, a minor one removes the bonus. The contract reranks and preserves the original outcome. Without independent adjudication a game operator would decide novel tactics and disputed results.

Use the lowercase address for solo reads and `duel/<host address>` for duels. This is fiction, not safety guidance.

## Replay and trust assumptions

Read `inspect_record(key)` and JSON-decode the returned string. Missing keys yield an empty object. See each step's readKey in the evidence file. To replay on a fresh instance deploy the Python source unchanged with no constructor arguments and substitute your own test wallets throughout. The previous deployment remains separate. V1 records were not migrated.

Free text is limited to 6–480 characters. Each validator reads the evidence independently. A local check demands a verbatim quote and permitted field values. Different quotes and JSON key orders are allowed. Only the ordered tuple of findings enters strict equivalence. Settlement runs deterministically after consensus. Quotes check grounding, not truth. Model errors, injection, explicit disagreement and unavailable validators can prevent a decision. Check the current state before trying again. Distinct addresses do not establish separate people or institutions.

Run `python -B -m unittest -v` for offline tests with scripted assessments. The tests isolate state transitions from the live network. The evidence file records actual Studionet calls separately.
