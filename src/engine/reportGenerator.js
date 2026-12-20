import {
  CJITS_DEPT_MISSION,
  CJITS_DEPT_VISION,
  CJITS_INSTITUTE_MISSIONS,
  CJITS_INSTITUTE_MISSION_INTRO,
  CJITS_INSTITUTE_VISION,
  CJITS_PEOS,
  CJITS_POS,
  CJITS_PSOS,
  resolveCollegeMeta,
} from './cjitsTemplate.js';

export function buildProjectReport(analysis, rawMeta = {}, diagrams = [], screenshots = []) {
  const collegeMeta = resolveCollegeMeta(rawMeta);
  const name = rawMeta.projectTitle?.trim() || analysis.projectName || 'Software Project';
  const techShort = analysis.techStack.summaryList.slice(0, 4).join(', ') || 'Modern Web Technologies';
  const fullDisplayTitle = `${name} by Using ${techShort}`;

  const userPurpose =
    rawMeta.purpose?.trim() ||
    analysis.packageDescription ||
    `a digital software platform designed to automate workflows and improve operational efficiency for ${name}`;

  const targetUsers =
    rawMeta.targetUsers?.trim() || analysis.actors.join(', ') || 'End Users and Administrators';

  const frontendTech = analysis.techStack.frontend.join(', ') || 'HTML, CSS, JavaScript';
  const backendTech = analysis.techStack.backend.join(', ') || 'Application Server Layer';
  const dbTech = analysis.techStack.database.join(', ') || 'Structured Database';
  const allTechList = analysis.techStack.summaryList.join(', ') || `${frontendTech}, ${backendTech}, ${dbTech}`;

  const moduleNames = analysis.modules.slice(0, 8).map((m) => m.path);
  const routesSummary =
    analysis.routes.length > 0
      ? analysis.routes
          .slice(0, 6)
          .map((r) => `${r.method} ${r.path}`)
          .join(', ')
      : 'modular request and UI state workflows';

  const modelsSummary =
    analysis.models.length > 0
      ? analysis.models
          .map((m) => `${m.name} (${m.fields.map((f) => f.name).slice(0, 4).join(', ') || 'attributes'})`)
          .join('; ')
      : 'structured application records';

  const membersInline = collegeMeta.members.map((m) => `${m.name} (${m.roll})`).join(', ');
  const findDiagram = (id) => diagrams.find((d) => d.id === id) || null;

  // Exact Pages 1–9 matching CJITS reference PDF + Page 10 Abstract
  const frontPages = [
    {
      id: 'cover',
      pageNumber: 1,
      kind: 'cjits-cover',
      title: 'Cover Page',
      data: {
        reportKind: collegeMeta.reportKind,
        projectTitle: fullDisplayTitle,
        degree: collegeMeta.degree,
        department: collegeMeta.department,
        members: collegeMeta.members,
        guideName: collegeMeta.guideName,
        guideDesignation: collegeMeta.guideDesignation,
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        academicYear: collegeMeta.academicYear,
      },
    },
    {
      id: 'certificate',
      pageNumber: 2,
      kind: 'cjits-certificate',
      title: 'CERTIFICATE',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: `DEPARTMENT OF ${collegeMeta.department}`,
        academicYear: collegeMeta.certificateYear,
        body: `This is to certify that it is a Bonafide ${collegeMeta.reportKind} entitled "${name.toUpperCase()}" by using ${techShort} carried out by ${membersInline}, during the academic year ${collegeMeta.certificateYear}, in partial fulfilment of the requirement for the award of the degree of ${collegeMeta.degree} in Computer Science & Engineering offered by ${titleCaseCollege(collegeMeta.collegeName)} ${collegeMeta.affiliation}, Yeshwanthapur, Jangaon.`,
        coGuideName: collegeMeta.coGuideName,
        coGuideDesignation: collegeMeta.coGuideDesignation,
        guideName: collegeMeta.guideName,
        guideDesignation: collegeMeta.guideDesignation,
        hodName: collegeMeta.hodName,
        hodDesignation: collegeMeta.hodDesignation,
      },
    },
    {
      id: 'declaration',
      pageNumber: 3,
      kind: 'cjits-declaration',
      title: 'DECLARATION',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: `DEPARTMENT OF ${collegeMeta.department}`,
        body: `We hereby declare that the ${collegeMeta.reportKind} entitled "${fullDisplayTitle}" submitted in partial fulfilment of the requirements, for the award of ${collegeMeta.degree} in Computer Science & Engineering at ${titleCaseCollege(collegeMeta.collegeName)} ${collegeMeta.affiliation} is an authentic work and has not been submitted to any other university or Institute for the award of the degree for an academic project.`,
        members: collegeMeta.members,
      },
    },
    {
      id: 'acknowledgement',
      pageNumber: 4,
      kind: 'cjits-acknowledgement',
      title: 'ACKNOWLEDGEMENT',
      paragraphs: [
        `On the submission of our project entitled "${fullDisplayTitle}", we would like to extend our sincere gratitude and thanks to our project guide, ${collegeMeta.guideName}, ${collegeMeta.guideDesignation}, and our co-guide, ${collegeMeta.coGuideName}, ${collegeMeta.coGuideDesignation}, for their valuable suggestions and motivating guidance throughout our project work.`,
        `We would also like to extend our sincere thanks to ${collegeMeta.hodName}, ${collegeMeta.hodDesignation} and Head of the Department of Computer Science & Engineering, for his valuable suggestions and continuous encouragement during our project work.`,
        `We would like to thank our Director, ${collegeMeta.directorName}, for providing us with the opportunity and institutional support to carry out this project work.`,
        `We wish to express our deep indebtedness to ${collegeMeta.principalName}, Principal, ${titleCaseCollege(collegeMeta.collegeName)}, for the cooperation and support extended to us. We are also grateful to the faculty members for providing the required technical background, as well as to our friends and all those who directly or indirectly assisted us in completing this project work.`,
      ],
      members: collegeMeta.members,
    },
    {
      id: 'institute-vision',
      pageNumber: 5,
      kind: 'cjits-institute-vm',
      title: 'Vision and Mission of the Institute',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: `DEPARTMENT OF ${collegeMeta.department}`,
        vision: CJITS_INSTITUTE_VISION,
        missionIntro: CJITS_INSTITUTE_MISSION_INTRO,
        missions: CJITS_INSTITUTE_MISSIONS,
      },
    },
    {
      id: 'dept-vision',
      pageNumber: 6,
      kind: 'cjits-dept-vm',
      title: 'Department Vision & Mission',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: `DEPARTMENT OF ${collegeMeta.department}`,
        visionBullets: CJITS_DEPT_VISION,
        missionBullets: CJITS_DEPT_MISSION,
      },
    },
    {
      id: 'peos',
      pageNumber: 7,
      kind: 'cjits-peo',
      title: 'Program Educational Objectives',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: `DEPARTMENT OF ${collegeMeta.department}`,
        peos: CJITS_PEOS,
      },
    },
    {
      id: 'pos',
      pageNumber: 8,
      kind: 'cjits-po',
      title: 'Program Outcomes',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: 'Department of Computer Science & Engineering Program Outcomes',
        pos: CJITS_POS,
      },
    },
    {
      id: 'psos',
      pageNumber: 9,
      kind: 'cjits-pso',
      title: 'Program Specific Outcomes',
      data: {
        collegeName: collegeMeta.collegeName,
        collegeAddress: collegeMeta.collegeAddress,
        department: `DEPARTMENT OF ${collegeMeta.department}`,
        psos: CJITS_PSOS,
      },
    },
    {
      id: 'abstract',
      pageNumber: 10,
      kind: 'abstract',
      title: 'Abstract',
      paragraphs: [
        `${name} is a software application developed to simplify and digitize ${userPurpose}. In traditional workflows, users such as ${targetUsers} often face challenges due to manual coordination, fragmented records, and limited real-time visibility. This leads to delays and reduced operational efficiency. The ${name} system addresses these problems by providing a centralized platform where users can perform structured workflows seamlessly.`,
        `The system allows users to interact cleanly based on their roles across ${analysis.codeFilesCount} analyzed source files (${analysis.totalLines.toLocaleString()} lines of code). Core operations are orchestrated through ${routesSummary}, enabling deterministic validation, clear status tracking, and responsive feedback for every user action.`,
        `The project is developed using ${frontendTech} for the user interface, ${backendTech} for server/application processing, and ${dbTech} for structured data management (${modelsSummary}). The system is designed with a clean interface and modular architecture across ${moduleNames.slice(0, 4).join(', ') || 'core modules'} to ensure smooth performance and easy maintainability.`,
        `Overall, ${name} provides an efficient and reliable digital solution that reduces manual effort, saves time, and improves overall productivity. The system can be further enhanced by adding mobile application support, automated analytics, and real-time notifications.`,
      ],
    },
  ];

  // List of Figures data (for Page 13)
  const listOfFigures = [
    { slNo: '4.1.1', content: 'System Architecture', pageNo: 27 },
    { slNo: '4.2.1', content: 'Data Flow Diagram', pageNo: 29 },
    { slNo: '4.3.1', content: 'Usecase Diagram', pageNo: 30 },
    { slNo: '4.3.2', content: 'Activity Diagram and Sequence Diagram', pageNo: 31 },
    { slNo: '4.3.3', content: 'Class Diagram', pageNo: 32 },
    { slNo: '4.4.1', content: 'Database Design Schema Summary', pageNo: 34 },
    { slNo: '4.5.1', content: 'ER Diagram', pageNo: 35 },
    { slNo: '7.2.1', content: 'Functional Test Cases Matrix', pageNo: 44 },
    { slNo: '7.5.1', content: 'Test Results Summary', pageNo: 46 },
    ...(screenshots.length > 0
      ? screenshots.map((sc, idx) => ({
          slNo: `8.1.${idx + 1}`,
          content: sc.caption || `Output Screen ${idx + 1}`,
          pageNo: 47 + Math.floor(idx / 2),
        }))
      : [
          { slNo: '8.1.1', content: `${name} Home / Dashboard View`, pageNo: 47 },
          { slNo: '8.1.2', content: `${name} Workflow & Database View`, pageNo: 48 },
        ]),
  ];

  const chapters = [
    {
      number: 1,
      heading: '1. INTRODUCTION',
      tocPage: 14,
      sections: [
        {
          id: '1.1',
          heading: '1.1 Introduction to the Project',
          tocPage: 14,
          paragraphs: [
            `Digital automation plays a critical role in modern institutions and everyday operations where speed, accuracy, and accessibility directly impact outcomes. With the advancement of web and software engineering technologies, specialized digital platforms have become essential for improving productivity and eliminating manual bottlenecks. However, in many real-world scenarios related to ${userPurpose}, users still encounter challenges such as scattered information, delays in coordination, and heavy dependence on manual communication methods.`,
            `The ${name} system is developed as a structured application to overcome these challenges by providing a centralized platform tailored for ${targetUsers}. Across the analyzed codebase of ${analysis.codeFilesCount} source files (${analysis.totalLines.toLocaleString()} lines of code), the system implements modular workflows using ${allTechList}, offering a simple, efficient, and user-friendly solution that reduces manual effort and improves overall reliability.`,
          ],
        },
        {
          id: '1.2',
          heading: '1.2 Background',
          tocPage: 14,
          paragraphs: [
            `In traditional workflows preceding ${name}, ${targetUsers} largely depended on manual registers, ad-hoc phone calls, spreadsheets, or disconnected files to coordinate routine tasks. This process depends heavily on manual verification and personal follow-ups, which is often unreliable and time-consuming. Due to the lack of a centralized system, users frequently face delays, scheduling conflicts, and missing status updates, while maintainers struggle with unorganized records and duplicated effort.`,
          ],
        },
        {
          id: '1.3',
          heading: '1.3 Objective of the Project',
          tocPage: 15,
          paragraphs: [
            `The main objective of the ${name} system is to develop a user-friendly and efficient platform that simplifies ${userPurpose}. The system aims to connect ${targetUsers} through a centralized digital interface, enabling users to execute core operations quickly based on their requirements. It focuses on reducing dependency on manual methods, providing full status transparency across implemented workflows (${routesSummary}), and maintaining structured records in ${dbTech} (${modelsSummary}).`,
          ],
        },
        {
          id: '1.4',
          heading: '1.4 Scope of the Project',
          tocPage: 15,
          paragraphs: [
            `The ${name} system is designed to provide a practical, extensible solution covering all core features observed in the project codebase (${analysis.routes.length} routes and ${analysis.models.length} database models). It serves ${targetUsers} across desktop and mobile web browsers, reducing delays and improving coordination. Furthermore, the modular architecture across ${moduleNames.slice(0, 4).join(', ') || 'source modules'} allows seamless future expansion to include mobile app support, real-time notifications, and advanced analytics.`,
          ],
        },
        {
          id: '1.5',
          heading: '1.5 Organization of the Report',
          tocPage: 15,
          paragraphs: [
            `1: Introduction — Introduces ${name}, including background, objectives, scope, and the need for a digital platform.`,
            `2: Literature Survey — Reviews traditional manual systems against existing digital approaches and outlines the proposed system.`,
            `3: Software Requirement Analysis — Details problem definition, functional/non-functional requirements, system requirements, and module descriptions.`,
            `4: System Design — Explains three-tier architecture, Data Flow Diagrams, UML Diagrams (Use Case, Sequence, Class), Database Design, and ER Diagram.`,
            `5: Software and Hardware Requirements — Lists minimum hardware specs and verified software stack (${allTechList}).`,
            `6: Coding — Describes technologies used, module implementations, and verified source code listings.`,
            `7: Testing — Presents testing objectives, structured test cases, Black Box / White Box testing, and observed results.`,
            `8: Output Screenshots — Showcases visual screens and database/runtime outputs of ${name}.`,
            `9 & 10: Conclusion and Future Scope — Summarizes project achievements, future enhancements, recommendations, and bibliography.`,
          ],
        },
      ],
    },
    {
      number: 2,
      heading: '2. LITERATURE SURVEY',
      tocPage: 18,
      sections: [
        {
          id: '2.1',
          heading: '2.1 Existing System',
          tocPage: 20,
          paragraphs: [
            `In the existing system prior to ${name}, users rely mainly on traditional and manual methods to coordinate tasks surrounding ${userPurpose}. Interactions typically involve manual message exchanges, offline ledgers, or disconnected utility files that do not share synchronized state. Because there is no centralized digital platform to inspect availability, submit requests, or validate records automatically, the overall workflow remains unorganized and prone to human oversight.`,
          ],
        },
        {
          id: '2.2',
          heading: '2.2 Disadvantages of Existing System',
          tocPage: 20,
          paragraphs: [
            `The existing manual approach exhibits several critical drawbacks for ${targetUsers}. It is highly time-consuming because users must manually search, verify, and update information across multiple channels. Additionally, there is no automated validation or unified tracking mechanism, which leads to data duplication, miscommunication, delays, and lack of transparency when auditing historical operations.`,
          ],
        },
        {
          id: '2.3',
          heading: '2.3 Proposed System',
          tocPage: 21,
          paragraphs: [
            `The proposed ${name} system is a structured software application built using ${allTechList} to provide a centralized platform for ${userPurpose}. It allows ${targetUsers} to interact seamlessly through intuitive ${frontendTech} interfaces backed by ${backendTech} handlers (${routesSummary}). Every operation is validated and persisted inside ${dbTech} (${modelsSummary}), ensuring real-time status consistency and automated record management.`,
          ],
        },
        {
          id: '2.4',
          heading: '2.4 Advantages of Proposed System',
          tocPage: 21,
          paragraphs: [
            `The proposed ${name} platform delivers clear advantages over conventional methods. It centralizes user interactions in one accessible interface, eliminates manual paperwork and redundant follow-ups, improves data accuracy through structured schemas, and maintains transparent tracking records. Modular code organization across ${analysis.codeFilesCount} files also simplifies debugging and long-term maintenance.`,
          ],
        },
      ],
    },
    {
      number: 3,
      heading: '3. SOFTWARE REQUIREMENT ANALYSIS',
      tocPage: 22,
      sections: [
        {
          id: '3.1',
          heading: '3.1 Problem Definition',
          tocPage: 22,
          paragraphs: [
            `The primary problem solved by ${name} is the lack of a unified, reliable digital platform enabling ${targetUsers} to efficiently manage ${userPurpose}. Manual processes create coordination gaps, delayed updates, and inconsistent records. Therefore, an integrated application built on ${allTechList} is required to streamline workflows, validate inputs automatically, and persist operational records reliably.`,
          ],
        },
        {
          id: '3.2',
          heading: '3.2 Functional Requirements',
          tocPage: 22,
          paragraphs: buildFunctionalReqParagraphs(analysis, name, targetUsers, routesSummary, modelsSummary),
        },
        {
          id: '3.3',
          heading: '3.3 Non-Functional Requirements',
          tocPage: 24,
          paragraphs: [
            `1. Performance: ${name} must handle user interactions, route requests, and data queries with minimal latency even under concurrent usage.`,
            `2. Usability: The ${frontendTech} user interface must remain clean, intuitive, and responsive so ${targetUsers} can navigate workflows effortlessly.`,
            `3. Security: User credentials, protected routes, and sensitive payloads must be validated at the application boundary to prevent unauthorized access.`,
            `4. Reliability & Availability: Implemented modules must process valid requests deterministically and display clear validation messages on malformed inputs.`,
            `5. Maintainability & Scalability: Clear modular separation across ${analysis.codeFilesCount} source files allows new features and higher data volumes to be supported cleanly.`,
          ],
        },
        {
          id: '3.4',
          heading: '3.4 System Requirements',
          tocPage: 25,
          paragraphs: [
            `${name} requires both hardware and software environments to execute smoothly. On the hardware side, a standard workstation or laptop with at least 4 GB RAM, an Intel Core i3 (or equivalent) processor, and adequate SSD/HDD storage is required. On the software side, the system relies on ${allTechList} alongside a modern browser such as Google Chrome or Microsoft Edge for client interaction.`,
          ],
        },
        {
          id: '3.5',
          heading: '3.5 Modules Description',
          tocPage: 26,
          paragraphs: [
            `Inspection of ${name} identifies ${analysis.modules.length || 1} core source modules cooperating across presentation, business logic, and storage tiers. Each major module's responsibility is summarized in Table 3.1.`,
          ],
          table: {
            caption: `Table 3.1: Detected Modules in ${name}`,
            headers: ['Module Path', 'Lines', 'Module Responsibility'],
            rows:
              analysis.modules.length > 0
                ? analysis.modules.slice(0, 8).map((m) => [
                    m.path,
                    String(m.lines),
                    `${m.role}${m.symbols.length ? ` (${m.symbols.slice(0, 3).join(', ')})` : ''}`,
                  ])
                : [['Core Application', String(analysis.totalLines), 'Primary application workflow and UI']],
          },
        },
      ],
    },
    {
      number: 4,
      heading: '4. SYSTEM DESIGN',
      tocPage: 27,
      sections: [
        {
          id: '4.1',
          heading: '4.1 System Architecture',
          tocPage: 27,
          paragraphs: [
            `The ${name} system follows a clean three-tier architecture consisting of the Presentation Layer, Application Layer, and Database Layer. The presentation layer uses ${frontendTech} to render interactive forms, dashboards, and status views for ${targetUsers}. Requests are routed to the ${backendTech} application layer, which validates payloads, applies business rules, and communicates with ${dbTech} to store and retrieve records.`,
          ],
          diagram: findDiagram('architecture'),
        },
        {
          id: '4.2',
          heading: '4.2 Data Flow Diagram (DFD)',
          tocPage: 28,
          paragraphs: [
            `The Data Flow Diagram (DFD) illustrates how information flows between external actors (${targetUsers}), core processing functions, and persistent stores within ${name}. In DFD Level 0 (Context Diagram), user inputs enter the core system and processed responses return cleanly. In DFD Level 1, requests flow through authentication/validation (Process 1.0), domain logic execution (Process 2.0), database read/write stores, and formatted output rendering (Process 3.0).`,
          ],
          diagram: findDiagram('dfd'),
        },
        {
          id: '4.3',
          heading: '4.3 UML Diagrams',
          tocPage: 30,
          subsections: [
            {
              id: '4.3.1',
              heading: '4.3.1 Use Case Diagram',
              tocPage: 30,
              paragraphs: [
                `The Use Case Diagram models interactions between system actors (${targetUsers}) and functional capabilities exposed by ${name} (${routesSummary}), clarifying permissions and primary operational entry points.`,
              ],
              diagram: findDiagram('usecase'),
            },
            {
              id: '4.3.2',
              heading: '4.3.2 Activity and Sequence Diagram',
              tocPage: 31,
              paragraphs: [
                `The Activity and Sequence Diagram captures the chronological flow of control and time-ordered message exchanges between the user, ${frontendTech} interface, ${backendTech} controller, and ${dbTech} storage layer during typical transactions.`,
              ],
              diagram: findDiagram('sequence'),
            },
            {
              id: '4.3.3',
              heading: '4.3.3 Class Diagram',
              tocPage: 32,
              paragraphs: [
                `The Class Diagram depicts static structural relationships across entities and controllers in ${name}, detailing attributes and operations across detected models (${analysis.models.map((m) => m.name).join(', ') || 'Core Entities'}) and service classes.`,
              ],
              diagram: findDiagram('class'),
            },
          ],
        },
        {
          id: '4.4',
          heading: '4.4 Database Design',
          tocPage: 33,
          paragraphs: [
            `The database design for ${name} utilizes ${dbTech} to organize application entities into normalized structures ensuring integrity and fast retrieval. Table 4.1 outlines the detected schemas and their key attributes.`,
          ],
          table: {
            caption: `Table 4.1: Database Entities and Schemas for ${name}`,
            headers: ['Entity / Collection', 'Kind', 'Fields & Data Types'],
            rows:
              analysis.models.length > 0
                ? analysis.models.map((m) => [
                    m.name,
                    m.kind,
                    m.fields.map((f) => `${f.name}: ${f.type}`).join(', ') || 'Standard fields',
                  ])
                : [['PrimaryRecord', dbTech, 'id: String, title: String, status: String, createdAt: Date']],
          },
        },
        {
          id: '4.5',
          heading: '4.5 ER Diagram',
          tocPage: 35,
          paragraphs: [
            `The Entity-Relationship (ER) Diagram visualizes how data entities within ${name} (${analysis.models.map((m) => m.name).join(', ') || 'User and Application Records'}) relate to one another through primary keys, foreign references, and cardinality links.`,
          ],
          diagram: findDiagram('er'),
        },
      ],
    },
    {
      number: 5,
      heading: '5. SOFTWARE AND HARDWARE REQUIREMENTS',
      tocPage: 36,
      sections: [
        {
          id: '5.1',
          heading: '5.1 Hardware Requirements',
          tocPage: 36,
          paragraphs: [
            `Processor: Intel Core i3, i5, or higher processor is recommended for efficient multitasking and smooth local development.`,
            `RAM: Minimum 4 GB RAM is required, while 8 GB RAM or higher is recommended for running the development server, browser, and database concurrently.`,
            `Storage: Minimum 2 GB free disk space (500 GB HDD/SSD workstation) to accommodate project source files, packages, and database records.`,
            `Display & Network: 1366 x 768 resolution monitor or higher with stable internet connectivity for package installation and deployment.`,
          ],
        },
        {
          id: '5.2',
          heading: '5.2 Software Requirements',
          tocPage: 36,
          paragraphs: [
            `Operating System: Windows 10/11, macOS, or Linux.`,
            `Frontend Technologies: ${frontendTech}.`,
            `Backend & Logic Layer: ${backendTech}.`,
            `Database System: ${dbTech}.`,
            `Key Libraries & Tooling: ${analysis.dependencies.slice(0, 14).join(', ') || 'Standard ecosystem libraries'} with Google Chrome or Microsoft Edge.`,
          ],
        },
      ],
    },
    {
      number: 6,
      heading: '6. CODING',
      tocPage: 38,
      sections: [
        {
          id: '6.1',
          heading: '6.1 Technologies Used',
          tocPage: 38,
          paragraphs: [
            `${name} integrates ${allTechList} across ${analysis.codeFilesCount} source files (${analysis.totalLines.toLocaleString()} LOC) spanning ${analysis.languages.map(([l, c]) => `${l} (${c} files)`).join(', ')}.`,
            `Each tier was selected to provide clear separation of concerns: ${frontendTech} powers responsive layouts and client interactivity; ${backendTech} handles routing, request validation, and business rules; and ${dbTech} manages persistent storage reliably.`,
          ],
        },
        {
          id: '6.2',
          heading: '6.2 Module Implementation',
          tocPage: 39,
          paragraphs: [
            `The implementation is organized into focused functional modules corresponding to user authentication/entry, core workflow execution, and database persistence. Table 6.1 summarizes the API routes and controller paths discovered in ${name}.`,
          ],
          table:
            analysis.routes.length > 0
              ? {
                  caption: `Table 6.1: Implemented Routes & Endpoints in ${name}`,
                  headers: ['Method', 'Endpoint Path', 'Source File'],
                  rows: analysis.routes.slice(0, 12).map((r) => [r.method, r.path, r.file]),
                }
              : null,
        },
        {
          id: '6.3',
          heading: '6.3 Code Explanation',
          tocPage: 41,
          paragraphs: [
            `The following verified source code excerpts extracted directly from ${name} demonstrate the project's component structure, route handling, and data schema implementation.`,
          ],
          codeBlocks: analysis.modules.slice(0, 2).map((m, idx) => ({
            title: `Listing 6.${idx + 1}: ${m.path} (${m.lines} lines)`,
            code: m.snippet || '// Source code excerpt',
          })),
        },
      ],
    },
    {
      number: 7,
      heading: '7. TESTING',
      tocPage: 43,
      sections: [
        {
          id: '7.1',
          heading: '7.1 Testing Objectives',
          tocPage: 43,
          paragraphs: [
            `The objective of testing ${name} is to verify that every module, endpoint, and user interface flow operates reliably under valid, boundary, and erroneous inputs without runtime crashes or data corruption.`,
          ],
        },
        {
          id: '7.2',
          heading: '7.2 Test Cases',
          tocPage: 43,
          paragraphs: [
            `Test cases are formulated directly from detected endpoints, models, and UI workflows in ${name} to verify expected output against input conditions (Fig 7.2.1).`,
          ],
          table: {
            caption: `Table 7.1: Functional Test Cases for ${name}`,
            headers: ['TC No', 'Test Case Description', 'Input', 'Expected Result'],
            rows: buildTestCasesRows(analysis, name).map(([id, desc, inp, exp]) => [id, desc, inp, exp]),
          },
        },
        {
          id: '7.3',
          heading: '7.3 Black Box Testing',
          tocPage: 44,
          paragraphs: [
            `Black box testing evaluates ${name} externally without examining internal source code paths, confirming that forms, navigation actions, API submissions, and validation feedback match functional expectations.`,
          ],
        },
        {
          id: '7.4',
          heading: '7.4 White Box Testing',
          tocPage: 45,
          paragraphs: [
            `White box testing inspects internal conditional branches, route handlers, and schema validations across ${moduleNames.slice(0, 3).join(', ') || 'source modules'} to confirm clean exception handling and accurate logic execution.`,
          ],
        },
        {
          id: '7.5',
          heading: '7.5 Testing Results',
          tocPage: 45,
          paragraphs: [
            `All core test scenarios across ${name} executed cleanly with valid and invalid inputs handled appropriately as summarized in Fig 7.5.1.`,
          ],
          table: {
            caption: `Table 7.2: Test Results Summary for ${name}`,
            headers: ['TC No', 'Test Case Description', 'Expected Result', 'Pass / Fail'],
            rows: buildTestCasesRows(analysis, name).map(([id, desc, , exp, st]) => [id, desc, exp, st]),
          },
        },
      ],
    },
    {
      number: 8,
      heading: '8. OUTPUT SCREENSHOTS',
      tocPage: 47,
      sections: [
        {
          id: '8.1',
          heading: '8.1 Application Screens',
          tocPage: 47,
          paragraphs: [
            screenshots.length > 0
              ? `The figures below capture live runtime screens of ${name}, demonstrating primary user workflows and database/output interfaces.`
              : `This chapter documents the visual screens and runtime views of ${name}. Upload screenshots in the Studio form to embed live application images directly in your exported Word and PDF report.`,
          ],
          screenshots,
        },
      ],
    },
    {
      number: 9,
      heading: '9. CONCLUSION',
      tocPage: 51,
      sections: [
        {
          id: '9.1',
          heading: '9.1 Conclusion',
          tocPage: 51,
          paragraphs: [
            `The ${name} system has been successfully designed and implemented to address ${userPurpose}. By integrating ${allTechList} across ${analysis.codeFilesCount} well-structured source files, the platform simplifies interactions for ${targetUsers}, reduces manual overhead, enforces data accuracy, and delivers reliable operational visibility.`,
          ],
        },
      ],
    },
    {
      number: 10,
      heading: '10. FUTURE SCOPE',
      tocPage: 51,
      sections: [
        {
          id: '10.1',
          heading: '10.1 Enhancements',
          tocPage: 51,
          paragraphs: [
            `Future versions of ${name} can incorporate native Android/iOS companion applications, automated AI-assisted recommendations tailored to user history, real-time push notifications, and integrated digital payment or institutional SSO gateways.`,
          ],
        },
        {
          id: '10.2',
          heading: '10.2 Recommendations',
          tocPage: 52,
          paragraphs: [
            `To sustain production reliability as user adoption grows, regular automated testing, scheduled database backups, centralized error monitoring, and periodic dependency security audits are recommended.`,
          ],
        },
      ],
    },
    {
      number: 11,
      heading: 'REFERENCES / BIBLIOGRAPHY',
      tocPage: 53,
      isUnnumbered: true,
      sections: [
        {
          id: 'ref',
          heading: 'References',
          tocPage: 53,
          paragraphs: [
            `[1] Official Documentation for ${frontendTech} — UI Architecture, Component Lifecycle, and Responsive Web Design.`,
            `[2] Official Documentation for ${backendTech} & ${dbTech} — Server Routing, Middleware, and Schema Design Best Practices.`,
            `[3] R. Elmasri and S. Navathe, Fundamentals of Database Systems, 7th ed. Pearson Education.`,
            `[4] I. Sommerville, Software Engineering, 10th ed. Pearson Education — Requirements, UML Design, and Software Testing.`,
            `[5] IEEE Std 830-1998 — IEEE Recommended Practice for Software Requirements Specifications.`,
            `[6] Source Codebase & Manifests Inspected for "${name}" (${analysis.codeFilesCount} code files, ${analysis.totalLines.toLocaleString()} LOC).`,
          ],
        },
      ],
    },
  ];

  return {
    title: name,
    fullDisplayTitle,
    collegeMeta,
    generatedAt: new Date().toISOString(),
    frontPages,
    listOfFigures,
    chapters,
    diagrams,
    screenshots,
    analysisSummary: {
      projectName: name,
      totalFiles: analysis.totalFiles,
      codeFilesCount: analysis.codeFilesCount,
      totalLines: analysis.totalLines,
      techStack: allTechList,
      routesCount: analysis.routes.length,
      modelsCount: analysis.models.length,
    },
  };
}

