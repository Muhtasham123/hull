import { measureLessonPage } from './page-size';

const PAGE = `
<script>document.title</script>
<script type="module" src="/_astro/page.A.js"></script>
<astro-island component-url="/_astro/Workspace.B.js" renderer-url="/_astro/client.C.js"
  props="{&quot;labId&quot;:[0,&quot;containers/ports&quot;],&quot;sceneId&quot;:[0,&quot;kernel&quot;]}">`;

const SCRIPTS: Readonly<Record<string, string>> = {
  '/_astro/page.A.js': 'import{a}from"./shared.D.js";',
  '/_astro/Workspace.B.js':
    'import"./shared.D.js";import(`./ports.lab.E.js`);import("./logs.lab.F.js");' +
    "import('./kernel-scene.G.js');import('./layers-scene.H.js');import('./editor.I.js')",
  '/_astro/client.C.js': 'export{x}from"./shared.D.js"',
  '/_astro/shared.D.js': 'export const a=1',
  '/_astro/ports.lab.E.js': 'import"./only-lab.J.js"',
  '/_astro/kernel-scene.G.js': '1',
  '/_astro/editor.I.js': '2',
  '/_astro/only-lab.J.js': '3',
};

function readScript(address: string): string {
  const code = SCRIPTS[address];
  if (code === undefined) {
    throw new Error(`${address} should not be read.`);
  }
  return code;
}

describe('measureLessonPage', () => {
  it('counts each file once, with the lab and the scene of this lesson only', () => {
    const { files, bytes } = measureLessonPage(PAGE, { readScript });

    expect(files.map(({ name }) => name).sort()).toEqual([
      ...Object.keys(SCRIPTS).sort(),
      'scripts inside the page',
    ]);
    expect(bytes).toBe(files.reduce((total, file) => total + file.bytes, 0));
  });

  it('counts a file that it does not know, because the page may load it', () => {
    const names = measureLessonPage(PAGE, { readScript }).files.map(({ name }) => name);
    expect(names).toContain('/_astro/editor.I.js');
  });

  it('does not take a page without scripts for a small one', () => {
    expect(() => measureLessonPage('<p>Text</p>', { readScript })).toThrow('loads no script');
  });
});
