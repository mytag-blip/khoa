import React, { useState, useRef, useCallback } from 'react';
import { 
  Languages, 
  Upload, 
  Image as ImageIcon, 
  FileText, 
  Type, 
  ArrowRight, 
  Copy, 
  Check, 
  RefreshCw,
  X
} from 'lucide-react';
import { LANGUAGES, DEFAULT_TARGET_LANG } from './constants';
import { TranslationMode, TranslationState } from './types';
import { extractTextFromDocx, readFileAsBase64 } from './services/fileService';
import { translateText, translateImage } from './services/geminiService';
import { Button } from './components/Button';

const App: React.FC = () => {
  const [mode, setMode] = useState<TranslationMode>(TranslationMode.TEXT);
  const [targetLang, setTargetLang] = useState<string>(DEFAULT_TARGET_LANG);
  const [state, setState] = useState<TranslationState>({
    input: '',
    output: '',
    isTranslating: false,
    error: null,
    selectedFile: null,
    imagePreview: null
  });
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers ---

  const handleModeChange = (newMode: TranslationMode) => {
    setMode(newMode);
    setState(prev => ({
      ...prev,
      input: '',
      output: '',
      error: null,
      selectedFile: null,
      imagePreview: null
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setState(prev => ({ ...prev, selectedFile: file, error: null, output: '', input: '' }));

    if (mode === TranslationMode.DOCUMENT) {
      if (!file.name.endsWith('.docx')) {
        setState(prev => ({ ...prev, error: "Vui lòng chọn file Word (.docx)" }));
        return;
      }
      try {
        setState(prev => ({ ...prev, isTranslating: true }));
        const text = await extractTextFromDocx(file);
        setState(prev => ({ ...prev, input: text, isTranslating: false }));
      } catch (err: any) {
        setState(prev => ({ ...prev, error: err.message, isTranslating: false }));
      }
    } else if (mode === TranslationMode.IMAGE) {
      if (!file.type.startsWith('image/')) {
        setState(prev => ({ ...prev, error: "Vui lòng chọn file hình ảnh" }));
        return;
      }
      // Create preview
      const previewUrl = URL.createObjectURL(file);
      setState(prev => ({ ...prev, imagePreview: previewUrl }));
    }
  };

  const handleTranslate = async () => {
    if (mode === TranslationMode.TEXT && !state.input.trim()) return;
    if (mode === TranslationMode.DOCUMENT && !state.input.trim()) return;
    if (mode === TranslationMode.IMAGE && !state.selectedFile) return;

    setState(prev => ({ ...prev, isTranslating: true, error: null }));

    try {
      if (mode === TranslationMode.IMAGE && state.selectedFile) {
        const base64 = await readFileAsBase64(state.selectedFile);
        const result = await translateImage(base64, targetLang, state.selectedFile.type);
        setState(prev => ({
          ...prev,
          output: result.translatedText,
          input: result.originalText || "Không thể trích xuất văn bản gốc.",
          isTranslating: false
        }));
      } else {
        // Text or Document (Document text is already extracted to state.input)
        const result = await translateText(state.input, targetLang);
        setState(prev => ({ ...prev, output: result, isTranslating: false }));
      }
    } catch (err: any) {
      setState(prev => ({ ...prev, error: err.message, isTranslating: false }));
    }
  };

  const handleCopy = () => {
    if (!state.output) return;
    navigator.clipboard.writeText(state.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setState({
      input: '',
      output: '',
      isTranslating: false,
      error: null,
      selectedFile: null,
      imagePreview: null
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- Render Helpers ---

  const renderLanguageSelector = () => (
    <div className="flex items-center space-x-2 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
      <span className="text-sm font-medium text-slate-500 px-2">Dịch sang:</span>
      <select
        value={targetLang}
        onChange={(e) => setTargetLang(e.target.value)}
        className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.flag} {lang.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <Languages size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Gemini Translator</h1>
          </div>
          <div className="flex items-center space-x-4">
            <a href="https://github.com" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-slate-800 transition-colors text-sm font-medium">
              Powered by Google Gemini 2.5
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Controls: Mode & Language */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex bg-slate-200 p-1 rounded-xl">
            <button
              onClick={() => handleModeChange(TranslationMode.TEXT)}
              className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === TranslationMode.TEXT ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Type size={16} className="mr-2" />
              Văn bản
            </button>
            <button
              onClick={() => handleModeChange(TranslationMode.DOCUMENT)}
              className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === TranslationMode.DOCUMENT ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <FileText size={16} className="mr-2" />
              File Word
            </button>
            <button
              onClick={() => handleModeChange(TranslationMode.IMAGE)}
              className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === TranslationMode.IMAGE ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <ImageIcon size={16} className="mr-2" />
              Hình ảnh
            </button>
          </div>

          {renderLanguageSelector()}
        </div>

        {/* Main Work Area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[600px] lg:h-[700px]">
          
          {/* LEFT PANEL: INPUT */}
          <div className="flex flex-col bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                {mode === TranslationMode.TEXT ? 'Nhập văn bản' : 
                 mode === TranslationMode.DOCUMENT ? 'File tài liệu gốc' : 'Hình ảnh gốc'}
              </h2>
              {state.input || state.selectedFile ? (
                <button onClick={handleClear} className="text-slate-400 hover:text-red-500 transition-colors" title="Xóa">
                  <X size={18} />
                </button>
              ) : null}
            </div>
            
            <div className="flex-1 p-4 relative overflow-y-auto bg-white">
              {mode === TranslationMode.TEXT && (
                <textarea
                  className="w-full h-full resize-none outline-none text-slate-800 text-lg placeholder:text-slate-300"
                  placeholder="Nhập nội dung cần dịch tại đây..."
                  value={state.input}
                  onChange={(e) => setState(prev => ({ ...prev, input: e.target.value }))}
                />
              )}

              {mode === TranslationMode.DOCUMENT && (
                <div className="h-full flex flex-col">
                  {!state.selectedFile ? (
                    <div 
                      className="flex-1 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 hover:border-indigo-400 transition-all group"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Upload size={32} />
                      </div>
                      <p className="text-slate-600 font-medium">Nhấn để tải lên file Word (.docx)</p>
                      <p className="text-slate-400 text-sm mt-2">Hỗ trợ trích xuất văn bản tự động</p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col">
                      <div className="bg-indigo-50 p-4 rounded-lg flex items-center mb-4">
                         <FileText className="text-indigo-600 mr-3" size={24} />
                         <div className="flex-1 overflow-hidden">
                           <p className="font-medium text-slate-800 truncate">{state.selectedFile.name}</p>
                           <p className="text-xs text-slate-500">{(state.selectedFile.size / 1024).toFixed(1)} KB</p>
                         </div>
                         <button onClick={handleClear} className="text-indigo-400 hover:text-indigo-700">Đổi file</button>
                      </div>
                      <div className="flex-1 relative border border-slate-100 rounded-lg p-3 bg-slate-50 overflow-y-auto">
                        {state.isTranslating && !state.input ? (
                          <div className="flex items-center justify-center h-full text-slate-500">
                             <RefreshCw className="animate-spin mr-2" size={20} /> Đang đọc file...
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-slate-700 text-sm leading-relaxed">
                            {state.input || "Không đọc được nội dung text."}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {mode === TranslationMode.IMAGE && (
                 <div className="h-full flex flex-col">
                   {!state.selectedFile ? (
                     <div 
                       className="flex-1 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 hover:border-indigo-400 transition-all group"
                       onClick={() => fileInputRef.current?.click()}
                     >
                       <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                         <ImageIcon size={32} />
                       </div>
                       <p className="text-slate-600 font-medium">Nhấn để tải hình ảnh</p>
                       <p className="text-slate-400 text-sm mt-2">JPG, PNG, WEBP</p>
                     </div>
                   ) : (
                     <div className="flex-1 flex flex-col items-center justify-center bg-slate-900 rounded-lg overflow-hidden relative">
                        {state.imagePreview && (
                          <img 
                            src={state.imagePreview} 
                            alt="Preview" 
                            className="max-w-full max-h-full object-contain"
                          />
                        )}
                        <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                          <button onClick={handleClear} className="bg-black/50 text-white px-4 py-2 rounded-full backdrop-blur-sm text-sm hover:bg-black/70 transition-colors">
                            Chọn ảnh khác
                          </button>
                        </div>
                     </div>
                   )}
                 </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept={mode === TranslationMode.DOCUMENT ? ".docx" : "image/*"}
                onChange={handleFileSelect}
              />
            </div>

            {/* Translate Action Bar */}
            <div className="p-4 border-t border-slate-100 bg-white absolute bottom-0 left-0 right-0">
               <Button 
                 onClick={handleTranslate} 
                 isLoading={state.isTranslating}
                 className="w-full h-12 text-lg shadow-indigo-200 shadow-lg"
                 disabled={!state.input && !state.selectedFile}
                 icon={<ArrowRight size={20} />}
               >
                 {state.isTranslating ? 'Đang xử lý...' : 'Dịch ngay'}
               </Button>
            </div>
          </div>

          {/* RIGHT PANEL: OUTPUT */}
          <div className="flex flex-col bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                Kết quả ({LANGUAGES.find(l => l.code === targetLang)?.name})
              </h2>
              {state.output && (
                <button 
                  onClick={handleCopy} 
                  className={`flex items-center space-x-1 text-sm ${copied ? 'text-green-600' : 'text-slate-500 hover:text-indigo-600'} transition-colors`}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
                </button>
              )}
            </div>

            <div className="flex-1 p-6 overflow-y-auto bg-slate-50/30">
              {state.error ? (
                <div className="flex flex-col items-center justify-center h-full text-red-500 text-center px-4">
                  <div className="bg-red-50 p-3 rounded-full mb-3">
                    <X size={24} />
                  </div>
                  <p className="font-medium">Đã xảy ra lỗi</p>
                  <p className="text-sm mt-1 opacity-80">{state.error}</p>
                </div>
              ) : !state.output ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                  {state.isTranslating ? (
                    <div className="flex flex-col items-center space-y-4 animate-pulse">
                      <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                      <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                      <div className="h-4 bg-slate-200 rounded w-5/6"></div>
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                        <Languages size={32} className="opacity-50" />
                      </div>
                      <p>Bản dịch sẽ xuất hiện ở đây</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="prose prose-slate max-w-none">
                  <p className="whitespace-pre-wrap text-lg leading-relaxed text-slate-800">
                    {state.output}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Usage Tips */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start space-x-3">
          <div className="bg-blue-100 p-2 rounded-lg text-blue-600 mt-1">
            <FileText size={18} />
          </div>
          <div>
            <h3 className="font-medium text-blue-900">Mẹo sử dụng</h3>
            <p className="text-sm text-blue-800/80 mt-1">
              • Đối với <strong>File Word</strong>, hệ thống sẽ trích xuất văn bản và dịch nội dung. Định dạng phức tạp có thể được đơn giản hóa.<br/>
              • Đối với <strong>Hình ảnh</strong>, AI sẽ tự động nhận diện chữ trong ảnh và dịch sang ngôn ngữ bạn chọn.
            </p>
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;