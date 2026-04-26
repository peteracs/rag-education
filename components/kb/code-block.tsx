import { Code2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  id?: string;
  lang: string;
  code: string;
  caption?: string;
  className?: string;
};

/**
 * Tiny dependency-free syntax highlighter for the languages we ship in
 * articles (`python`, `typescript`/`javascript`, `bash`/`shell`, `text`).
 *
 * The regex-and-token approach is intentional: we want a pure server
 * component, no client JS for syntax, and "good enough" coverage for the
 * snippets in `lib/glossary.ts`. For anything more sophisticated (full
 * tree-sitter parsing, IDE-grade colouring) drop in Shiki or Prism on the
 * client.
 */
export function CodeBlock({ id, lang, code, caption, className }: Props) {
  const tokens = highlight(code, lang.toLowerCase());

  return (
    <figure id={id} className={cn('not-prose my-6 scroll-mt-24', className)}>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-3.5 py-2">
          <div className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            <Code2 className="size-3.5" aria-hidden="true" />
            <span>{lang || 'code'}</span>
          </div>
        </div>
        <pre className="kb-code">
          <code>
            {tokens.map((t, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: tokens are produced in deterministic order from a stable input string.
                key={i}
                className={t.cls ? `tok-${t.cls}` : undefined}
              >
                {t.text}
              </span>
            ))}
          </code>
        </pre>
      </div>
      {caption ? (
        <figcaption className="mt-2 text-center text-[0.8rem] italic text-muted-foreground">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

type Token = { text: string; cls?: 'kw' | 'str' | 'num' | 'com' | 'fn' | 'cls' };

const PY_KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
  'self',
  'cls',
  'print',
  'len',
  'range',
  'int',
  'str',
  'float',
  'list',
  'dict',
  'set',
  'tuple',
  'bool',
]);

const TS_KEYWORDS = new Set([
  'abstract',
  'any',
  'as',
  'async',
  'await',
  'boolean',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'declare',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'is',
  'keyof',
  'let',
  'new',
  'null',
  'number',
  'of',
  'private',
  'protected',
  'public',
  'readonly',
  'return',
  'satisfies',
  'static',
  'string',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'void',
  'while',
  'yield',
]);

function highlight(source: string, lang: string): Token[] {
  const language = (() => {
    if (lang === 'py' || lang === 'python') return 'python';
    if (
      lang === 'ts' ||
      lang === 'tsx' ||
      lang === 'js' ||
      lang === 'jsx' ||
      lang === 'typescript' ||
      lang === 'javascript'
    )
      return 'typescript';
    if (lang === 'bash' || lang === 'sh' || lang === 'shell') return 'bash';
    return 'text';
  })();

  if (language === 'text') return [{ text: source }];

  const out: Token[] = [];
  const len = source.length;
  let i = 0;

  const keywords = language === 'python' ? PY_KEYWORDS : TS_KEYWORDS;
  const lineComment = language === 'bash' ? '#' : language === 'python' ? '#' : '//';
  const blockCommentOpen = language === 'typescript' ? '/*' : null;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1] ?? '';

    // Block comment
    if (blockCommentOpen && ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const stop = end === -1 ? len : end + 2;
      out.push({ text: source.slice(i, stop), cls: 'com' });
      i = stop;
      continue;
    }

    // Line comment
    if (ch === lineComment[0] && (lineComment.length === 1 || next === lineComment[1])) {
      let j = i;
      while (j < len && source[j] !== '\n') j += 1;
      out.push({ text: source.slice(i, j), cls: 'com' });
      i = j;
      continue;
    }

    // Strings — single, double, and (Python) triple-quoted
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const triple = source.slice(i, i + 3) === quote + quote + quote;
      if (triple) {
        const close = source.indexOf(quote + quote + quote, i + 3);
        const stop = close === -1 ? len : close + 3;
        out.push({ text: source.slice(i, stop), cls: 'str' });
        i = stop;
        continue;
      }
      let j = i + 1;
      while (j < len) {
        const c = source[j];
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === quote || c === '\n') {
          j += c === quote ? 1 : 0;
          break;
        }
        j += 1;
      }
      out.push({ text: source.slice(i, j), cls: 'str' });
      i = j;
      continue;
    }

    // Template literals
    if (language === 'typescript' && ch === '`') {
      let j = i + 1;
      while (j < len && source[j] !== '`') {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        j += 1;
      }
      out.push({ text: source.slice(i, Math.min(j + 1, len)), cls: 'str' });
      i = Math.min(j + 1, len);
      continue;
    }

    // Numbers
    if (ch && /[0-9]/.test(ch)) {
      let j = i;
      while (j < len && /[0-9._a-fA-FxXoObB]/.test(source[j] ?? '')) j += 1;
      out.push({ text: source.slice(i, j), cls: 'num' });
      i = j;
      continue;
    }

    // Identifiers / keywords / call sites
    if (ch && /[A-Za-z_$]/.test(ch)) {
      let j = i;
      while (j < len && /[A-Za-z0-9_$]/.test(source[j] ?? '')) j += 1;
      const word = source.slice(i, j);
      if (keywords.has(word)) {
        out.push({ text: word, cls: 'kw' });
      } else if (j < len && source[j] === '(') {
        out.push({
          text: word,
          cls: /^[A-Z]/.test(word) ? 'cls' : 'fn',
        });
      } else if (/^[A-Z]/.test(word)) {
        out.push({ text: word, cls: 'cls' });
      } else {
        out.push({ text: word });
      }
      i = j;
      continue;
    }

    // Default — single character of punctuation / whitespace
    out.push({ text: ch ?? '' });
    i += 1;
  }

  return out;
}
