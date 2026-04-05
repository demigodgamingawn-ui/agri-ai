import React, { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Camera, Upload, Loader2, CheckCircle2, AlertCircle, History, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GeminiService } from '../services/geminiService';
import { db } from '../firebase';
import { collection, addDoc, query, orderBy, limit, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { DetectionResult } from '../types';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';

export const DiseaseDetector: React.FC = () => {
  const { profile, user } = useAuth();
  const lang = profile?.language || 'en';
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [history, setHistory] = useState<DetectionResult[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (user) {
      const q = query(
        collection(db, 'users', user.uid, 'history'),
        orderBy('timestamp', 'desc'),
        limit(10)
      );
      return onSnapshot(q, (snapshot) => {
        setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DetectionResult)));
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}/history`);
      });
    }
  }, [user]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async () => {
    if (!image || !user) return;
    setLoading(true);
    try {
      const base64 = image.split(',')[1];
      const data = await GeminiService.detectDisease(base64, lang);
      
      const newResult: DetectionResult = {
        userId: user.uid,
        imageUrl: image,
        diseaseName: data.diseaseName,
        explanation: data.explanation,
        treatment: data.treatment,
        timestamp: new Date().toISOString(),
      };

      await addDoc(collection(db, 'users', user.uid, 'history'), newResult);
      setResult(newResult);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/history`);
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = async (id: string) => {
    if (user && id) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'history', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/history/${id}`);
      }
    }
  };

  return (
    <div className="space-y-6 transition-colors duration-300">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-50">
          {lang === 'ta' ? 'நோய் கண்டறிதல்' : 'Disease Detection'}
        </h2>
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-800 rounded-xl transition-colors flex items-center gap-2"
        >
          <History className="w-5 h-5" />
          <span className="text-sm font-bold">{lang === 'ta' ? 'வரலாறு' : 'History'}</span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        {showHistory ? (
          <motion.div 
            key="history"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            {history.length === 0 ? (
              <p className="text-center text-emerald-500 dark:text-emerald-400 py-10">
                {lang === 'ta' ? 'வரலாறு இல்லை' : 'No history found'}
              </p>
            ) : (
              history.map((item) => (
                <div key={item.id} className="bg-white dark:bg-emerald-900 p-4 rounded-2xl shadow-sm border border-emerald-50 dark:border-emerald-800 flex gap-4 transition-colors duration-300">
                  <img src={item.imageUrl} alt="Leaf" className="w-20 h-20 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-emerald-900 dark:text-emerald-50 truncate">{item.diseaseName}</h4>
                    <p className="text-xs text-emerald-500 dark:text-emerald-400 mb-2">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </p>
                    <button 
                      onClick={() => { setResult(item); setShowHistory(false); }}
                      className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      {lang === 'ta' ? 'விவரங்களைக் காண்க' : 'View Details'}
                    </button>
                  </div>
                  <button 
                    onClick={() => deleteHistoryItem(item.id!)}
                    className="text-red-400 dark:text-red-500 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="detector"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Image Preview / Upload Area */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "relative aspect-square rounded-3xl border-4 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden",
                image ? "border-emerald-500" : "border-emerald-200 dark:border-emerald-800 bg-white dark:bg-emerald-900 hover:border-emerald-400 dark:hover:border-emerald-700"
              )}
            >
              {image ? (
                <>
                  <img src={image} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <Camera className="w-12 h-12 text-white" />
                  </div>
                </>
              ) : (
                <div className="text-center p-6">
                  <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-800 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Camera className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-emerald-900 dark:text-emerald-50 font-bold">
                    {lang === 'ta' ? 'இலையின் புகைப்படத்தைப் பதிவேற்றவும்' : 'Upload leaf photo'}
                  </p>
                  <p className="text-emerald-500 dark:text-emerald-400 text-sm mt-1">
                    {lang === 'ta' ? 'தெளிவான புகைப்படத்தை எடுக்கவும்' : 'Take a clear photo for better results'}
                  </p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            {image && !result && (
              <button
                onClick={analyzeImage}
                disabled={loading}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-emerald-700 disabled:opacity-50 shadow-lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    {lang === 'ta' ? 'ஆராய்கிறது...' : 'Analyzing...'}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-6 h-6" />
                    {lang === 'ta' ? 'நோயைக் கண்டறியவும்' : 'Detect Disease'}
                  </>
                )}
              </button>
            )}

            {/* Result Display */}
            {result && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-emerald-900 rounded-3xl p-6 shadow-xl border border-emerald-100 dark:border-emerald-800 space-y-6 transition-colors duration-300"
              >
                <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                  <AlertCircle className="w-6 h-6" />
                  <h3 className="text-xl font-bold">{result.diseaseName}</h3>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold text-emerald-900 dark:text-emerald-50 mb-1">
                      {lang === 'ta' ? 'விளக்கம்' : 'Explanation'}
                    </h4>
                    <p className="text-emerald-700 dark:text-emerald-200 text-sm leading-relaxed">{result.explanation}</p>
                  </div>
                  
                  <div className="bg-emerald-50 dark:bg-emerald-800/50 p-4 rounded-2xl">
                    <h4 className="font-bold text-emerald-900 dark:text-emerald-50 mb-2">
                      {lang === 'ta' ? 'சிகிச்சை முறை' : 'Treatment'}
                    </h4>
                    <div className="prose prose-emerald dark:prose-invert prose-sm max-w-none text-emerald-800 dark:text-emerald-100">
                      <ReactMarkdown>{result.treatment}</ReactMarkdown>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => { setImage(null); setResult(null); }}
                  className="w-full py-3 border-2 border-emerald-200 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 rounded-2xl font-bold hover:bg-emerald-50 dark:hover:bg-emerald-800 transition-colors"
                >
                  {lang === 'ta' ? 'புதிய கண்டறிதல்' : 'New Detection'}
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
