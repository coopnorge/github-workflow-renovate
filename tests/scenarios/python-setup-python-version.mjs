import { daysAgo, dedent, sha } from '../lib/harness.mjs';

const setupPythonV6 = sha('setup-python-v6.0.0');

// python.json5: the `python-version` input of actions/setup-python is not updated.
// A new minor python can lack wheels for compiled dependencies and break CI.
export default {
  description: 'does not update the setup-python python-version input',
  github: {
    'actions/setup-python': {
      tags: [{ name: 'v6.0.0', sha: setupPythonV6, date: daysAgo(60) }],
    },
    'actions/python-versions': {
      releases: [
        { name: '3.12.10-1', date: daysAgo(120) },
        { name: '3.15.2-1', date: daysAgo(30) },
      ],
    },
  },
  files: {
    '.github/workflows/ci.yaml': dedent`
      name: CI
      on: push
      jobs:
        lint:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/setup-python@${setupPythonV6} # v6.0.0
              with:
                python-version: '3.12'
    `,
  },
  branches: {},
};
