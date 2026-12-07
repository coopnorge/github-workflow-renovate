// Builders for the `http` mocks of Terraform module registries, used by scenarios.

/**
 * Terraform Module Registry Protocol responses for a private Spacelift module,
 * as used by Renovate's terraform-module datasource. Spacelift does not return
 * a `source` URL in its `/versions` payload.
 *
 * @param {string} source module source, e.g. `spacelift.io/coopnorge/gke-cluster/google`
 * @param {string[]} versions available module versions, e.g. `['1.12.0', '1.12.1']`
 */
export function spaceliftModule(source, versions) {
  const [host, ...rest] = source.split('/');
  const modulePath = rest.join('/');
  return {
    [`https://${host}/.well-known/terraform.json`]: {
      'modules.v1': '/registry/modules/v1/',
    },
    [`https://${host}/registry/modules/v1/${modulePath}/versions`]: {
      modules: [
        {
          versions: versions.map((version) => ({ version })),
        },
      ],
    },
  };
}
