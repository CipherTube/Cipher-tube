# Git Workflow for Skills and Exports

## Local initialisation

    git init
    git add .
    git commit -m "Initial skill export"

## Hygiene

`.gitignore` must exclude: `node_modules/`, `*.log`, `.env`, `.env.*`, build output, and any file holding credentials.

Never commit a secret to recover it later. Rotate it instead.

## Versioning

- One commit per logical change, message in the imperative.
- Tag exports: `git tag -a v1.2.0 -m "ICA carto module"`
- Skill directories are versioned whole. A half-updated skill is worse than an old one.

## Remotes

Prefer a private remote. If a public remote is required, confirm no customer data, keys or internal URLs are in history first.

## Rollback

    git revert <sha>

Use revert, not reset, on shared branches. Reset rewrites history that others may already have.
