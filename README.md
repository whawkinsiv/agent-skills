# agent-skills

Agent skills for Claude Code and for tools that read `AGENTS.md`, such as Codex and Cursor.

## Skills

| Skill | What it does |
|---|---|
| [clone-ui](clone-ui/) | Turns a web page into a design system that an AI agent can build from: `DESIGN.md`, `tokens.css`, and a 1:1 copy of the page |

## Install

Install one skill with the skills command:

```bash
npx skills add whawkinsiv/agent-skills --skill clone-ui
```

To install by hand, or to use a skill with `AGENTS.md`, see the README of the skill.

## License

MIT. See [LICENSE](LICENSE).
