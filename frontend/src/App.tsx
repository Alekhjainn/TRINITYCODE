import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, getPortalHome, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import type { RoleSlug } from './types';
import { LoginPage } from './pages/LoginPage';
import { HelpPage } from './pages/HelpPage';
import { StudentOverviewPage } from './pages/student/StudentOverviewPage';
import { StudentRoomChangePage } from './pages/student/StudentRoomChangePage';
import { StudentServicesPage } from './pages/student/StudentServicesPage';
import { StudentSportsPage } from './pages/student/StudentSportsPage';
import { StudentRentalsPage } from './pages/student/StudentRentalsPage';
import {
  ManagerOverviewPage,
  ManagerRoomChangesPage,
  ManagerRoomsPage,
  ManagerScannerPage,
  ManagerServicesPage,
} from './pages/manager/ManagerPages';
import {
  SportsBookingsPage,
  SportsCourtsPage,
  SportsEquipmentPage,
  SportsOverviewPage,
} from './pages/sports/SportsPages';
import {
  AdminAttendancePage,
  AdminFaqRequestsPage,
  AdminOverviewPage,
  AdminRoomChangesPage,
  AdminRoomsPage,
  AdminServicesPage,
  AdminSportsPage,
  AdminUsersPage,
} from './pages/admin/AdminPages';

function RequireRole({ role, children }: { role: RoleSlug; children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas-light dark:bg-canvas-dark">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-pine-700 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={getPortalHome(user.role)} replace />;
  }

  return <>{children}</>;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getPortalHome(user.role)} replace />;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/help" element={<HelpPage />} />

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <RequireRole role="admin">
                  <AdminOverviewPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/rooms"
              element={
                <RequireRole role="admin">
                  <AdminRoomsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/room-changes"
              element={
                <RequireRole role="admin">
                  <AdminRoomChangesPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/attendance"
              element={
                <RequireRole role="admin">
                  <AdminAttendancePage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/faq-requests"
              element={
                <RequireRole role="admin">
                  <AdminFaqRequestsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/services"
              element={
                <RequireRole role="admin">
                  <AdminServicesPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/sports"
              element={
                <RequireRole role="admin">
                  <AdminSportsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireRole role="admin">
                  <AdminUsersPage />
                </RequireRole>
              }
            />

            {/* Student Portal */}
            <Route
              path="/student"
              element={
                <RequireRole role="student">
                  <StudentOverviewPage />
                </RequireRole>
              }
            />
            <Route
              path="/student/room-change"
              element={
                <RequireRole role="student">
                  <StudentRoomChangePage />
                </RequireRole>
              }
            />
            <Route
              path="/student/services"
              element={
                <RequireRole role="student">
                  <StudentServicesPage />
                </RequireRole>
              }
            />
            <Route
              path="/student/sports"
              element={
                <RequireRole role="student">
                  <StudentSportsPage />
                </RequireRole>
              }
            />
            <Route
              path="/student/rentals"
              element={
                <RequireRole role="student">
                  <StudentRentalsPage />
                </RequireRole>
              }
            />

            {/* Hostel Manager Portal */}
            <Route
              path="/manager"
              element={
                <RequireRole role="hostel_manager">
                  <ManagerOverviewPage />
                </RequireRole>
              }
            />
            <Route
              path="/manager/rooms"
              element={
                <RequireRole role="hostel_manager">
                  <ManagerRoomsPage />
                </RequireRole>
              }
            />
            <Route
              path="/manager/services"
              element={
                <RequireRole role="hostel_manager">
                  <ManagerServicesPage />
                </RequireRole>
              }
            />
            <Route
              path="/manager/room-changes"
              element={
                <RequireRole role="hostel_manager">
                  <ManagerRoomChangesPage />
                </RequireRole>
              }
            />
            <Route
              path="/manager/scanner"
              element={
                <RequireRole role="hostel_manager">
                  <ManagerScannerPage />
                </RequireRole>
              }
            />

            {/* Sports Department Portal */}
            <Route
              path="/sports"
              element={
                <RequireRole role="sports_staff">
                  <SportsOverviewPage />
                </RequireRole>
              }
            />
            <Route
              path="/sports/courts"
              element={
                <RequireRole role="sports_staff">
                  <SportsCourtsPage />
                </RequireRole>
              }
            />
            <Route
              path="/sports/bookings"
              element={
                <RequireRole role="sports_staff">
                  <SportsBookingsPage />
                </RequireRole>
              }
            />
            <Route
              path="/sports/equipment"
              element={
                <RequireRole role="sports_staff">
                  <SportsEquipmentPage />
                </RequireRole>
              }
            />

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
