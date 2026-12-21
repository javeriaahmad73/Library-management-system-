import React from 'react';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { LoginPage } from './components/LoginPage';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { BooksView } from './components/BooksView';
import { AuthorsView, CategoriesView, PublishersView } from './components/CatalogEntitiesViews';
import { MembersView } from './components/MembersView';
import { BorrowView, OverdueView, ReservationsView, ReturnView } from './components/CirculationViews';
import { FinesView } from './components/FinesView';
import { ReportsView } from './components/ReportsView';
import { ActivityView, DatabaseModelsView, SettingsView, StaffView } from './components/SystemViews';
import { PresentationDeckView } from './components/PresentationDeckView';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#F0DCE5] p-6 text-center space-y-3">
            <h1 className="font-display text-2xl font-semibold text-[#34313A]">Something went wrong</h1>
            <p className="text-sm text-[#6F6976]">Please reload Libra Management System to continue safely.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rose-gradient-btn px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const WorkspaceRouter: React.FC = () => {
  const { currentUser, activePage } = useLibrary();

  if (!currentUser) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardView />;
      case 'books':
        return <BooksView />;
      case 'categories':
        return <CategoriesView />;
      case 'authors':
        return <AuthorsView />;
      case 'publishers':
        return <PublishersView />;
      case 'members':
        return <MembersView />;
      case 'borrow':
        return <BorrowView />;
      case 'returns':
        return <ReturnView />;
      case 'reservations':
        return <ReservationsView />;
      case 'overdue':
        return <OverdueView />;
      case 'fines':
        return <FinesView />;
      case 'reports':
        return <ReportsView />;
      case 'staff':
        return <StaffView />;
      case 'activity':
        return <ActivityView />;
      case 'database':
        return <DatabaseModelsView />;
      case 'slides':
        return <PresentationDeckView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
};

export default function App() {
  return (
    <AppErrorBoundary>
      <LibraryProvider>
        <WorkspaceRouter />
      </LibraryProvider>
    </AppErrorBoundary>
  );
}
