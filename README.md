# Brinebolt

An improvised escape game where a player spends one of five tools on a written physical action to survive three maritime obstacles.

Projects / Gaming · [Contract](contracts/main.py) · [Receipts and sample state](evidence.json)

A player could always claim that an action worked. A fixed answer table would exclude novel uses of the tools. Validators decide whether the described steps achieve the current physical goal using only the available tool. The contract burns the tool even for a miss. Removing consensus would give the game operator control of every disputed move.

## Play

Select a tool and explain the motion. For example, try threading a hook through the grate and lifting the key edgewise. The leak needs a ten-minute seal. The final signal must be visible at 500 metres. This is fiction and offers no maritime safety advice.

* `attempt(turn, item, action)` takes the current log length and a zero-based index into KIT. PASS advances the room. EXTRA and MISS spend a turn without progress. Reusing a tool or sending an old turn fails.
* Rescue requires three passes. A run ends adrift when remaining tools cannot cover remaining rooms. `restart(turn)` clears only the caller’s finished run. Turn counters restart at zero, so reload before playing in another tab.
* Query by lowercase player address. The record holds stage, used indices, outcomes and the original moves.

![Desktop preview](preview.png)

## Launch

Use Node 24, npm and Python 3. Run `npm ci` then `npm start` and open http://127.0.0.1:4173. The app connects directly to Studionet. Run one app per port. For a second port run `npm run build` then `python -m http.server 4174 --bind 127.0.0.1`.

Start with a disposable session key or select **Connect Wallet** to connect MetaMask. Approve GenLayer Studionet (61999) and confirm each write in MetaMask. Use a test-only account. Switching back reloads the tab and restores the temporary key. Reconnect the same address to resume its pending transaction. Reset after changing accounts or networks. Never fund it. Closing the tab can lose access. Confirm a public write, wait for a decision and check the refreshed record. Resume uses the saved hash if polling is interrupted. If broadcasting fails before a hash is returned, reload the record before retrying.

## Verify on Studionet

Contract `0xCFefb261782b85C702cF3aC7B304363d1e5Cc856` on chain 61999. Call `inspect_record("0x889867a9889c5574af2c769a1fa089af5b4fa816")` and JSON-decode the returned string. Missing records return an empty object. The evidence file captures synthetic examples at decision time. Accepted transactions can still be appealed. Later writes may change live state.

Deploy the unchanged Python file in GenLayer Studio with no constructor arguments to get an isolated instance. Use 6–480 characters per free-text field. Each validator independently runs the same constrained prompt inside [strict equivalence](https://docs.genlayer.com/developers/intelligent-contracts/equivalence-principle). Only the business label enters comparison. Invalid labels raise an error. Model disagreement can delay or prevent settlement. Prompt injection and correlated model mistakes remain possible.

Run `python -B -m unittest -v` with Python 3.10+ for deterministic transition and rejection tests. These script the oracle and do not simulate network consensus. Compare the sample state with the public receipts for the live path.
