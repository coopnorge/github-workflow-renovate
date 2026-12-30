import { dedent } from '../lib/harness.mjs';
import { ociRegistryTags } from '../lib/registries/docker.mjs';

// OCI Helm charts use the docker datasource, whose default docker versioning
// treats prerelease suffixes like `-alpha.357.1308` as incompatible image
// variants. With semver versioning and stable-only allowedVersions, a chart
// temporarily pinned to an alpha build updates to the latest stable release
// while newer alpha builds are skipped for both alpha and stable charts.
export default {
  description: 'updates coop helm base charts from alpha and stable versions to latest stable only',
  http: {
    ...ociRegistryTags(
      'europe-docker.pkg.dev',
      'helmbasecharts-shared-5ebb/coop-helm-charts/coop-app-chart',
      [
        '0.50.0',
        '0.50.1-alpha.357.1308',
        '0.50.1',
        '0.51.0',
        '0.52.2',
        '0.52.3-alpha.393.1461',
        '0.53.0-alpha.400.1500',
        '1.0.0-alpha.401.1501',
      ],
    ),
    ...ociRegistryTags(
      'europe-docker.pkg.dev',
      'helmbasecharts-shared-5ebb/coop-helm-charts/coop-job-chart',
      [
        '0.14.0',
        '0.14.2',
        '0.14.3-alpha.100.200',
        '0.15.0-alpha.101.201',
        '1.0.0-alpha.102.202',
      ],
    ),
  },
  files: {
    'infrastructure/kubernetes/helm/example/Chart.yaml': dedent`
      apiVersion: v2
      name: example
      type: application
      version: 0.1.0
      appVersion: "1.0.0"

      dependencies:
        - name: coop-app-chart
          version: 0.50.1-alpha.357.1308
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: example
        - name: coop-job-chart
          version: 0.14.0
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: example-job
    `,
  },
  branches: {
    'renovate/coop-helm-charts': {
      changes: {
        'infrastructure/kubernetes/helm/example/Chart.yaml': [
          '-    version: 0.50.1-alpha.357.1308',
          '+    version: 0.52.2',
          '-    version: 0.14.0',
          '+    version: 0.14.2',
        ],
      },
      pr: {
        title: 'chore(deps): update coopnorge helm base charts',
        state: 'merged',
      },
    },
  },
};
