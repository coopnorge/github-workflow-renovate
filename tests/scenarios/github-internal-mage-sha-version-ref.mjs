import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { goproxy } from '../lib/registries/go.mjs';

const mage = {
  'v0.44.2': { date: daysAgo(60), sha: sha('mage-v0.44.2') },
  'v0.50.0': { date: daysAgo(20), sha: sha('mage-v0.50.0') },
};

// `coopnorge/mage/...@<sha> # vX.Y.Z` workflow and setup-mage action refs are bumped together with
// the github.com/coopnorge/mage Go module in the "coopnorge mage" group, so
// the workflow never lags behind go.mod and fails CI.
export default {
  description: 'groups the mage workflow @<sha> # vX.Y.Z ref with the mage go.mod update',
  github: {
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
    `,
    '.github/workflows/generate.yaml': dedent`
      name: Generate Code
      on: push
      jobs:
        generate:
          runs-on: ubuntu-latest
          steps:
            - uses: coopnorge/mage/.github/actions/setup-mage@${mage['v0.44.2'].sha} # v0.44.2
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
        '.github/workflows/generate.yaml': [
          `-      - uses: coopnorge/mage/.github/actions/setup-mage@${mage['v0.44.2'].sha} # v0.44.2`,
          `+      - uses: coopnorge/mage/.github/actions/setup-mage@${mage['v0.50.0'].sha} # v0.50.0`,
        ],
      },
      pr: { title: 'chore(deps): update coopnorge mage to v0.50.0', state: 'merged' },
    },
  },
};