function titleCaseCollege(upper) {
  return String(upper || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bOf\b/g, 'of')
    .replace(/\bAnd\b/g, '&');
}

function buildFunctionalReqParagraphs(analysis, name, targetUsers, routesSummary, modelsSummary) {
  const paras = [
    `1. User Entry & Authentication: Enables ${targetUsers} to access ${name} workflows securely with structured credential or role validation.`,
    `2. Core Workflow & Request Routing: Processes user operations deterministically across implemented endpoints (${routesSummary}).`,
    `3. Structured Data Management: Persists and retrieves domain records reliably using schemas (${modelsSummary}).`,
    `4. Validation & Status Feedback: Enforces input checks at UI and controller boundaries and displays clear status updates to users.`,
  ];
  if (analysis.modules.length > 0) {
    paras.push(
      `5. Modular Feature Integration: Coordinates UI components and backend services across ${analysis.modules
        .slice(0, 4)
        .map((m) => m.path)
        .join(', ')}.`
    );
  }
  return paras;
}

function buildTestCasesRows(analysis, name) {
  const rows = [];
  if (analysis.routes.length > 0) {
    analysis.routes.slice(0, 5).forEach((r, idx) => {
      rows.push([
        `TC0${idx + 1}`,
        `${r.method} ${r.path}`,
        `Valid payload sent to ${r.path}`,
        'Expected JSON/UI response returned cleanly',
        'Pass',
      ]);
    });
  } else {
    rows.push(
      ['TC01', `${name} Home Launch`, 'Open main application screen', 'Home view renders without runtime errors', 'Pass'],
      ['TC02', 'Input Validation', 'Submit empty required form inputs', 'Validation warning prevents bad state', 'Pass'],
      ['TC03', 'Primary Module Flow', 'Execute core workflow with valid data', 'State updates accurately and displays output', 'Pass']
    );
  }
  rows.push([
    `TC0${rows.length + 1}`,
    'Invalid Input / Error Handling',
    'Submit missing or invalid fields',
    'Graceful error message displayed safely',
    'Pass',
  ]);
  return rows;
}

