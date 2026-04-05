import React, { useState } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { DiseaseDetector } from './components/DiseaseDetector';
import { ChatAssistant } from './components/ChatAssistant';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'detect' | 'chat'>('home');

  return (
    <ErrorBoundary>
      <AuthProvider>
        <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
          {activeTab === 'home' && <Dashboard />}
          {activeTab === 'detect' && <DiseaseDetector />}
          {activeTab === 'chat' && <ChatAssistant />}
        </Layout>
      </AuthProvider>
    </ErrorBoundary>
  );
}
