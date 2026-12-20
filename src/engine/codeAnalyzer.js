import JSZip from 'jszip';

const IGNORED_DIRS = [
  'node_modules/',
  '.git/',
  'dist/',
  'build/',
  '.next/',
  '__pycache__/',
  '.venv/',
  'venv/',
  '.idea/',
  '.vscode/',
  'coverage/',
];

const TEXT_EXTENSIONS = new Set([
  'js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx',
  'py', 'java', 'kt', 'go', 'rs', 'php', 'rb', 'cs', 'cpp', 'c', 'h',
  'html', 'css', 'scss', 'sass', 'json', 'md', 'txt', 'yml', 'yaml',
  'sql', 'prisma', 'env', 'example', 'xml', 'toml', 'sh',
]);

function isIgnored(path) {
  const normalized = path.replace(/\\/g, '/').toLowerCase();
  return IGNORED_DIRS.some((dir) => normalized.includes(`/${dir}`) || normalized.startsWith(dir));
}

function getExt(path) {
  const base = path.split('/').pop() || '';
  const idx = base.lastIndexOf('.');
  return idx >= 0 ? base.slice(idx + 1).toLowerCase() : '';
}

function stripTopRootFolder(paths) {
  if (paths.length === 0) return '';
  const firstSegs = paths.map((p) => p.split('/')[0]);
  const candidate = firstSegs[0];
  if (candidate && firstSegs.every((s) => s === candidate) && paths.every((p) => p.includes('/'))) {
    return `${candidate}/`;
  }
  return '';
}

export async function extractFilesFromZip(file) {
  const zip = await JSZip.loadAsync(file);
  const rawPaths = Object.keys(zip.files).filter((p) => !zip.files[p].dir && !isIgnored(p));
  const prefix = stripTopRootFolder(rawPaths);

  const files = [];
  for (const rawPath of rawPaths) {
    const cleanPath = prefix ? rawPath.slice(prefix.length) : rawPath;
    if (!cleanPath || isIgnored(cleanPath)) continue;
    const ext = getExt(cleanPath);
    const base = cleanPath.split('/').pop() || '';
    const isText = TEXT_EXTENSIONS.has(ext) || base === 'Dockerfile' || base === 'Makefile';
    if (!isText) {
      files.push({ path: cleanPath, ext, content: '', lines: 0, isBinary: true });
      continue;
    }
    const content = await zip.files[rawPath].async('string');
    if (content.length > 250000) continue; // skip huge minified assets
    files.push({
      path: cleanPath,
      ext,
      content,
      lines: content.split(/\r?\n/).length,
      isBinary: false,
    });
  }
  return files;
}

export async function extractFilesFromFileList(fileList) {
  const all = Array.from(fileList || []);
  const rawPaths = all.map((f) => (f.webkitRelativePath || f.name).replace(/\\/g, '/')).filter((p) => !isIgnored(p));
  const prefix = stripTopRootFolder(rawPaths);

  const files = [];
  for (const f of all) {
    const rawPath = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
    if (isIgnored(rawPath)) continue;
    const cleanPath = prefix ? rawPath.slice(prefix.length) : rawPath;
    const ext = getExt(cleanPath);
    const base = cleanPath.split('/').pop() || '';
    const isText = TEXT_EXTENSIONS.has(ext) || base === 'Dockerfile' || base === 'Makefile';
    if (!isText) {
      files.push({ path: cleanPath, ext, content: '', lines: 0, isBinary: true });
      continue;
    }
    if (f.size > 250000) continue;
    const content = await f.text();
    files.push({
      path: cleanPath,
      ext,
      content,
      lines: content.split(/\r?\n/).length,
      isBinary: false,
    });
  }
  return files;
}

