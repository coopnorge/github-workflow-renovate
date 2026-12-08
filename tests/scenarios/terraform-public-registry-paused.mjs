import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import {
  publicTerraformModule,
  publicTerraformProvider,
  spaceliftModule,
} from '../lib/registries/terraform.mjs';

const old = daysAgo(60);
const recent = daysAgo(20);

// #370: Temporarily pause Renovate updates for Terraform providers and modules
// from the public Terraform registry (registry.terraform.io), while continuing
// to update private Spacelift modules (`spacelift.io/...`).
export default {
  description: 'pauses updates for public Terraform registry providers and modules while still updating Spacelift modules',
  github: {
    'coopnorge/terraform-google-gke-cluster': {
      tags: [
        { name: 'v1.12.0', sha: sha('gke-v1.12.0'), date: old },
        { name: 'v1.12.1', sha: sha('gke-v1.12.1'), date: daysAgo(1) },
      ],
      releases: [
        {
          name: 'v1.12.1',
          date: daysAgo(1),
          body: '## What\'s Changed\n- fix cluster node pool config (#320)',
        },
      ],
    },
  },
  http: {
    ...publicTerraformProvider('hashicorp/google', { '6.0.0': old, '6.1.0': recent }),
    ...publicTerraformProvider('hashicorp/google-beta', { '6.0.0': old, '6.1.0': recent }),
    ...publicTerraformProvider('registry.terraform.io/hashicorp/random', { '3.6.0': old, '3.7.0': recent }),
    ...publicTerraformProvider('spacelift-io/spacelift', { '1.15.0': old, '1.16.0': recent }),
    ...publicTerraformModule('terraform-google-modules/network/google', { '9.0.0': old, '9.1.0': recent }),
    ...publicTerraformModule('registry.terraform.io/terraform-google-modules/iam/google', { '7.7.0': old, '7.8.0': recent }),
    ...spaceliftModule('spacelift.io/coopnorge/gke-cluster/google', ['1.12.0', '1.12.1']),
  },
  files: {
    'main.tf': dedent`
      terraform {
        required_providers {
          google = {
            source  = "hashicorp/google"
            version = "6.0.0"
          }
          google-beta = {
            source  = "hashicorp/google-beta"
            version = "6.0.0"
          }
          random = {
            source  = "registry.terraform.io/hashicorp/random"
            version = "3.6.0"
          }
          spacelift = {
            source  = "spacelift-io/spacelift"
            version = "1.15.0"
          }
        }
      }

      module "vpc" {
        source  = "terraform-google-modules/network/google"
        version = "9.0.0"
      }

      module "subnets" {
        source  = "terraform-google-modules/network/google//modules/subnets"
        version = "9.0.0"
      }

      module "iam" {
        source  = "registry.terraform.io/terraform-google-modules/iam/google"
        version = "7.7.0"
      }

      module "cluster" {
        source  = "spacelift.io/coopnorge/gke-cluster/google"
        version = "1.12.0"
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
      },
    },
  },
};
