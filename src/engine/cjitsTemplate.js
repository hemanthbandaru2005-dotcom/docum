export const DEFAULT_CJITS_META = {
  reportKind: 'A Mini Project Report',
  collegeName: 'CHRISTU JYOTHI INSTITUTE OF TECHNOLOGY & SCIENCE',
  collegeAddress: 'Colombo Nagar, Yeshwanthapur, Jangaon, 506167, Telangana',
  affiliation: 'Affiliated to JNTUH Hyderabad',
  department: 'COMPUTER SCIENCE & ENGINEERING',
  degree: 'Bachelor of Technology',
  academicYear: '2025-2026',
  certificateYear: '2025-2026',
  guideName: 'Dr.P.U.ANITHA',
  guideDesignation: 'Associate Professor',
  coGuideName: 'Mrs.CH.PRUDVINI',
  coGuideDesignation: 'Assistant Professor',
  hodName: 'Mr. M. RAMARAJU',
  hodDesignation: 'Assistant Professor',
  directorName: 'Rev.Fr.D. VIJAYA PAUREDDY',
  principalName: 'Dr. S. CHANDRASHEKHAR REDDY',
  members: [
    { name: 'AARAV SHARMA', roll: '24XX1A0501' },
    { name: 'ANANYA REDDY', roll: '24XX1A0502' },
    { name: 'ROHAN VERMA', roll: '24XX1A0503' },
    { name: 'PRIYA NAIR', roll: '24XX1A0504' },
  ],
};

export const CJITS_INSTITUTE_VISION =
  'To admit and groom students from rural backgrounds and be a truly rural technical institution, benefiting society and the nation as a whole institute.';

export const CJITS_INSTITUTE_MISSION_INTRO =
  'The mission of the institution is to create, deliver, and refine knowledge. Being a rural technical institute, we aim to:';

export const CJITS_INSTITUTE_MISSIONS = [
  '1. Enhance our position as one of the best technical institutions and measure our performance against the highest defined standards.',
  '2. Provide the highest quality learning environment to our students for their greater wellbeing so as to equip them with the highest technical and professional ethics.',
  '3. Produce engineering graduates fully equipped to meet the ever-growing needs of industry and society.',
];

export const CJITS_DEPT_VISION = [
  'To be a center of eminence to mold young, fresh minds into challenging computer science professionals with ethical values.',
];

export const CJITS_DEPT_MISSION = [
  'Enrich the knowledge and wisdom with repository of books and modernized laboratory aided by dedicated resources.',
  'Organize training and activities on upcoming techniques, and interpersonal skills.',
  'Develop the ability to provide sustainable solutions to real world situations with collaborations.',
];

export const CJITS_PEOS = [
  {
    code: 'PEO1',
    text: 'Graduates of B.Tech(CSE) are able to Formulate, analyze and solve hardware and software problems within the constraints and pursue research.',
  },
  {
    code: 'PEO2',
    text: 'Demonstrate knowledge in core areas of Computer science and related engineering to comprehend engineering trade-offs to create novel products.',
  },
  {
    code: 'PEO3',
    text: 'Show the awareness of life-long learning needed for a successful professional career and exhibit ethical values, excellence, leadership and social responsibility.',
  },
];

