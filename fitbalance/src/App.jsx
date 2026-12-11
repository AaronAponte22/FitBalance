import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { RegisterPage } from './pages/RegisterPage';
import { ClientDashboard } from './pages/ClientDashboard';
import { ProfessionalDashboard } from './pages/ProfessionalDashboard';
import { BookingConfirmation } from './pages/BookingConfirmation';
import { ProgressPage } from './pages/ProgressPage';
import { setAuthToken } from './services/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedPro, setSelectedPro] = useState(null);

  const handleAuthSuccess = ({ user, token }) => {
    setAuthToken(token);
    setCurrentUser(user);
    setSelectedPro(null);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setSelectedPro(null);
    setActiveTab('dashboard');
  };

  const handleUserPhotoChange = (nextFoto) => {
    setCurrentUser((prev) => (prev ? { ...prev, foto: nextFoto } : prev));
  };

  const handleSelectProfessional = (pro) => {
    setSelectedPro(pro);
    setActiveTab('booking');
  };

  const handleGoToHistory = () => {
    setSelectedPro(null);
    setActiveTab('booking');
  };

  const handleBackToHome = () => {
    setSelectedPro(null);
    setActiveTab('dashboard');
  };

  if (!currentUser) {
    return <RegisterPage onAuthSuccess={handleAuthSuccess} />;
  }

  const isCoach = currentUser.tipo_usuario === 'profesional';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'booking') setSelectedPro(null);
          setActiveTab(tab);
        }}
        user={currentUser}
        onLogout={handleLogout}
      />

      <main
        key={activeTab}
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up"
      >
        {isCoach ? (
          <ProfessionalDashboard
            userName={currentUser.nombre}
            userPhoto={currentUser.foto}
            onUserPhotoChange={handleUserPhotoChange}
          />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <ClientDashboard
                userName={currentUser.nombre}
                userPhoto={currentUser.foto}
                onUserPhotoChange={handleUserPhotoChange}
                onSelectProfessional={handleSelectProfessional}
                onGoToProgress={() => setActiveTab('progress')}
                onGoToBooking={handleGoToHistory}
              />
            )}

            {activeTab === 'booking' && (
              <BookingConfirmation
                professional={selectedPro}
                onBackToHome={handleBackToHome}
              />
            )}

            {activeTab === 'progress' && <ProgressPage />}
          </>
        )}
      </main>
    </div>
  );
}