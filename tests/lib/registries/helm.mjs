// Builders for the `http` mocks of Helm chart repositories, used by scenarios.
import { stringify } from 'yaml';

/**
 * Helm repository `index.yaml` response, as used by Renovate's helm datasource.
 *
 * @param {string} repoUrl base URL of the Helm repository (with or without trailing slash)
 * @param {Record<string, Record<string, string>>} charts chart name -> { version: created ISO timestamp }
 */
export function helmRepo(repoUrl, charts) {
  const baseUrl = repoUrl.replace(/\/+$/, '');
  const entries = Object.fromEntries(
    Object.entries(charts).map(([name, versions]) => [
      name,
      Object.entries(versions).map(([version, created]) => ({
        apiVersion: 'v2',
        appVersion: version,
        created,
        name,
        urls: [`${baseUrl}/${name}-${version}.tgz`],
        version,
      })),
    ]),
  );
  return {
    [`${baseUrl}/index.yaml`]: {
      headers: { 'content-type': 'application/yaml' },
      body: stringify({ apiVersion: 'v1', entries }),
    },
  };
}
