# NEAR Type Check Action

GitHub Action for type-checking NEAR projects before deployment. It supports TypeScript/JavaScript dApps and Rust smart-contract workspaces.

## What it does

- Detects `package.json` / `tsconfig.json` and runs `npx tsc --noEmit`
- Detects `Cargo.toml` and runs `cargo check --locked`
- Emits Markdown or JSON summaries
- Exposes `status` and `checks` outputs for downstream workflow gates
- Optional dependency install for CI environments

## Usage

```yaml
name: NEAR type check
on: [pull_request, push]

jobs:
  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - uses: pantheraology/near-type-check-action@v1
        with:
          path: .
          mode: auto
          install: "true"
          fail-on: fail
```

For Rust contracts, install the Rust toolchain first:

```yaml
      - uses: dtolnay/rust-toolchain@stable
      - uses: pantheraology/near-type-check-action@v1
        with:
          mode: rust
```

## Local verification

```bash
npm test
```

## Why this helps NEAR teams

NEAR projects often combine frontend TypeScript, contract bindings, and Rust smart contracts. This action gives small teams one reusable CI gate for the common type-safety checks that catch broken generated interfaces, incompatible contract changes, and bad dependency updates before deploy.