export const CJITS_POS = [
  {
    code: 'PO1',
    text: 'Engineering knowledge: Apply the knowledge of mathematics, science, engineering fundamentals, and an engineering specialization to the solution of complex engineering problems.',
  },
  {
    code: 'PO2',
    text: 'Problem analysis: Identify, formulate, review research literature, and analyze complex engineering problems reaching substantiated conclusions using first principles of mathematics, natural sciences, and engineering sciences.',
  },
  {
    code: 'PO3',
    text: 'Design/development of solutions: Design solutions for complex engineering problems and design system components or processes that meet the specified needs with appropriate consideration for the public health and safety, and the cultural, societal, and environmental considerations.',
  },
  {
    code: 'PO4',
    text: 'Conduct investigations of complex problems: Use research-based knowledge and research methods including design of experiments, analysis and interpretation of data, and synthesis of the information to provide valid conclusions.',
  },
  {
    code: 'PO5',
    text: 'Modern tool usage: Create, select, and apply appropriate techniques, resources, and modern engineering and IT tools including prediction and modelling to complex engineering activities with an understanding of the limitations.',
  },
  {
    code: 'PO6',
    text: 'The engineer and society: Apply reasoning informed by the contextual knowledge to assess societal, health, safety, legal and cultural issues and the consequent responsibilities relevant to the professional engineering practice.',
  },
  {
    code: 'PO7',
    text: 'Environment and sustainability: Understand the impact of the professional engineering solutions in societal and environmental contexts, and demonstrate the knowledge of, and need for sustainable development.',
  },
  {
    code: 'PO8',
    text: 'Ethics: Apply ethical principles and commit to professional ethics and responsibilities and norms of the engineering practice.',
  },
  {
    code: 'PO9',
    text: 'Individual and team work: Function effectively as an individual, and as a member or leader in diverse teams, and in multidisciplinary settings.',
  },
  {
    code: 'PO10',
    text: 'Communication: Communicate effectively on complex engineering activities with the engineering community and with society at large, such as, being able to comprehend and write effective reports and design documentation, make effective presentations, and give and receive clear instructions.',
  },
  {
    code: 'PO11',
    text: "Project management and finance: Demonstrate knowledge and understanding of the engineering and management principles and apply these to one's own work, as a member and leader in a team, to manage projects and in multidisciplinary environments.",
  },
  {
    code: 'PO12',
    text: 'Life-long learning: Recognize the need for, and have the preparation and ability to engage in independent and lifelong learning in the broadest context of technological change.',
  },
];

export const CJITS_PSOS = [
  {
    code: 'PSO1',
    text: 'Proficiency skill: Understand, analyze and develop computer programs in the areas related to algorithms, system software, multimedia, web design, big data analytics and networking for efficient design of computer-based systems of varying complexity.',
  },
  {
    code: 'PSO2',
    text: 'Problem-Solving Skills: Apply standard practices and strategies in software project development using open-ended programming environments to deliver a quality product for business success.',
  },
  {
    code: 'PSO3',
    text: 'Successful Career and Entrepreneurship: Employ modern computer languages, environments and platforms in creating innovative career paths to be an entrepreneur and a zest for higher studies.',
  },
];

export function resolveCollegeMeta(meta = {}) {
  const validMembers = (meta.members || [])
    .filter((m) => (m?.name || '').trim() || (m?.roll || '').trim())
    .map((m) => ({
      name: (m.name || '').trim() || '[STUDENT NAME]',
      roll: (m.roll || '').trim() || '[ROLL NO]',
    }));

  const legacySingleMember =
    meta.studentName?.trim() || meta.rollNumber?.trim()
      ? [{ name: meta.studentName?.trim() || '[STUDENT NAME]', roll: meta.rollNumber?.trim() || '[ROLL NO]' }]
      : null;

  return {
    ...DEFAULT_CJITS_META,
    ...meta,
    reportKind: meta.reportKind?.trim() || DEFAULT_CJITS_META.reportKind,
    collegeName: meta.collegeName?.trim() || DEFAULT_CJITS_META.collegeName,
    collegeAddress: meta.collegeAddress?.trim() || DEFAULT_CJITS_META.collegeAddress,
    affiliation: meta.affiliation?.trim() || DEFAULT_CJITS_META.affiliation,
    department: meta.department?.trim() || DEFAULT_CJITS_META.department,
    degree: meta.degree?.trim() || DEFAULT_CJITS_META.degree,
    academicYear: meta.academicYear?.trim() || DEFAULT_CJITS_META.academicYear,
    certificateYear: meta.certificateYear?.trim() || meta.academicYear?.trim() || DEFAULT_CJITS_META.certificateYear,
    guideName: meta.guideName?.trim() || DEFAULT_CJITS_META.guideName,
    guideDesignation: meta.guideDesignation?.trim() || DEFAULT_CJITS_META.guideDesignation,
    coGuideName: meta.coGuideName?.trim() || DEFAULT_CJITS_META.coGuideName,
    coGuideDesignation: meta.coGuideDesignation?.trim() || DEFAULT_CJITS_META.coGuideDesignation,
    hodName: meta.hodName?.trim() || DEFAULT_CJITS_META.hodName,
    hodDesignation: meta.hodDesignation?.trim() || DEFAULT_CJITS_META.hodDesignation,
    directorName: meta.directorName?.trim() || DEFAULT_CJITS_META.directorName,
    principalName: meta.principalName?.trim() || DEFAULT_CJITS_META.principalName,
    members: validMembers.length > 0 ? validMembers : legacySingleMember || DEFAULT_CJITS_META.members,
  };
}
