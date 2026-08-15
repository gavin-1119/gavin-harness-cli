# Gavin Code UI Design Guide

Gavin Code uses a dark terminal interface with an original pixel robot, a two-column welcome panel, and a direct task flow.
The default palette assumes a black terminal background and reserves fluorescent green for identity, focus, progress, and
successful actions.

The terminal UI remains a replaceable presentation layer. Harness behavior should stay usable while product identity,
layout, copy, and colors evolve.

## Design surface

Start with `src/brand.ts`. It owns the product name, mark, Chinese tagline, and dark-terminal theme tokens.

The visual component map is:

| Component | Responsibility |
| --- | --- |
| `Header.tsx` | Pixel-IP welcome panel, version/model context, release notes, and quick start |
| `PixelMascot.tsx` | Original Unicode pixel character and portable ASCII fallback |
| `WelcomeBox.tsx` | Responsive welcome-panel frame |
| `Composer.tsx` | Prompt input and command-menu entry |
| `CommandMenu.tsx` | Slash-command search results |
| `Transcript.tsx` | User/assistant text, Todos, tools, errors, deliverables |
| `DecisionPanel.tsx` | Approvals and structured questions |
| `StatusLine.tsx` | Running state, permission, model, session |

`App.tsx` composes these pieces. Avoid putting Harness service calls inside a visual component.

## Responsive contract

- Under 72 columns, render a compact single-line header.
- Hide session and then model metadata before removing the primary state.
- Keep command and approval controls usable without mouse input.
- Do not rely on green for meaning alone; every state also has a text or symbol label.
- Keep fluorescent green sparse so long transcripts remain readable.
- Do not render real credentials, private paths, or session identifiers in public screenshots.

## Safe redesign workflow

1. Change tokens and product copy in `src/brand.ts`.
2. Replace components one at a time while keeping their props stable.
3. Update renderer tests for intentional visual changes.
4. Run `pnpm test`, `pnpm typecheck`, and `pnpm build`.
5. Run `gavin-harness doctor` before an interactive smoke test.