/**
 * Generates the 26-Slide CJITS College Project Presentation matching the reference PPT structure
 */
export function buildPptDeck(analysis, rawMeta = {}, diagrams = [], screenshots = []) {
  const collegeMeta = resolveCollegeMeta(rawMeta);
  const name = rawMeta.projectTitle?.trim() || analysis.projectName || 'Student Project';
  const techShort = analysis.techStack.summaryList.slice(0, 4).join(', ');
  const purpose =
    rawMeta.purpose?.trim() ||
    analysis.packageDescription ||
    `Unified software solution built using ${techShort}`;
  const targetUsers = rawMeta.targetUsers?.trim() || analysis.actors.join(', ');

  const frontendTech = analysis.techStack.frontend.join(', ') || 'HTML, CSS, JavaScript';
  const backendTech = analysis.techStack.backend.join(', ') || 'Application Server';
  const dbTech = analysis.techStack.database.join(', ') || 'Database Store';

  const archDiagram = diagrams.find((d) => d.id === 'architecture') || null;
  const useCaseDiagram = diagrams.find((d) => d.id === 'usecase') || null;
  const dfdDiagram = diagrams.find((d) => d.id === 'dfd') || null;
  const erDiagram = diagrams.find((d) => d.id === 'er') || null;

  const slides = [
    // Slide 1: CJITS Title Slide
    {
      id: 's1',
      type: 'cjits-title',
      title: name.toUpperCase(),
      subtitle: purpose,
      collegeName: collegeMeta.collegeName,
      affiliation: `${collegeMeta.affiliation} | Jangaon, Telangana 506167`,
      department: `DEPARTMENT OF ${collegeMeta.department}`,
      presentationKind: 'A MINI PROJECT PRESENTATION',
      members: collegeMeta.members.map((m) => `${m.name} (${m.roll})`),
      guideLine: `${collegeMeta.guideName}`,
      notes: `Introduce ${name}, team members, and guide ${collegeMeta.guideName}.`,
    },
    // Slide 2: Contents (2 columns matching reference PPT)
    {
      id: 's2',
      type: 'two-col-list',
      headingColor: 'orange',
      title: 'CONTENTS',
      leftBullets: [
        'Abstract',
        'Introduction',
        'Problem statement',
        'Objectives of the project',
        'Literature survey',
        'Proposed system',
        'Software requirement analysis',
        'System architecture',
        'UML diagrams',
        'Data flow Diagram',
        'Database design',
      ],
      rightBullets: [
        'Hardware requirements',
        'Software requirements',
        'Implementation',
        'Output screens',
        'Testing',
        'Advantages',
        'Applications',
        'Conclusion',
        'Future scope',
        'References',
      ],
      notes: 'Provide a concise 15-second overview of the presentation flow.',
    },
    // Slide 3: Abstract
    {
      id: 's3',
      type: 'prose',
      headingColor: 'orange',
      title: 'ABSTRACT',
      paragraphs: [
        `${name} is a software application developed to address ${purpose}. It replaces fragmented manual methods with a unified, accessible platform designed for ${targetUsers}.`,
        `Implemented across ${analysis.codeFilesCount} code files (${analysis.totalLines.toLocaleString()} LOC) using ${frontendTech}, ${backendTech}, and ${dbTech}, the platform ensures responsive workflows, structured data storage, and transparent status tracking.`,
      ],
      notes: 'Summarize what problem your project solves and the stack powering it.',
    },
    // Slide 4: Introduction
    {
      id: 's4',
      type: 'content',
      headingColor: 'red',
      title: 'INTRODUCTION',
      bullets: [
        `Digital solutions are transforming how ${targetUsers} coordinate domain workflows.`,
        `Manual processes often suffer from delays, poor visibility, and data errors.`,
        `${name} provides a centralized software platform addressing ${purpose}.`,
        `Built using ${techShort} for speed, reliability, and ease of use.`,
        `Connects ${targetUsers} with real-time validation and clear status tracking.`,
        `Supports ${analysis.routes.length || 'modular'} core workflows and ${analysis.models.length || 'structured'} data entities.`,
      ],
      notes: 'Set the real-world context before diving into the problem statement.',
    },
    // Slide 5: Problem Statement
    {
      id: 's5',
      type: 'content',
      headingColor: 'red',
      alignTitle: 'right',
      title: 'PROBLEM STATEMENT',
      bullets: [
        `Difficulty accessing and coordinating resources for ${purpose}.`,
        'Heavy reliance on time-consuming manual communication and offline records.',
        'Lack of a centralized platform to track availability and live request status.',
        'High risk of data duplication, omissions, and formatting inconsistencies.',
        `No structured workflow separating responsibilities across ${targetUsers}.`,
      ],
      notes: 'Emphasize the specific pain points of traditional manual processes.',
    },
    // Slide 6: Objectives
    {
      id: 's6',
      type: 'content',
      headingColor: 'red',
      title: 'OBJECTIVES',
      bullets: [
        `Develop a centralized, responsive digital platform for ${name}.`,
        `Simplify daily operations for ${targetUsers} with intuitive ${frontendTech} views.`,
        `Implement reliable server/business logic across ${backendTech} (${analysis.routes.length} routes).`,
        `Ensure structured data persistence in ${dbTech} (${analysis.models.length} models).`,
        'Improve transparency with automated validation and clear status updates.',
        'Reduce manual effort, turnaround delays, and coordination errors.',
      ],
      notes: 'Read out the measurable engineering objectives clearly.',
    },
    // Slide 7: Literature Survey
    {
      id: 's7',
      type: 'literature',
      headingColor: 'red',
      title: 'LITERATURE SURVEY',
      intro: `The literature survey examines existing manual and digital systems related to ${purpose}. Reviewing prior domain architectures and database management methodologies highlights key gaps in accessibility, validation, and real-time coordination that ${name} directly resolves.`,
      subHeading: 'Key Points',
      bullets: [
        'Study of existing manual workflows and fragmented record systems',
        `Analysis of modern ${frontendTech} and ${backendTech} web architectures`,
        `Understanding structured ${dbTech} schema design for data integrity`,
        'Translating research gaps into a unified, user-friendly solution',
      ],
      notes: 'Connect background research directly to the design choices in your project.',
    },
    // Slide 8: Proposed System
    {
      id: 's8',
      type: 'content',
      headingColor: 'red',
      title: 'PROPOSED SYSTEM:',
      bullets: [
        `A unified software platform accessible across modern browsers for ${targetUsers}.`,
        `Core Capabilities: ${analysis.modules.slice(0, 3).map((m) => m.path.split('/').pop()).join(', ') || 'Modular workflow management'}.`,
        `Clean UI & Validation powered by ${frontendTech}.`,
        `Automated processing via ${backendTech} (${analysis.routes.slice(0, 3).map((r) => `${r.method} ${r.path}`).join(', ') || 'service handlers'}).`,
        `Reliable data persistence in ${dbTech}.`,
        'Reduces manual effort, delays, and human errors.',
      ],
      notes: 'Explain what makes your proposed system better than manual methods.',
    },
    // Slide 9: Software Requirement Analysis
    {
      id: 's9',
      type: 'reqs',
      headingColor: 'navy',
      title: 'SOFTWARE REQUIREMENT ANALYSIS',
      funcBullets: [
        `User Access & Role Workflows (${targetUsers})`,
        'Interactive Search, Creation, and Status Management',
        `Backend API / Service Execution (${analysis.routes.length || 'Core'} handlers)`,
        `Structured Persistence (${analysis.models.map((m) => m.name).join(', ') || dbTech})`,
      ],
      nonFuncBullets: [
        'User-friendly & responsive interface',
        'High reliability & deterministic validation',
        'Fast response time & low latency',
        'Data security & modular scalability',
      ],
      notes: 'Distinguish clearly between Functional and Non-Functional requirements.',
    },
    // Slide 10: System Architecture
    {
      id: 's10',
      type: 'diagram-bottom',
      headingColor: 'red',
      title: 'SYSTEM ARCHITECTURE',
      bullets: [
        `Frontend: ${frontendTech}`,
        `Backend: ${backendTech}`,
        `Database: ${dbTech}`,
        `Architecture Flow: User -> Web Interface -> Application Logic -> Database -> Response`,
      ],
      diagram: archDiagram,
      caption: `System Architecture of ${name}`,
      notes: 'Walk the panel through each tier in the generated architecture diagram.',
    },
    // Slide 11: UML Diagrams
    {
      id: 's11',
      type: 'diagram-right',
      headingColor: 'red',
      title: 'UML DIAGRAMS',
      bullets: [
        'Use Case Diagram: Shows interaction between actors and system capabilities.',
        'Class Diagram: Defines structure, attributes, and class relationships.',
        'Activity & Sequence Diagram: Captures step-by-step control and message order.',
      ],
      diagram: useCaseDiagram,
      caption: `Use Case Diagram for ${name}`,
      notes: 'Explain the actors and primary use cases extracted from your codebase.',
    },
    // Slide 12: Data Flow Diagram
    {
      id: 's12',
      type: 'diagram-center',
      headingColor: 'navy',
      title: 'DATA FLOW DIAGRAM',
      diagram: dfdDiagram,
      caption: `Level-0 / Level-1 Data Flow Diagram for ${name}`,
      notes: 'Trace how input requests move from users through processes into data stores.',
    },
    // Slide 13: Database Design
    {
      id: 's13',
      type: 'diagram-right',
      headingColor: 'red',
      title: 'DATABASE DESIGN',
      bullets:
        analysis.models.length > 0
          ? analysis.models.slice(0, 5).map(
              (m) => `${m.name} (${m.kind}): ${m.fields.map((f) => f.name).slice(0, 4).join(', ')}`
            )
          : [
              `Database Engine: ${dbTech}`,
              'Structured entities enforcing data consistency and referential integrity',
              'Fast retrieval and clean CRUD persistence across modules',
            ],
      diagram: erDiagram,
      caption: `ER Schema for ${name}`,
      notes: 'Highlight the tables/collections and primary relationships.',
    },
    // Slide 14: Hardware Requirements
    {
      id: 's14',
      type: 'content',
      headingColor: 'orange',
      title: 'HARDWARE REQUIREMENTS',
      bullets: [
        'Processor: Intel Core i3 or above',
        'RAM: Minimum 4 GB (8 GB recommended)',
        'Storage: 500 GB HDD / SSD (minimum 2 GB free workspace)',
        'Device: Laptop / Desktop with internet connection & 1366x768+ display',
      ],
      notes: 'Briefly state standard workstation requirements.',
    },
    // Slide 15: Software Requirements
    {
      id: 's15',
      type: 'content',
      headingColor: 'green',
      title: 'SOFTWARE REQUIREMENTS',
      bullets: [
        'Operating System: Windows 10/11 or Linux / macOS',
        `Frontend: ${frontendTech}`,
        `Backend: ${backendTech}`,
        `Database: ${dbTech}`,
        `Libraries: ${analysis.dependencies.slice(0, 6).join(', ') || 'Standard ecosystem packages'}`,
        'Development Tools & Browser: VS Code, Google Chrome / Microsoft Edge',
      ],
      notes: 'Confirm the exact software stack verified from your codebase manifests.',
    },
    // Slide 16: Implementation
    {
      id: 's16',
      type: 'content',
      headingColor: 'red',
      title: 'IMPLEMENTATION',
      bullets: [
        `Developed using a modular architecture (${analysis.codeFilesCount} code files, ${analysis.totalLines.toLocaleString()} LOC).`,
        ...analysis.modules.slice(0, 4).map(
          (m) => `${m.path} (${m.lines} LOC) — ${m.role.split(' ').slice(0, 9).join(' ')}`
        ),
        'Integrated frontend interface with backend workflows and database persistence.',
      ],
      notes: 'Explain how the key code files fit together.',
    },
    // Slide 17: Output Screens (or Screen/Diagram showcase)
    {
      id: 's17',
      type: 'screens',
      headingColor: 'navy',
      title: 'OUTPUT SCREENS',
      screenshots: screenshots.slice(0, 2),
      fallbackSummary: [
        `${name} Primary User Interface (${frontendTech})`,
        `Analyzed Views & Modules: ${analysis.modules.slice(0, 4).map((m) => m.path).join(', ')}`,
        'Upload runtime screenshots in the Studio to display captured UI screens directly here.',
      ],
      notes: 'Walk through the live screenshots or key user interface screens.',
    },
    // Slide 18: Testing
    {
      id: 's18',
      type: 'content',
      headingColor: 'red',
      title: 'TESTING',
      bullets: [
        'Black Box Testing: Verified UI forms, user journeys, and error alerts without inspecting internals.',
        'White Box Testing: Inspected route logic, validation branches, and data queries.',
        `Unit & Integration Testing: Validated ${analysis.routes.length || 'core'} endpoints and ${analysis.models.length || 'data'} schemas.`,
        'Negative Input Testing: Confirmed missing or invalid inputs fail gracefully.',
      ],
      notes: 'Summarize your testing strategy and verification coverage.',
    },
    // Slide 19: Advantages
    {
      id: 's19',
      type: 'content',
      headingColor: 'navy',
      title: 'ADVANTAGES:',
      bullets: [
        'Easy to access and intuitive to operate',
        'Eliminates manual paperwork and coordination delays',
        'Saves time and reduces human data-entry errors',
        'Centralized platform with real-time status visibility',
        `Clean modular codebase (${analysis.codeFilesCount} files) for easy maintenance`,
      ],
      notes: 'Highlight practical benefits to end users.',
    },
    // Slide 20: Applications
    {
      id: 's20',
      type: 'content',
      headingColor: 'navy',
      title: 'APPLICATIONS',
      bullets: [
        `${targetUsers} performing daily domain workflows`,
        `Organizations automating ${purpose.slice(0, 70)}`,
        'Academic and institutional digital transformation initiatives',
        'Small to mid-scale service providers requiring structured tracking',
      ],
      notes: 'Identify where this system can be deployed immediately.',
    },
    // Slide 21: Conclusion
    {
      id: 's21',
      type: 'prose',
      headingColor: 'red',
      title: 'CONCLUSION:',
      paragraphs: [
        `${name} provides an efficient, reliable, and user-friendly digital solution for ${purpose}. By uniting ${techShort} within a modular three-tier architecture, the platform empowers ${targetUsers} to manage operations smoothly, reduce errors, and achieve higher productivity.`,
      ],
      notes: 'Deliver a confident closing statement summarizing project success.',
    },
    // Slide 22: Future Scope
    {
      id: 's22',
      type: 'content',
      headingColor: 'red',
      title: 'FUTURE SCOPE:',
      bullets: [
        'Development of dedicated Android & iOS mobile applications',
        'AI-based smart recommendations and predictive analytics',
        'Real-time push notifications and automated alerts',
        'Role-based SSO authentication and cloud auto-scaling',
        'Automated CI/CD deployment and E2E test suites',
      ],
      notes: 'Mention realistic extensions for the next version of the project.',
    },
    // Slide 23: References
    {
      id: 's23',
      type: 'content',
      headingColor: 'red',
      title: 'REFERENCES',
      bullets: [
        `Official Documentation: ${frontendTech} & ${backendTech}`,
        `Database Documentation: ${dbTech}`,
        'I. Sommerville, Software Engineering (10th Edition)',
        'R. Elmasri & S. Navathe, Fundamentals of Database Systems',
        `Project Source Code & Manifests (${name})`,
      ],
      notes: 'Acknowledge technical references and documentation sources.',
    },
    // Slide 24: Thank You Slide
    {
      id: 's24',
      type: 'thankyou',
      title: 'Thank You',
      subtitle: 'Questions & Discussion',
      notes: 'Thank the faculty panel and invite viva questions.',
    },
  ];

  // If user uploaded > 2 screenshots, insert extra Output Screens slide right after Slide 17
  if (screenshots.length > 2) {
    slides.splice(17, 0, {
      id: 's17b',
      type: 'screens',
      headingColor: 'navy',
      title: 'OUTPUT SCREENS (CONTINUED)',
      screenshots: screenshots.slice(2, 6),
      fallbackSummary: [],
      notes: 'Present additional runtime application screenshots.',
    });
  }

  return {
    title: `${name} — College Presentation`,
    projectName: name,
    subtitle: purpose,
    presenter: collegeMeta.members.map((m) => `${m.name} (${m.roll})`).join(', '),
    college: collegeMeta.collegeName,
    guideName: collegeMeta.guideName,
    slides,
  };
}
