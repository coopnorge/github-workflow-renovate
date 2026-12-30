import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { dockerHubImage, imageDigest } from '../lib/registries/docker.mjs';
import { goproxy } from '../lib/registries/go.mjs';
import { pypi } from '../lib/registries/python.mjs';

const checkoutV422 = sha('checkout-v4.2.2');

// Additional update categories and label interactions:
// - `pin` (Python rangeStrategy: pin)
// - `pinDigest` (third-party GitHub Action pinned to SHA)
// - uniform grouped updates (golang.org/x/* patch group)
// - coexistence with sub-preset `addLabels` (helm-values.json5 `development` label)
export default {
  description: 'labels pin, pinDigest, uniform group, and helm-values updates',
  github: {
    'actions/checkout': {
      tags: [{ name: 'v4.2.2', sha: checkoutV422, date: daysAgo(60) }],
    },
    'golang/net': {
      tags: [
        { name: 'v0.25.0', sha: sha('net-v0.25.0'), date: daysAgo(200) },
        { name: 'v0.25.1', sha: sha('net-v0.25.1'), date: daysAgo(60) },
      ],
    },
    'golang/text': {
      tags: [
        { name: 'v0.15.0', sha: sha('text-v0.15.0'), date: daysAgo(200) },
        { name: 'v0.15.1', sha: sha('text-v0.15.1'), date: daysAgo(60) },
      ],
    },
  },
  http: {
    ...pypi('urllib3', { '2.0.7': daysAgo(200) }),
    ...goproxy('golang.org/x/net', { 'v0.25.0': daysAgo(200), 'v0.25.1': daysAgo(60) }, { repo: 'golang/net' }),
    ...goproxy('golang.org/x/text', { 'v0.15.0': daysAgo(200), 'v0.15.1': daysAgo(60) }, { repo: 'golang/text' }),
    ...dockerHubImage('nginx', {
      '1.26.0': { pushed: daysAgo(200), digest: imageDigest('nginx:1.26.0') },
      '1.27.0': { pushed: daysAgo(60), digest: imageDigest('nginx:1.27.0') },
    }),
  },
  files: {
    // Renovate does not populate releaseTimestamp on pin/pinDigest updates, so
    // disable minimumReleaseAge for those two update types in this scenario so
    // the PRs are created immediately instead of waiting on stability checks.
    // Separate pin and pinDigest into distinct branches so each label is verified
    // independently.
    '.github/renovate.json5': dedent`
      {
        "$schema": "https://docs.renovatebot.com/renovate-schema.json",
        "extends": ["github>coopnorge/github-workflow-renovate"],
        "packageRules": [
          {
            "matchUpdateTypes": ["pin"],
            "minimumReleaseAge": null,
            "prCreation": "immediate",
            "groupName": "pin python deps",
            "groupSlug": "pin-python"
          },
          {
            "matchUpdateTypes": ["pinDigest"],
            "minimumReleaseAge": null,
            "prCreation": "immediate",
            "groupName": "pin action digests",
            "groupSlug": "pin-action-digests"
          }
        ]
      }
    `,
    'pyproject.toml': dedent`
      [project]
      name = "app"
      version = "0.1.0"
      requires-python = ">=3.12"
      dependencies = [
        "urllib3>=2.0.7",
      ]
    `,
    '.github/workflows/ci.yaml': dedent`
      name: CI
      on: push
      jobs:
        test:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/checkout@v4.2.2
    `,
    'go.mod': dedent`
      module github.com/coopnorge/example

      require (
      	golang.org/x/net v0.25.0
      	golang.org/x/text v0.15.0
      )
    `,
    'values-dev.yaml': dedent`
      image:
        registry: docker.io
        repository: library/nginx
        tag: "1.26.0"
    `,
  },
  branches: {
    'renovate/pin-python': {
      changes: {
        'pyproject.toml': [
          '-  "urllib3>=2.0.7",',
          '+  "urllib3==2.0.7",',
        ],
      },
      pr: {
        title: 'chore(deps): pin dependency urllib3 to ==2.0.7',
        state: 'merged',
        labels: ['dependencies', 'renovate', 'renovate:pin', 'urllib3'],
      },
    },
    'renovate/pin-action-digests': {
      changes: {
        '.github/workflows/ci.yaml': [
          '-      - uses: actions/checkout@v4.2.2',
          `+      - uses: actions/checkout@${checkoutV422} # v4.2.2`,
        ],
      },
      pr: {
        title: `chore(deps): pin actions/checkout action to ${checkoutV422.slice(0, 7)}`,
        state: 'merged',
        labels: ['actions/checkout', 'dependencies', 'renovate', 'renovate:pinDigest', 'skip-changelog'],
      },
    },
    'renovate/golang-x-packages': {
      changes: {
        'go.mod': [
          '-\tgolang.org/x/net v0.25.0',
          '-\tgolang.org/x/text v0.15.0',
          '+\tgolang.org/x/net v0.25.1',
          '+\tgolang.org/x/text v0.15.1',
        ],
      },
      pr: {
        title: 'chore(deps): update golang x-packages',
        state: 'merged',
        labels: ['dependencies', 'golang.org/x/net', 'renovate', 'renovate:patch'],
      },
    },
    'helm/dev/docker.io-library-nginx-1.x': {
      changes: {
        'values-dev.yaml': [
          '-  tag: "1.26.0"',
          '+  tag: "1.27.0"',
        ],
      },
      pr: {
        title: 'chore(deps): update docker.io/library/nginx docker tag to v1.27.0',
        state: 'open',
        labels: ['dependencies', 'development', 'docker.io/library/nginx', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
  },
};
