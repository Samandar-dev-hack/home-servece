import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './app.css';
import { PhoneFrameGate } from './components/PhoneShell';
import { Splash } from './components/Splash';
import { appRoutes } from './routes';

const queryClient = new QueryClient();

function App() {
  const [router] = useState(() => createBrowserRouter(appRoutes));
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Splash />
    </QueryClientProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PhoneFrameGate>
      <App />
    </PhoneFrameGate>
  </StrictMode>,
);
