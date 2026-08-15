# GitHub and npm release guide

## Before the first public push

1. Verify package `repository`, `homepage`, and `bugs` still point to `gavin-1119/gavin-harness-cli`.
2. Confirm the npm package name is available, or switch to an organization scope such as `@owner/gavin-harness-cli`.
3. Keep `LICENSE`, `NOTICE.md`, and `docs/upstream` in the repository and npm archive.
4. Enable GitHub Discussions if `SUPPORT.md` should direct users there, and enable private security advisories.
5. Review issue templates, the Code of Conduct decision, branch protection, and required CI checks.

## Release verification

```bash
pnpm install --frozen-lockfile
pnpm verify
pnpm pack
npm publish --dry-run
```

Inspect the archive and make a clean temporary install. Confirm it contains `bin`, built `lib` declarations and JavaScript,
`cordis.patch.yml`, recipes, examples, docs, license, notice, and both READMEs. Confirm it does not contain source credentials,
personal paths, session data, or `node_modules`.

Then smoke-test:

```bash
npm install --global ./gavin-harness-cli-0.3.0.tgz
gavin-harness doctor
gavin-harness --help
```

An end-to-end model prompt additionally requires a real provider credential and network access.

## GitHub release

Create a signed or otherwise attributable version commit and tag only after CI passes:

```bash
git tag -a v0.3.0 -m "Gavin Harness CLI 0.3.0"
git push origin main --follow-tags
```

Create release notes from `CHANGELOG.md` and attach the `.tgz` produced by the Linux CI artifact if desired.

## npm publish

Authenticate with an npm account that uses 2FA, run `npm publish --dry-run`, then publish from the exact verified commit. The package
declares public access, Node `>=22.12.0`, and optional DSH/Cordis peers. Keep the DSH compatibility range narrow until upstream exits
release candidate status.

## Version policy

Follow semantic versioning for this framework. Command output schema, config schema, recipe schema, checkpoint restore semantics,
permission evaluation, exported modules, and JSON/JSONL output are public contracts. Document breaking changes before raising the
major version.
