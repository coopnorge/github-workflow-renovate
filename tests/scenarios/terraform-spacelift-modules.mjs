import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { spaceliftModule } from '../lib/registries/terraform.mjs';

// #366: Spacelift's Terraform Module Registry Protocol `/versions` endpoint
// omits `source`, so terraform.json5 derives `sourceUrl` from the module name
// (with overrides for repos whose names differ from the convention) and links
// the target version in the PR table directly to the GitHub release.
export default {
  description: 'derives GitHub sourceUrl, release notes, and release links for internal Spacelift terraform modules',
  github: {
    'coopnorge/terraform-google-gke-cluster': {
      tags: [
        { name: 'v1.12.0', sha: sha('gke-v1.12.0'), date: daysAgo(20) },
        { name: 'v1.12.1', sha: sha('gke-v1.12.1'), date: daysAgo(1) },
      ],
      releases: [
        {
          name: 'v1.12.1',
          date: daysAgo(1),
          body: '## What\'s Changed\n- create tag for all nodes including autopilot nodes (#311)',
        },
      ],
    },
    'coopnorge/terraform-data-platform-domain': {
      tags: [
        { name: 'v2.0.0', sha: sha('dp-v2.0.0'), date: daysAgo(30) },
        { name: 'v2.1.0', sha: sha('dp-v2.1.0'), date: daysAgo(1) },
      ],
      releases: [
        {
          name: 'v2.1.0',
          date: daysAgo(1),
          body: '## What\'s Changed\n- add support for domain labels (#42)',
        },
      ],
    },
  },
  http: {
    ...spaceliftModule('spacelift.io/coopnorge/gke-cluster/google', ['1.12.0', '1.12.1']),
    ...spaceliftModule('spacelift.io/coopnorge/domain/dataplatform', ['2.0.0', '2.1.0']),
  },
  files: {
    'main.tf': dedent`
      module "cluster" {
        source  = "spacelift.io/coopnorge/gke-cluster/google"
        version = "1.12.0"
      }

      module "domain" {
        source  = "spacelift.io/coopnorge/domain/dataplatform"
        version = "2.0.0"
      }
    `,
  },
  branches: {
    'renovate/spacelift.io-coopnorge-gke-cluster-google-1.x': {
      changes: {
        'main.tf': [
          '-  version = "1.12.0"',
          '+  version = "1.12.1"',
        ],
      },
      pr: {
        title: 'chore(deps): update terraform spacelift.io/coopnorge/gke-cluster/google to v1.12.1',
        state: 'merged',
        bodyIncludes: [
          '| [spacelift.io/coopnorge/gke-cluster/google](https://github.com/coopnorge/terraform-google-gke-cluster) | module | patch | `1.12.0` → [`1.12.1`](https://github.com/coopnorge/terraform-google-gke-cluster/releases/tag/v1.12.1) |',
          '### Release Notes',
          '### [`v1.12.1`](https://github.com/coopnorge/terraform-google-gke-cluster/releases/tag/v1.12.1)',
          '[Compare Source](https://github.com/coopnorge/terraform-google-gke-cluster/compare/v1.12.0...v1.12.1)',
          'create tag for all nodes including autopilot nodes',
        ],
      },
    },
    'renovate/spacelift.io-coopnorge-domain-dataplatform-2.x': {
      changes: {
        'main.tf': [
          '-  version = "2.0.0"',
          '+  version = "2.1.0"',
        ],
      },
      pr: {
        title: 'chore(deps): update terraform spacelift.io/coopnorge/domain/dataplatform to v2.1.0',
        state: 'merged',
        bodyIncludes: [
          '| [spacelift.io/coopnorge/domain/dataplatform](https://github.com/coopnorge/terraform-data-platform-domain) | module | minor | `2.0.0` → [`2.1.0`](https://github.com/coopnorge/terraform-data-platform-domain/releases/tag/v2.1.0) |',
          '### Release Notes',
          '### [`v2.1.0`](https://github.com/coopnorge/terraform-data-platform-domain/releases/tag/v2.1.0)',
          '[Compare Source](https://github.com/coopnorge/terraform-data-platform-domain/compare/v2.0.0...v2.1.0)',
          'add support for domain labels',
        ],
      },
    },
  },
};