export async function fetchGitHubRepoFiles(repoUrl) {
  const match = repoUrl.trim().match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (!match) {
    throw new Error('Enter a valid GitHub repository URL (e.g., https://github.com/user/repo).');
  }
  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, '');

  const metaRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!metaRes.ok) {
    throw new Error(`Could not access GitHub repo ${owner}/${repo} (check it is public).`);
  }
  const meta = await metaRes.json();
  const branch = meta.default_branch || 'main';

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`
  );
  if (!treeRes.ok) {
    throw new Error('Could not read repository tree from GitHub.');
  }
  const treeData = await treeRes.json();
  const candidateBlobs = (treeData.tree || [])
    .filter((item) => item.type === 'blob' && !isIgnored(item.path))
    .filter((item) => {
      const ext = getExt(item.path);
      return TEXT_EXTENSIONS.has(ext);
    })
    .slice(0, 65);

  const files = await Promise.all(
    candidateBlobs.map(async (item) => {
      try {
        const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${item.path}`;
        const res = await fetch(rawUrl);
        if (!res.ok) return null;
        const content = await res.text();
        return {
          path: item.path,
          ext: getExt(item.path),
          content,
          lines: content.split(/\r?\n/).length,
          isBinary: false,
        };
      } catch {
        return null;
      }
    })
  );

  return {
    repoName: meta.name || repo,
    repoDescription: meta.description || '',
    files: files.filter(Boolean),
  };
}

function parsePackageJsonFiles(files) {
  const pkgFiles = files.filter((f) => f.path.endsWith('package.json') && !f.isBinary);
  const packages = [];
  const allDeps = new Map();
  let primaryName = '';
  let primaryDesc = '';
  const scripts = {};

  for (const pf of pkgFiles) {
    try {
      const parsed = JSON.parse(pf.content);
      if (!primaryName && parsed.name) primaryName = parsed.name;
      if (!primaryDesc && parsed.description) primaryDesc = parsed.description;
      if (parsed.scripts) Object.assign(scripts, parsed.scripts);
      const merged = { ...(parsed.dependencies || {}), ...(parsed.devDependencies || {}) };
      Object.entries(merged).forEach(([k, v]) => allDeps.set(k, String(v)));
      packages.push({ path: pf.path, name: parsed.name || pf.path, depsCount: Object.keys(merged).length });
    } catch {
      // ignore malformed package.json
    }
  }
  return { primaryName, primaryDesc, scripts, allDeps, packages };
}

function parsePythonDeps(files) {
  const reqFiles = files.filter((f) => f.path.endsWith('requirements.txt') && !f.isBinary);
  const pyDeps = [];
  for (const rf of reqFiles) {
    rf.content.split(/\r?\n/).forEach((line) => {
      const clean = line.trim().split('#')[0].trim();
      if (clean) pyDeps.push(clean.split(/[=<>~]/)[0].trim());
    });
  }
  return pyDeps;
}

