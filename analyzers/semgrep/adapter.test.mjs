import { describe, expect, it } from 'vitest';
import { notesOf, severityOf } from './adapter.mjs';

describe('semgrep analyzer', () => {
  it('never lets a low-confidence rule block', () => {
    expect(severityOf('ERROR', { confidence: 'HIGH' })).toBe('high');
    expect(severityOf('ERROR', { confidence: 'LOW' })).toBe('medium');
    expect(severityOf('INFO')).toBe('low');
  });

  it('collapses C# primary-constructor parse errors into one note', () => {
    const src = {
      'A.cs': 'namespace N { public class A(IUser u) : B<A>(u) { } }',
      'B.cs': 'public sealed class B<T>(int x) { }',
      'C.cs': 'public class C { void F( }',
    };
    const errors = [
      { path: 'A.cs', type: ['PartialParsing', []], message: 'Syntax error at line A.cs:1' },
      { path: 'A.cs', type: 'Syntax error', message: 'Syntax error at line A.cs:1' },
      { path: 'B.cs', type: 'Syntax error', message: 'Syntax error at line B.cs:1' },
      { path: 'C.cs', type: 'Syntax error', message: 'Syntax error at line C.cs:1' },
      { path: 'x.py', type: 'Timeout', message: 'Timeout' },
    ];
    expect(notesOf(errors, (p) => src[p])).toEqual([
      "semgrep can't parse C# primary constructors, so it skipped 2 file(s); Roslyn covers them: A.cs, B.cs",
      'C.cs Syntax error at line C.cs:1',
      'x.py Timeout',
    ]);
  });
});
