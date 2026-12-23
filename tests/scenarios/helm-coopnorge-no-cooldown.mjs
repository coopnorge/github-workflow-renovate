import { daysAgo, dedent } from '../lib/harness.mjs';
import { helmRepo } from '../lib/registries/helm.mjs';

// Internal coopnorge Helm charts hosted on GitHub Pages bypass the 14-day
// minimumReleaseAge cooldown (whether the repository URL has a trailing slash
// or not), while third-party HTTP Helm repositories still enforce it.
export default {
  description: 'updates internal coopnorge Helm charts immediately while holding third-party charts for minimumReleaseAge',
  http: {
    ...helmRepo('https://coopnorge.github.io/kubernetes-external-secrets', {
      'external-secrets-stores': {
        '2.0.2': daysAgo(60),
        '2.0.3': daysAgo(1),
      },
    }),
    ...helmRepo('https://coopnorge.github.io/kubernetes-helm-charts', {
      'config-connector': {
        '1.0.0': daysAgo(60),
        '1.0.1': daysAgo(1),
      },
    }),
    ...helmRepo('https://charts.external-secrets.io', {
      'external-secrets': {
        '0.16.1': daysAgo(60),
        '0.16.2': daysAgo(1),
      },
    }),
  },
  files: {
    'chart/Chart.yaml': dedent`
      apiVersion: v2
      name: example
      type: application
      version: 0.1.0
      appVersion: "1.0.0"

      dependencies:
        - name: external-secrets-stores
          version: 2.0.2
          repository: https://coopnorge.github.io/kubernetes-external-secrets/
        - name: config-connector
          version: 1.0.0
          repository: https://coopnorge.github.io/kubernetes-helm-charts
        - name: external-secrets
          version: 0.16.1
          repository: https://charts.external-secrets.io/
    `,
  },
  branches: {
    'renovate/config-connector-1.x': {
      changes: {
        'chart/Chart.yaml': [
          '-    version: 1.0.0',
          '+    version: 1.0.1',
        ],
      },
      pr: {
        title: 'chore(deps): update helm release config-connector to v1.0.1',
        state: 'merged',
      },
    },
    'renovate/external-secrets-stores-2.x': {
      changes: {
        'chart/Chart.yaml': [
          '-    version: 2.0.2',
          '+    version: 2.0.3',
        ],
      },
      pr: {
        title: 'chore(deps): update helm release external-secrets-stores to v2.0.3',
        state: 'merged',
      },
    },
  },
};
