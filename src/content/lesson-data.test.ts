import { findLessonData, readLessonCommands } from './lesson-data';

describe('findLessonData', () => {
  it('reads the commands of a lesson in order', () => {
    const mdx = '<CommandBlock command="docker ps" />\n\n<CommandBlock command="ls" />';
    expect(readLessonCommands(mdx)).toEqual(['docker ps', 'ls']);
  });

  it('finds what the commands and the lab need, and nothing else', async () => {
    const mdx = '<CommandBlock command="docker run --help" />';
    expect(await findLessonData('foundations/first-container', '')).toEqual([]);
    expect(await findLessonData('foundations/first-container', mdx)).toEqual(['help-texts']);
    expect(await findLessonData('containers/ports', '')).toEqual(['nginx-alpine']);
  });

  it('needs nothing for a lesson without a lab', async () => {
    expect(await findLessonData(null, '')).toEqual([]);
  });
});
