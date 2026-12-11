import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { goproxy } from '../lib/registries/go.mjs';

const renovate = {
  'v0.28.1': { date: daysAgo(40), sha: sha('renovate-v0.28.1') },
  'v0.29.0': { date: daysAgo(3), sha: sha('renovate-v0.29.0') },
};
const mage = {
  'v0.44.2': { date: daysAgo(60), sha: sha('mage-v0.44.2') },
  'v0.50.0': { date: daysAgo(20), sha: sha('mage-v0.50.0') },
};

// `@<sha> # vX.Y.Z` refs of internal coopnorge workflows are bumped to the
// latest tag, with the SHA and the version comment rewritten together. Only
// coopnorge/mage shares a group with a Go module, so the other workflow is
// bumped in its own PR, even when both refs are in the same file.
export default {
  description: 'bumps internal @<sha> # vX.Y.Z refs separately from the mage group',
  github: {
    'coopnorge/github-workflow-renovate': {
      tags: Object.entries(renovate).map(([name, { sha, date }]) => ({ name, sha, date })),
    },
    'coopnorge/mage': {
      tags: Object.entries(mage).map(([name, { sha, date }]) => ({ name, sha, date })),
    },
  },
  http: goproxy(
    'github.com/coopnorge/mage',
    Object.fromEntries(Object.entries(mage).map(([version, { date }]) => [version, date])),
    { repo: 'coopnorge/mage' },
  ),
  files: {
    'go.mod': dedent`
      module github.com/coopnorge/example

      require github.com/coopnorge/mage v0.44.2
    `,
    '.github/workflows/ci.yaml': dedent`
      name: CI
      on: push
      jobs:
        mage:
          uses: coopnorge/mage/.github/workflows/mage.yaml@${mage['v0.44.2'].sha} # v0.44.2
        renovate:
          uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@${renovate['v0.28.1'].sha} # v0.28.1
    `,
  },
  branches: {
    'renovate/coopnorge-mage': {
      changes: {
        'go.mod': [
          '-require github.com/coopnorge/mage v0.44.2',
          '+require github.com/coopnorge/mage v0.50.0',
        ],
        '.github/workflows/ci.yaml': [
          `-    uses: coopnorge/mage/.github/workflows/mage.yaml@${mage['v0.44.2'].sha} # v0.44.2`,
          `+    uses: coopnorge/mage/.github/workflows/mage.yaml@${mage['v0.50.0'].sha} # v0.50.0`,
        ],
      },
      pr: { title: 'chore(deps): update coopnorge mage to v0.50.0', state: 'merged' },
    },
    'renovate/coopnorge-github-workflow-renovate-0.x': {
      changes: {
        '.github/workflows/ci.yaml': [
          `-    uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@${renovate['v0.28.1'].sha} # v0.28.1`,
          `+    uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@${renovate['v0.29.0'].sha} # v0.29.0`,
        ],
      },
      pr: { title: 'chore(deps): update dependency coopnorge/github-workflow-renovate to v0.29.0', state: 'merged' },
    },
  },
};
