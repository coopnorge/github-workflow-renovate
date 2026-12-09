import { daysAgo, dedent, readSourceFile, sha } from '../lib/harness.mjs';
import { dockerHubImage, imageDigest } from '../lib/registries/docker.mjs';

const repoConfig = await readSourceFile('.github/renovate.json5');

// This repository defines the Renovate version in two places: RENOVATE_VERSION
// in .github/workflows/renovate.yaml and the base image in
// images/terraform-modules.Dockerfile. Both must update together in one PR to
// the same version that has passed minimumReleaseAge.
export default {
  description: 'updates RENOVATE_VERSION and the terraform-modules Dockerfile together in one PR',
  github: {
    'renovatebot/github-action': {
      tags: [
        { name: 'v46.3.13', sha: sha('github-action@v46.3.13'), date: daysAgo(40) },
        { name: 'v46.3.14', sha: sha('github-action@v46.3.14'), date: daysAgo(20) },
        { name: 'v46.3.15', sha: sha('github-action@v46.3.15'), date: daysAgo(2) },
      ],
    },
  },
  http: {
    ...dockerHubImage('renovate/renovate', {
      '44.200.0': { pushed: daysAgo(40), digest: imageDigest('renovate:44.200.0') },
      '44.210.0': { pushed: daysAgo(20), digest: imageDigest('renovate:44.210.0') },
      '44.220.0': { pushed: daysAgo(2), digest: imageDigest('renovate:44.220.0') },
    }),
  },
  files: {
    '.github/renovate.json5': repoConfig,
    '.github/workflows/renovate.yaml': dedent`
      on:
        workflow_call: {}
      env:
        RENOVATE_IMAGE: ghcr.io/renovatebot/renovate
        RENOVATE_VERSION: 44.200.0
      jobs:
        renovate:
          runs-on: ubuntu-latest
          steps:
            - uses: renovatebot/github-action@${sha('github-action@v46.3.13')} # v46.3.13
    `,
    'images/terraform-modules.Dockerfile': dedent`
      FROM ghcr.io/renovatebot/renovate:44.200.0@${imageDigest('renovate:44.200.0')} AS renovate
    `,
  },
  branches: {
    'renovate/renovate': {
      changes: {
        '.github/workflows/renovate.yaml': [
          '-  RENOVATE_VERSION: 44.200.0',
          '+  RENOVATE_VERSION: 44.210.0',
          `-      - uses: renovatebot/github-action@${sha('github-action@v46.3.13')} # v46.3.13`,
          `+      - uses: renovatebot/github-action@${sha('github-action@v46.3.14')} # v46.3.14`,
        ],
        'images/terraform-modules.Dockerfile': [
          `-FROM ghcr.io/renovatebot/renovate:44.200.0@${imageDigest('renovate:44.200.0')} AS renovate`,
          `+FROM ghcr.io/renovatebot/renovate:44.210.0@${imageDigest('renovate:44.210.0')} AS renovate`,
        ],
      },
      pr: { title: 'chore(deps): update renovate version', state: 'merged' },
    },
  },
};
