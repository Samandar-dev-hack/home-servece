import { Outlet, type RouteObject } from 'react-router';
import { AppProviders } from './AppProviders';
import { HomeRedirect, RedirectIfLoggedIn, RequireRole } from './auth/RequireRole';
import AdminHome from './pages/AdminHome';
import CategoryPage from './pages/CategoryPage';
import CustomerHome from './pages/CustomerHome';
import Login from './pages/Login';
import MasterHome from './pages/MasterHome';
import NotFound from './pages/NotFound';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';

export const appRoutes: RouteObject[] = [
  {
    element: (
      <AppProviders>
        <Outlet />
      </AppProviders>
    ),
    children: [
      { path: '/', element: <HomeRedirect /> },
      {
        path: '/kirish',
        element: (
          <RedirectIfLoggedIn>
            <Login />
          </RedirectIfLoggedIn>
        ),
      },
      {
        path: '/royxatdan-otish',
        element: (
          <RedirectIfLoggedIn>
            <Register />
          </RedirectIfLoggedIn>
        ),
      },
      {
        path: '/parol-tiklash',
        element: (
          <RedirectIfLoggedIn>
            <ResetPassword />
          </RedirectIfLoggedIn>
        ),
      },
      {
        path: '/mijoz',
        element: (
          <RequireRole role="CUSTOMER">
            <CustomerHome />
          </RequireRole>
        ),
      },
      {
        path: '/mijoz/xizmat/:slug',
        element: (
          <RequireRole role="CUSTOMER">
            <CategoryPage />
          </RequireRole>
        ),
      },
      {
        path: '/usta',
        element: (
          <RequireRole role="MASTER">
            <MasterHome />
          </RequireRole>
        ),
      },
      {
        path: '/admin',
        element: (
          <RequireRole role="ADMIN">
            <AdminHome />
          </RequireRole>
        ),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
];
