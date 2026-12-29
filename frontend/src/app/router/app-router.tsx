import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { JoinExamPage } from '../../features/attempts/pages/join-exam-page';
import { TakeExamPage } from '../../features/attempts/pages/take-exam-page';
import { LoginPage } from '../../features/auth/pages/login-page';
import { ProfilePage } from '../../features/auth/pages/profile-page';
import { RegisterPage } from '../../features/auth/pages/register-page';
import { UsersPage } from '../../features/auth/pages/users-page';
import { WorkspacePage } from '../../features/auth/pages/workspace-page';
import { CourseDetailPage } from '../../features/courses/pages/course-detail-page';
import { CoursesPage } from '../../features/courses/pages/courses-page';
import { ExamsPage } from '../../features/exams/pages/exams-page';
import { ExamEditorPage } from '../../features/exams/pages/exam-editor-page';
import { ExamDetailsPage } from '../../features/exams/pages/exam-details-page';
import { DashboardPage } from '../../features/dashboard/pages/dashboard-page';
import { ExamMonitoringPage } from '../../features/monitoring/pages/exam-monitoring-page';
import { ExamResultsPage } from '../../features/results/pages/exam-results-page';
import { StudentHistoryPage } from '../../features/results/pages/student-history-page';
import { StudentResultPage } from '../../features/results/pages/student-result-page';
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
            <Route path="/exams/:examId/take" element={<TakeExamPage />} />
            <Route path="/results/history" element={<StudentHistoryPage />} />
            <Route path="/attempts/:attemptId/result" element={<StudentResultPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMIN']} />}>
            <Route path="/workspace" element={<WorkspacePage />} />
            <Route path="/exams/:examId/results" element={<ExamResultsPage />} />
            <Route path="/exams/:examId/monitoring" element={<ExamMonitoringPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['INSTRUCTOR']} />}>
            <Route path="/exams" element={<ExamsPage />} />
            <Route path="/exams/new" element={<ExamEditorPage />} />
            <Route path="/exams/:examId/edit" element={<ExamEditorPage />} />
            <Route path="/exams/:examId" element={<ExamDetailsPage />} />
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
