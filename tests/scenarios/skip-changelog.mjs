import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { dockerHubImage, imageDigest, ociImage } from '../lib/registries/docker.mjs';
import { goproxy } from '../lib/registries/go.mjs';

const checkoutV410 = sha('checkout-v4.1.0');
const checkoutV420 = sha('checkout-v4.2.0');
const mageV052 = sha('mage-v0.52.0');
const mageV053 = sha('mage-v0.53.0');
const techdocsOld = imageDigest('techdocs:old');
const techdocsNew = imageDigest('techdocs:new');
const k8sOld = imageDigest('devtools-kubernetes-v1beta1:old');
const k8sNew = imageDigest('devtools-kubernetes-v1beta1:new');
const tfOld = imageDigest('devtools-terraform-v1beta1:old');
const tfNew = imageDigest('devtools-terraform-v1beta1:new');
const alpineOld = imageDigest('alpine:3.20');
const alpineNew = imageDigest('alpine:3.21');

// In a regular service/library repository (not named github-workflow* or
// github-action*), updates to Coop workflows, third-party GitHub Actions,
// internal devtool images, coopnorge/mage, magefile/mage, and environment-
// specific Helm values files all receive `skip-changelog`. Runtime Go modules,
// production Dockerfile images, and base Helm values.yaml do NOT.
export default {
  description: 'adds skip-changelog to non-product updates in regular repositories while keeping runtime deps in the changelog',
  github: {
    'actions/checkout': {
      tags: [
        { name: 'v4.1.0', sha: checkoutV410, date: daysAgo(200) },
        { name: 'v4.2.0', sha: checkoutV420, date: daysAgo(60) },
      ],
    },
    'coopnorge/github-workflow-renovate': {
      tags: [
        { name: 'v0.30.0', sha: sha('renovate-wf-v0.30.0'), date: daysAgo(60) },
        { name: 'v0.31.0', sha: sha('renovate-wf-v0.31.0'), date: daysAgo(1) },
      ],
    },
    'coopnorge/mage': {
      tags: [
        { name: 'v0.52.0', sha: mageV052, date: daysAgo(60) },
        { name: 'v0.53.0', sha: mageV053, date: daysAgo(1) },
      ],
    },
    'magefile/mage': {
      tags: [
        { name: 'v1.15.0', sha: sha('magefile-v1.15.0'), date: daysAgo(200) },
        { name: 'v1.16.0', sha: sha('magefile-v1.16.0'), date: daysAgo(60) },
      ],
    },
    'example/appmod': {
      tags: [
        { name: 'v1.0.0', sha: sha('appmod-v1.0.0'), date: daysAgo(200) },
        { name: 'v1.1.0', sha: sha('appmod-v1.1.0'), date: daysAgo(60) },
      ],
    },
  },
  http: {
    ...goproxy('github.com/coopnorge/mage', { 'v0.52.0': daysAgo(60), 'v0.53.0': daysAgo(1) }, { repo: 'coopnorge/mage' }),
    ...goproxy('github.com/magefile/mage', { 'v1.15.0': daysAgo(200), 'v1.16.0': daysAgo(60) }, { repo: 'magefile/mage' }),
    ...goproxy('example.com/appmod', { 'v1.0.0': daysAgo(200), 'v1.1.0': daysAgo(60) }, { repo: 'example/appmod' }),
    ...ociImage('ghcr.io', 'coopnorge/engineering-docker-images/e0/techdocs', {
      latest: { digest: techdocsNew },
    }, [techdocsOld]),
    ...ociImage('ghcr.io', 'coopnorge/engineering-docker-images/e0/devtools-kubernetes-v1beta1', {
      latest: { digest: k8sNew },
    }, [k8sOld]),
    ...ociImage('ghcr.io', 'coopnorge/engineering-docker-images/e0/devtools-terraform-v1beta1', {
      latest: { digest: tfNew },
    }, [tfOld]),
    ...dockerHubImage('alpine', {
      '3.20': { pushed: daysAgo(200), digest: alpineOld },
      '3.21': { pushed: daysAgo(60), digest: alpineNew },
    }),
    ...dockerHubImage('nginx', {
      '1.26.0': { pushed: daysAgo(200), digest: imageDigest('nginx:1.26.0') },
      '1.27.0': { pushed: daysAgo(60), digest: imageDigest('nginx:1.27.0') },
    }),
    ...dockerHubImage('caddy', {
      '2.8.0': { pushed: daysAgo(200), digest: imageDigest('caddy:2.8.0') },
      '2.9.0': { pushed: daysAgo(60), digest: imageDigest('caddy:2.9.0') },
    }),
    ...dockerHubImage('haproxy', {
      '3.0.0': { pushed: daysAgo(200), digest: imageDigest('haproxy:3.0.0') },
      '3.1.0': { pushed: daysAgo(60), digest: imageDigest('haproxy:3.1.0') },
    }),
    ...dockerHubImage('traefik', {
      '3.1.0': { pushed: daysAgo(200), digest: imageDigest('traefik:3.1.0') },
      '3.2.0': { pushed: daysAgo(60), digest: imageDigest('traefik:3.2.0') },
    }),
  },
  files: {
    '.github/renovate.json5': dedent`
      {
        "$schema": "https://docs.renovatebot.com/renovate-schema.json",
        "extends": ["github>coopnorge/github-workflow-renovate"],
        "prHourlyLimit": 0
      }
    `,
    'go.mod': dedent`
      module github.com/coopnorge/example-service

      require (
      	example.com/appmod v1.0.0
      	github.com/coopnorge/mage v0.52.0
      	github.com/magefile/mage v1.15.0
      )
    `,
    Dockerfile: dedent`
      FROM alpine:3.20@${alpineOld}
    `,
    // Use a non-devtools path to verify the docker.json5 package rule
    // independently from the devtools/ path rule.
    'custom/tools.Dockerfile': dedent`
      FROM ghcr.io/coopnorge/engineering-docker-images/e0/techdocs:latest@${techdocsOld} AS techdocs
      FROM ghcr.io/coopnorge/engineering-docker-images/e0/devtools-kubernetes-v1beta1:latest@${k8sOld} AS k8s
      FROM ghcr.io/coopnorge/engineering-docker-images/e0/devtools-terraform-v1beta1:latest@${tfOld} AS tf
    `,
    '.github/workflows/ci.yaml': dedent`
      name: CI
      on: push
      jobs:
        test:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/checkout@${checkoutV410} # v4.1.0
        mage:
          uses: coopnorge/mage/.github/workflows/goapp.yaml@${mageV052} # v0.52.0
        renovate:
          uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@v0.30.0
    `,
    'helm/values.yaml': dedent`
      image:
        registry: docker.io
        repository: library/nginx
        tag: "1.26.0"
    `,
    'helm/values-staging.yaml': dedent`
      image:
        registry: docker.io
        repository: library/caddy
        tag: "2.8.0"
    `,
    'helm/values-production.yaml': dedent`
      image:
        registry: docker.io
        repository: library/haproxy
        tag: "3.0.0"
    `,
    'helm/values-multigwdev.yaml': dedent`
      image:
        registry: docker.io
        repository: library/traefik
        tag: "3.1.0"
    `,
  },
  branches: {
    // Non-skipped runtime / product dependencies:
    'renovate/example.com-appmod-1.x': {
      changes: {
        'go.mod': [
          '-\texample.com/appmod v1.0.0',
          '+\texample.com/appmod v1.1.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'example.com/appmod', 'renovate', 'renovate:minor'],
      },
    },
    'renovate/alpine-3.x': {
      changes: {
        Dockerfile: [
          `-FROM alpine:3.20@${alpineOld}`,
          `+FROM alpine:3.21@${alpineNew}`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['alpine', 'dependencies', 'renovate', 'renovate:minor'],
      },
    },
    // Base values.yaml stays in the changelog:
    'renovate/docker.io-library-nginx-1.x': {
      changes: {
        'helm/values.yaml': [
          '-  tag: "1.26.0"',
          '+  tag: "1.27.0"',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'docker.io/library/nginx', 'renovate', 'renovate:minor'],
      },
    },

    // Skipped dependencies:
    'renovate/actions-checkout-4.x': {
      changes: {
        '.github/workflows/ci.yaml': [
          `-      - uses: actions/checkout@${checkoutV410} # v4.1.0`,
          `+      - uses: actions/checkout@${checkoutV420} # v4.2.0`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['actions/checkout', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/coopnorge-github-workflow-renovate-0.x': {
      changes: {
        '.github/workflows/ci.yaml': [
          '-    uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@v0.30.0',
          '+    uses: coopnorge/github-workflow-renovate/.github/workflows/renovate.yaml@v0.31.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/github-workflow-renovate', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/coopnorge-mage': {
      changes: {
        '.github/workflows/ci.yaml': [
          `-    uses: coopnorge/mage/.github/workflows/goapp.yaml@${mageV052} # v0.52.0`,
          `+    uses: coopnorge/mage/.github/workflows/goapp.yaml@${mageV053} # v0.53.0`,
        ],
        'go.mod': [
          '-\tgithub.com/coopnorge/mage v0.52.0',
          '+\tgithub.com/coopnorge/mage v0.53.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['coopnorge/mage', 'dependencies', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/github.com-magefile-mage-1.x': {
      changes: {
        'go.mod': [
          '-\tgithub.com/magefile/mage v1.15.0',
          '+\tgithub.com/magefile/mage v1.16.0',
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'github.com/magefile/mage', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/engineering-docker-images': {
      changes: {
        'custom/tools.Dockerfile': [
          `-FROM ghcr.io/coopnorge/engineering-docker-images/e0/techdocs:latest@${techdocsOld} AS techdocs`,
          `-FROM ghcr.io/coopnorge/engineering-docker-images/e0/devtools-kubernetes-v1beta1:latest@${k8sOld} AS k8s`,
          `-FROM ghcr.io/coopnorge/engineering-docker-images/e0/devtools-terraform-v1beta1:latest@${tfOld} AS tf`,
          `+FROM ghcr.io/coopnorge/engineering-docker-images/e0/techdocs:latest@${techdocsNew} AS techdocs`,
          `+FROM ghcr.io/coopnorge/engineering-docker-images/e0/devtools-kubernetes-v1beta1:latest@${k8sNew} AS k8s`,
          `+FROM ghcr.io/coopnorge/engineering-docker-images/e0/devtools-terraform-v1beta1:latest@${tfNew} AS tf`,
        ],
      },
      pr: {
        state: 'merged',
        labels: ['dependencies', 'ghcr.io/coopnorge/engineering-docker-images/e0/dev', 'renovate', 'renovate:digest', 'skip-changelog'],
      },
    },
    'helm/staging/docker.io-library-caddy-2.x': {
      changes: {
        'helm/values-staging.yaml': [
          '-  tag: "2.8.0"',
          '+  tag: "2.9.0"',
        ],
      },
      pr: {
        state: 'open',
        labels: ['dependencies', 'docker.io/library/caddy', 'renovate', 'renovate:minor', 'skip-changelog', 'staging'],
      },
    },
    'helm/production/docker.io-library-haproxy-3.x': {
      changes: {
        'helm/values-production.yaml': [
          '-  tag: "3.0.0"',
          '+  tag: "3.1.0"',
        ],
      },
      pr: {
        state: 'open',
        labels: ['dependencies', 'docker.io/library/haproxy', 'production', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
    'renovate/docker.io-library-traefik-3.x': {
      changes: {
        'helm/values-multigwdev.yaml': [
          '-  tag: "3.1.0"',
          '+  tag: "3.2.0"',
        ],
      },
      pr: {
        state: 'open',
        labels: ['dependencies', 'docker.io/library/traefik', 'renovate', 'renovate:minor', 'skip-changelog'],
      },
    },
  },
};
