/* What pip prints, copied from docs/real-output/25-run-in-a-build.md. */

export const ROOT_WARNING =
  "WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.";

export const NEW_VERSION_NOTICE = [
  '',
  '[notice] A new release of pip is available: 26.3 -> 26.3.1',
  '[notice] To update, run: pip install --upgrade pip',
];

/** What "pip install flask" prints while it works, with the version and the source to fill in. */
const INSTALL_LOG = `
Collecting flask
  Downloading flask-3.1.3-py3-none-any.whl.metadata (3.2 kB)
Collecting blinker>=1.9.0 (from flask)
  Downloading blinker-1.9.0-py3-none-any.whl.metadata (1.6 kB)
Collecting click>=8.1.3 (from flask)
  Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
Collecting itsdangerous>=2.2.0 (from flask)
  Downloading itsdangerous-2.2.0-py3-none-any.whl.metadata (1.9 kB)
Collecting jinja2>=3.1.2 (from flask)
  Downloading jinja2-3.1.6-py3-none-any.whl.metadata (2.9 kB)
Collecting markupsafe>=2.1.1 (from flask)
  Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl.metadata (2.7 kB)
Collecting werkzeug>=3.1.0 (from flask)
  Downloading werkzeug-3.1.9-py3-none-any.whl.metadata (4.1 kB)
Downloading flask-3.1.3-py3-none-any.whl (103 kB)
Downloading blinker-1.9.0-py3-none-any.whl (8.5 kB)
Downloading click-8.5.1-py3-none-any.whl (126 kB)
Downloading itsdangerous-2.2.0-py3-none-any.whl (16 kB)
Downloading jinja2-3.1.6-py3-none-any.whl (134 kB)
Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl (23 kB)
Downloading werkzeug-3.1.9-py3-none-any.whl (228 kB)
Installing collected packages: markupsafe, itsdangerous, click, blinker, werkzeug, jinja2, flask
`;

/** The version that "pip install flask" gets when it is not told which one. */
const RECORDED_VERSION = '3.1.3';

export function flaskInstallLines(version: string, wanted: string): string[] {
  return INSTALL_LOG.trim()
    .replace('Collecting flask\n', `Collecting ${wanted}\n`)
    .replaceAll('(from flask)', `(from ${wanted.replace(' (from ', '->').replace(/\)$/, '')})`)
    .replaceAll(RECORDED_VERSION, version)
    .split('\n');
}

export function flaskInstalledLine(version: string): string {
  return `Successfully installed blinker-1.9.0 click-8.5.1 flask-${version} itsdangerous-2.2.0 jinja2-3.1.6 markupsafe-3.0.4 werkzeug-3.1.9`;
}
