import { execFile } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
const SOURCE_EXTENSIONS = new Set([
    '.c', '.cc', '.cpp', '.cs', '.css', '.go', '.h', '.hpp', '.html', '.java', '.js', '.jsx', '.json', '.kt', '.kts',
    '.lua', '.md', '.php', '.py', '.rb', '.rs', '.scss', '.sh', '.sql', '.svelte', '.swift', '.toml', '.ts', '.tsx',
    '.vue', '.xml', '.yaml', '.yml', '.zsh',
]);
const IGNORED_DIRECTORIES = new Set([
    '.git', '.hg', '.svn', '.next', '.nuxt', '.turbo', '.venv', 'build', 'coverage', 'dist', 'node_modules', 'target', 'venv',
]);
function runGit(cwd, args) {
    return new Promise((resolvePromise, reject) => {
        execFile('git', [...args], { cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }, (error, stdout) => {
            if (error !== null)
                reject(error);
            else
                resolvePromise(stdout);
        });
    });
}
async function fallbackFiles(root, directory = root, output = []) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (entry.isDirectory() && IGNORED_DIRECTORIES.has(entry.name))
            continue;
        const absolute = join(directory, entry.name);
        if (entry.isDirectory())
            await fallbackFiles(root, absolute, output);
        else if (entry.isFile())
            output.push(relative(root, absolute).split(sep).join('/'));
    }
    return output;
}
async function repositoryFiles(cwd) {
    try {
        return (await runGit(cwd, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']))
            .split('\0')
            .filter(Boolean);
    }
    catch {
        return await fallbackFiles(cwd);
    }
}
function symbolsFor(path, source) {
    const extension = extname(path).toLowerCase();
    const expressions = extension === '.py'
        ? [/^\s*(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)/gm, /^\s*class\s+([A-Za-z_][A-Za-z0-9_]*)/gm]
        : extension === '.go'
            ? [/^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_][A-Za-z0-9_]*)/gm, /^\s*type\s+([A-Za-z_][A-Za-z0-9_]*)\s+/gm]
            : extension === '.rs'
                ? [/^\s*(?:pub\s+)?(?:async\s+)?fn\s+([A-Za-z_][A-Za-z0-9_]*)/gm, /^\s*(?:pub\s+)?(?:struct|enum|trait)\s+([A-Za-z_][A-Za-z0-9_]*)/gm]
                : extension === '.java' || extension === '.kt' || extension === '.kts'
                    ? [/^\s*(?:public\s+|private\s+|protected\s+)?(?:class|interface|enum|record|fun)\s+([A-Za-z_][A-Za-z0-9_]*)/gm]
                    : [
                        /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
                        /^\s*(?:export\s+)?(?:default\s+)?(?:class|interface|type|enum)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
                        /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*[=:]/gm,
                    ];
    const symbols = [];
    for (const expression of expressions) {
        for (const match of source.matchAll(expression)) {
            const symbol = match[1];
            if (symbol !== undefined && !symbols.includes(symbol))
                symbols.push(symbol);
            if (symbols.length === 24)
                return symbols;
        }
    }
    return symbols;
}
function queryTokens(query) {
    return [...new Set(query.toLowerCase().split(/[^a-z0-9_$.-]+/).filter(token => token.length > 1))];
}
function scoreFile(path, source, symbols, tokens) {
    let score = Math.min(symbols.length, 10);
    const lowerPath = path.toLowerCase();
    const lowerSymbols = symbols.join(' ').toLowerCase();
    const sourceHead = source.slice(0, 32_000).toLowerCase();
    for (const token of tokens) {
        if (lowerPath.includes(token))
            score += 30;
        if (lowerSymbols.includes(token))
            score += 15;
        if (sourceHead.includes(token))
            score += 3;
    }
    if (/(^|\/)(readme|package\.json|pyproject\.toml|cargo\.toml|go\.mod)$/i.test(path))
        score += 8;
    if (/(^|\/)(index|main|app|cli)\.[^.]+$/i.test(path))
        score += 6;
    return score;
}
export async function buildRepoMap(cwd, query = '', options = {}) {
    const root = resolve(cwd);
    const maxChars = options.maxChars ?? 8_000;
    const maxFiles = options.maxFiles ?? 120;
    const tokens = queryTokens(query);
    const mapped = [];
    for (const path of await repositoryFiles(root)) {
        if (mapped.length >= 2_000)
            break;
        if (!SOURCE_EXTENSIONS.has(extname(path).toLowerCase()))
            continue;
        const absolute = resolve(root, path);
        if (absolute !== root && !absolute.startsWith(`${root}${sep}`))
            continue;
        try {
            if ((await stat(absolute)).size > 512_000)
                continue;
            const source = await readFile(absolute, 'utf8');
            if (source.includes('\0'))
                continue;
            const symbols = symbolsFor(path, source);
            mapped.push({ path, symbols, score: scoreFile(path, source, symbols, tokens) });
        }
        catch {
            // A file can disappear while the map is being built; skip it.
        }
    }
    mapped.sort((left, right) => right.score - left.score || left.path.localeCompare(right.path));
    const lines = [`Repository map: ${root}${query.trim() === '' ? '' : ` (query: ${query.trim()})`}`];
    for (const file of mapped.slice(0, maxFiles)) {
        const next = file.symbols.length === 0 ? file.path : `${file.path}\n  ${file.symbols.join(', ')}`;
        if (lines.join('\n').length + next.length + 1 > maxChars)
            break;
        lines.push(next);
    }
    if (lines.length === 1)
        lines.push('(no source files found)');
    return lines.join('\n');
}
//# sourceMappingURL=repo-map.js.map