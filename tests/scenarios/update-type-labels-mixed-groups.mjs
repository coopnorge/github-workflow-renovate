import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { dockerHubImage, imageDigest } from '../lib/registries/docker.mjs';
import { pypi } from '../lib/registries/python.mjs';

const aMinorV110 = sha('a-minor-v1.1.0');
const aMinorV120 = sha('a-minor-v1.2.0');
const zMajorV100 = sha('z-major-v1.0.0');
const zMajorV200 = sha('z-major-v2.0.0');
const bUnpinnedV100 = sha('b-unpinned-v1.0.0');
const yMinorV200 = sha('y-minor-v2.0.0');
const yMinorV210 = sha('y-minor-v2.1.0');
const aDigestOld = sha('a-digest-main-old');
const aDigestNew = sha('a-digest-main-new');
const zPatchV100 = sha('z-patch-v1.0.0');
const zPatchV101 = sha('z-patch-v1.0.1');

const aPatchOld = imageDigest('a-patch:1.0.0');
const aPatchNew = imageDigest('a-patch:1.0.1');
const zMajorOld = imageDigest('z-major:1.0.0');
const zMajorNew = imageDigest('z-major:2.0.0');

// Grouped PRs with mixed update types get a single label for the highest-impact
// update in the group (matching release-drafter's precedence model):
//   major > replacement > rollback > minor > patch > bump > pin > pinDigest > digest
//
// In every group below, the lower-impact dependency sorts alphabetically first
// to verify that the label is NOT taken from Renovate's default `upgrades[0].updateType`.
export default {
  description: 'labels grouped PRs with mixed update types using the highest-impact type',
  github: {
    'actions/a-minor': {
      tags: [
        { name: 'v1.1.0', sha: aMinorV110, date: daysAgo(200) },
        { name: 'v1.2.0', sha: aMinorV120, date: daysAgo(60) },
      ],
    },
    'actions/z-major': {
      tags: [
        { name: 'v1.0.0', sha: zMajorV100, date: daysAgo(200) },
        { name: 'v2.0.0', sha: zMajorV200, date: daysAgo(60) },
      ],
    },
    'actions/b-unpinned': {
      tags: [{ name: 'v1.0.0', sha: bUnpinnedV100, date: daysAgo(60) }],
    },
    'actions/y-minor': {
      tags: [
        { name: 'v2.0.0', sha: yMinorV200, date: daysAgo(200) },
        { name: 'v2.1.0', sha: yMinorV210, date: daysAgo(60) },
      ],
    },
    'coopnorge/a-digest': {
      tags: [{ name: 'v1.0.0', sha: sha('a-digest-v1.0.0'), date: daysAgo(60) }],
      branches: [{ name: 'main', sha: aDigestNew, date: daysAgo(1) }],
    },
    'coopnorge/z-patch': {
      tags: [
        { name: 'v1.0.0', sha: zPatchV100, date: daysAgo(60) },
        { name: 'v1.0.1', sha: zPatchV101, date: daysAgo(1) },
      ],
    },
  },
  http: {
    ...pypi('a-patch', { '1.0.0': daysAgo(200), '1.0.1': daysAgo(60) }),
    ...pypi('z-minor', { '2.0.0': daysAgo(200), '2.1.0': daysAgo(60) }),
    ...dockerHubImage('a-patch', {
      '1.0.0': { pushed: daysAgo(200), digest: aPatchOld },
      '1.0.1': { pushed: daysAgo(60), digest: aPatchNew },
    }),
    ...dockerHubImage('z-major', {
      '1.0.0': { pushed: daysAgo(200), digest: zMajorOld },
      '2.0.0': { pushed: daysAgo(60), digest: zMajorNew },
    }),
  },
  files: {
    '.github/renovate.json5': dedent`
      {
        "$schema": "https://docs.renovatebot.com/renovate-schema.json",
        "extends": ["github>coopnorge/github-workflow-renovate"],
        "packageRules": [
          {
            "matchPackageNames": ["actions/a-minor", "actions/z-major"],
            "groupName": "minor and major actions",
            "groupSlug": "mixed-minor-major",
            "separateMajorMinor": false
          },
          {
            "matchPackageNames": ["a-patch", "z-major"],
            "matchDatasources": ["docker"],
            "groupName": "patch and major images",
            "groupSlug": "mixed-patch-major",
            "separateMajorMinor": false
          },
          {
            "matchPackageNames": ["coopnorge/a-digest", "coopnorge/z-patch"],
            "groupName": "digest and patch workflows",
            "groupSlug": "mixed-digest-patch"
          },
          {
            "matchPackageNames": ["actions/b-unpinned", "actions/y-minor"],
            "groupName": "pinDigest and minor actions",
            "groupSlug": "mixed-pindigest-minor",
            "minimumReleaseAge": null,
            "prCreation": "immediate"
          }
        ]
      }
    `,
    // python.json5 automatically groups non-major updates (`a-patch` + `z-minor`)
    // into `all non-major dependencies`.
    'pyproject.toml': dedent`
      [project]
      name = "app"
      version = "0.1.0"
      requires-python = ">=3.12"
      dependencies = [
        "a-patch==1.0.0",
        "z-minor==2.0.0",
      ]
    `,
    '.github/workflows/ci.yaml': dedent`
      name: CI
      on: push
      jobs:
        test:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/a-minor@${aMinorV110} # v1.1.0
            - uses: actions/z-major@${zMajorV100} # v1.0.0
            - uses: actions/b-unpinned@v1.0.0
            - uses: actions/y-minor@${yMinorV200} # v2.0.0
        digest-and-patch:
          uses: coopnorge/a-digest/.github/workflows/run.yaml@${aDigestOld} # main
        patch-ref:
          uses: coopnorge/z-patch/.github/workflows/run.yaml@v1.0.0
    `,
    Dockerfile: dedent`
      FROM a-patch:1.0.0@${aPatchOld} AS s1
      FROM z-major:1.0.0@${zMajorOld} AS s2
    `,
  },
  branches: {
    // patch + minor -> minor (even though a-patch sorts before z-minor)
    'renovate/all-non-major-dependencies': {
      changes: {
        'pyproject.toml': [
          '-  "a-patch==1.0.0",',
          '-  "z-minor==2.0.0",',
          '+  "a-patch==1.0.1",',
          '+  "z-minor==2.1.0",',
        ],
      },
      pr: {
        title: 'chore(deps): update all non-major dependencies',
        state: 'merged',
        labels: ['a-patch', 'dependencies', 'renovate', 'renovate:minor'],
      },
    },
    // minor + major -> major
    'renovate/mixed-minor-major': {
      changes: {
        '.github/workflows/ci.yaml': [
          `-      - uses: actions/a-minor@${aMinorV110} # v1.1.0`,
          `-      - uses: actions/z-major@${zMajorV100} # v1.0.0`,
          `+      - uses: actions/a-minor@${aMinorV120} # v1.2.0`,
          `+      - uses: actions/z-major@${zMajorV200} # v2.0.0`,
        ],
      },
      pr: {
        title: 'chore(deps): update minor and major actions',
        state: 'merged',
        labels: ['actions/a-minor', 'dependencies', 'renovate', 'renovate:major', 'skip-changelog'],
      },
    },
    // patch + major -> major
    'renovate/mixed-patch-major': {
      changes: {
        Dockerfile: [
          `-FROM a-patch:1.0.0@${aPatchOld} AS s1`,
          `-FROM z-major:1.0.0@${zMajorOld} AS s2`,
          `+FROM a-patch:1.0.1@${aPatchNew} AS s1`,
          `+FROM z-major:2.0.0@${zMajorNew} AS s2`,
        ],
      },
      pr: {
        title: 'chore(deps): update patch and major images',
        state: 'merged',
        labels: ['a-patch', 'dependencies', 'renovate', 'renovate:major'],
      },
    },
    // digest + patch -> patch
    'renovate/mixed-digest-patch': {
      changes: {
        '.github/workflows/ci.yaml': [
          `-    uses: coopnorge/a-digest/.github/workflows/run.yaml@${aDigestOld} # main`,
          `+    uses: coopnorge/a-digest/.github/workflows/run.yaml@${aDigestNew} # main`,
          '-    uses: coopnorge/z-patch/.github/workflows/run.yaml@v1.0.0',
          '+    uses: coopnorge/z-patch/.github/workflows/run.yaml@v1.0.1',
        ],
      },
      pr: {
        title: 'chore(deps): update digest and patch workflows',
        state: 'merged',
        labels: ['coopnorge/a-digest', 'dependencies', 'renovate', 'renovate:patch', 'skip-changelog'],
      },
    },
    // pinDigest + minor -> minor (Renovate titles the PR from upgrades[0], which
    // is the pinDigest update, while the label resolves to the higher-impact minor)
    'renovate/mixed-pindigest-minor': {
      changes: {
        '.github/workflows/ci.yaml': [
          '-      - uses: actions/b-unpinned@v1.0.0',
          `-      - uses: actions/y-minor@${yMinorV200} # v2.0.0`,
          `+      - uses: actions/b-unpinned@${bUnpinnedV100} # v1.0.0`,
          `+      - uses: actions/y-minor@${yMinorV210} # v2.1.0`,
        ],
      },
      pr: {
        title: 'chore(deps): pin dependencies',
        state: 'merged',
        labels: ['actions/b-unpinned', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
  },
};
