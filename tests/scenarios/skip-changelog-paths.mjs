import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { dockerHubImage, imageDigest } from '../lib/registries/docker.mjs';
import { golangReleases, goproxy } from '../lib/registries/go.mjs';

const released = { '1.27.3': daysAgo(60), '1.27.4': daysAgo(30) };
const goOld = imageDigest('golang:1.27.3');
const goNew = imageDigest('golang:1.27.4');
const curlOld = imageDigest('curl:8.10.0');
const curlNew = imageDigest('curl:8.11.0');
const busyboxOld = imageDigest('busybox:1.36.0');
const busyboxNew = imageDigest('busybox:1.37.0');
const redisOld = imageDigest('redis:7.2.0');
const redisNew = imageDigest('redis:7.4.0');

// Path-based skip-changelog rules (`magefiles/`, `devtools/`, `docker-compose/`,
// `docker-compose.yaml`) apply only when every upgrade in the PR qualifies:
// - Isolated updates in those paths get `skip-changelog`.
// - Grouped or multi-file PRs that also touch runtime files (`go.mod` +
//   `magefiles/go.mod` + `Dockerfile` + `devtools/Dockerfile`, or a custom
//   group mixing `coopnorge/mage` with a runtime Go module) do NOT get
//   `skip-changelog`.
export default {
  description: 'skips changelog for magefiles, devtools, and docker-compose paths without bleeding into mixed PRs',
  github: {
    'golang/go': {
      tags: Object.entries(released).map(([version, date]) => ({ name: `go${version}`, sha: sha(`go${version}`), date })),
    },
    'example/magetool': {
      tags: [
        { name: 'v1.0.0', sha: sha('magetool-v1.0.0'), date: daysAgo(200) },
        { name: 'v1.0.1', sha: sha('magetool-v1.0.1'), date: daysAgo(60) },
      ],
    },
    'example/appmod': {
      tags: [
        { name: 'v1.0.0', sha: sha('appmod-v1.0.0'), date: daysAgo(200) },
        { name: 'v1.0.1', sha: sha('appmod-v1.0.1'), date: daysAgo(60) },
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
    ...golangReleases(released),
    ...goproxy('example.com/magetool', { 'v1.0.0': daysAgo(200), 'v1.0.1': daysAgo(60) }, { repo: 'example/magetool' }),
    ...goproxy('example.com/appmod', { 'v1.0.0': daysAgo(200), 'v1.0.1': daysAgo(60) }, { repo: 'example/appmod' }),
    ...goproxy('github.com/coopnorge/mage', { 'v0.52.0': daysAgo(60), 'v0.53.0': daysAgo(1) }, { repo: 'coopnorge/mage' }),
    ...dockerHubImage('golang', {
      '1.27.3': { pushed: daysAgo(60), digest: goOld },
      '1.27.4': { pushed: daysAgo(30), digest: goNew },
    }),
    ...dockerHubImage('curlimages/curl', {
      '8.10.0': { pushed: daysAgo(200), digest: curlOld },
      '8.11.0': { pushed: daysAgo(60), digest: curlNew },
    }),
    ...dockerHubImage('busybox', {
      '1.36.0': { pushed: daysAgo(200), digest: busyboxOld },
      '1.37.0': { pushed: daysAgo(60), digest: busyboxNew },
    }),
    ...dockerHubImage('redis', {
      '7.2.0': { pushed: daysAgo(200), digest: redisOld },
      '7.4.0': { pushed: daysAgo(60), digest: redisNew },
    }),
  },
  files: {
    '.github/renovate.json5': dedent`
      {
        "$schema": "https://docs.renovatebot.com/renovate-schema.json",
        "extends": ["github>coopnorge/github-workflow-renovate"],
        "prHourlyLimit": 0,
        "packageRules": [
          {
            "matchPackageNames": ["github.com/coopnorge/mage", "example.com/appmod"],
            "groupName": "mixed runtime and mage",
            "groupSlug": "mixed-runtime-mage"
          }
        ]
      }
    `,
    'go.mod': dedent`
      module github.com/coopnorge/example

      go 1.27.3

      require (
      	example.com/appmod v1.0.0
      	github.com/coopnorge/mage v0.52.0
      )
    `,
    'magefiles/go.mod': dedent`
      module github.com/coopnorge/example/magefiles

      go 1.27.3

      require example.com/magetool v1.0.0
    `,
    Dockerfile: dedent`
      FROM golang:1.27.3@${goOld} AS builder
    `,
    'devtools/Dockerfile': dedent`
      FROM golang:1.27.3@${goOld} AS golang
      FROM curlimages/curl:8.10.0@${curlOld} AS curl
    `,
    'docker-compose/Dockerfile': dedent`
      FROM busybox:1.36.0@${busyboxOld}
    `,
    'docker-compose.yaml': dedent`
      services:
        redis:
          image: redis:7.2.0@${redisOld}
    `,
  },
  branches: {
    // Isolated path-matched updates -> skip-changelog:
    'renovate/example.com-magetool-1.x': {
      changes: {
        'magefiles/go.mod': [
          '-require example.com/magetool v1.0.0',
          '+require example.com/magetool v1.0.1',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'example.com/magetool', 'renovate', 'renovate:patch', 'skip-changelog'],
      },
    },
    'renovate/curlimages-curl-8.x': {
      changes: {
        'devtools/Dockerfile': [
          `-FROM curlimages/curl:8.10.0@${curlOld} AS curl`,
          `+FROM curlimages/curl:8.11.0@${curlNew} AS curl`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['curlimages/curl', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/busybox-1.x': {
      changes: {
        'docker-compose/Dockerfile': [
          `-FROM busybox:1.36.0@${busyboxOld}`,
          `+FROM busybox:1.37.0@${busyboxNew}`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['busybox', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/redis-7.x': {
      changes: {
        'docker-compose.yaml': [
          `-    image: redis:7.2.0@${redisOld}`,
          `+    image: redis:7.4.0@${redisNew}`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'redis', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },

    // Mixed PRs (skipped + non-skipped) -> must NOT get skip-changelog:
    'renovate/go-version': {
      changes: {
        Dockerfile: [
          `-FROM golang:1.27.3@${goOld} AS builder`,
          `+FROM golang:1.27.4@${goNew} AS builder`,
        ],
        'devtools/Dockerfile': [
          `-FROM golang:1.27.3@${goOld} AS golang`,
          `+FROM golang:1.27.4@${goNew} AS golang`,
        ],
        'go.mod': ['-go 1.27.3', '+go 1.27.4'],
        'magefiles/go.mod': ['-go 1.27.3', '+go 1.27.4'],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'go', 'renovate', 'renovate:patch'],
      },
    },
    'renovate/mixed-runtime-mage': {
      changes: {
        'go.mod': [
          '-\texample.com/appmod v1.0.0',
          '-\tgithub.com/coopnorge/mage v0.52.0',
          '+\texample.com/appmod v1.0.1',
          '+\tgithub.com/coopnorge/mage v0.53.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'example.com/appmod', 'renovate', 'renovate:minor'],
      },
    },
  },
};
