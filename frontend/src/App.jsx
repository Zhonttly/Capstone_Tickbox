import { Navigate, Route, Routes } from "react-router";
import AppLayout from "./components/layout/AppLayout.jsx";
import SignInPage from "./components/login/SignInPage.jsx";
import FormEditorPage from "./components/form/FormEditorPage.jsx";
import CollectionPage from "./components/collection/CollectionPage.jsx";
import SubmissionPage from "./components/submission/SubmissionPage.jsx";
import Error404 from "./Error404.jsx";

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/collection" replace />} />
          <Route path="signin" element={<SignInPage />} />
          <Route path="collection" element={<CollectionPage />} />
          <Route path="forms/new" element={<FormEditorPage />} />
          <Route path="forms/:formId/edit" element={<FormEditorPage />} />
          <Route path="forms/:formId" element={<SubmissionPage />} />
          <Route path="*" element={<Error404 />} />
        </Route>
      </Routes>
    </div>
  );
}
