// Builders for the `http` mocks of Terraform provider and module registries, used by scenarios.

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

/**
 * Public Terraform Registry (`registry.terraform.io`) responses for a provider,
 * as used by Renovate's terraform-provider datasource.
 *
 * @param {string} source provider source, e.g. `hashicorp/google`
 * @param {Record<string, string>} versions version -> release timestamp (ISO)
 */
export function publicTerraformProvider(source, versions) {
  const providerPath = source.replace(/^registry\.terraform\.io\//, '');
  const versionEntries = Object.entries(versions);
  return {
    [`https://registry.terraform.io/v2/providers/${providerPath}?include=provider-versions`]: {
      data: {
        id: providerPath,
        type: 'providers',
        attributes: {
          'full-name': providerPath,
        },
      },
      included: versionEntries.map(([version, publishedAt], index) => ({
        id: String(index + 1),
        type: 'provider-versions',
        attributes: {
          version,
          'published-at': publishedAt,
        },
      })),
    },
  };
}

/**
 * Public Terraform Registry (`registry.terraform.io`) responses for a module,
 * as used by Renovate's terraform-module datasource.
 *
 * @param {string} source module source, e.g. `terraform-google-modules/network/google`
 * @param {Record<string, string>} versions version -> release timestamp (ISO)
 */
export function publicTerraformModule(source, versions) {
  const modulePath = source.replace(/^registry\.terraform\.io\//, '');
  const versionEntries = Object.entries(versions);
  return {
    [`https://registry.terraform.io/v2/modules/${modulePath}?include=module-versions`]: {
      data: {
        id: modulePath,
        type: 'modules',
        attributes: {
          'full-name': modulePath,
        },
      },
      included: versionEntries.map(([version, publishedAt], index) => ({
        id: String(index + 1),
        type: 'module-versions',
        attributes: {
          version,
          'published-at': publishedAt,
        },
      })),
    },
  };
}
