import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './app.css';
import Login from './pages/Login';
import Register from './pages/Register';

const queryClient = new QueryClient();

const router = createBrowserRouter([
  { path: '/kirish', element: <Login /> },
  { path: '/royxatdan-otish', element: <Register /> },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
