import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { StudentHubHome } from './components/StudentHubHome';
import { DocumentStudio } from './components/DocumentStudio';
import {
  deleteDocumentRecord,
  listDocuments,
  saveDocumentRecord,
} from './storage/documentStore';
import { exportReportToDocx } from './exporters/exportDocx';
import { exportReportToPdf } from './exporters/exportPdf';
import { exportDeckToPptx } from './exporters/exportPptx';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeSlug(title) {
  return String(title || 'document')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'document';
}

export default function App() {
  const [activeView, setActiveView] = useState('home'); // 'home' | 'report' | 'ppt'
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exportingKind, setExportingKind] = useState(null);

  const refreshDocuments = async () => {
    const rows = await listDocuments();
    setDocuments(rows);
  };

  useEffect(() => {
    refreshDocuments();
  }, []);

  const handleGoHome = () => {
    setActiveView('home');
    setSelectedRecord(null);
  };

  const handleOpenReportStudio = () => {
    setSelectedRecord(null);
    setActiveView('report');
  };

  const handleOpenPptStudio = () => {
    setSelectedRecord(null);
    setActiveView('ppt');
  };

  const handleOpenSavedDocument = (doc) => {
    setSelectedRecord(doc);
    setActiveView(doc.kind === 'ppt' ? 'ppt' : 'report');
  };

  const handleSaveRecord = async (record) => {
    const saved = await saveDocumentRecord(record);
    await refreshDocuments();
    setSelectedRecord(saved);
    return saved;
  };

  const handleDeleteDocument = async (id) => {
    await deleteDocumentRecord(id);
    await refreshDocuments();
  };

  const handleExportDocx = async (report) => {
    if (!report) return;
    setExportingKind('docx');
    try {
      const blob = await exportReportToDocx(report);
      triggerDownload(blob, `${safeSlug(report.title)}-project-report.docx`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleExportPdf = async (report) => {
    if (!report) return;
    setExportingKind('pdf');
    try {
      const blob = await exportReportToPdf(report);
      triggerDownload(blob, `${safeSlug(report.title)}-project-report.pdf`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleExportPptx = async (deck, themeId) => {
    if (!deck) return;
    setExportingKind('pptx');
    try {
      const blob = await exportDeckToPptx(deck, themeId);
      triggerDownload(blob, `${safeSlug(deck.projectName)}-presentation.pptx`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadSavedDocument = async (doc) => {
    if (doc.isUploadedFile && doc.fileDataUrl) {
      const a = document.createElement('a');
      a.href = doc.fileDataUrl;
      a.download = doc.fileName || `${safeSlug(doc.title)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    if (doc.kind === 'ppt' && doc.deck) {
      await handleExportPptx(doc.deck);
      return;
    }
    if (doc.report) {
      await handleExportPdf(doc.report);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      <Sidebar
        activeView={activeView}
        onGoHome={handleGoHome}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Content Area with subtle warm amber corner wave accents */}
      <main className="relative flex-1 lg:ml-[228px] min-h-screen overflow-x-clip pt-16 lg:pt-0">
        {/* Top-right soft warm amber ribbon accent */}
        <svg
          viewBox="0 0 600 220"
          fill="none"
          className="pointer-events-none fixed top-0 right-0 w-[440px] h-[160px] opacity-85 z-0"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bg-top-wave" x1="120" y1="0" x2="600" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FED7AA" stopOpacity="0" />
              <stop offset="55%" stopColor="#FDBA74" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <path d="M120 0 C290 25, 390 120, 600 185 L600 0 Z" fill="url(#bg-top-wave)" />
        </svg>

        {/* Bottom-right soft warm amber ribbon accent */}
        <svg
          viewBox="0 0 640 200"
          fill="none"
          className="pointer-events-none fixed bottom-0 right-0 w-[480px] h-[140px] opacity-80 z-0"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bg-bot-wave" x1="180" y1="200" x2="640" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FED7AA" stopOpacity="0" />
              <stop offset="60%" stopColor="#FDBA74" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <path d="M80 200 C280 185, 430 95, 640 10 L640 200 Z" fill="url(#bg-bot-wave)" />
        </svg>

        <div className="relative z-10 max-w-[1140px] mx-auto px-5 sm:px-8 py-6 sm:py-8">
          {activeView === 'home' ? (
            <StudentHubHome
              documents={documents}
              onOpenReportStudio={handleOpenReportStudio}
              onOpenPptStudio={handleOpenPptStudio}
              onOpenSavedDocument={handleOpenSavedDocument}
              onDeleteDocument={handleDeleteDocument}
              onDownloadSavedDocument={handleDownloadSavedDocument}
            />
          ) : (
            <DocumentStudio
              key={`${activeView}-${selectedRecord?.id || 'new'}`}
              mode={activeView}
              initialRecord={selectedRecord}
              onBackHome={handleGoHome}
              onSaveRecord={handleSaveRecord}
              onExportDocx={handleExportDocx}
              onExportPdf={handleExportPdf}
              onExportPptx={handleExportPptx}
              exportingKind={exportingKind}
            />
          )}
        </div>
      </main>
    </div>
  );
}
