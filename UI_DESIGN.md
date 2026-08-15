# UI Design Guide

The terminal UI is a replaceable presentation layer. Harness behavior should remain usable while the product identity,
layout, copy, and colors evolve.

## Design surface

Start with `src/brand.ts`. It owns the provisional product name, mark, tagline, and theme tokens.

The visual component map is:

| Component | Responsibility |
| --- | --- |
| `Header.tsx` | Product identity, model/workspace context, quick start, release notes |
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
- Do not render real credentials, private paths, or session identifiers in public screenshots.

## Safe redesign workflow

1. Change tokens and product copy in `src/brand.ts`.
2. Replace components one at a time while keeping their props stable.
3. Update renderer tests for intentional visual changes.
4. Run `pnpm test`, `pnpm typecheck`, and `pnpm build`.
5. Run `gavin-harness doctor` before an interactive smoke test.
