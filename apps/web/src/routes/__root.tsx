import { createRootRoute, Outlet } from '@tanstack/react-router';
import { Header } from '../components/Header';

export const Route = createRootRoute({
  component: () => (
    <div className="app-layout flex flex-col min-h-screen">
      <div className="sticky top-0 z-50 w-full shadow-sm">
        <Header />
      </div>
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  ),
});
