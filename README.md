<p align="center">
  <img src="assets/orbit.gif" width="100%" alt="Orbit — Watch your agents work. A mascot hops from reading code to editing files to running tests in an illustrated TODO lane.">
</p>

<p align="center">
  <strong><a href="#the-two-views">Take a tour</a></strong> &nbsp; · &nbsp;
  <strong><a href="#quick-start">Quick start</a></strong> &nbsp; · &nbsp;
  <strong><a href="#reading-the-signals">Reading the signals</a></strong> &nbsp; · &nbsp;
  <strong><a href="#development">Development</a></strong>
</p>

**Orbit** gives each online coding session a little animated companion. Keep it open beside your editor to see which TODO just finished, who picked up a message, and where work is blocked. Click a card to see the record behind it.

Orbit runs locally and reads the events your tools already produce. It makes no model calls, assigns no work, and leaves your agents running when you close the tab.

## The two views

| | What to look for |
| --- | --- |
| **TODO lanes** · TODO 泳道 | Each row follows one online session. When a card finishes and a single next item is in progress, the mascot hops over. If work stops there, it celebrates in place. Use the arrows to scroll back through earlier cards. |
| **Workshop** · 精灵工坊 | Pick a mascot to filter its TODOs, activity, and Intercom tasks. Open a tool event for timing or a model response for token counts when available. |

**Try a replay.** The replay button on a lane follows up to four recent completions in timestamp order. **动作回放** plays a short selection of distinct event types for each visible session. Both compress time and leave the original records untouched.

## Quick start

You’ll need [Bun](https://bun.sh/) and a browser with WebGL. Orbit is a companion to a local agent setup. The app can start on its own, but an empty installation has no sessions to show. The interface is currently in Simplified Chinese.

| Local integration | What it supplies | Where Orbit looks |
| --- | --- | --- |
| [Agent Intercom](https://github.com/982945902/agent-intercom) | Online session identities and delegated tasks | The v2 control SDK at `~/.local/lib/agent-intercom-v2/dist/packages/sdk/node.js` and its running daemon |
| [Agent Telemetry](https://github.com/982945902/agent-telemetry) | Tool calls, model responses, run boundaries, and other activity | `http://127.0.0.1:17321` with the relevant event sources enabled |
| [Kata](https://github.com/982945902/kata-plugin) | TODO titles, phases, and completion times | `kata` on your `PATH` and a local server discoverable with `kata daemon locate --json` |

```sh
git clone https://github.com/982945902/orbit.git
cd orbit
bun install --frozen-lockfile
bun start
```

Open **[127.0.0.1:48731](http://127.0.0.1:48731/)**. Bun bundles the frontend at startup. Restart `bun start` after changing TypeScript files.

<details>
<summary><strong>Connected, but the lanes are empty?</strong></summary>

Check the three source indicators at the top of the page. Start with the **Workshop** to confirm that your session is online. A lane also needs a Kata TODO whose `todo.session` matches an unambiguous native OMP session ID. Orbit checks the latest 100 open and 100 closed issues. Older records can fall outside this window.

These commands inspect the sources without creating work.

```sh
intercom sessions list --online --json
kata daemon locate --json
curl -fsS http://127.0.0.1:17321/health
```

Give Intercom up to ten seconds to refresh. If the local SDK lives elsewhere, check `intercomModule` in [observer.ts](observer.ts).

</details>

## Reading the signals

- **Events drive the action.** A book means a read finished. A terminal marks a completed command. A flying envelope requires a matching send and an accepted delivery. Tool and model events can arrive after the work ends.
- **The feed carries the details.** Several events can arrive in one poll. Orbit prioritizes a single gesture per session while the activity feed keeps the individual records.
- **Quiet moments are playful.** A mascot might chase a butterfly or nibble a cookie after a minute without observed activity. These animations are decorative. They never change task status or create telemetry.

The browser requests a snapshot every two seconds while visible. The Bun server caches source reads and keeps a rolling window of recent events in memory. Orbit binds to `127.0.0.1` and serves a read-only snapshot. Session names, task titles, and selected event metadata are visible locally, so check the screen before sharing it.

## Development

```sh
bun run check
bun test
```

Start in [observer.ts](observer.ts) for session matching and [kata.ts](kata.ts) for TODO projection. [lanes.ts](lanes.ts) moves the cards, [mascot.ts](mascot.ts) draws the characters in PixiJS, and [gestures.ts](gestures.ts) chooses how each event appears.
