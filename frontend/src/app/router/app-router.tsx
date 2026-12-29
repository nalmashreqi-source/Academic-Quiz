import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { JoinExamPage } from '../../features/attempts/pages/join-exam-page';
import { LoginPage } from '../../features/auth/pages/login-page';
import { ProfilePage } from '../../features/auth/pages/profile-page';
import { RegisterPage } from '../../features/auth/pages/register-page';
import { UsersPage } from '../../features/auth/pages/users-page';
import { WorkspacePage } from '../../features/auth/pages/workspace-page';
import { CourseDetailPage } from '../../features/courses/pages/course-detail-page';
import { CoursesPage } from '../../features/courses/pages/courses-page';
import { DashboardPage } from '../../features/dashboard/pages/dashboard-page';
import { ProtectedRoute, PublicOnlyRoute } from './protected-route';
import { RoleRoute } from './role-route';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseId" element={<CourseDetailPage />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
            <Route path="/exams/join" element={<JoinExamPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMIN']} />}>
            <Route path="/workspace" element={<WorkspacePage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
