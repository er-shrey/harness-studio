# Harness Studio

A visual designer for Claude Code workflow skills. Drop skills on a canvas, link them with
labelled one-way or two-way arrows and plain-language conditions, pick the Claude model each
step runs on, attach the reference files and MCP connectors it needs, dry-run the flow, then
export a ready-to-install skill bundle. Runs in the browser or as a desktop app.

![The editor: saved workflows on the left, the flow on the canvas, the selected skill's model, standalone toggle, instructions, files and connectors on the right](docs/screenshots/editor.png)

## Run

In the browser:

```bash
npm install
npm run dev
```

As a desktop app (Electron):

```bash
npm run desktop:dev    # live-reloading desktop window
npm run desktop        # build, then open the desktop app
npm run desktop:dist   # build an installer into release/ (.dmg and .zip on macOS)
```

The macOS build is unsigned, so the first time you open it, right-click the app and choose
**Open**. There is no backend and nothing is sent anywhere.

## Tour

### Build a flow

- Add skills from the toolbar, or double-click the canvas.
- Drag from a skill's right dot to another skill to link them.
- Select a skill to write its instructions, attach `.md` / `.yaml` / `.txt` / `.json` files, and
  attach MCP connectors.
- Each skill has a **Model** (Opus 5.5 by default, or Fable 5.2, Sonnet 5.5, Haiku 5.5), shown
  on its card. Put low-thinking steps on a smaller model; the generated skill runs those steps
  in a subagent on that model.
- Tick **Also export as its own skill** to get a separate `SKILL.md` for that step, so it can
  also be run on its own (`/its-name`).
- Remove the selected skill or link with its Delete button, the ✕ on the canvas, or the
  Delete / Backspace key. Deleting a skill that has content asks first.
- **Tidy layout** (under the zoom controls, or in the File menu) lays the graph out left to right
  and wraps long flows into rows of five.

### Label and route links

Click a link's label to edit it:

- **What it does**, shown on the arrow (for example "passes the PR link").
- **One-way or two-way.** A two-way link has arrowheads at both ends and either skill can hand
  off to the other, such as a review that goes back for fixes. **Swap** flips a one-way link.
- **Continue only if…**, a plain-language condition Claude checks against what the previous
  step found. A link with no condition always runs.

![Editing a two-way link between PR review and Post summary](docs/screenshots/link.png)

### Dry-run it

**Simulate** walks the flow from its start skills, or from the selected one. The active skill
pulses, a dot travels along each link (backwards over a two-way link), and with "Ask me at each
condition" on it stops at every condition for a Yes or No. Skipped links turn dashed and the log
records the path taken, with each step's model.

![A simulation in dark mode: one branch taken, the other skipped, with the run log](docs/screenshots/simulate-dark.png)

### Connectors

A skill gets a "⚠ needs …" warning when it names a service (Slack, GitHub, Jira, Bitbucket and so
on) or references a tool like `mcp__slack__search` without that connector attached. Each connector
is edited as YAML, and `.mcp.json` or `connectors.yaml` can be downloaded on their own. Use
`${VAR}` placeholders for secrets; Claude Code fills them in from your environment.

![The connectors dialog with the Slack server's YAML config](docs/screenshots/connectors.png)

### Generate the skill

**Generate skill** previews the `SKILL.md` and downloads a zip:

```
<workflow-name>/
  SKILL.md                 orchestrator: connectors, mermaid flow, steps with routing
  references/<skill>/…     files attached to each step
  .mcp.json                connectors in Claude Code's format
  connectors.yaml          the same, as YAML
  harness.json             reopen this graph in Harness Studio
<standalone-skill>/        one folder per skill marked "export as its own skill"
  SKILL.md                 that step alone, with model: in its frontmatter
  references/…
```

Unzip it into `~/.claude/skills/` (personal) or `.claude/skills/` in a repo. Each step in the
workflow's `SKILL.md` names its model, two-way links are marked ⇄, and link labels say what
each hand-off carries.

![The Generate skill dialog: bundle contents and the SKILL.md preview](docs/screenshots/export.png)

![Previewing the standalone PR review skill's own SKILL.md](docs/screenshots/export-standalone.png)

### Import existing skills

**File → Import skill folder…** or **Import skill .zip…** turns existing skills back into a graph,
always as a new workflow.

- A Harness Studio bundle reloads exactly from `harness.json`, or is rebuilt from its `SKILL.md`.
- A plugin (`.claude-plugin/plugin.json` with `skills/`, `agents/`, `commands/`), or a skill with
  its own `agents/`, becomes one node per skill, agent and command. Mentions such as
  `/plugin:name`, `skills/name/` or `` `agent-name` `` become dotted "uses" links; a mention on an
  "If …" / "When …" line becomes a condition.
- A single skill or command with numbered `## 1 · …` sections is split into a chain of steps.
- Files a skill links to (`$CLAUDE_PLUGIN_ROOT/…`, relative links) and the rest of its folder are
  attached. `.mcp.json`, `connectors.yaml` and `mcp__server__tool` references become connectors.
- Build output, binaries, files over 512 KB and secret-looking files (`.env`, keys, `*token*`) are
  never read.

![skill-creator imported from its folder: one skill using three agents](docs/screenshots/import.png)

### Many workflows

The left sidebar lists every saved workflow. Click to switch, double-click or ✎ to rename, ⧉ to
duplicate, ✕ to delete, **+ New** to start one. Names are kept unique.

## Where your work is saved

Workflows autosave to IndexedDB, and the last one you had open reopens next time. The browser
and the desktop app keep separate stores, so use **File → Save harness.json** and **Open
harness.json…** to move a workflow between them or keep a copy elsewhere.

All persistence goes through the `WorkflowStorage` interface in `src/storage.ts`, so a local or
hosted backend can replace IndexedDB later without UI changes.

## Stack

Vite, React, TypeScript, [React Flow](https://reactflow.dev), Zustand, JSZip, js-yaml, and
Electron for the desktop app (`electron/main.cjs` serves the built `dist/` over a private
`app://` scheme).
