import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  FileArchive,
  FileText,
  FolderOpen,
  Github,
  ImagePlus,
  Loader2,
  Plus,
  Presentation,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  analyzeCodebase,
  extractFilesFromFileList,
  extractFilesFromZip,
  fetchGitHubRepoFiles,
} from '../engine/codeAnalyzer';
import { renderAllDiagrams } from '../engine/diagramEngine';
import { DEFAULT_CJITS_META } from '../engine/cjitsTemplate';
import { buildPptDeck, buildProjectReport } from '../engine/reportGenerator';
import { ReportPreview } from './ReportPreview';
import { PptPreview } from './PptPreview';

const SAMPLE_MERN_FILES = [
  {
    path: 'package.json',
    ext: 'json',
    lines: 20,
    isBinary: false,
    content: JSON.stringify(
      {
        name: 'campus-track-portal',
        version: '1.0.0',
        description:
          'Smart campus attendance, assignment submission, and academic progress tracker built with React, Express, and MongoDB.',
        dependencies: {
          react: '^18.3.0',
          express: '^4.19.2',
          mongoose: '^8.5.0',
          jsonwebtoken: '^9.0.2',
          tailwindcss: '^3.4.0',
        },
      },
      null,
      2
    ),
  },
  {
    path: 'server/models/Student.js',
    ext: 'js',
    lines: 18,
    isBinary: false,
    content: `import mongoose from 'mongoose';
const studentSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  rollNumber: { type: String, required: true },
  department: { type: String, required: true },
  email: { type: String, required: true },
  attendancePercent: { type: Number, default: 100 }
});
export default mongoose.model('Student', studentSchema);`,
  },
  {
    path: 'server/models/Assignment.js',
    ext: 'js',
    lines: 16,
    isBinary: false,
    content: `import mongoose from 'mongoose';
const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subjectCode: { type: String, required: true },
  dueDate: { type: Date, required: true },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' }
});
export default mongoose.model('Assignment', assignmentSchema);`,
  },
  {
    path: 'server/routes/studentRoutes.js',
    ext: 'js',
    lines: 24,
    isBinary: false,
    content: `import express from 'express';
const router = express.Router();
router.get('/api/students', async (req, res) => res.json([]));
router.post('/api/students/register', async (req, res) => res.status(201).json({ ok: true }));
router.post('/api/assignments/submit', async (req, res) => res.status(201).json({ submitted: true }));
router.get('/api/attendance/summary', async (req, res) => res.json({ rate: 94 }));
export default router;`,
  },
  {
    path: 'client/src/pages/Dashboard.jsx',
    ext: 'jsx',
    lines: 22,
    isBinary: false,
    content: `import React from 'react';
export function StudentDashboard({ students }) {
  return <section><h1>CampusTrack Dashboard</h1></section>;
}`,
  },
];

