import { daysAgo, dedent, sha } from '../lib/harness.mjs';

const setupHelmV510 = sha('setup-helm-v5.1.0');
const sharedWorkflowV100 = sha('shared-workflow-v1.0.0');
const sharedWorkflowV110 = sha('shared-workflow-v1.1.0');
const helmV3212 = sha('helm-v3.21.2');
const helmV3221 = sha('helm-v3.22.1');

// pinDigests in github.json5 must only apply to action and workflow depTypes,
// not uses-with tool version inputs (such as azure/setup-helm's `version`).
// Pinning digests on uses-with fails tag lookup when the value omits a `v`
// prefix (dropping updates with a warning) and queues bogus pinDigest updates
// when a `v`-prefixed tag resolves to a commit SHA.
export default {
  description: 'updates uses-with tool versions without digest pinning while still updating pinned workflows',
  github: {
    'azure/setup-helm': {
      tags: [
        { name: 'v5.1.0', sha: setupHelmV510, date: daysAgo(60) },
      ],
    },
    'helm/helm': {
      tags: [
        { name: 'v3.21.2', sha: helmV3212, date: daysAgo(120) },
        { name: 'v3.22.1', sha: helmV3221, date: daysAgo(30) },
      ],
      releases: [
        { name: 'v3.21.2', date: daysAgo(120) },
        { name: 'v3.22.1', date: daysAgo(30) },
      ],
    },
    'example-org/shared-workflows': {
      tags: [
        { name: 'v1.0.0', sha: sharedWorkflowV100, date: daysAgo(120) },
        { name: 'v1.1.0', sha: sharedWorkflowV110, date: daysAgo(30) },
      ],
    },
  },
  files: {
    '.github/workflows/ci.yaml': dedent`
      name: CI
      on: push
      jobs:
        lint:
          uses: example-org/shared-workflows/.github/workflows/lint.yaml@${sharedWorkflowV100} # v1.0.0
        validate:
          runs-on: ubuntu-latest
          steps:
            - uses: azure/setup-helm@${setupHelmV510} # v5.1.0
              with:
                version: 3.21.2
        validate-prefixed:
          runs-on: ubuntu-latest
          steps:
            - uses: azure/setup-helm@${setupHelmV510} # v5.1.0
              with:
                version: v3.21.2
    `,
  },
  branches: {
    'renovate/example-org-shared-workflows-1.x': {
      changes: {
        '.github/workflows/ci.yaml': [
          `-    uses: example-org/shared-workflows/.github/workflows/lint.yaml@${sharedWorkflowV100} # v1.0.0`,
          `+    uses: example-org/shared-workflows/.github/workflows/lint.yaml@${sharedWorkflowV110} # v1.1.0`,
        ],
      },
      pr: { title: 'chore(deps): update example-org/shared-workflows action to v1.1.0', state: 'merged' },
    },
    'renovate/helm-3.x': {
      changes: {
        '.github/workflows/ci.yaml': [
          '-          version: 3.21.2',
          '+          version: 3.22.1',
          '-          version: v3.21.2',
          '+          version: v3.22.1',
        ],
      },
      pr: { title: 'chore(deps): update dependency helm to v3.22.1', state: 'merged' },
    },
  },
};
