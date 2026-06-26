import { Routes, Route } from 'react-router-dom';
import { IconSprite } from './components/icons/Icons';
import { ToastProvider } from './components/ui/Toast';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import ResumesPage from './pages/ResumesPage';
import ResumePreviewPage from './pages/ResumePreviewPage';
import CreateInterviewPage from './pages/CreateInterviewPage';
import InterviewPage from './pages/InterviewPage';
import ReportPage from './pages/ReportPage';
import LibraryPage from './pages/LibraryPage';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <IconSprite />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/resumes" element={<ResumesPage />} />
          <Route path="/resume-preview" element={<ResumePreviewPage />} />
          <Route path="/create-interview" element={<CreateInterviewPage />} />
          <Route path="/interview" element={<InterviewPage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/library" element={<LibraryPage />} />
        </Routes>
      </ToastProvider>
    </ErrorBoundary>
  );
}