export function DocumentStudio({
  mode,
  initialRecord,
  onBackHome,
  onSaveRecord,
  onExportDocx,
  onExportPdf,
  onExportPptx,
  exportingKind,
}) {
  const isPpt = mode === 'ppt';

  const [activeTab, setActiveTab] = useState(
    initialRecord?.isUploadedFile ? 'upload' : 'generate'
  );
  const [sourceType, setSourceType] = useState('zip');
  const [githubUrl, setGithubUrl] = useState('');
  const [parsing, setParsing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sourceLabel, setSourceLabel] = useState(initialRecord?.sourceLabel || '');
  const [analysis, setAnalysis] = useState(initialRecord?.analysis || null);
  const [showCollegePanel, setShowCollegePanel] = useState(false);

  const [meta, setMeta] = useState({
    projectTitle: initialRecord?.meta?.projectTitle || '',
    purpose: initialRecord?.meta?.purpose || '',
    targetUsers: initialRecord?.meta?.targetUsers || '',
    reportKind: initialRecord?.meta?.reportKind || DEFAULT_CJITS_META.reportKind,
    collegeName: initialRecord?.meta?.collegeName || DEFAULT_CJITS_META.collegeName,
    collegeAddress: initialRecord?.meta?.collegeAddress || DEFAULT_CJITS_META.collegeAddress,
    department: initialRecord?.meta?.department || DEFAULT_CJITS_META.department,
    academicYear: initialRecord?.meta?.academicYear || DEFAULT_CJITS_META.academicYear,
    certificateYear: initialRecord?.meta?.certificateYear || DEFAULT_CJITS_META.certificateYear,
    guideName: initialRecord?.meta?.guideName || DEFAULT_CJITS_META.guideName,
    guideDesignation: initialRecord?.meta?.guideDesignation || DEFAULT_CJITS_META.guideDesignation,
    coGuideName: initialRecord?.meta?.coGuideName || DEFAULT_CJITS_META.coGuideName,
    coGuideDesignation: initialRecord?.meta?.coGuideDesignation || DEFAULT_CJITS_META.coGuideDesignation,
    hodName: initialRecord?.meta?.hodName || DEFAULT_CJITS_META.hodName,
    hodDesignation: initialRecord?.meta?.hodDesignation || DEFAULT_CJITS_META.hodDesignation,
    directorName: initialRecord?.meta?.directorName || DEFAULT_CJITS_META.directorName,
    principalName: initialRecord?.meta?.principalName || DEFAULT_CJITS_META.principalName,
    members: initialRecord?.meta?.members || DEFAULT_CJITS_META.members,
  });

  const [screenshots, setScreenshots] = useState(initialRecord?.screenshots || []);
  const [report, setReport] = useState(!isPpt ? initialRecord?.report || null : null);
  const [deck, setDeck] = useState(isPpt ? initialRecord?.deck || null : null);
  const [uploadedFileRecord, setUploadedFileRecord] = useState(
    initialRecord?.isUploadedFile ? initialRecord : null
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const zipInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const existingFileInputRef = useRef(null);
  const screenshotInputRef = useRef(null);

  const applyParsedFiles = (files, label, overrides = {}) => {
    const result = analyzeCodebase(files, {
      projectTitle: overrides.projectTitle || meta.projectTitle,
      description: overrides.description || meta.purpose,
    });
    setAnalysis(result);
    setSourceLabel(label);
    setMeta((prev) => ({
      ...prev,
      projectTitle: prev.projectTitle || result.projectName,
      purpose: prev.purpose || result.packageDescription,
      targetUsers: prev.targetUsers || result.actors.join(', '),
    }));
    setErrorMsg('');
  };

  const handleZipChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setErrorMsg('');
    try {
      const files = await extractFilesFromZip(file);
      if (!files.length) throw new Error('No readable project files found inside this ZIP.');
      applyParsedFiles(files, file.name);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to read ZIP file.');
    } finally {
      setParsing(false);
    }
  };

  const handleFolderChange = async (e) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setParsing(true);
    setErrorMsg('');
    try {
      const files = await extractFilesFromFileList(fileList);
      if (!files.length) throw new Error('No readable source files found in selected folder.');
      applyParsedFiles(files, `${files.length} folder files`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to read selected folder.');
    } finally {
      setParsing(false);
    }
  };

  const handleFetchGitHub = async () => {
    if (!githubUrl.trim()) {
      setErrorMsg('Please enter a public GitHub repository URL.');
      return;
    }
    setParsing(true);
    setErrorMsg('');
    try {
      const { repoName, repoDescription, files } = await fetchGitHubRepoFiles(githubUrl);
      if (!files.length) throw new Error('No readable files retrieved from repository.');
      applyParsedFiles(files, `GitHub: ${repoName}`, {
        projectTitle: repoName,
        description: repoDescription,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to fetch GitHub repository.');
    } finally {
      setParsing(false);
    }
  };

  const handleLoadSample = () => {
    applyParsedFiles(SAMPLE_MERN_FILES, 'Sample MERN Project (CampusTrack)');
  };

  const handleAddScreenshots = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    const items = await Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: `sc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                caption: file.name.replace(/\.[^.]+$/, ''),
                dataUrl: reader.result,
              });
            reader.readAsDataURL(file);
          })
      )
    );
    setScreenshots((prev) => [...prev, ...items].slice(0, 8));
  };

  const updateMember = (idx, field, val) => {
    setMeta((prev) => ({
      ...prev,
      members: prev.members.map((m, i) => (i === idx ? { ...m, [field]: val } : m)),
    }));
  };

  const addMember = () => {
    if (meta.members.length >= 6) return;
    setMeta((prev) => ({
      ...prev,
      members: [...prev.members, { name: '', roll: '' }],
    }));
  };

  const removeMember = (idx) => {
    if (meta.members.length <= 1) return;
    setMeta((prev) => ({
      ...prev,
      members: prev.members.filter((_, i) => i !== idx),
    }));
  };

  const handleGenerate = async () => {
    if (!analysis) {
      setErrorMsg('Please upload a project ZIP, select a folder, fetch a GitHub repo, or click Try Sample first.');
      return;
    }
    setGenerating(true);
    setErrorMsg('');
    try {
      const mergedAnalysis = {
        ...analysis,
        projectName: meta.projectTitle?.trim() || analysis.projectName,
      };
      const diagrams = await renderAllDiagrams(mergedAnalysis);

      if (isPpt) {
        const builtDeck = buildPptDeck(mergedAnalysis, meta, diagrams, screenshots);
        setDeck(builtDeck);
        await onSaveRecord({
          id: initialRecord?.id || `ppt_${Date.now()}`,
          kind: 'ppt',
          title: builtDeck.title,
          techSummary: mergedAnalysis.techStack.summaryList.slice(0, 4).join(', '),
          sourceLabel,
          analysis: mergedAnalysis,
          meta,
          screenshots,
          deck: builtDeck,
          isUploadedFile: false,
        });
      } else {
        const builtReport = buildProjectReport(mergedAnalysis, meta, diagrams, screenshots);
        setReport(builtReport);
        await onSaveRecord({
          id: initialRecord?.id || `rep_${Date.now()}`,
          kind: 'report',
          title: `${builtReport.title} — Project Report`,
          techSummary: mergedAnalysis.techStack.summaryList.slice(0, 4).join(', '),
          sourceLabel,
          analysis: mergedAnalysis,
          meta,
          screenshots,
          report: builtReport,
          isUploadedFile: false,
        });
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setErrorMsg(err.message || 'Generation encountered an error.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUploadExisting = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

    const record = {
      id: `up_${Date.now()}`,
      kind: isPpt ? 'ppt' : 'report',
      title: file.name.replace(/\.[^.]+$/, ''),
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      fileDataUrl: dataUrl,
      techSummary: `${(file.size / 1024).toFixed(1)} KB uploaded file`,
      isUploadedFile: true,
    };

    await onSaveRecord(record);
    setUploadedFileRecord(record);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSaveCurrentPreview = async (latestDoc) => {
    if (isPpt && (latestDoc || deck)) {
      const targetDeck = latestDoc || deck;
      await onSaveRecord({
        id: initialRecord?.id || `ppt_${Date.now()}`,
        kind: 'ppt',
        title: targetDeck.title,
        techSummary: analysis?.techStack?.summaryList?.slice(0, 4).join(', ') || 'Presentation',
        sourceLabel,
        analysis,
        meta,
        screenshots,
        deck: targetDeck,
        isUploadedFile: false,
      });
    } else if (!isPpt && (latestDoc || report)) {
      const targetReport = latestDoc || report;
      await onSaveRecord({
        id: initialRecord?.id || `rep_${Date.now()}`,
        kind: 'report',
        title: `${targetReport.title} — Project Report`,
        techSummary: analysis?.techStack?.summaryList?.slice(0, 4).join(', ') || 'Academic Report',
        sourceLabel,
        analysis,
        meta,
        screenshots,
        report: targetReport,
        isUploadedFile: false,
      });
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const hasGeneratedPreview = (isPpt && deck) || (!isPpt && report);

  return (
    <div className="animate-view-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#F97316] hover:text-[#EA580C] shadow-xs transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Student Hub</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
              isPpt
                ? 'bg-red-50 text-red-600 border border-red-200/80'
                : 'bg-orange-50 text-[#EA580C] border border-orange-200/80'
            }`}
          >
            {isPpt ? <Presentation className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
            <span>{isPpt ? 'College PPT Studio' : 'College Project Report Studio'}</span>
          </span>
        </div>

        {hasGeneratedPreview && (
          <button
            type="button"
            onClick={() => {
              setReport(null);
              setDeck(null);
            }}
            className="text-xs font-semibold text-slate-600 hover:text-[#EA580C] underline underline-offset-4 cursor-pointer"
          >
            ← Change Project Code / Inputs
          </button>
        )}
      </div>

      {hasGeneratedPreview ? (
        isPpt ? (
          <PptPreview
            deck={deck}
            onUpdateDeck={setDeck}
            onExportPptx={(themeId) => onExportPptx(deck, themeId)}
            onSaveToActivity={handleSaveCurrentPreview}
            exporting={exportingKind === 'pptx'}
            savedNotice={savedNotice}
          />
        ) : (
          <ReportPreview
            report={report}
            onUpdateReport={setReport}
            onExportDocx={(latest) => onExportDocx(latest || report)}
            onExportPdf={(latest) => onExportPdf(latest || report)}
            onSaveToActivity={handleSaveCurrentPreview}
            exportingKind={exportingKind}
            savedNotice={savedNotice}
          />
        )
      ) : (
        <div className="space-y-5">
          <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('generate')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'generate'
                  ? 'bg-[#0B0B0F] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#F97316]" />
              <span>Generate from Codebase</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-[#0B0B0F] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-4 h-4 text-[#F97316]" />
              <span>Upload &amp; Manage Existing {isPpt ? 'PPT' : 'Report'}</span>
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium">
              {errorMsg}
            </div>
          )}

          {activeTab === 'generate' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Code Upload & Analyzer */}
              <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      1. Upload Project Code
                    </h2>
                    <p className="text-xs text-slate-500">
                      CJITS Pages 1–8 stay preserved automatically; code drives Chapters 1–10 &amp; slides.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="text-xs font-semibold text-[#F97316] hover:text-[#EA580C] whitespace-nowrap cursor-pointer"
                  >
                    Try Sample
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'zip', label: 'ZIP File', icon: FileArchive },
                    { id: 'folder', label: 'Folder', icon: FolderOpen },
                    { id: 'github', label: 'GitHub', icon: Github },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSourceType(item.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          sourceType === item.id
                            ? 'bg-orange-50 border-[#F97316] text-[#EA580C]'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {sourceType === 'zip' && (
                  <div>
                    <input
                      ref={zipInputRef}
                      type="file"
                      accept=".zip"
                      onChange={handleZipChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => zipInputRef.current?.click()}
                      className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#F97316] bg-slate-50/60 hover:bg-orange-50/40 p-6 flex flex-col items-center text-center transition cursor-pointer"
                    >
                      {parsing ? (
                        <Loader2 className="w-8 h-8 text-[#F97316] animate-spin mb-2" />
                      ) : (
                        <FileArchive className="w-8 h-8 text-[#F97316] mb-2" />
                      )}
                      <span className="text-sm font-semibold text-slate-800">
                        {parsing ? 'Analyzing project ZIP...' : 'Click to choose your project .zip'}
                      </span>
                      <span className="text-xs text-slate-400 mt-1">
                        Extracts routes, database schemas, modules, and code listings
                      </span>
                    </button>
                  </div>
                )}

                {sourceType === 'folder' && (
                  <div>
                    <input
                      ref={folderInputRef}
                      type="file"
                      webkitdirectory=""
                      directory=""
                      multiple
                      onChange={handleFolderChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => folderInputRef.current?.click()}
                      className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#F97316] bg-slate-50/60 hover:bg-orange-50/40 p-6 flex flex-col items-center text-center transition cursor-pointer"
                    >
                      {parsing ? (
                        <Loader2 className="w-8 h-8 text-[#F97316] animate-spin mb-2" />
                      ) : (
                        <FolderOpen className="w-8 h-8 text-[#F97316] mb-2" />
                      )}
                      <span className="text-sm font-semibold text-slate-800">
                        {parsing ? 'Scanning folder...' : 'Select your local project folder'}
                      </span>
                      <span className="text-xs text-slate-400 mt-1">
                        Ignores node_modules and .git directories automatically
                      </span>
                    </button>
                  </div>
                )}

                {sourceType === 'github' && (
                  <div className="space-y-3">
                    <input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/username/repository"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
                    />
                    <button
                      type="button"
                      disabled={parsing}
                      onClick={handleFetchGitHub}
                      className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-[#F97316] disabled:opacity-50 transition cursor-pointer"
                    >
                      {parsing ? 'Fetching Repository...' : 'Analyze Public GitHub Repo'}
                    </button>
                  </div>
                )}

                {analysis && (
                  <div className="rounded-2xl bg-[#0B0B0F] text-white p-4 space-y-3 border border-zinc-800">
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Codebase Analyzed: {sourceLabel}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white/5 p-2">
                        <p className="text-base font-bold text-white">{analysis.codeFilesCount}</p>
                        <p className="text-[10px] text-zinc-400">Code Files</p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-2">
                        <p className="text-base font-bold text-[#FB923C]">{analysis.routes.length}</p>
                        <p className="text-[10px] text-zinc-400">API Routes</p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-2">
                        <p className="text-base font-bold text-white">{analysis.models.length}</p>
                        <p className="text-[10px] text-zinc-400">DB Models</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {analysis.techStack.summaryList.slice(0, 6).map((tech) => (
                        <span
                          key={tech}
                          className="text-[11px] px-2 py-0.5 rounded-full bg-[#F97316]/20 text-[#FDBA74] border border-[#F97316]/30"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={generating}
                      onClick={handleGenerate}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] text-white text-sm font-bold shadow-[0_6px_18px_-4px_rgba(249,115,22,0.7)] hover:brightness-105 disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      <span>
                        {generating
                          ? 'Generating & Rendering Diagrams...'
                          : isPpt
                          ? 'Generate 26-Slide College PPT'
                          : 'Generate Full College Report'}
                      </span>
                    </button>
                  </div>
                )}

                {/* Optional Output Screenshots Uploader */}
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Output Screenshots (Optional)</p>
                      <p className="text-[11px] text-slate-500">
                        Embedded into Chapter 8 &amp; PPT Output Screens slides
                      </p>
                    </div>
                    <input
                      ref={screenshotInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleAddScreenshots}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => screenshotInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#F97316] hover:text-[#EA580C] cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Add Images</span>
                    </button>
                  </div>
                  {screenshots.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {screenshots.map((sc) => (
                        <div key={sc.id} className="relative group rounded-lg overflow-hidden border border-slate-200 bg-white">
                          <img src={sc.dataUrl} alt={sc.caption} className="h-14 w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setScreenshots((p) => p.filter((x) => x.id !== sc.id))}
                            className="absolute top-1 right-1 p-0.5 rounded bg-black/70 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Project Explanation & CJITS Team Metadata */}
              <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      2. Project Explanation &amp; College Template Details
                    </h2>
                    <p className="text-xs text-slate-500">
                      CJITS Pages 1–8 (Cover, Certificate, Declaration, Ack, Vision/Mission, PEOs, POs) are included automatically.
                    </p>
                  </div>
                  <Code2 className="w-5 h-5 text-[#F97316]" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Project Title
                    </label>
                    <input
                      type="text"
                      value={meta.projectTitle}
                      onChange={(e) => setMeta({ ...meta, projectTitle: e.target.value })}
                      placeholder="e.g., Agro Track - Empowering Farmers with Essential Tools"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Project Purpose &amp; Short Explanation
                    </label>
                    <textarea
                      rows={3}
                      value={meta.purpose}
                      onChange={(e) => setMeta({ ...meta, purpose: e.target.value })}
                      placeholder="Explain what problem your project solves and its key workflows..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Users / Actors
                    </label>
                    <input
                      type="text"
                      value={meta.targetUsers}
                      onChange={(e) => setMeta({ ...meta, targetUsers: e.target.value })}
                      placeholder="e.g., Farmers, Equipment Owners"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Academic Year
                    </label>
                    <input
                      type="text"
                      value={meta.academicYear}
                      onChange={(e) => setMeta({ ...meta, academicYear: e.target.value, certificateYear: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
                    />
                  </div>
                </div>

                {/* Team Members Section (Pages 1–4 & PPT Slide 1) */}
                <div className="rounded-2xl border border-slate-200/80 p-4 space-y-3 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-800">
                      Team Members (Shown on Pages 1–4 &amp; Slide 1)
                    </p>
                    <button
                      type="button"
                      onClick={addMember}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:text-[#EA580C] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Student
                    </button>
                  </div>
                  <div className="space-y-2">
                    {meta.members.map((m, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={m.name}
                          onChange={(e) => updateMember(idx, 'name', e.target.value)}
                          placeholder="Student Full Name"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={m.roll}
                          onChange={(e) => updateMember(idx, 'roll', e.target.value)}
                          placeholder="Roll No"
                          className="w-36 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                        {meta.members.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeMember(idx)}
                            className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Collapsible College Faculty & Institution Settings */}
                <div className="rounded-2xl border border-slate-200/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowCollegePanel((v) => !v)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <span>CJITS Institution &amp; Faculty Details (Pages 1–8 Defaults)</span>
                    {showCollegePanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {showCollegePanel && (
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Report Kind</label>
                        <input
                          type="text"
                          value={meta.reportKind}
                          onChange={(e) => setMeta({ ...meta, reportKind: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Guide Name</label>
                        <input
                          type="text"
                          value={meta.guideName}
                          onChange={(e) => setMeta({ ...meta, guideName: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Co-Guide Name</label>
                        <input
                          type="text"
                          value={meta.coGuideName}
                          onChange={(e) => setMeta({ ...meta, coGuideName: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">HOD Name</label>
                        <input
                          type="text"
                          value={meta.hodName}
                          onChange={(e) => setMeta({ ...meta, hodName: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Director Name</label>
                        <input
                          type="text"
                          value={meta.directorName}
                          onChange={(e) => setMeta({ ...meta, directorName: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Principal Name</label>
                        <input
                          type="text"
                          value={meta.principalName}
                          onChange={(e) => setMeta({ ...meta, principalName: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={generating || !analysis}
                    onClick={handleGenerate}
                    className="btn-open-dark px-6 py-3 rounded-full text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer"
                  >
                    {generating ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#F97316]" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-[#F97316]" />
                    )}
                    <span>
                      {generating
                        ? 'Building Document & Diagrams...'
                        : isPpt
                        ? 'Generate College PPT'
                        : 'Generate Full College Report'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200/80 rounded-[22px] p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Upload Existing {isPpt ? 'PPT Presentation' : 'Project Report'}
                  </h2>
                  <p className="text-sm text-slate-500">
                    Store, preview PDFs inline, and manage your academic {isPpt ? '.pptx / .pdf' : '.pdf / .docx'} files in DocuHub.
                  </p>
                </div>
                <div>
                  <input
                    ref={existingFileInputRef}
                    type="file"
                    accept={isPpt ? '.ppt,.pptx,.pdf' : '.pdf,.doc,.docx'}
                    onChange={handleUploadExisting}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => existingFileInputRef.current?.click()}
                    className="btn-open-dark px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#F97316]" />
                    <span>Select File to Upload</span>
                  </button>
                </div>
              </div>

              {uploadedFileRecord && (
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200/70">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">
                        {uploadedFileRecord.fileName || uploadedFileRecord.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        Saved to Recent Activity • {uploadedFileRecord.techSummary}
                      </p>
                    </div>
                    <a
                      href={uploadedFileRecord.fileDataUrl}
                      download={uploadedFileRecord.fileName || `${uploadedFileRecord.title}.pdf`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C] transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download File</span>
                    </a>
                  </div>

                  {uploadedFileRecord.fileType === 'application/pdf' && (
                    <iframe
                      title={uploadedFileRecord.title}
                      src={uploadedFileRecord.fileDataUrl}
                      className="w-full h-[640px] rounded-xl border border-slate-200"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
