# aact architecture check

Lint your C4 architecture-as-code in CI and get violations back as pull request
annotations and GitHub Code Scanning alerts.

[aact](https://github.com/Byndyusoft/aact) reads PlantUML (C4-PlantUML),
Structurizr DSL/JSON, Kubernetes manifests, or Docker Compose files, builds a
normalized C4 model, and checks it against architecture rules — anti-corruption
layers, dependency cycles, direct database access, coupling, and your own custom
rules. This action runs it, annotates the diff, and uploads the report.

## Quick start

```yaml
name: architecture

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  security-events: write # required for the Code Scanning upload

jobs:
  aact:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: ChS23/aact-action@v1
```

With an `aact.config.ts` in the repository root, that is the whole setup. No
config file yet? Run `npx aact@beta init` locally — it writes a starter config
and an `architecture.puml` to commit.

Violations show up in two places: as annotations on the changed lines, and under
**Security → Code scanning**. The job fails when anything is reported.

## Inputs

| Input                | Default      | Description                                                                                     |
| -------------------- | ------------ | ----------------------------------------------------------------------------------------------- |
| `source`             | —            | Architecture file or directory. Omit to take it from the config. Needs aact newer than `3.0.0-beta.29`. |
| `config`             | —            | Path to the aact config. Defaults to auto-discovery from the working directory.                 |
| `version`            | `beta`       | npm version or dist-tag of aact to run.                                                         |
| `working-directory`  | `.`          | Directory to run aact in.                                                                       |
| `sarif-file`         | `aact.sarif` | Where the SARIF report is written, relative to `working-directory`.                             |
| `upload-sarif`       | `true`       | Upload to Code Scanning. Needs `security-events: write`, and Advanced Security on private repos. |
| `annotations`        | `true`       | Annotate the diff, one annotation per violation. Works without Code Scanning.                   |
| `fail-on-violations` | `true`       | Fail the job on violations. Tool errors always fail.                                            |

## Outputs

| Output       | Description                                          |
| ------------ | ---------------------------------------------------- |
| `exit-code`  | `0` clean, `1` violations, `2` tool error.           |
| `violations` | Number of violations in the report.                  |
| `sarif-file` | Path to the report, relative to the workspace root.  |

## Recipes

**Report without blocking.** Alerts and annotations appear, the job stays green:

```yaml
- uses: ChS23/aact-action@v1
  with:
    fail-on-violations: false
```

**Private repository without Advanced Security.** Code Scanning upload is not
available, but diff annotations still are:

```yaml
- uses: ChS23/aact-action@v1
  with:
    upload-sarif: false
```

**A service inside a monorepo:**

```yaml
- uses: ChS23/aact-action@v1
  with:
    working-directory: services/checkout
```

**No architecture file yet?** aact reads Docker Compose and Kubernetes
manifests as a source, so you can lint what you already have. Point the config
at them:

```ts
// aact.config.ts
import type { AactConfig } from "aact";

export default {
  source: { type: "compose", path: "./docker-compose.yml" },
  rules: { crud: true, acyclic: true },
} satisfies AactConfig;
```

Passing a source directly on the action (`source: ./docker-compose.yml`) skips
the config file, but needs aact newer than `3.0.0-beta.29` — the currently
published `beta` ignores it and falls back to the config.

**Pin the aact version** instead of tracking the `beta` tag:

```yaml
- uses: ChS23/aact-action@v1
  with:
    version: 3.0.0-beta.29
```

**Branch on the result yourself:**

```yaml
- id: aact
  uses: ChS23/aact-action@v1
  with:
    fail-on-violations: false

- if: steps.aact.outputs.violations != '0'
  run: echo "::notice::${{ steps.aact.outputs.violations }} violations, not blocking yet"
```

## Exit codes

The action mirrors aact's exit-code contract:

| Code | Meaning                                                          | Job     |
| ---- | ---------------------------------------------------------------- | ------- |
| `0`  | no violations                                                    | passes  |
| `1`  | violations found                                                 | fails, unless `fail-on-violations: false` |
| `2`  | tool error — config invalid, source missing, parse failed        | always fails |

A tool error fails before the upload step, so a broken run never overwrites good
alerts with an empty report.

## Requirements

Node.js is used through `npx` and is preinstalled on GitHub-hosted runners.
`jq` — also preinstalled — is used to count violations and render annotations;
without it the action still runs and uploads, only `violations` comes back
empty. Tested on `ubuntu-latest` and `macos-latest`.

## License

GPL-3.0, same as aact.
