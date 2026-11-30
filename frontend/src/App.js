import { BrowserRouter, Routes, Route, Navigate, HashRouter } from 'react-router-dom';
import { useEffect } from 'react';
import { Toaster } from 'sonner';
import api from './api';
import '@/App.css';
import LoginPage from '@/pages/LoginPage';
import Dashboard from '@/pages/Dashboard';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { WebSocketProvider } from '@/context/WebSocketContext';
import { ThemeProvider } from '@/context/ThemeContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
};

// Route guard to prevent authenticated users from accessing login page
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  // If user is authenticated, redirect to dashboard
  return user ? <Navigate to="/" replace /> : children;
};

function AppContent() {
  useEffect(() => {
    // Removed: api.get('/healthz').then(() => console.log('Backend connected'));
  }, []);

  return (
    <div className="App">
      <Routes>
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          } 
        />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
      <Toaster position="top-right" richColors />
    </div>
  );
}

// function App() {
//   return (
//     <ThemeProvider>
//       <BrowserRouter basename={process.env.REACT_APP_BASE_PATH || '/employee/reporting'}>
//         <AuthProvider>
//           <WebSocketProvider>
//             <AppContent />
//           </WebSocketProvider>
//         </AuthProvider>
//       </BrowserRouter>
//     </ThemeProvider>
//   );
// }

function App() {
  return (
    <ThemeProvider>
      {/* यहाँ हमने BrowserRouter को HashRouter से बदल दिया है 
        और डेस्कटॉप के लिए basename की आवश्यकता नहीं है, इसलिए उसे हटा दिया है।
      */}
      <HashRouter>
        <AuthProvider>
          <WebSocketProvider>
            <AppContent />
          </WebSocketProvider>
        </AuthProvider>
      </HashRouter>
    </ThemeProvider>
  );
}
export default App;
