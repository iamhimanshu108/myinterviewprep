import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { LandingPage } from './components/LandingPage';
import { DashboardLayout } from './components/DashboardLayout';
import { ContentProvider } from './lib/content';
import { ProgressProvider } from './lib/progress';

const AdminPage = lazy(() => import('./admin/AdminPage'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<Suspense fallback={null}><AdminPage /></Suspense>} />
        <Route element={<ContentProvider><ProgressProvider><Outlet /></ProgressProvider></ContentProvider>}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardLayout />} />
          <Route path="/flows/:topicId" element={<DashboardLayout />} />
          <Route path="/questions/:stackId" element={<DashboardLayout />} />
          <Route path="/practice" element={<DashboardLayout />} />
          <Route path="/practice/:stackId" element={<DashboardLayout />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
