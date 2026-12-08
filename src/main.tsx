import { AudioProvider } from './context/AudioContext';
import {PasswordResetPage} from './components/PasswordRecovery';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import './index.css';
import './components/InteractiveQuestChallenge.css';
import './components/QuizSetup.css';
import './components/LessonReading.css';
import './components/QuizFinishScene.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><AudioProvider>
    {window.location.pathname === "/auth/reset-password" ? <PasswordResetPage/> : <AuthProvider>
      <App />
    </AuthProvider>}
  </AudioProvider></StrictMode>,
);
