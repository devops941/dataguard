import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ActiveDatasetProvider } from '../context/ActiveDatasetContext';
import { authService } from '../services/authService';

// Auth
import { LoginPage } from '../features/auth/LoginPage';

// Module 1: Executive Overview Dashboard
import { OverviewPage } from '../features/overview/OverviewPage';

// Module 2-4: Dataset Management, Upload, Repository, Versions
import { DatasetManagementPage } from '../features/datasets/DatasetManagementPage';
import { UploadPage } from '../features/datasets/UploadPage';
import { DatasetLibraryPage } from '../features/datasets/DatasetLibraryPage';
import { DatasetVersionsPage } from '../features/datasets/DatasetVersionsPage';

// Module 5-8: Data Quality, Profiling, Assessment, Validation Rules & Results
import { ProfilerPage } from '../features/profiling/ProfilerPage';
import { QualityInspectionPage } from '../features/quality/QualityInspectionPage';
import { QualityScorePage } from '../features/quality/QualityScorePage';
import { MissingValuesPage } from '../features/quality/MissingValuesPage';
import { DuplicatesPage } from '../features/quality/DuplicatesPage';
import { ConsistencyPage } from '../features/quality/ConsistencyPage';
import { ValidationRulesPage } from '../features/quality/ValidationRulesPage';
import { ValidationResultsPage } from '../features/quality/ValidationResultsPage';

// Module 9-12: Data Processing, Outliers, Statistics, Visualization
import { CleaningStudioPage } from '../features/cleaning/CleaningStudioPage';
import { OutlierPage } from '../features/outliers/OutlierPage';
import { StatisticalAnalysisPage } from '../features/processing/StatisticalAnalysisPage';
import { VisualizationStudioPage } from '../features/processing/VisualizationStudioPage';

// Module 13-15: Reporting, Analysis History, Comparisons
import { ReportsPage } from '../features/reports/ReportsPage';
import { AnalysisHistoryPage } from '../features/reports/AnalysisHistoryPage';
import { ComparisonPage } from '../features/datasets/ComparisonPage';

// Module 16-18: Settings, User Directory, System Configuration
import { SettingsPage } from '../features/overview/SettingsPage';
import { UserManagementPage } from '../features/admin/UserManagementPage';
import { SystemConfigPage } from '../features/admin/SystemConfigPage';

// Protected route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <ActiveDatasetProvider>
              <AppLayout />
            </ActiveDatasetProvider>
          </ProtectedRoute>
        }
      >
          {/* Module 1: Overview Dashboard */}
          <Route index element={<OverviewPage />} />

          {/* Module 2: Dataset Management Overview */}
          <Route path="datasets/overview" element={<DatasetManagementPage />} />

          {/* Module 3: Upload Center */}
          <Route path="upload" element={<UploadPage />} />

          {/* Module 4: Dataset Repository */}
          <Route path="datasets" element={<DatasetLibraryPage />} />

          {/* Dataset Versions */}
          <Route path="datasets/versions" element={<DatasetVersionsPage />} />
          <Route path="datasets/:id/versions" element={<DatasetVersionsPage />} />

          {/* Module 5: Data Profiling */}
          <Route path="quality/profiling" element={<ProfilerPage />} />
          <Route path="datasets/:id/profile" element={<ProfilerPage />} />

          {/* Module 6: Quality Assessment & Inspection */}
          <Route path="quality/assessment" element={<QualityInspectionPage />} />
          <Route path="datasets/:id/quality" element={<QualityInspectionPage />} />
          <Route path="datasets/:id/score" element={<QualityScorePage />} />

          {/* Quality Submenus: Missing Values, Duplicates, Consistency */}
          <Route path="quality/missing-values" element={<MissingValuesPage />} />
          <Route path="datasets/:id/missing-values" element={<MissingValuesPage />} />
          <Route path="quality/duplicates" element={<DuplicatesPage />} />
          <Route path="datasets/:id/duplicates" element={<DuplicatesPage />} />
          <Route path="quality/consistency" element={<ConsistencyPage />} />
          <Route path="datasets/:id/consistency" element={<ConsistencyPage />} />

          {/* Module 7 & 8: Validation Rules & Results */}
          <Route path="quality/validation-rules" element={<ValidationRulesPage />} />
          <Route path="quality/validation-results" element={<ValidationResultsPage />} />

          {/* Module 9: Data Preprocessing */}
          <Route path="processing/preprocessing" element={<CleaningStudioPage />} />
          <Route path="datasets/:id/clean" element={<CleaningStudioPage />} />

          {/* Module 10: Outlier Detection */}
          <Route path="processing/outliers" element={<OutlierPage />} />
          <Route path="datasets/:id/outliers" element={<OutlierPage />} />

          {/* Module 11: Statistical Analysis */}
          <Route path="processing/statistics" element={<StatisticalAnalysisPage />} />
          <Route path="datasets/:id/statistics" element={<StatisticalAnalysisPage />} />

          {/* Module 12: Visualization Studio */}
          <Route path="processing/visualization" element={<VisualizationStudioPage />} />
          <Route path="datasets/:id/visualization" element={<VisualizationStudioPage />} />

          {/* Module 13: Quality Reports */}
          <Route path="reports" element={<ReportsPage />} />

          {/* Module 14: Analysis History */}
          <Route path="reports/history" element={<AnalysisHistoryPage />} />

          {/* Module 15: Dataset Comparison */}
          <Route path="comparisons" element={<ComparisonPage />} />

          {/* Module 16: Settings */}
          <Route path="settings" element={<SettingsPage />} />

          {/* Module 17: User Management */}
          <Route path="admin/users" element={<UserManagementPage />} />

          {/* Module 18: System Configuration */}
          <Route path="admin/system" element={<SystemConfigPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  );
};

export default App;
