import React, { useState, useRef, useEffect } from 'react';
import { AppMode, ChatMessage, ImageState, ReplacementType } from './types';
import { editImageWithText, replaceMaterial, sendChatMessage, editImageWithReference } from './services/geminiService';
import { Button } from './components/Button';
import { ChatMessageBubble } from './components/ChatMessageBubble';
import { ImageUploader } from './components/ImageUploader';
import { ComparisonSlider } from './components/ComparisonSlider';
import { Logo } from './components/Logo';

function App() {
  // --- State ---
  const [imageState, setImageState] = useState<ImageState>({
    original: null,
    current: null,
    history: [],
  });
  
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'model', text: 'سلام! به لاوین خوش آمدید. من دستیار هوشمند طراحی داخلی شما هستم. عکسی از فضای خود آپلود کنید تا شروع کنیم. اگر می‌خواهید آیتم خاصی را تغییر دهید، می‌توانید عکس آن را در چت برای من بفرستید.', timestamp: new Date() }
  ]);
  const [currentInput, setCurrentInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompareMode, setIsCompareMode] = useState(false);
  
  // Active tool/mode
  const [activeTab, setActiveTab] = useState<'material' | 'chat'>('material');
  
  // Material Swap State
  const [selectedReplacementType, setSelectedReplacementType] = useState<ReplacementType>(ReplacementType.WALLPAPER);
  const [textureImage, setTextureImage] = useState<string | null>(null);

  // Chat File Upload State
  const [chatImage, setChatImage] = useState<string | null>(null);
  const chatFileRef = useRef<HTMLInputElement>(null);

  // Scroll ref for chat
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Effects ---
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // --- Handlers ---

  const handleBaseImageUpload = (base64: string) => {
    setImageState({
      original: base64,
      current: base64,
      history: [base64]
    });
    setIsCompareMode(false);
  };

  const handleTextureUpload = (base64: string) => {
    setTextureImage(base64);
  };

  const handleChatImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setChatImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUndo = () => {
    if (imageState.history.length > 1) {
      const newHistory = [...imageState.history];
      newHistory.pop(); // Remove current
      const previous = newHistory[newHistory.length - 1];
      setImageState({
        ...imageState,
        current: previous,
        history: newHistory
      });
    }
  };

  // 1. Chatbot Interaction & Image Edit Logic
  const handleChatSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!currentInput.trim() && !chatImage) || isProcessing) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: currentInput,
      image: chatImage || undefined,
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMsg]);
    setCurrentInput('');
    const tempChatImage = chatImage;
    setChatImage(null); // Clear input immediately
    setIsProcessing(true);

    try {
      // Case A: User uploaded an image with text -> Implies Reference Edit
      if (tempChatImage && imageState.current) {
        
        // 1. Call the reference edit service
        const newImage = await editImageWithReference(
          imageState.current, 
          tempChatImage, 
          userMsg.text || "Replace item using this reference"
        );

        // 2. Update main canvas
        setImageState(prev => ({
          ...prev,
          current: newImage,
          history: [...prev.history, newImage]
        }));

        // 3. Bot confirms
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: 'تصویر شما با موفقیت اعمال شد. چطور است؟',
          timestamp: new Date()
        };
        setChatMessages(prev => [...prev, aiMsg]);

      } 
      // Case B: Text Only
      else {
        const historyForApi = chatMessages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        }));

        const responseText = await sendChatMessage(userMsg.text, historyForApi);
        
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: responseText,
          timestamp: new Date()
        };
        setChatMessages(prev => [...prev, aiMsg]);
      }
    } catch (error) {
      const errorMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'model',
        text: 'متاسفانه در پردازش درخواست شما مشکلی پیش آمد. لطفا دوباره تلاش کنید.',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsProcessing(false);
    }
  };

  // 2. Direct Text Edit (Magic Edit Button)
  const handleTextEdit = async () => {
    if (!imageState.current || !currentInput.trim() || isProcessing) return;

    setIsProcessing(true);
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: `تغییر روی تصویر: ${currentInput}`,
      timestamp: new Date()
    };
    setChatMessages(prev => [...prev, userMsg]);

    try {
      const newImage = await editImageWithText(imageState.current, currentInput);
      
      setImageState(prev => ({
        ...prev,
        current: newImage,
        history: [...prev.history, newImage]
      }));

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: 'تغییرات انجام شد.',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, aiMsg]);
      setCurrentInput('');
    } catch (error) {
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: 'متاسفانه نتوانستم تصویر را ویرایش کنم.',
        timestamp: new Date()
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. Material Replacement (Sidebar Tab)
  const handleMaterialSwap = async () => {
    if (!imageState.current || !textureImage || isProcessing) return;

    setIsProcessing(true);
    try {
      const newImage = await replaceMaterial(imageState.current, textureImage, selectedReplacementType);
      
      setImageState(prev => ({
        ...prev,
        current: newImage,
        history: [...prev.history, newImage]
      }));

      setTextureImage(null); 
    } catch (error) {
      alert("خطا در جایگزینی متریال");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- UI Components ---

  return (
    <div className="flex h-screen bg-[#0f172a] text-slate-200 overflow-hidden">
      
      {/* LEFT: Canvas / Image Area */}
      <div className="flex-1 flex flex-col relative border-l border-slate-800">
        {/* Header */}
        <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-[#0f172a]/90 backdrop-blur z-10">
          <div className="flex items-center gap-3">
            <div className="bg-white px-3 py-1.5 rounded-lg shadow-lg shadow-purple-900/20">
               <Logo className="h-6 w-auto" />
            </div>
          </div>
          
          {imageState.current && (
            <div className="flex gap-2">
               <Button 
                variant={isCompareMode ? 'primary' : 'ghost'}
                onClick={() => setIsCompareMode(!isCompareMode)}
                disabled={!imageState.original || imageState.original === imageState.current}
                title="مقایسه با تصویر اصلی"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM14 11a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0v-1h-1a1 1 0 110-2h1v-1a1 1 0 011-1z" />
                 </svg>
                 <span className="hidden md:inline">مقایسه</span>
               </Button>

               <Button 
                variant="ghost" 
                onClick={handleUndo} 
                disabled={imageState.history.length <= 1 || isCompareMode}
                title="بازگشت به قبل"
              >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
                <span className="hidden md:inline">بازگشت</span>
              </Button>
              <Button 
                variant="secondary"
                onClick={() => {
                    const link = document.createElement('a');
                    link.href = imageState.current!;
                    link.download = 'lavine-design.jpg';
                    link.click();
                }}
              >
                دانلود
              </Button>
            </div>
          )}
        </div>

        {/* Canvas */}
        <div className="flex-1 flex items-center justify-center bg-slate-900/50 p-8 overflow-auto">
          {!imageState.current ? (
            <div className="max-w-md w-full">
              <ImageUploader 
                label="تصویر اتاق یا خانه خود را اینجا رها کنید" 
                onImageSelected={handleBaseImageUpload} 
              />
              <p className="text-center text-slate-500 mt-4 text-sm">پشتیبانی از فرمت‌های JPG و PNG</p>
            </div>
          ) : (
            <div className={`relative transition-all duration-500 ${isCompareMode ? 'w-full max-w-5xl h-full flex items-center justify-center' : 'shadow-2xl shadow-black/50 rounded-lg overflow-hidden max-h-full'}`}>
              
              {isCompareMode && imageState.original && imageState.current ? (
                <ComparisonSlider 
                  before={imageState.original} 
                  after={imageState.current} 
                />
              ) : (
                <div className="relative">
                  <img 
                    src={imageState.current} 
                    alt="Room Design" 
                    className="max-w-full max-h-[80vh] object-contain"
                  />
                  {/* Watermark for Single View */}
                  <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur px-2 py-1 rounded-lg shadow-lg pointer-events-none">
                    <Logo className="h-5 w-auto" />
                  </div>
                </div>
              )}

              {isProcessing && (
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white rounded-lg z-20">
                  <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="animate-pulse">هوش مصنوعی در حال طراحی است...</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Sidebar Controls */}
      <div className="w-[400px] flex flex-col bg-[#1e293b]">
        
        {/* Sidebar Tabs */}
        <div className="flex p-2 gap-2 border-b border-slate-700">
          <button 
            onClick={() => setActiveTab('material')}
            className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'material' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            تغییر متریال
          </button>
          <button 
             onClick={() => setActiveTab('chat')}
             className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'chat' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
          >
            چت و ویرایش
          </button>
        </div>

        {/* Sidebar Content */}
        <div className="flex-1 overflow-hidden relative">
          
          {/* TAB: Material Swap */}
          {activeTab === 'material' && (
            <div className="h-full overflow-y-auto p-6 space-y-8">
              {!imageState.current ? (
                <div className="text-center text-slate-500 mt-20">
                  ابتدا عکسی از اتاق آپلود کنید.
                </div>
              ) : (
                <>
                  <div>
                    <h3 className="text-amber-500 font-medium mb-4 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      انتخاب آیتم برای تغییر
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.values(ReplacementType).map((type) => (
                        <button
                          key={type}
                          onClick={() => setSelectedReplacementType(type)}
                          className={`py-3 px-4 rounded-xl text-sm border transition-all ${
                            selectedReplacementType === type 
                              ? 'border-amber-500 bg-amber-500/10 text-amber-500' 
                              : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-amber-500 font-medium mb-4 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      آپلود بافت / محصول جدید
                    </h3>
                    <ImageUploader 
                      compact 
                      label={`تصویر ${selectedReplacementType} جدید را انتخاب کنید`} 
                      onImageSelected={handleTextureUpload} 
                    />
                    {textureImage && (
                      <div className="mt-4 relative rounded-lg overflow-hidden border border-amber-500/30">
                        <img src={textureImage} alt="Texture" className="h-32 w-full object-cover opacity-80" />
                        <button 
                          onClick={() => setTextureImage(null)}
                          className="absolute top-2 right-2 bg-black/50 p-1 rounded-full text-white hover:bg-red-500"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>

                  <Button 
                    className="w-full py-4 text-lg"
                    disabled={!textureImage || isProcessing}
                    isLoading={isProcessing}
                    onClick={handleMaterialSwap}
                  >
                    اعمال تغییرات
                  </Button>
                </>
              )}
            </div>
          )}

          {/* TAB: Chat & Text Edit */}
          {activeTab === 'chat' && (
            <div className="h-full flex flex-col">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg) => (
                  <ChatMessageBubble key={msg.id} message={msg} />
                ))}
                {isProcessing && chatMessages[chatMessages.length - 1].role === 'user' && (
                  <div className="flex justify-start w-full mb-4">
                    <div className="bg-slate-700 px-4 py-3 rounded-2xl rounded-tr-none">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="p-4 border-t border-slate-700 bg-[#1e293b]">
                {/* Attached Image Preview */}
                {chatImage && (
                  <div className="mb-2 relative inline-block">
                    <img src={chatImage} alt="Attach" className="h-16 w-16 rounded-lg object-cover border border-amber-500" />
                    <button 
                      onClick={() => setChatImage(null)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-md"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                )}

                <form 
                  onSubmit={handleChatSubmit} 
                  className="relative flex flex-col gap-2"
                >
                  <div className="relative">
                    <textarea
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      placeholder={chatImage ? "توضیح دهید با این عکس چه تغییری انجام شود..." : "پیام خود را بنویسید..."}
                      className="w-full bg-slate-900 text-white placeholder-slate-500 rounded-xl border border-slate-700 p-4 pr-4 pl-12 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 resize-none h-24"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleChatSubmit();
                        }
                      }}
                    />
                    {/* File Upload Button inside Text Area */}
                    <button
                      type="button"
                      onClick={() => chatFileRef.current?.click()}
                      className="absolute bottom-3 left-3 text-slate-400 hover:text-amber-500 transition-colors"
                      title="آپلود عکس برای ویرایش"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                      </svg>
                    </button>
                    <input 
                      type="file" 
                      ref={chatFileRef} 
                      onChange={handleChatImageSelect} 
                      accept="image/*" 
                      className="hidden" 
                    />
                  </div>
                  
                  <div className="flex gap-2 mt-2">
                    <Button 
                      type="button" 
                      variant="primary"
                      onClick={handleTextEdit}
                      disabled={!imageState.current || !currentInput.trim() || !!chatImage}
                      className={`flex-1 text-xs ${chatImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                      title="اجرای دستور متنی (فقط متن)"
                    >
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" clipRule="evenodd" />
                      </svg>
                      ویرایش متنی (بدون عکس)
                    </Button>
                    <Button 
                      type="submit" 
                      variant="secondary"
                      disabled={(!currentInput.trim() && !chatImage)}
                      className="w-16"
                      title="ارسال"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 rotate-180" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                      </svg>
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;