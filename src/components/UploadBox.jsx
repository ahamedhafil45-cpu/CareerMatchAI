import { useCallback, useState } from 'react';
import { Upload, FileText, X, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

export default function UploadBox({ onFileSelect, file, onRemove, onReplace, maxSizeMB = 10 }) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const validateFile = useCallback((f) => {
    setError('');
    if (!f) return false;
    const isPdfMime = f.type === 'application/pdf';
    const isPdfExt = typeof f.name === 'string' && f.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      setError('Only PDF files are supported. Please upload a PDF resume.');
      return false;
    }
    if (f.size === 0) {
      setError('Uploaded PDF file is empty (0 bytes). Please select a valid PDF.');
      return false;
    }
    if (f.size > maxSizeMB * 1024 * 1024) {
      setError(`File size exceeds ${maxSizeMB} MB. Please upload a smaller file.`);
      return false;
    }
    return true;
  }, [maxSizeMB]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (validateFile(f)) onFileSelect?.(f);
  }, [validateFile, onFileSelect]);

  const handleChange = useCallback((e) => {
    const f = e.target.files[0];
    if (validateFile(f)) onFileSelect?.(f);
    e.target.value = '';
  }, [validateFile, onFileSelect]);

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (file) {
    return (
      <div className="border border-[#E8EAF2] rounded-2xl p-5 sm:p-6 bg-white shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-13 h-13 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
              <FileText className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-[#172033] text-sm truncate">{file.name}</p>
              <div className="flex items-center gap-2.5 mt-1 text-xs text-[#64748B]">
                <span>{formatSize(file.size)}</span>
                <span>•</span>
                <span>PDF Document</span>
                <span>•</span>
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <CheckCircle className="w-3.5 h-3.5" /> Ready
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <label className="h-10 px-4 rounded-xl text-xs font-semibold text-[#635BFF] border border-[#635BFF]/30 hover:bg-purple-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replace</span>
              <input type="file" accept=".pdf" onChange={handleChange} className="hidden" />
            </label>
            <button
              onClick={onRemove}
              className="h-10 w-10 flex items-center justify-center text-[#64748B] hover:text-rose-600 hover:bg-rose-50 border border-[#E8EAF2] rounded-xl transition-colors"
              title="Remove file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`block border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all ${
          dragOver
            ? 'border-[#635BFF] bg-purple-50/50'
            : 'border-[#E8EAF2] hover:border-[#635BFF]/60 hover:bg-purple-50/20'
        }`}
      >
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#635BFF] flex items-center justify-center mb-3.5 border border-purple-100 shadow-xs">
            <Upload className="w-6 h-6 text-[#635BFF]" />
          </div>
          <p className="text-[#172033] font-bold text-sm mb-1">
            Drag and drop your resume here
          </p>
          <p className="text-[#64748B] text-xs mb-4">or click to browse from your device</p>
          <div className="inline-flex items-center gap-2 h-10 px-5 bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white rounded-xl font-bold text-xs shadow-md shadow-[#635BFF]/25 hover:opacity-95 transition-all">
            <Upload className="w-3.5 h-3.5" />
            <span>Browse Files</span>
          </div>
          <p className="text-[#64748B] text-[11px] mt-3.5">
            Supported format: PDF • Maximum file size: {maxSizeMB} MB
          </p>
        </div>
        <input type="file" accept=".pdf" onChange={handleChange} className="hidden" />
      </label>
      {error && (
        <div className="flex items-center gap-2.5 mt-3 text-rose-700 text-xs bg-rose-50 border border-rose-200 p-3 rounded-xl font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

