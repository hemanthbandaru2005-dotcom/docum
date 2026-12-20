import mermaid from 'mermaid';

let mermaidInitialized = false;

function ensureMermaidInit() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    securityLevel: 'loose',
    themeVariables: {
      primaryColor: '#FFF7ED',
      primaryTextColor: '#0F172A',
      primaryBorderColor: '#F97316',
      lineColor: '#334155',
      secondaryColor: '#F1F5F9',
      tertiaryColor: '#EFF6FF',
      fontFamily: 'Inter, Arial, sans-serif',
      fontSize: '13px',
    },
  });
  mermaidInitialized = true;
}

function safeId(str, idx) {
  const clean = String(str || 'node').replace(/[^a-zA-Z0-9]/g, '');
  return `N${idx}_${clean.slice(0, 12) || 'Item'}`;
}

function safeLabel(str) {
  return String(str || '')
    .replace(/["`<>]/g, '')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 44);
}

export function buildMermaidSpecs(analysis) {
  const frontendLabel = analysis.techStack.frontend.join(', ') || 'Client UI Layer';
  const backendLabel = analysis.techStack.backend.join(', ') || 'Application Server';
  const dbLabel = analysis.techStack.database.join(', ') || 'Data Persistence Store';
  const mainActors = analysis.actors.slice(0, 3);
  const topRoutes = analysis.routes.slice(0, 5);
  const topModels = analysis.models.slice(0, 5);
  const topModules = analysis.modules.slice(0, 4);

  // 1. System Architecture Diagram (Fig 4.1.1)
  const archLines = [
    'flowchart LR',
    `  U["${safeLabel(mainActors.join(' / '))}"] --> FE["${safeLabel(frontendLabel)}"]`,
    `  FE -->|HTTP / JSON| BE["${safeLabel(backendLabel)}"]`,
  ];
  if (topModules.length > 0) {
    topModules.slice(0, 3).forEach((m, i) => {
      const mName = safeLabel(m.path.split('/').pop());
      archLines.push(`  BE --> ${safeId(mName, i)}["${mName}"]`);
      archLines.push(`  ${safeId(mName, i)} --> DB[("${safeLabel(dbLabel)}")]`);
    });
  } else {
    archLines.push(`  BE --> DB[("${safeLabel(dbLabel)}")]`);
  }

  // 2. Data Flow Diagram (DFD Level 0 & 1) (Fig 4.2.1)
  const dfdLines = [
    'flowchart TD',
    `  Actor["${safeLabel(mainActors[0] || 'User')}"] -->|Input Request| P1(("1.0 Validate & Route"))`,
    `  P1 -->|Verified Payload| P2(("2.0 Business Logic"))`,
  ];
  if (topModels.length > 0) {
    const modelNames = topModels.slice(0, 2).map((m) => safeLabel(m.name)).join(' / ');
    dfdLines.push(`  P2 <-->|Read / Write| DS1[("${modelNames} Store")]`);
  } else {
    dfdLines.push(`  P2 <-->|Read / Write| DS1[("Application Store")]`);
  }
  dfdLines.push(`  P2 -->|Formatted Output| P3(("3.0 Response & Presentation"))`);
  dfdLines.push(`  P3 -->|Rendered View| Actor`);

  // 3. Use Case Diagram (Fig 4.3.1)
  const ucLines = ['flowchart LR'];
  mainActors.forEach((actor, aIdx) => {
    const aId = `A${aIdx}`;
    ucLines.push(`  ${aId}(["${safeLabel(actor)}"])`);
    const actions =
      topRoutes.length > 0
        ? topRoutes.slice(0, 4).map((r) => `${r.method} ${r.path}`)
        : topModules.slice(0, 3).map((m) => `Manage ${m.path.split('/').pop()}`);
    actions.forEach((act, rIdx) => {
      const uId = `UC${rIdx}`;
      if (aIdx === 0) {
        ucLines.push(`  ${uId}(("${safeLabel(act)}"))`);
      }
      if (aIdx === 0 || rIdx % 2 === 0) {
        ucLines.push(`  ${aId} --> ${uId}`);
      }
    });
  });

  // 4. Activity & Sequence Diagram (Fig 4.3.2)
  const seqLines = [
    'sequenceDiagram',
    `  actor User as ${safeLabel(mainActors[0] || 'User')}`,
    `  participant UI as ${safeLabel(frontendLabel.split(',')[0] || 'Frontend')}`,
    `  participant API as ${safeLabel(backendLabel.split(',')[0] || 'Backend')}`,
    `  participant DB as ${safeLabel(dbLabel.split(',')[0] || 'Database')}`,
  ];
  if (topRoutes.length > 0) {
    topRoutes.slice(0, 3).forEach((r) => {
      seqLines.push(`  User->>UI: Trigger ${safeLabel(r.path)}`);
      seqLines.push(`  UI->>API: ${r.method} ${safeLabel(r.path)}`);
      seqLines.push(`  API->>DB: Query / Persist Record`);
      seqLines.push(`  DB-->>API: Operation Result`);
      seqLines.push(`  API-->>UI: JSON Response`);
    });
  } else {
    seqLines.push(`  User->>UI: Interact with ${safeLabel(analysis.projectName)}`);
    seqLines.push(`  UI->>API: Process Module Action`);
    seqLines.push(`  API->>DB: Read / Update State`);
    seqLines.push(`  DB-->>UI: Updated View Data`);
  }

  // 5. Class Diagram (Fig 4.3.3)
  const classLines = ['classDiagram'];
  if (topModels.length > 0) {
    topModels.slice(0, 4).forEach((model) => {
      const cName = model.name.replace(/[^a-zA-Z0-9_]/g, '') || 'Entity';
      classLines.push(`  class ${cName} {`);
      const fields = model.fields.length > 0 ? model.fields.slice(0, 4) : [{ name: 'id', type: 'String' }];
      fields.forEach((f) => {
        const fType = String(f.type || 'string').replace(/[^a-zA-Z0-9_]/g, '') || 'string';
        const fName = String(f.name || 'field').replace(/[^a-zA-Z0-9_]/g, '') || 'field';
        classLines.push(`    +${fType} ${fName}`);
      });
      classLines.push(`    +save()`);
      classLines.push('  }');
    });
    classLines.push(`  class ControllerService {\n    +handleRequest()\n    +validateInput()\n  }`);
    const firstModel = topModels[0].name.replace(/[^a-zA-Z0-9_]/g, '') || 'Entity';
    classLines.push(`  ControllerService --> ${firstModel} : manages`);
  } else {
    classLines.push(`  class User {\n    +String id\n    +String name\n    +login()\n  }`);
    classLines.push(`  class ApplicationController {\n    +processRequest()\n    +renderResponse()\n  }`);
    classLines.push(`  User --> ApplicationController : interacts`);
  }

  // 6. ER Diagram (Fig 4.5.1)
  const erLines = ['erDiagram'];
  if (topModels.length > 0) {
    topModels.forEach((model) => {
      const mName = model.name.replace(/[^a-zA-Z0-9_]/g, '') || 'Entity';
      erLines.push(`  ${mName} {`);
      const fields = model.fields.length > 0 ? model.fields.slice(0, 5) : [{ name: 'id', type: 'ObjectId' }];
      fields.forEach((f) => {
        const fType = String(f.type || 'string').replace(/[^a-zA-Z0-9_]/g, '') || 'string';
        const fName = String(f.name || 'field').replace(/[^a-zA-Z0-9_]/g, '') || 'field';
        erLines.push(`    ${fType} ${fName}`);
      });
      erLines.push('  }');
    });
    if (topModels.length >= 2) {
      const first = topModels[0].name.replace(/[^a-zA-Z0-9_]/g, '') || 'Entity1';
      for (let i = 1; i < topModels.length; i++) {
        const target = topModels[i].name.replace(/[^a-zA-Z0-9_]/g, '') || `Entity${i + 1}`;
        erLines.push(`  ${first} ||--o{ ${target} : "relates to"`);
      }
    }
  } else {
    erLines.push('  USER {\n    string id\n    string name\n    string role\n  }');
    erLines.push('  PROJECT_RECORD {\n    string id\n    string title\n    string createdAt\n  }');
    erLines.push('  USER ||--o{ PROJECT_RECORD : "manages"');
  }

  return [
    {
      id: 'architecture',
      figureNumber: 'Fig 4.1.1',
      title: `System Architecture`,
      sectionRef: '4.1',
      code: archLines.join('\n'),
    },
    {
      id: 'dfd',
      figureNumber: 'Fig 4.2.1',
      title: `Data Flow Diagram`,
      sectionRef: '4.2',
      code: dfdLines.join('\n'),
    },
    {
      id: 'usecase',
      figureNumber: 'Fig 4.3.1',
      title: `Usecase Diagram`,
      sectionRef: '4.3.1',
      code: ucLines.join('\n'),
    },
    {
      id: 'sequence',
      figureNumber: 'Fig 4.3.2',
      title: `Activity Diagram and Sequence Diagram`,
      sectionRef: '4.3.2',
      code: seqLines.join('\n'),
    },
    {
      id: 'class',
      figureNumber: 'Fig 4.3.3',
      title: `Class Diagram`,
      sectionRef: '4.3.3',
      code: classLines.join('\n'),
    },
    {
      id: 'er',
      figureNumber: 'Fig 4.5.1',
      title: `ER Diagram`,
      sectionRef: '4.5',
      code: erLines.join('\n'),
    },
  ];
}

export async function renderMermaidToSvgAndPng(code, uniqueId) {
  ensureMermaidInit();
  const renderId = `mmd_${uniqueId}_${Math.random().toString(36).slice(2, 8)}`;
  const { svg } = await mermaid.render(renderId, code);
  const pngDataUrl = await svgStringToPngDataUrl(svg);
  return { svg, ...pngDataUrl };
}

async function svgStringToPngDataUrl(svgString) {
  return new Promise((resolve) => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgString, 'image/svg+xml');
      const svgEl = doc.documentElement;
      const viewBox = svgEl.getAttribute('viewBox');
      let width = parseFloat(svgEl.getAttribute('width') || '760');
      let height = parseFloat(svgEl.getAttribute('height') || '420');
      if (viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          width = parts[2];
          height = parts[3];
        }
      }
      if (!Number.isFinite(width) || width <= 0) width = 760;
      if (!Number.isFinite(height) || height <= 0) height = 420;

      svgEl.setAttribute('width', `${Math.round(width)}`);
      svgEl.setAttribute('height', `${Math.round(height)}`);
      const serialized = new XMLSerializer().serializeToString(svgEl);
      const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

      const img = new Image();
      img.onload = () => {
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          pngDataUrl: canvas.toDataURL('image/png'),
          width: Math.round(width),
          height: Math.round(height),
        });
      };
      img.onerror = () => resolve({ pngDataUrl: null, width: 640, height: 340 });
      img.src = encoded;
    } catch {
      resolve({ pngDataUrl: null, width: 640, height: 340 });
    }
  });
}

export async function renderAllDiagrams(analysis) {
  const specs = buildMermaidSpecs(analysis);
  const rendered = [];
  for (const spec of specs) {
    try {
      const out = await renderMermaidToSvgAndPng(spec.code, spec.id);
      rendered.push({ ...spec, ...out });
    } catch {
      rendered.push({ ...spec, svg: '', pngDataUrl: null, width: 640, height: 340 });
    }
  }
  return rendered;
}
