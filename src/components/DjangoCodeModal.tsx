import React, { useState } from 'react';
import { 
  FileCode, 
  Folder, 
  Copy, 
  Check, 
  Download, 
  Terminal, 
  BookOpen, 
  ExternalLink,
  Code2,
  Database,
  Layers,
  Sparkles
} from 'lucide-react';
import JSZip from 'jszip';
import { DJANGO_FILES, VSCODE_SETUP_GUIDE } from '../utils/djangoCodebase';

export const DjangoCodeModal: React.FC = () => {
  const [selectedFilePath, setSelectedFilePath] = useState<string>('classroom_app/models.py');
  const [copied, setCopied] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'code' | 'vscodeGuide'>('code');

  const currentFile = DJANGO_FILES.find((f) => f.path === selectedFilePath) || DJANGO_FILES[0];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    try {
      setIsZipping(true);
      const zip = new JSZip();

      // Add all project files
      DJANGO_FILES.forEach((file) => {
        zip.file(file.path, file.content);
      });

      // Add README.md
      zip.file('README.md', `# Empty Classroom Detection System (Django + MySQL)\n\n${VSCODE_SETUP_GUIDE}`);

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'empty_classroom_detection_system_django.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate ZIP:', err);
      alert('Failed to generate ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
              <Code2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Python Django + MySQL Source Code Explorer
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete, production-ready Django project codebase with MySQL schemas, overlap-free models, and Bootstrap 5 templates.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setViewMode(viewMode === 'code' ? 'vscodeGuide' : 'code')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
          >
            <Terminal className="w-4 h-4 text-slate-500" />
            <span>{viewMode === 'code' ? 'Open VS Code Run Guide' : 'View Source Code'}</span>
          </button>

          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isZipping ? 'Packaging ZIP...' : 'Download Full Project (.ZIP)'}</span>
          </button>
        </div>
      </div>

      {/* VIEW: VS CODE RUN GUIDE */}
      {viewMode === 'vscodeGuide' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-lg">
              <Terminal className="w-5 h-5" />
              <span>Beginner-Friendly Step-by-Step Guide for VS Code & MySQL</span>
            </div>
            <button
              onClick={() => handleCopy(VSCODE_SETUP_GUIDE)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Guide!' : 'Copy Instructions'}</span>
            </button>
          </div>

          <div className="prose prose-slate max-w-none text-xs sm:text-sm leading-relaxed space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 text-sm">1. Install Software</div>
                <div className="text-slate-600 text-xs">Python 3.10+, VS Code, and MySQL Server (or XAMPP)</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 text-sm">2. Create Database</div>
                <div className="text-slate-600 text-xs">Run <code>CREATE DATABASE empty_classroom_db;</code></div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 text-sm">3. Run Server</div>
                <div className="text-slate-600 text-xs">Execute <code>python manage.py runserver</code> on port 8000</div>
              </div>
            </div>

            {/* Step-by-step code blocks */}
            <div className="space-y-4 pt-2">
              <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl space-y-3 font-mono text-xs">
                <div className="text-emerald-400 font-bold"># Windows (PowerShell / Command Prompt)</div>
                <div className="text-slate-400"># 1. Unzip downloaded folder and open terminal inside:</div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-slate-200">
                  python -m venv venv<br />
                  venv\Scripts\activate<br />
                  pip install -r requirements.txt<br />
                  python manage.py makemigrations<br />
                  python manage.py migrate<br />
                  python manage.py createsuperuser<br />
                  python manage.py runserver
                </div>

                <div className="text-emerald-400 font-bold pt-2"># macOS & Linux Terminal</div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-slate-200">
                  python3 -m venv venv<br />
                  source venv/bin/activate<br />
                  pip install -r requirements.txt<br />
                  python manage.py makemigrations<br />
                  python manage.py migrate<br />
                  python manage.py createsuperuser<br />
                  python manage.py runserver
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* VIEW: CODE EXPLORER */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-12 min-h-[580px]">
          
          {/* File Tree Sidebar (Left) */}
          <div className="md:col-span-4 border-r border-slate-200 bg-slate-50/60 p-4 space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
              Project Structure
            </div>

            <div className="space-y-1">
              {DJANGO_FILES.map((file) => {
                const isSelected = file.path === selectedFilePath;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFilePath(file.path)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-all ${
                      isSelected
                        ? 'bg-blue-600 text-white font-bold shadow-xs'
                        : 'text-slate-700 hover:bg-slate-200/60 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileCode className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-blue-600'}`} />
                      <span className="truncate">{file.path}</span>
                    </div>
                    <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-sm ${
                      isSelected ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {file.language}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Code Viewer Panel (Right) */}
          <div className="md:col-span-8 flex flex-col bg-white">
            
            {/* Top Toolbar */}
            <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-mono font-bold text-slate-900 text-xs">
                  {currentFile.path}
                </div>
                <div className="text-[11px] text-slate-500">
                  {currentFile.description}
                </div>
              </div>

              <button
                onClick={() => handleCopy(currentFile.content)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>

            {/* Syntax Editor Box */}
            <div className="flex-1 bg-slate-950 text-slate-100 p-4 font-mono text-xs overflow-auto max-h-[600px] leading-relaxed">
              <pre className="text-emerald-300">
                <code>{currentFile.content}</code>
              </pre>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
