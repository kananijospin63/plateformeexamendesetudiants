import { Routes, Route } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import Home from '../pages/Home.jsx';
import Contact from '../pages/Contact.jsx';
import Login from '../pages/Login.jsx';
import NotFound from '../pages/NotFound.jsx';
import StudentDashboard from '../pages/student/StudentDashboard.jsx';
import StudentProfile from '../pages/student/StudentProfile.jsx';
import Exam from '../pages/student/Exam.jsx';
import StudentResult from '../pages/student/StudentResult.jsx';
import AdminDashboard from '../pages/admin/AdminDashboard.jsx';
import AdminCorrige from '../pages/admin/AdminCorrige.jsx';
import AdminCopies from '../pages/admin/AdminCopies.jsx';
import AdminCopyDetail from '../pages/admin/AdminCopyDetail.jsx';
import AdminCoursework from '../pages/admin/AdminCoursework.jsx';
import AdminCourseworkDetail from '../pages/admin/AdminCourseworkDetail.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="contact" element={<Contact />} />
        <Route path="connexion" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="etudiant"
        element={
          <ProtectedRoute role="student">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="profil" element={<StudentProfile />} />
        <Route path="examen" element={<Exam />} />
        <Route path="releve" element={<StudentResult />} />
      </Route>

      <Route
        path="admin"
        element={
          <ProtectedRoute role="admin">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="corrige" element={<AdminCorrige />} />
        <Route path="copies" element={<AdminCopies />} />
        <Route path="copie/:attemptId" element={<AdminCopyDetail />} />
        <Route path="tp" element={<AdminCoursework />} />
        <Route path="tp/:userId" element={<AdminCourseworkDetail />} />
      </Route>
    </Routes>
  );
}
