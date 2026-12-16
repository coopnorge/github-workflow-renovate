import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { imageDigest, ociImage } from '../lib/registries/docker.mjs';

const checkoutV410 = sha('checkout-v4.1.0');
const checkoutV420 = sha('checkout-v4.2.0');
const techdocsOld = imageDigest('techdocs:old');
const techdocsNew = imageDigest('techdocs:new');

// Scenario name starts with `github-workflow-` so the Gitea repo is
// `renovate/github-workflow-skip-changelog`. In workflow repositories,
// third-party GitHub Actions updates (like actions/checkout) ARE relevant to
// the changelog, while known internal Coop meta-workflows/actions/mage and
// devtool images still skip the changelog.
export default {
  description: 'keeps third-party GitHub Actions in the changelog for github-workflow-* repos while still skipping known Coop workflows and devtool images',
  github: {
    'actions/checkout': {
      tags: [
        { name: 'v4.1.0', sha: checkoutV410, date: daysAgo(200) },
        { name: 'v4.2.0', sha: checkoutV420, date: daysAgo(60) },
      ],
    },
    'coopnorge/github-workflow-release-drafter': {
      tags: [
        { name: 'v0.11.0', sha: sha('rd-v0.11.0'), date: daysAgo(60) },
        { name: 'v0.12.0', sha: sha('rd-v0.12.0'), date: daysAgo(1) },
      ],
    },
    'coopnorge/github-workflow-techdocs': {
      tags: [
        { name: 'v0.6.0', sha: sha('td-v0.6.0'), date: daysAgo(60) },
        { name: 'v0.6.1', sha: sha('td-v0.6.1'), date: daysAgo(1) },
      ],
    },
    'coopnorge/github-action-slack-notification': {
      tags: [
        { name: 'v1.0.0', sha: sha('slack-v1.0.0'), date: daysAgo(60) },
        { name: 'v1.1.0', sha: sha('slack-v1.1.0'), date: daysAgo(1) },
      ],
    },
    'coopnorge/mage': {
      tags: [
        { name: 'v0.52.0', sha: sha('mage-v0.52.0'), date: daysAgo(60) },
        { name: 'v0.53.0', sha: sha('mage-v0.53.0'), date: daysAgo(1) },
      ],
    },
  },
  http: {
    ...ociImage('ghcr.io', 'coopnorge/engineering-docker-images/e0/techdocs', {
      latest: { digest: techdocsNew },
    }, [techdocsOld]),
  },
  files: {
    '.github/renovate.json5': dedent`
      {
        "$schema": "https://docs.renovatebot.com/renovate-schema.json",
        "extends": ["github>coopnorge/github-workflow-renovate"],
        "prHourlyLimit": 0
      }
    `,
    '.github/workflows/reusable.yaml': dedent`
      on:
        workflow_call: {}
      jobs:
        run:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/checkout@${checkoutV410} # v4.1.0
    `,
    '.github/workflows/release-drafter.yaml': dedent`
      on: push
      jobs:
        release-draft:
          uses: coopnorge/github-workflow-release-drafter/.github/workflows/release-drafter.yaml@v0.11.0
    `,
    '.github/workflows/cicd.yaml': dedent`
      on: push
      jobs:
        techdocs:
          uses: coopnorge/github-workflow-techdocs/.github/workflows/techdocs.yaml@v0.6.0
        mage:
          uses: coopnorge/mage/.github/workflows/mage.yaml@v0.52.0
        notify:
          runs-on: ubuntu-latest
          steps:
            - uses: coopnorge/github-action-slack-notification@v1.0.0
    `,
    'devtools/techdocs.Dockerfile': dedent`
      FROM ghcr.io/coopnorge/engineering-docker-images/e0/techdocs:latest@${techdocsOld}
    `,
  },
  branches: {
    // Third-party action in a github-workflow-* repo -> stays in changelog:
    'renovate/actions-checkout-4.x': {
      changes: {
        '.github/workflows/reusable.yaml': [
          `-      - uses: actions/checkout@${checkoutV410} # v4.1.0`,
          `+      - uses: actions/checkout@${checkoutV420} # v4.2.0`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['actions/checkout', 'dependencies', 'renovate', 'renovate:minor'],
      },
    },
    // Known Coop workflows/actions/mage and devtool images -> skip changelog:
    'renovate/coopnorge-github-workflow-release-drafter-0.x': {
      changes: {
        '.github/workflows/release-drafter.yaml': [
          '-    uses: coopnorge/github-workflow-release-drafter/.github/workflows/release-drafter.yaml@v0.11.0',
          '+    uses: coopnorge/github-workflow-release-drafter/.github/workflows/release-drafter.yaml@v0.12.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/github-workflow-release-drafter', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/coopnorge-github-workflow-techdocs-0.x': {
      changes: {
        '.github/workflows/cicd.yaml': [
          '-    uses: coopnorge/github-workflow-techdocs/.github/workflows/techdocs.yaml@v0.6.0',
          '+    uses: coopnorge/github-workflow-techdocs/.github/workflows/techdocs.yaml@v0.6.1',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/github-workflow-techdocs', 'dependencies', 'renovate', 'renovate:patch', 'skip-changelog'],
      },
    },
    'renovate/coopnorge-github-action-slack-notification-1.x': {
      changes: {
        '.github/workflows/cicd.yaml': [
          '-      - uses: coopnorge/github-action-slack-notification@v1.0.0',
          '+      - uses: coopnorge/github-action-slack-notification@v1.1.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/github-action-slack-notification', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/coopnorge-mage': {
      changes: {
        '.github/workflows/cicd.yaml': [
          '-    uses: coopnorge/mage/.github/workflows/mage.yaml@v0.52.0',
          '+    uses: coopnorge/mage/.github/workflows/mage.yaml@v0.53.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/mage', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/engineering-docker-images': {
      changes: {
        'devtools/techdocs.Dockerfile': [
          `-FROM ghcr.io/coopnorge/engineering-docker-images/e0/techdocs:latest@${techdocsOld}`,
          `+FROM ghcr.io/coopnorge/engineering-docker-images/e0/techdocs:latest@${techdocsNew}`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'ghcr.io/coopnorge/engineering-docker-images/e0/tec', 'renovate', 'renovate:digest', 'skip-changelog'],
      },
    },
  },
};
