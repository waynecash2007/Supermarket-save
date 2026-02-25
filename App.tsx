
import React, { useState, useRef, useEffect } from 'react';
import { ShoppingBag, Store, Globe, ChevronRight, Info, AlertCircle, Loader2, Camera, X, Check, RefreshCw, Tag, Sparkles, ScanLine, Zap, Home, Shield, Upload } from 'lucide-react';
import { fetchMarketPrices } from './services/geminiService';
import { MarketAnalysis, PriceEntry } from './types';
import PriceChart from './components/PriceChart';

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<MarketAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Camera & Image state
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resize image for faster processing
  const resizeImage = (dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 1024; // Optimized for Gemini analysis speed vs quality

        if (width > height) {
          if (width > maxDim) {
            height *= maxDim / width;
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width *= maxDim / height;
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = dataUrl;
    });
  };

  const startCamera = async () => {
    setShowCamera(true);
    setCapturedImage(null);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError("Unable to access camera. Use Upload instead!");
      setShowCamera(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowCamera(false);
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const imageData = canvasRef.current.toDataURL('image/jpeg', 0.9);
        const resized = await resizeImage(imageData);
        setCapturedImage(resized);
      }
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const imageData = e.target?.result as string;
        const resized = await resizeImage(imageData);
        setCapturedImage(resized);
        setShowCamera(false); // In case they were in camera mode
        handleAnalyzeImage(resized);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyzeImage = async (imgToAnalyze?: string) => {
    const finalImg = imgToAnalyze || capturedImage;
    if (!finalImg) return;

    setLoading(true);
    setError(null);
    setShowCamera(false);
    
    try {
      const base64Data = finalImg.split(',')[1];
      const result = await fetchMarketPrices("", base64Data);
      setData(result);
      stopCamera();
    } catch (err: any) {
      setError(err.message || 'Mission failed! Try scanning again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (data && !loading) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [data, loading]);

  const getBestPrice = () => {
    if (!data || data.prices.length === 0) return 0;
    return Math.min(...data.prices.map(p => p.price));
  };

  return (
    <div className="min-h-screen pb-24 bg-[#FFFBF0]">
      {/* Hero Header */}
      <header className="bg-[#ED1C24] border-b-4 border-[#FFD700] sticky top-0 z-50 shadow-lg">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#FFD700] p-1.5 rounded-full border-2 border-white shadow-md">
              <Shield className="text-[#ED1C24] w-6 h-6 fill-[#ED1C24]" />
            </div>
            <h1 className="text-xl font-black italic tracking-tighter text-white uppercase">
              SUPERMARKET <span className="text-[#FFD700]">SUPERMAN</span>
            </h1>
          </div>
          {data && (
            <div className="flex gap-2">
              <button 
                onClick={startCamera}
                className="bg-white text-[#ED1C24] px-4 py-1.5 rounded-full text-[10px] font-black transition-all shadow hover:bg-[#FFD700] flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                RE-SCAN
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Hidden File Input */}
      <input 
        type="file" 
        accept="image/*" 
        className="hidden" 
        ref={fileInputRef}
        onChange={handleFileUpload}
      />

      {/* Hero Camera UI */}
      {showCamera && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col animate-in fade-in duration-200">
          <div className="p-6 flex justify-between items-center text-white z-10">
            <button onClick={stopCamera} className="p-3 bg-white/10 rounded-full"><X className="w-6 h-6" /></button>
            <span className="font-black tracking-widest text-[10px] uppercase text-[#FFD700]">PRICE RESCUE MODE</span>
            <button onClick={() => fileInputRef.current?.click()} className="p-3 bg-white/10 rounded-full"><Upload className="w-6 h-6" /></button>
          </div>
          
          <div className="flex-1 relative overflow-hidden flex items-center justify-center">
            {!capturedImage ? (
              <>
                <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-[85%] aspect-square max-w-sm border-4 border-[#FFD700]/60 rounded-[48px] relative overflow-hidden shadow-[0_0_50px_rgba(255,215,0,0.3)]">
                     <div className="absolute inset-0 border-4 border-dashed border-white/20 m-6 rounded-[32px]"></div>
                     <div className="w-full h-2 bg-[#ED1C24] shadow-[0_0_30px_#ED1C24] absolute top-0 animate-[hero-scan_2.0s_infinite]"></div>
                  </div>
                </div>
              </>
            ) : (
              <img src={capturedImage} className="h-full w-full object-contain" alt="Captured" />
            )}
          </div>

          <div className="p-10 bg-black/95 backdrop-blur-xl flex justify-center items-center gap-10 z-10 border-t border-[#FFD700]/20">
            {!capturedImage ? (
              <button onClick={capturePhoto} className="relative p-1 bg-[#FFD700] rounded-full shadow-[0_0_30px_rgba(255,215,0,0.5)] active:scale-90 transition-transform">
                <div className="w-20 h-20 rounded-full border-4 border-black bg-white flex items-center justify-center">
                   <Shield className="w-10 h-10 text-[#ED1C24] fill-[#ED1C24]" />
                </div>
              </button>
            ) : (
              <div className="flex items-center gap-8">
                <button onClick={() => setCapturedImage(null)} className="flex flex-col items-center gap-2 text-white/60">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center"><RefreshCw className="w-6 h-6" /></div>
                  <span className="text-[10px] font-black uppercase tracking-widest">Retry</span>
                </button>
                <button 
                  onClick={() => handleAnalyzeImage()}
                  className="flex flex-col items-center gap-2 text-[#FFD700]"
                >
                  <div className="w-20 h-20 rounded-[32px] bg-[#ED1C24] border-4 border-[#FFD700] flex items-center justify-center text-white shadow-2xl active:scale-90 transition-transform">
                    <Zap className="w-10 h-10 fill-white" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white">RESCUE!</span>
                </button>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <style>{`@keyframes hero-scan { 0% { top: 0% } 100% { top: 100% } }`}</style>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-5 pt-6">
        {error && (
          <div className="mb-6 p-4 bg-white border-4 border-[#ED1C24] rounded-2xl flex items-center gap-3 animate-bounce">
            <AlertCircle className="text-[#ED1C24] w-6 h-6" />
            <p className="text-[#ED1C24] font-black uppercase text-xs tracking-wider">{error}</p>
          </div>
        )}

        {loading && (
          <div className="py-24 text-center">
             <div className="relative inline-block mb-8">
                <div className="w-24 h-24 rounded-full bg-[#FFD700] flex items-center justify-center shadow-xl border-4 border-[#ED1C24] animate-spin">
                  <Zap className="w-12 h-12 text-[#ED1C24] fill-[#ED1C24]" />
                </div>
             </div>
             <h3 className="text-2xl font-black text-[#ED1C24] uppercase italic">RESCUING PRICES...</h3>
             <p className="text-slate-500 text-sm mt-2 font-bold uppercase tracking-widest">Defeating high prices at PARKnSHOP & Wellcome</p>
          </div>
        )}

        {!loading && data && (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
            {/* Hero Analysis Card */}
            <div className="bg-white rounded-[40px] overflow-hidden shadow-2xl border-4 border-[#ED1C24]">
              <div className="flex flex-col sm:flex-row">
                {data.imageUrl && (
                  <div className="w-full sm:w-56 h-64 sm:h-auto bg-[#FFD700]/10 relative border-r-4 border-[#ED1C24]/10">
                    <img src={data.imageUrl} className="w-full h-full object-cover" alt="Product" />
                    <div className="absolute top-4 left-4 bg-[#ED1C24] text-[10px] font-black text-white px-3 py-1.5 rounded-full uppercase tracking-widest shadow-lg">TARGET IDENTIFIED</div>
                  </div>
                )}
                <div className="flex-1 p-8">
                  <div className="flex items-center gap-2 mb-3 text-[#ED1C24] font-black text-xs uppercase tracking-[0.2em]">
                    <Shield className="w-4 h-4 fill-current" /> SUPERMAN'S INTELLIGENCE
                  </div>
                  <h2 className="text-3xl font-black text-slate-900 mb-6 uppercase leading-tight tracking-tighter italic">{data.productName}</h2>
                  
                  <div className="bg-[#FFF9E6] rounded-3xl p-6 border-2 border-[#FFD700]/50 shadow-inner">
                    <div className="text-slate-800 text-base leading-relaxed space-y-4">
                      {data.summary.split('\n').map((item, i) => {
                        const clean = item.trim().replace(/^[*•-]\s*/, '');
                        if (!clean || clean.length < 3) return null;
                        return (
                          <div key={i} className="flex gap-4 items-start">
                            <Zap className="w-4 h-4 text-[#ED1C24] fill-[#ED1C24] mt-1 shrink-0" />
                            <p className="font-bold text-slate-700 tracking-tight">{clean}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="bg-[#ED1C24] p-8 rounded-[32px] text-white shadow-xl shadow-[#ED1C24]/30 border-b-8 border-[#B91C1C] relative overflow-hidden group">
                <Shield className="absolute -right-6 -bottom-6 w-32 h-32 opacity-10 rotate-12 group-hover:scale-110 transition-transform" />
                <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-2">HEROIC LOWEST</p>
                <div className="text-4xl font-black tracking-tighter italic">${getBestPrice().toFixed(1)}</div>
                <p className="text-[10px] font-bold mt-2 opacity-80 uppercase">SAVING YOU TODAY</p>
              </div>
              <div className="bg-[#0055A4] p-8 rounded-[32px] text-white shadow-xl shadow-[#0055A4]/30 border-b-8 border-[#003D7A] relative overflow-hidden group">
                <Zap className="absolute -right-6 -bottom-6 w-32 h-32 opacity-10 -rotate-12 group-hover:scale-110 transition-transform" />
                <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-2">SCOUTED STORES</p>
                <div className="text-4xl font-black tracking-tighter italic">{data.prices.length}</div>
                <p className="text-[10px] font-bold mt-2 opacity-70 uppercase">HK RETAIL GRID</p>
              </div>
            </div>

            <div className="bg-white rounded-[40px] p-8 shadow-xl border-4 border-[#0055A4]/10">
              <h3 className="text-xs font-black text-[#0055A4] uppercase tracking-[0.3em] mb-6 text-center italic">PRICE RESCUE CHART</h3>
              <PriceChart data={data.prices} />
            </div>

            <div className="bg-white rounded-[40px] shadow-2xl border-4 border-[#0055A4]/5 overflow-hidden">
               <div className="p-8 bg-[#0055A4]/5 border-b-2 border-[#0055A4]/10 flex justify-between items-center">
                  <h3 className="font-black text-slate-900 uppercase tracking-tight italic">THE PRICE GRID</h3>
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ED1C24]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#FFD700]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#0055A4]"></div>
                  </div>
               </div>
               <div className="divide-y-2 divide-slate-50">
                 {data.prices.length > 0 ? data.prices.sort((a,b) => a.price - b.price).map((item, idx) => (
                   <div key={idx} className={`p-8 flex items-center justify-between hover:bg-slate-50 transition-all ${idx === 0 ? 'bg-[#FFF9E6]' : ''}`}>
                     <div className="flex items-center gap-6">
                       <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-transform hover:scale-110 ${
                         item.type === 'Supermarket' ? 'bg-[#ED1C24] text-white' : 
                         item.type === 'Convenience' ? 'bg-[#FFD700] text-[#ED1C24]' : 'bg-[#0055A4] text-white'
                       }`}>
                         {item.type === 'Supermarket' ? <Shield className="w-8 h-8 fill-current" /> : 
                          item.type === 'Convenience' ? <Zap className="w-8 h-8 fill-current" /> : <Home className="w-8 h-8" />}
                       </div>
                       <div>
                         <div className="flex items-center gap-3">
                            <p className="text-xl font-black text-slate-900 tracking-tight">{item.source}</p>
                            {idx === 0 && <span className="bg-[#ED1C24] text-[9px] font-black text-white px-2 py-1 rounded-lg uppercase tracking-widest shadow-sm">WINNER</span>}
                         </div>
                         <div className="flex items-center gap-3 mt-2">
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.type}</span>
                           {item.discountDescription && (
                             <span className="text-[10px] font-black text-[#ED1C24] uppercase tracking-tighter flex items-center gap-1.5 bg-[#ED1C24]/10 px-2.5 py-1 rounded-full">
                               <Tag className="w-3 h-3" /> {item.discountDescription}
                             </span>
                           )}
                         </div>
                       </div>
                     </div>
                     <div className="text-right">
                       <p className="text-3xl font-black text-slate-900 tracking-tighter italic">${item.price.toFixed(1)}</p>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">HK DOLLARS</p>
                     </div>
                   </div>
                 )) : (
                   <div className="p-20 text-center">
                     <p className="text-slate-400 text-sm font-black uppercase tracking-[0.2em]">MISSION FAILED: NO PRICES FOUND</p>
                     <p className="text-slate-300 text-[10px] mt-2">Superman needs a clearer target. Scan again!</p>
                   </div>
                 )}
               </div>
            </div>
          </div>
        )}

        {/* Empty State / Dashboard */}
        {!loading && !data && (
          <div className="flex flex-col items-center justify-center pt-16 text-center px-6">
            <div className="relative mb-14 group">
               <div className="absolute -inset-16 bg-[#ED1C24]/10 blur-[80px] rounded-full group-hover:bg-[#FFD700]/20 transition-all duration-700"></div>
               <div className="relative w-44 h-44 bg-white rounded-[60px] shadow-2xl flex items-center justify-center border-8 border-[#FFD700] rotate-3 hover:rotate-0 transition-all">
                  <Shield className="w-24 h-24 text-[#ED1C24] fill-[#ED1C24] animate-pulse" />
               </div>
               <Zap className="absolute -top-4 -right-4 w-12 h-12 text-[#FFD700] fill-[#FFD700] drop-shadow-lg" />
            </div>
            
            <h2 className="text-5xl font-black text-slate-900 mb-6 leading-none tracking-tighter uppercase italic">
              PRICE <span className="text-[#ED1C24]">RESCUE</span>
            </h2>
            <p className="text-xl text-slate-500 font-bold mb-12 max-w-sm leading-snug uppercase tracking-tight">
              DEFEAT HIGH PRICES AT <span className="text-[#ED1C24]">百佳</span>, <span className="text-[#0055A4]">惠康</span>, <span className="text-amber-500">大生</span> & <span className="text-indigo-600">360</span> INSTANTLY!
            </p>

            <div className="flex flex-col w-full gap-4">
              <button 
                onClick={startCamera}
                className="w-full py-7 bg-[#ED1C24] text-white rounded-[32px] text-2xl font-black shadow-2xl shadow-[#ED1C24]/40 active:scale-95 transition-all flex items-center justify-center gap-4 border-b-8 border-[#B91C1C]"
              >
                <Camera className="w-8 h-8" />
                SCAN PRODUCT
              </button>
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-5 bg-white text-[#0055A4] border-4 border-[#0055A4] rounded-[32px] text-lg font-black shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                <Upload className="w-6 h-6" />
                UPLOAD PHOTO
              </button>
            </div>
            
            <div className="mt-16 grid grid-cols-3 gap-6 text-[#0055A4] font-black text-[9px] uppercase tracking-[0.2em] opacity-40">
               <div className="flex flex-col items-center gap-2"><div className="w-1.5 h-1.5 bg-[#ED1C24] rounded-full"></div> PARKnSHOP</div>
               <div className="flex flex-col items-center gap-2"><div className="w-1.5 h-1.5 bg-[#0055A4] rounded-full"></div> Wellcome</div>
               <div className="flex flex-col items-center gap-2"><div className="w-1.5 h-1.5 bg-[#FFD700] rounded-full"></div> 7-Eleven</div>
               <div className="flex flex-col items-center gap-2"><div className="w-1.5 h-1.5 bg-rose-500 rounded-full"></div> JHC</div>
               <div className="flex flex-col items-center gap-2"><div className="w-1.5 h-1.5 bg-orange-500 rounded-full"></div> 大生 (DS)</div>
               <div className="flex flex-col items-center gap-2"><div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div> 360 (Mart)</div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Hero Footer */}
      <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#ED1C24] px-10 py-4 rounded-full border-4 border-[#FFD700] shadow-2xl z-40">
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white flex items-center gap-3">
           <Shield className="w-4 h-4 fill-white" /> PRICE RESCUE MISSION IN PROGRESS
        </p>
      </footer>
    </div>
  );
};

export default App;
