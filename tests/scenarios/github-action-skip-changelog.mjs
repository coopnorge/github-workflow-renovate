import { daysAgo, dedent, sha } from '../lib/harness.mjs';

const checkoutV410 = sha('checkout-v4.1.0');
const checkoutV420 = sha('checkout-v4.2.0');

// Scenario name starts with `github-action-` so the Gitea repo is
// `renovate/github-action-skip-changelog`. Action repositories keep third-party
// GitHub Actions updates in the changelog while skipping known Coop workflows.
export default {
  description: 'keeps third-party GitHub Actions in the changelog for github-action-* repos while still skipping known Coop workflows',
  github: {
    'actions/checkout': {
      tags: [
        { name: 'v4.1.0', sha: checkoutV410, date: daysAgo(200) },
        { name: 'v4.2.0', sha: checkoutV420, date: daysAgo(60) },
      ],
    },
    'coopnorge/github-workflow-renovate': {
      tags: [
        { name: 'v0.30.0', sha: sha('renovate-v0.30.0'), date: daysAgo(60) },
        { name: 'v0.31.0', sha: sha('renovate-v0.31.0'), date: daysAgo(1) },
      ],
    },
  },
  files: {
    '.github/actions/run/action.yaml': dedent`
      name: Run
      runs:
        using: composite
        steps:
          - uses: actions/checkout@${checkoutV410} # v4.1.0
    `,
    '.github/workflows/renovate.yaml': dedent`
      on: workflow_dispatch
      jobs:
        renovate:
          uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@v0.30.0
    `,
  },
  branches: {
    'renovate/actions-checkout-4.x': {
      changes: {
        '.github/actions/run/action.yaml': [
          `-    - uses: actions/checkout@${checkoutV410} # v4.1.0`,
          `+    - uses: actions/checkout@${checkoutV420} # v4.2.0`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['actions/checkout', 'dependencies', 'renovate', 'renovate:minor'],
      },
    },
    'renovate/coopnorge-github-workflow-renovate-0.x': {
      changes: {
        '.github/workflows/renovate.yaml': [
          '-    uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@v0.30.0',
          '+    uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@v0.31.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/github-workflow-renovate', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
  },
};
