import { measureLessonPage } from './page-size';

const PAGE = `
<script>document.title</script>
<script type="module" src="/_astro/page.A.js"></script>
<astro-island component-url="/_astro/Workspace.B.js" renderer-url="/_astro/client.C.js"
  props="{&quot;labId&quot;:[0,&quot;containers/ports&quot;],&quot;sceneId&quot;:[0,&quot;kernel&quot;],&quot;dataNames&quot;:[1,[[0,&quot;nginx&quot;],[0,&quot;packages&quot;]]]}">`;

const SCRIPTS: Readonly<Record<string, string>> = {
  '/_astro/page.A.js': 'import{a}from"./shared.D.js";',
  '/_astro/Workspace.B.js':
    'import"./shared.D.js";import(`./ports.lab.E.js`);import("./logs.lab.F.js");' +
    "import('./kernel-scene.G.js');import('./layers-scene.H.js');import('./editor.I.js');import('./CodeEditor.Z.js');" +
    "import('./nginx.data.K.js');import('./redis.data.L.js');import('./packages.data.M.js')",
  '/_astro/client.C.js': 'export{x}from"./shared.D.js"',
  '/_astro/shared.D.js': 'export const a=1',
  '/_astro/ports.lab.E.js': 'import"./only-lab.J.js"',
  '/_astro/kernel-scene.G.js': '1',
  '/_astro/editor.I.js': '2',
  '/_astro/only-lab.J.js': '3',
  '/_astro/nginx.data.K.js': '4',
  '/_astro/packages.data.M.js': '5',
};

function readScript(address: string): string {
  const code = SCRIPTS[address];
  if (code === undefined) {
    throw new Error(`${address} should not be read.`);
  }
  return code;
}

describe('measureLessonPage', () => {
  it('counts each file once, with the lab, the scene and the data of this lesson only', () => {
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

  it('does not accept a page that hides which data it needs', () => {
    const page = PAGE.replace('dataNames', 'other');
    expect(() => measureLessonPage(page, { readScript })).toThrow('does not say its "dataNames"');
  });

  it('does not take a page without scripts for a small one', () => {
    const page = `<div ${/props="[^"]+"/.exec(PAGE)?.[0] ?? ''}>Text</div>`;
    expect(() => measureLessonPage(page, { readScript })).toThrow('loads no script');
  });
});
