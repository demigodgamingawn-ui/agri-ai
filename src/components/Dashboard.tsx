import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Cloud, TrendingUp, Sun, Wind, Droplets, Loader2, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { GeminiService } from '../services/geminiService';
import { MarketPrice, WeatherAdvice } from '../types';

export const Dashboard: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.language || 'en';
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [weatherAdvice, setWeatherAdvice] = useState<WeatherAdvice | null>(null);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(false);

  useEffect(() => {
    fetchPrices();
    fetchWeather();
  }, [lang]);

  const fetchPrices = async () => {
    setLoadingPrices(true);
    try {
      const prices = await GeminiService.getMarketPrices(lang);
      setMarketPrices(prices);
    } catch (error) {
      console.error("Error fetching market prices:", error);
      setMarketPrices([
        { crop: lang === 'ta' ? 'நெல்' : 'Paddy', price: '₹2,200', trend: 'up' },
        { crop: lang === 'ta' ? 'தக்காளி' : 'Tomato', price: '₹40', trend: 'down' },
        { crop: lang === 'ta' ? 'வெங்காயம்' : 'Onion', price: '₹35', trend: 'stable' },
      ]);
    } finally {
      setLoadingPrices(false);
    }
  };

  const fetchWeather = async () => {
    setLoadingWeather(true);
    try {
      const weather = await GeminiService.getWeatherAdvice(lang);
      setWeatherAdvice(weather);
    } catch (error) {
      console.error("Error fetching weather advice:", error);
      setWeatherAdvice({
        condition: lang === 'ta' ? "வெயில்" : "Sunny",
        temp: 32,
        advice: lang === 'ta' ? "இன்று பயிர்களுக்கு அதிக நீர் பாய்ச்சவும். பூச்சித் தாக்குதலைக் கண்காணிக்கவும்." : "Water your crops well today. Monitor for pest activity."
      });
    } finally {
      setLoadingWeather(false);
    }
  };

  return (
    <div className="space-y-6 transition-colors duration-300">
      {/* Welcome Section */}
      <section>
        <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-50">
          {lang === 'ta' ? `வணக்கம், ${profile?.displayName}` : `Welcome, ${profile?.displayName}`}
        </h2>
        <p className="text-emerald-700 dark:text-emerald-200">
          {lang === 'ta' ? 'உங்கள் பண்ணை இன்று எப்படி இருக்கிறது?' : 'How is your farm today?'}
        </p>
      </section>

      {/* Weather Widget */}
      <motion.div 
        whileHover={{ scale: 1.01 }}
        className="bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-600 dark:to-teal-800 p-6 rounded-3xl text-white shadow-lg space-y-4 relative overflow-hidden"
      >
        {loadingWeather && !weatherAdvice ? (
          <div className="h-32 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin mb-2" />
            <p className="text-sm text-emerald-100 italic">
              {lang === 'ta' ? 'வானிலை தகவல்களைத் தேடுகிறது...' : 'Fetching weather updates...'}
            </p>
          </div>
        ) : weatherAdvice ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Sun className="w-10 h-10 text-yellow-300" />
                <div>
                  <span className="text-3xl font-bold">{weatherAdvice.temp}°C</span>
                  <p className="text-emerald-100 font-medium">{weatherAdvice.condition}</p>
                </div>
              </div>
              <div className="flex gap-4 text-emerald-100">
                <div className="flex flex-col items-center">
                  <Wind className="w-5 h-5" />
                  <span className="text-xs">12km/h</span>
                </div>
                <div className="flex flex-col items-center">
                  <Droplets className="w-5 h-5" />
                  <span className="text-xs">45%</span>
                </div>
              </div>
            </div>
            <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-sm">
              <p className="text-sm leading-relaxed">
                {weatherAdvice.advice}
              </p>
            </div>
            {weatherAdvice.source && (
              <a 
                href={weatherAdvice.source} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[10px] text-emerald-100/60 hover:text-white underline block text-right"
              >
                {lang === 'ta' ? 'ஆதாரம்' : 'Source'}
              </a>
            )}
          </>
        ) : null}
        
        {loadingWeather && weatherAdvice && (
          <div className="absolute top-2 right-2">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-200" />
          </div>
        )}
      </motion.div>

      {/* Market Prices */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-50 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            {lang === 'ta' ? 'சந்தை விலைகள்' : 'Market Prices'}
          </h3>
          <button 
            onClick={fetchPrices}
            disabled={loadingPrices}
            className="p-2 text-emerald-500 hover:bg-emerald-100 dark:hover:bg-emerald-800 rounded-full transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", loadingPrices && "animate-spin")} />
          </button>
        </div>

        {loadingPrices && marketPrices.length === 0 ? (
          <div className="bg-white dark:bg-emerald-900 p-8 rounded-2xl flex flex-col items-center justify-center border border-emerald-50 dark:border-emerald-800">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-2" />
            <p className="text-sm text-emerald-500">
              {lang === 'ta' ? 'விலைகளைத் தேடுகிறது...' : 'Fetching latest prices...'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3">
              {marketPrices.map((item, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white dark:bg-emerald-900 p-4 rounded-2xl flex items-center justify-between shadow-sm border border-emerald-50 dark:border-emerald-800 transition-colors duration-300"
                >
                  <span className="font-semibold text-emerald-800 dark:text-emerald-100">{item.crop}</span>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-emerald-900 dark:text-emerald-50">{item.price}</span>
                    <span className={cn(
                      "text-xs px-2 py-1 rounded-full font-bold uppercase",
                      item.trend === 'up' ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" : 
                      item.trend === 'down' ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" : 
                      "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400"
                    )}>
                      {item.trend}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
            {marketPrices[0]?.source && (
              <div className="flex justify-end px-2">
                <a 
                  href={marketPrices[0].source} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-[10px] text-emerald-500/60 hover:text-emerald-600 underline flex items-center gap-1"
                >
                  {lang === 'ta' ? 'ஆதாரம்: சமீபத்திய சந்தை தரவு' : 'Source: Latest Market Data'}
                </a>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Quick Tips */}
      <section className="bg-white dark:bg-emerald-900 p-6 rounded-3xl border border-emerald-100 dark:border-emerald-800 shadow-sm transition-colors duration-300">
        <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-50 mb-4">
          {lang === 'ta' ? 'விவசாய குறிப்புகள்' : 'Farming Tips'}
        </h3>
        <ul className="space-y-3">
          <li className="flex gap-3 text-sm text-emerald-700 dark:text-emerald-200">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 mt-1.5 shrink-0" />
            {lang === 'ta' ? 'இயற்கை உரங்களைப் பயன்படுத்துவது மண்ணின் வளத்தை அதிகரிக்கும்.' : 'Using organic fertilizers increases soil fertility.'}
          </li>
          <li className="flex gap-3 text-sm text-emerald-700 dark:text-emerald-200">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 mt-1.5 shrink-0" />
            {lang === 'ta' ? 'பயிர் சுழற்சி முறையைப் பின்பற்றுவது பூச்சித் தாக்குதலைக் குறைக்கும்.' : 'Following crop rotation reduces pest attacks.'}
          </li>
        </ul>
      </section>
    </div>
  );
};
