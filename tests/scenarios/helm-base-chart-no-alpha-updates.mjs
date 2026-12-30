import { dedent } from '../lib/harness.mjs';
import { ociRegistryTags } from '../lib/registries/docker.mjs';

// Coop helm base charts must never be updated to alpha (or other prerelease)
// versions, whether a chart is currently on a stable release or temporarily
// pinned to an alpha build (including one whose tag has been pruned from the
// registry).
//
// In particular, Renovate's default `ignoreUnstable` still allows prerelease
// upgrades within the same major.minor.patch (e.g. `0.52.3-alpha.394.1462` ->
// `0.52.3-alpha.395.1463`) when the current version is unstable or missing from
// the registry. `allowedVersions: "/^\\d+\\.\\d+\\.\\d+$/"` in docker.json5
// must prevent all such updates across patch, minor, and major prereleases.
export default {
  description: 'never updates coop helm base charts to alpha versions',
  http: {
    ...ociRegistryTags(
      'europe-docker.pkg.dev',
      'helmbasecharts-shared-5ebb/coop-helm-charts/coop-app-chart',
      [
        '0.52.0',
        '0.52.2',
        '0.52.3-alpha.394.1462',
        '0.52.3-alpha.395.1463',
        '0.52.3-rc.1',
        '0.52.4-alpha.396.1464',
        '0.53.0-alpha.400.1500',
        '1.0.0-alpha.401.1501',
      ],
    ),
    ...ociRegistryTags(
      'europe-docker.pkg.dev',
      'helmbasecharts-shared-5ebb/coop-helm-charts/coop-job-chart',
      [
        '1.1.0',
        '1.2.0',
        '1.2.1-alpha.100.200',
        '1.2.1-alpha.101.201',
        '1.3.0-alpha.102.202',
        '2.0.0-alpha.103.203',
      ],
    ),
    ...ociRegistryTags(
      'europe-docker.pkg.dev',
      'helmbasecharts-shared-5ebb/coop-helm-charts/coop-library-chart',
      [
        '0.3.0',
        // Note: 0.3.1-alpha.50.100 is intentionally absent (pruned PR tag).
        '0.3.1-alpha.51.101',
        '0.4.0-alpha.52.102',
        '1.0.0-alpha.53.103',
      ],
    ),
  },
  files: {
    'infrastructure/kubernetes/helm/stable/Chart.yaml': dedent`
      apiVersion: v2
      name: stable-example
      type: application
      version: 0.1.0
      appVersion: "1.0.0"

      dependencies:
        - name: coop-app-chart
          version: 0.52.2
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: app
        - name: coop-job-chart
          version: 1.2.0
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: job
    `,
    'infrastructure/kubernetes/helm/alpha/Chart.yaml': dedent`
      apiVersion: v2
      name: alpha-example
      type: application
      version: 0.1.0
      appVersion: "1.0.0"

      dependencies:
        - name: coop-app-chart
          version: 0.52.3-alpha.394.1462
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: app
        - name: coop-job-chart
          version: 1.2.1-alpha.100.200
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: job
        - name: coop-library-chart
          version: 0.3.1-alpha.50.100
          repository: "oci://europe-docker.pkg.dev/helmbasecharts-shared-5ebb/coop-helm-charts"
          alias: library
    `,
  },
  branches: {},
};
