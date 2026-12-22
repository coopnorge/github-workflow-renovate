// Builders for the `http` mocks of Docker Hub, used by scenarios.
import { createHash } from 'node:crypto';

/** Deterministic fake image digest (`sha256:...`), so expectations can refer to it by label. */
export function imageDigest(label) {
  return `sha256:${createHash('sha256').update(label).digest('hex')}`;
}

/**
 * Docker Hub responses for an image (`library/<image>` or `<namespace>/<image>`),
 * as used by Renovate's docker datasource. Docker Hub dates a tag by when it was
 * last pushed, not by when the version was released. Every tag is a multi-arch
 * image, so Renovate takes the new digest from the Docker Hub tag list.
 *
 * @param {string} image image name, such as `golang` or `renovate/renovate`
 * @param {Record<string, { pushed: string, digest: string }>} tags tag -> last
 *   push time (ISO timestamp) and digest of the image index
 */
export function dockerHubImage(image, tags) {
  const repository = image.includes('/') ? image : `library/${image}`;
  const registry = `https://index.docker.io/v2/${repository}`;
  const results = Object.entries(tags)
    .map(([name, { pushed, digest }], index) => ({
      id: index + 1,
      name,
      last_updated: pushed,
      tag_last_pushed: pushed,
      digest,
      images: [{ architecture: 'amd64', digest: imageDigest(`${image}:${name}/amd64`) }],
    }))
    .sort((a, b) => b.last_updated.localeCompare(a.last_updated));
  return {
    'https://index.docker.io/v2/': {},
    [`https://hub.docker.com/v2/repositories/${repository}/tags?page_size=1000&ordering=last_updated`]:
      { count: results.length, next: null, results },
    ...Object.fromEntries(Object.entries(tags).flatMap(([name, { digest }]) => [
      [`HEAD ${registry}/manifests/${digest}`, {
        headers: { 'content-type': 'application/vnd.oci.image.index.v1+json', 'docker-content-digest': digest },
        body: '',
      }],
      // No image labels, so no source repository and no release notes.
      [`${registry}/manifests/${name}`, { status: 404, body: { errors: [{ code: 'MANIFEST_UNKNOWN' }] } }],
    ])),
  };
}

/**
 * OCI registry v2 responses (such as GHCR or Artifact Registry) for an image.
 *
 * @param {string} host registry hostname, such as `ghcr.io`
 * @param {string} repository repository path, such as `coopnorge/engineering-docker-images/e0/techdocs`
 * @param {Record<string, { digest: string }>} tags tag -> digest of the manifest
 * @param {string[]} [extraDigests] additional digests (such as the currently pinned digest) to answer HEAD requests for
 */
export function ociImage(host, repository, tags, extraDigests = []) {
  const base = `https://${host}/v2/${repository}`;
  return {
    [`https://${host}/v2/`]: {},
    [`${base}/tags/list?n=10000`]: { name: repository, tags: Object.keys(tags) },
    [`${base}/tags/list`]: { name: repository, tags: Object.keys(tags) },
    ...Object.fromEntries(extraDigests.map((digest) => [
      `HEAD ${base}/manifests/${digest}`, {
        headers: { 'content-type': 'application/vnd.oci.image.index.v1+json', 'docker-content-digest': digest },
        body: '',
      },
    ])),
    ...Object.fromEntries(Object.entries(tags).flatMap(([name, { digest }]) => [
      [`HEAD ${base}/manifests/${name}`, {
        headers: { 'content-type': 'application/vnd.oci.image.index.v1+json', 'docker-content-digest': digest },
        body: '',
      }],
      [`${base}/manifests/${name}`, {
        headers: { 'content-type': 'application/vnd.oci.image.index.v1+json', 'docker-content-digest': digest },
        body: { schemaVersion: 2, mediaType: 'application/vnd.oci.image.index.v1+json', manifests: [] },
      }],
      [`HEAD ${base}/manifests/${digest}`, {
        headers: { 'content-type': 'application/vnd.oci.image.index.v1+json', 'docker-content-digest': digest },
        body: '',
      }],
    ])),
  };
}

/**
 * OCI/Docker Registry v2 responses for a repository on a custom registry host
 * (such as Google Artifact Registry `europe-docker.pkg.dev`).
 *
 * @param {string} host registry hostname, such as `europe-docker.pkg.dev`
 * @param {string} repository repository path, such as `helmbasecharts-shared-5ebb/coop-helm-charts/coop-app-chart`
 * @param {string[]} tags list of tags returned by `/v2/<repository>/tags/list`
 */
export function ociRegistryTags(host, repository, tags) {
  const base = `https://${host}/v2/${repository}`;
  return {
    [`https://${host}/v2/`]: {},
    [`${base}/tags/list?n=10000`]: { name: repository, tags },
    ...Object.fromEntries(tags.map((tag) => [
      // No OCI annotations, so no source repository and no release notes.
      `${base}/manifests/${tag}`,
      { status: 404, body: { errors: [{ code: 'MANIFEST_UNKNOWN' }] } },
    ])),
  };
}
