import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, Leaf, MessageCircle, Home, LogOut, Languages, Loader2, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'home' | 'detect' | 'chat';
  setActiveTab: (tab: 'home' | 'detect' | 'chat') => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const { user, login, logout, profile, updateLanguage, isLoggingIn, loginError, toggleTheme } = useAuth();

  if (!user) {
    return (
      <div className="min-h-screen bg-emerald-50 dark:bg-emerald-950 flex flex-col items-center justify-center p-6 font-sans transition-colors duration-300">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-emerald-900 p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6 border border-emerald-100 dark:border-emerald-800 transition-colors duration-300"
        >
          <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-800 rounded-full flex items-center justify-center mx-auto">
            <Leaf className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-3xl font-bold text-emerald-900 dark:text-emerald-50">AgriAI</h1>
          <p className="text-emerald-700 dark:text-emerald-200">
            Your AI Farmer Assistant for crop disease detection and expert advice.
          </p>
          
          {loginError && (
            <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-4 rounded-2xl text-sm font-medium border border-red-100 dark:border-red-800">
              {loginError}
            </div>
          )}

          <button
            onClick={login}
            disabled={isLoggingIn}
            className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-semibold text-lg flex items-center justify-center gap-3 hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 dark:shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoggingIn ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <LogIn className="w-6 h-6" />
            )}
            {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-emerald-50 dark:bg-emerald-950 pb-24 font-sans transition-colors duration-300">
      {/* Header */}
      <header className="bg-white dark:bg-emerald-900 border-b border-emerald-100 dark:border-emerald-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50 transition-colors duration-300">
        <div className="flex items-center gap-2">
          <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xl font-bold text-emerald-900 dark:text-emerald-50">AgriAI</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-2 bg-emerald-50 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-200 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-700 transition-colors"
            title="Toggle Theme"
          >
            {profile?.theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            onClick={() => updateLanguage(profile?.language === 'ta' ? 'en' : 'ta')}
            className="p-2 bg-emerald-50 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-200 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-700 transition-colors flex items-center gap-2"
          >
            <Languages className="w-5 h-5" />
            <span className="text-sm font-medium hidden sm:inline">{profile?.language === 'ta' ? 'English' : 'தமிழ்'}</span>
          </button>
          <button
            onClick={logout}
            className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-800 rounded-xl transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto p-6">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-emerald-900 border-t border-emerald-100 dark:border-emerald-800 px-6 py-4 flex justify-around items-center z-50 shadow-2xl transition-colors duration-300">
        <NavButton 
          active={activeTab === 'home'} 
          onClick={() => setActiveTab('home')} 
          icon={<Home className="w-6 h-6" />} 
          label={profile?.language === 'ta' ? 'முகப்பு' : 'Home'} 
        />
        <NavButton 
          active={activeTab === 'detect'} 
          onClick={() => setActiveTab('detect')} 
          icon={<Leaf className="w-6 h-6" />} 
          label={profile?.language === 'ta' ? 'கண்டறி' : 'Detect'} 
        />
        <NavButton 
          active={activeTab === 'chat'} 
          onClick={() => setActiveTab('chat')} 
          icon={<MessageCircle className="w-6 h-6" />} 
          label={profile?.language === 'ta' ? 'உரையாடல்' : 'Chat'} 
        />
      </nav>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={cn(
      "flex flex-col items-center gap-1 transition-all duration-200",
      active ? "text-emerald-600 dark:text-emerald-400 scale-110" : "text-emerald-400 dark:text-emerald-600 hover:text-emerald-500"
    )}
  >
    {icon}
    <span className="text-xs font-bold">{label}</span>
  </button>
);
