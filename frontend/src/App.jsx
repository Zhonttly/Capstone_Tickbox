import { Navigate, Route, Routes } from "react-router";
import AppLayout from "./components/layout/AppLayout.jsx";
import RequireAuth from "./components/layout/RequireAuth.jsx";
import SignInPage from "./pages/auth/SignInPage.jsx";
import FormEditorPage from "./pages/editor/FormEditorPage.jsx";
import CreatedFormPage from "./pages/created-form/CreatedFormPage.jsx";
import PublicFormPage from "./pages/public-form/PublicFormPage.jsx";
import CollectionPage from "./components/collection/CollectionPage.jsx";
import SubmissionPage from "./pages/submission/SubmissionPage.jsx";
import Error404 from "./pages/not-found/Error404.jsx";

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/collection" replace />} />
          <Route path="signin" element={<SignInPage />} />
          <Route path="f/:formId" element={<PublicFormPage />} />
          <Route path="submission" element={<SubmissionPage />} />
          <Route element={<RequireAuth />}>
            <Route path="collection" element={<CollectionPage />} />
            <Route path="forms/new" element={<FormEditorPage />} />
            <Route path="forms/:formId/edit" element={<FormEditorPage />} />
            <Route path="forms/:formId" element={<CreatedFormPage />} />
          </Route>
          <Route path="*" element={<Error404 />} />
        </Route>
      </Routes>
    </div>
  );
}

