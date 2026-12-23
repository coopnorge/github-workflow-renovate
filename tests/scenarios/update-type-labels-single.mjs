import { daysAgo, dedent, sha } from '../lib/harness.mjs';
import { goproxy } from '../lib/registries/go.mjs';
import { osvAdvisory } from '../lib/registries/osv.mjs';
import { pypi } from '../lib/registries/python.mjs';

const oldMain = sha('shared-main-old');
const newMain = sha('shared-main-new');

// Single updates across ecosystems receive a namespaced `renovate:<updateType>`
// label (`renovate:patch`, `renovate:minor`, `renovate:major`, `renovate:digest`)
// under the unmodified default preset, so they never collide with bare
// `major`/`minor`/`patch` labels used by release-drafter.
export default {
  description: 'labels single updates with namespaced renovate:<updateType> across ecosystems',
  github: {
    'example/patchmod': {
      tags: [
        { name: 'v1.2.3', sha: sha('patchmod-v1.2.3'), date: daysAgo(200) },
        { name: 'v1.2.4', sha: sha('patchmod-v1.2.4'), date: daysAgo(60) },
      ],
    },
    'example/minormod': {
      tags: [
        { name: 'v1.2.0', sha: sha('minormod-v1.2.0'), date: daysAgo(200) },
        { name: 'v1.3.0', sha: sha('minormod-v1.3.0'), date: daysAgo(60) },
      ],
    },
    'example/vulnmod': {
      tags: [
        { name: 'v1.0.0', sha: sha('vulnmod-v1.0.0'), date: daysAgo(200) },
        { name: 'v1.0.1', sha: sha('vulnmod-v1.0.1'), date: daysAgo(1) },
      ],
    },
    'coopnorge/github-workflow-shared': {
      tags: [{ name: 'v1.4.0', sha: sha('shared-v1.4.0'), date: daysAgo(20) }],
      branches: [{ name: 'main', sha: newMain, date: daysAgo(1) }],
    },
  },
  http: {
    ...goproxy('example.com/patchmod', { 'v1.2.3': daysAgo(200), 'v1.2.4': daysAgo(60) }, { repo: 'example/patchmod' }),
    ...goproxy('example.com/minormod', { 'v1.2.0': daysAgo(200), 'v1.3.0': daysAgo(60) }, { repo: 'example/minormod' }),
    ...goproxy('example.com/vulnmod', { 'v1.0.0': daysAgo(200), 'v1.0.1': daysAgo(1) }, { repo: 'example/vulnmod' }),
    ...pypi('click', { '8.1.0': daysAgo(200), '9.0.0': daysAgo(60) }),
  },
  osv: {
    Go: [
      osvAdvisory({ id: 'GO-2026-9901', ecosystem: 'Go', name: 'example.com/vulnmod', fixed: '1.0.1', published: daysAgo(1) }),
    ],
  },
  files: {
    'go.mod': dedent`
      module github.com/coopnorge/example

      require (
      	example.com/patchmod v1.2.3
      	example.com/minormod v1.2.0
      	example.com/vulnmod v1.0.0
      )
    `,
    'pyproject.toml': dedent`
      [project]
      name = "app"
      version = "0.1.0"
      requires-python = ">=3.12"
      dependencies = [
        "click==8.1.0",
      ]
    `,
    '.github/workflows/notify.yaml': dedent`
      name: Notify
      on: push
      jobs:
        notify:
          uses: coopnorge/github-workflow-shared/.github/workflows/notify.yaml@${oldMain} # main
    `,
  },
  branches: {
    'renovate/example.com-patchmod-1.x': {
      changes: {
        'go.mod': [
          '-\texample.com/patchmod v1.2.3',
          '+\texample.com/patchmod v1.2.4',
        ],
      },
      pr: {
        title: 'chore(deps): update module example.com/patchmod to v1.2.4',
        state: 'merged',
        labels: ['dependencies', 'example.com/patchmod', 'renovate', 'renovate:patch'],
      },
    },
    'renovate/example.com-minormod-1.x': {
      changes: {
        'go.mod': [
          '-\texample.com/minormod v1.2.0',
          '+\texample.com/minormod v1.3.0',
        ],
      },
      pr: {
        title: 'chore(deps): update module example.com/minormod to v1.3.0',
        state: 'merged',
        labels: ['dependencies', 'example.com/minormod', 'renovate', 'renovate:minor'],
      },
    },
    'renovate/click-9.x': {
      changes: {
        'pyproject.toml': [
          '-  "click==8.1.0",',
          '+  "click==9.0.0",',
        ],
      },
      pr: {
        title: 'chore(deps): update dependency click to v9',
        state: 'open',
        labels: ['click', 'dependencies', 'renovate', 'renovate:major'],
      },
    },
    'renovate/coopnorge-github-workflow-shared-digest': {
      changes: {
        '.github/workflows/notify.yaml': [
          `-    uses: coopnorge/github-workflow-shared/.github/workflows/notify.yaml@${oldMain} # main`,
          `+    uses: coopnorge/github-workflow-shared/.github/workflows/notify.yaml@${newMain} # main`,
        ],
      },
      pr: {
        title: `chore(deps): update coopnorge/github-workflow-shared digest to ${newMain.slice(0, 7)}`,
        state: 'merged',
        labels: ['coopnorge/github-workflow-shared', 'dependencies', 'renovate', 'renovate:digest', 'skip-changelog'],
      },
    },
    'renovate/go-example.com-vulnmod-vulnerability': {
      changes: {
        'go.mod': [
          '-\texample.com/vulnmod v1.0.0',
          '+\texample.com/vulnmod v1.0.1',
        ],
      },
      pr: {
        title: 'chore(deps): update module example.com/vulnmod to v1.0.1 [security]',
        state: 'merged',
        labels: ['dependencies', 'example.com/vulnmod', 'renovate', 'renovate:patch'],
      },
    },
  },
};