function extractRoutes(files) {
  const routes = [];
  const seen = new Set();

  const jsRouteRegex = /\b(?:app|router|server)\.(get|post|put|patch|delete|use)\(\s*['"`]([^'"`]+)['"`]/gi;
  const pyRouteRegex = /@(?:app|router|bp|blueprint)\.(?:route|get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`](?:.*methods=\[([^\]]+)\])?/gi;
  const javaRouteRegex = /@(GetMapping|PostMapping|PutMapping|DeleteMapping|RequestMapping)\(\s*(?:value\s*=\s*)?['"`]([^'"`]+)['"`]/gi;

  for (const f of files) {
    if (f.isBinary) continue;
    let m;
    while ((m = jsRouteRegex.exec(f.content)) !== null) {
      const method = m[1].toUpperCase();
      const routePath = m[2];
      if (method === 'USE' && !routePath.startsWith('/api')) continue;
      const key = `${method} ${routePath}`;
      if (!seen.has(key)) {
        seen.add(key);
        routes.push({ method, path: routePath, file: f.path });
      }
    }
    while ((m = pyRouteRegex.exec(f.content)) !== null) {
      const routePath = m[1];
      const method = (m[2] || 'GET').replace(/['"\s]/g, '');
      const key = `${method} ${routePath}`;
      if (!seen.has(key)) {
        seen.add(key);
        routes.push({ method, path: routePath, file: f.path });
      }
    }
    while ((m = javaRouteRegex.exec(f.content)) !== null) {
      const method = m[1].replace('Mapping', '').toUpperCase();
      const routePath = m[2];
      const key = `${method} ${routePath}`;
      if (!seen.has(key)) {
        seen.add(key);
        routes.push({ method, path: routePath, file: f.path });
      }
    }
  }
  return routes.slice(0, 30);
}

function extractModels(files) {
  const models = [];
  const seen = new Set();

  for (const f of files) {
    if (f.isBinary) continue;

    // Mongoose schemas
    const mongooseRegex = /(?:const|let|var)\s+(\w+)(?:Schema)?\s*=\s*new\s+(?:mongoose\.)?Schema\s*\(\s*\{([\s\S]*?)\}\s*(?:,|\))/g;
    let m;
    while ((m = mongooseRegex.exec(f.content)) !== null) {
      const rawName = m[1].replace(/Schema$/i, '');
      const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
      if (seen.has(name)) continue;
      seen.add(name);
      const body = m[2];
      const fields = [];
      const fieldRegex = /^\s*([a-zA-Z_]\w*)\s*:\s*([^,\n{]+|\{[^}]*\})/gm;
      let fm;
      while ((fm = fieldRegex.exec(body)) !== null) {
        if (['type', 'required', 'default', 'ref', 'enum', 'unique'].includes(fm[1])) continue;
        const typeMatch = fm[2].match(/type\s*:\s*(\w+)|^(\w+)/);
        fields.push({ name: fm[1], type: (typeMatch && (typeMatch[1] || typeMatch[2])) || 'Mixed' });
      }
      models.push({ name, file: f.path, fields: fields.slice(0, 12), kind: 'MongoDB / Mongoose' });
    }

    // Prisma models
    const prismaRegex = /model\s+(\w+)\s*\{([\s\S]*?)\}/g;
    if (f.path.endsWith('.prisma')) {
      while ((m = prismaRegex.exec(f.content)) !== null) {
        const name = m[1];
        if (seen.has(name)) continue;
        seen.add(name);
        const fields = m[2]
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('//') && !l.startsWith('@@'))
          .map((l) => {
            const parts = l.split(/\s+/);
            return { name: parts[0], type: parts[1] || 'String' };
          });
        models.push({ name, file: f.path, fields: fields.slice(0, 12), kind: 'Prisma Schema' });
      }
    }

    // SQL CREATE TABLE
    const sqlRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"']?(\w+)[`"']?\s*\(([\s\S]*?)\);/gi;
    while ((m = sqlRegex.exec(f.content)) !== null) {
      const name = m[1];
      if (seen.has(name)) continue;
      seen.add(name);
      const fields = m[2]
        .split(',')
        .map((l) => l.trim())
        .filter((l) => l && !/^(PRIMARY|FOREIGN|UNIQUE|CONSTRAINT|KEY|INDEX)/i.test(l))
        .map((l) => {
          const parts = l.split(/\s+/);
          return { name: parts[0].replace(/[`"']/g, ''), type: parts[1] || 'VARCHAR' };
        });
      models.push({ name, file: f.path, fields: fields.slice(0, 12), kind: 'SQL Table' });
    }

    // Django / Python classes
    const pyClassRegex = /class\s+(\w+)\s*\((?:models\.Model|Base|SQLModel|BaseModel)\)\s*:\s*([\s\S]*?)(?=\nclass\s|\n\S|$)/g;
    if (f.ext === 'py') {
      while ((m = pyClassRegex.exec(f.content)) !== null) {
        const name = m[1];
        if (seen.has(name)) continue;
        seen.add(name);
        const fields = [];
        m[2].split(/\r?\n/).forEach((line) => {
          const fm = line.match(/^\s{4}([a-zA-Z_]\w*)\s*[:=]\s*([^\n#]+)/);
          if (fm && fm[1] !== 'class' && fm[1] !== 'def') {
            fields.push({ name: fm[1], type: fm[2].trim().slice(0, 28) });
          }
        });
        models.push({ name, file: f.path, fields: fields.slice(0, 12), kind: 'Python Model' });
      }
    }
  }

  return models.slice(0, 12);
}

function inferModuleRole(file) {
  const p = file.path.toLowerCase();
  const c = file.content;
  if (p.includes('route') || p.includes('controller') || /router\.(get|post)/.test(c)) {
    return 'API route controller handling HTTP requests, validation, and response orchestration';
  }
  if (p.includes('model') || p.includes('schema') || /mongoose\.schema/i.test(c)) {
    return 'Database schema & entity persistence definition';
  }
  if (p.includes('auth') || /jwt|bcrypt|login|session/i.test(c)) {
    return 'Authentication, token verification, and access-control module';
  }
  if (p.includes('service') || p.includes('engine') || p.includes('util')) {
    return 'Core domain service and reusable business logic helper';
  }
  if (p.includes('component') || p.includes('page') || p.includes('view') || file.ext === 'jsx' || file.ext === 'tsx') {
    return 'Frontend UI component/view rendering interactive user workflows';
  }
  if (p.includes('app.') || p.includes('main.') || p.includes('index.') || p.includes('server.')) {
    return 'Application bootstrap and runtime entry configuration';
  }
  return 'Supporting project module implementing application functionality';
}

function extractModules(files) {
  const codeFiles = files.filter(
    (f) => !f.isBinary && ['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'go', 'php', 'cs', 'html'].includes(f.ext)
  );
  // Prioritize src/, routes/, models/, components/, pages/, app/, server/
  const sorted = [...codeFiles].sort((a, b) => b.lines - a.lines);
  return sorted.slice(0, 14).map((f) => {
    const fnMatches = [
      ...f.content.matchAll(/(?:export\s+(?:async\s+)?)?(?:function|class|const)\s+([A-Z]\w+|[a-z]\w+)\s*(?:\(|=\s*(?:async\s*)?\()/g),
      ...f.content.matchAll(/def\s+([a-zA-Z_]\w*)\s*\(/g),
    ]
      .map((m) => m[1])
      .filter((n) => !['if', 'for', 'while', 'switch', 'require', 'import'].includes(n));

    const uniqueSymbols = [...new Set(fnMatches)].slice(0, 6);
    const snippetLines = f.content
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .slice(0, 18)
      .join('\n');

    return {
      path: f.path,
      ext: f.ext,
      lines: f.lines,
      role: inferModuleRole(f),
      symbols: uniqueSymbols,
      snippet: snippetLines,
    };
  });
}

function detectTechStack(allDeps, pyDeps, files) {
  const stack = {
    frontend: [],
    backend: [],
    database: [],
    tools: [],
  };

  const hasDep = (name) => allDeps.has(name) || pyDeps.some((d) => d.toLowerCase() === name.toLowerCase());
  const hasExt = (ext) => files.some((f) => f.ext === ext);

  if (hasDep('react') || hasDep('react-dom')) stack.frontend.push('React.js');
  if (hasDep('next')) stack.frontend.push('Next.js');
  if (hasDep('vue')) stack.frontend.push('Vue.js');
  if (hasDep('@angular/core')) stack.frontend.push('Angular');
  if (hasDep('tailwindcss') || hasDep('@tailwindcss/postcss')) stack.frontend.push('Tailwind CSS');
  if (hasDep('vite')) stack.frontend.push('Vite');
  if (hasExt('html') && stack.frontend.length === 0) stack.frontend.push('HTML5 / CSS3 / JavaScript');

  if (hasDep('express')) stack.backend.push('Node.js & Express.js');
  if (hasDep('fastify')) stack.backend.push('Fastify');
  if (hasDep('@nestjs/core')) stack.backend.push('NestJS');
  if (hasDep('flask')) stack.backend.push('Python Flask');
  if (hasDep('fastapi')) stack.backend.push('Python FastAPI');
  if (hasDep('django')) stack.backend.push('Python Django');
  if (hasExt('java')) stack.backend.push('Java / Spring Boot');
  if (hasExt('php')) stack.backend.push('PHP');

  if (hasDep('mongoose') || hasDep('mongodb')) stack.database.push('MongoDB (Mongoose ODM)');
  if (hasDep('prisma') || hasDep('@prisma/client')) stack.database.push('Relational DB (Prisma ORM)');
  if (hasDep('mysql2') || hasDep('mysql')) stack.database.push('MySQL');
  if (hasDep('pg') || hasDep('psycopg2')) stack.database.push('PostgreSQL');
  if (hasDep('sqlite3') || hasExt('sql')) stack.database.push('SQL Database');
  if (hasDep('redis') || hasDep('bullmq')) stack.database.push('Redis / BullMQ');

  if (hasDep('jsonwebtoken') || hasDep('bcrypt') || hasDep('bcryptjs')) stack.tools.push('JWT & Bcrypt Auth');
  if (hasDep('axios')) stack.tools.push('Axios HTTP Client');
  if (hasDep('multer')) stack.tools.push('Multer File Uploads');
  if (hasDep('socket.io')) stack.tools.push('Socket.IO Realtime');
  if (hasDep('jest') || hasDep('vitest') || hasDep('pytest')) stack.tools.push('Automated Test Suite');

  const allFlat = [
    ...stack.frontend,
    ...stack.backend,
    ...stack.database,
    ...stack.tools,
  ];

  return {
    ...stack,
    summaryList: allFlat.length > 0 ? allFlat : ['Modular Web / Software Architecture'],
  };
}

export function analyzeCodebase(files, metaOverrides = {}) {
  const textFiles = files.filter((f) => !f.isBinary);
  const totalLines = textFiles.reduce((acc, f) => acc + f.lines, 0);

  const readmeFile = textFiles.find((f) => /readme(\.md|\.txt)?$/i.test(f.path.split('/').pop() || ''));
  const pkgInfo = parsePackageJsonFiles(textFiles);
  const pyDeps = parsePythonDeps(textFiles);

  const langCounts = {};
  textFiles.forEach((f) => {
    const key = (f.ext || 'other').toUpperCase();
    langCounts[key] = (langCounts[key] || 0) + 1;
  });

  const routes = extractRoutes(textFiles);
  const models = extractModels(textFiles);
  const modules = extractModules(textFiles);
  const techStack = detectTechStack(pkgInfo.allDeps, pyDeps, files);

  const readmeHeading = readmeFile
    ? (readmeFile.content.match(/^#\s+([^\n]+)/m)?.[1] || '')
        .replace(/[—–-].*$/, '')
        .replace(/[*`]/g, '')
        .trim()
    : '';

  const inferredName =
    metaOverrides.projectTitle?.trim() ||
    pkgInfo.primaryName?.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ||
    readmeHeading ||
    'Student Software Project';

  const readmeSummary = readmeFile
    ? readmeFile.content
        .replace(/```[\s\S]*?```/g, '')
        .split(/\r?\n/)
        .map((l) => l.replace(/[#*`>]/g, '').trim())
        .filter(
          (l) =>
            l.length > 35 &&
            !/[├└│─←→|]/.test(l) &&
            !/^(setup|folder structure|installation|getting started|requirements|run locally)/i.test(l) &&
            !/^https?:\/\//i.test(l)
        )
        .slice(0, 2)
        .join(' ')
    : '';

  const treePreview = files
    .map((f) => f.path)
    .sort()
    .slice(0, 40);

  // Detect user roles / actors grounded in models/routes/UI
  const actors = new Set(['End User']);
  const joinedPaths = files.map((f) => f.path.toLowerCase()).join(' ');
  const joinedContent = textFiles.slice(0, 25).map((f) => f.content.toLowerCase()).join(' ');
  if (/admin|moderator|staff/.test(joinedPaths + joinedContent)) actors.add('Administrator');
  if (/student/.test(joinedPaths + joinedContent)) actors.add('Student');
  if (/teacher|faculty|instructor|mentor/.test(joinedPaths + joinedContent)) actors.add('Faculty / Mentor');
  if (/farmer|seller|vendor|merchant/.test(joinedPaths + joinedContent)) actors.add('Vendor / Producer');
  if (/customer|buyer|client/.test(joinedPaths + joinedContent)) actors.add('Customer');
  if (/doctor|patient/.test(joinedPaths + joinedContent)) actors.add('Clinician / Patient');

  return {
    projectName: inferredName,
    packageDescription: metaOverrides.description?.trim() || pkgInfo.primaryDesc || readmeSummary || '',
    totalFiles: files.length,
    codeFilesCount: textFiles.length,
    totalLines,
    languages: Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8),
    dependencies: [...pkgInfo.allDeps.keys()].concat(pyDeps).slice(0, 24),
    scripts: pkgInfo.scripts,
    routes,
    models,
    modules,
    techStack,
    actors: [...actors],
    treePreview,
    readmeSummary,
    analyzedAt: new Date().toISOString(),
  };
}
