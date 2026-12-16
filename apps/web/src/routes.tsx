import { Outlet, type RouteObject } from 'react-router';
import { AppProviders } from './AppProviders';
import { HomeRedirect, RedirectIfLoggedIn, RequireRole, RequireSession } from './auth/RequireRole';
import AdminHome from './pages/AdminHome';
import CategoryPage from './pages/CategoryPage';
import CustomerHome from './pages/CustomerHome';
import Login from './pages/Login';
import MasterHome from './pages/MasterHome';
import NotFound from './pages/NotFound';
import OrderPage from './pages/OrderPage';
import OrdersPage from './pages/OrdersPage';
import OrderStatusPage from './pages/OrderStatusPage';
import ProfilePage from './pages/ProfilePage';
import Register from './pages/Register';
import UrgentPage from './pages/UrgentPage';
import Welcome from './pages/Welcome';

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
        path: '/salom',
        element: (
          <RequireSession>
            <Welcome />
          </RequireSession>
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
        path: '/mijoz/shoshilinch',
        element: (
          <RequireRole role="CUSTOMER">
            <UrgentPage />
          </RequireRole>
        ),
      },
      {
        path: '/mijoz/buyurtma',
        element: (
          <RequireRole role="CUSTOMER">
            <OrderPage />
          </RequireRole>
        ),
      },
      {
        path: '/mijoz/buyurtmalar',
        element: (
          <RequireRole role="CUSTOMER">
            <OrdersPage />
          </RequireRole>
        ),
      },
      {
        path: '/mijoz/buyurtmalar/:id',
        element: (
          <RequireRole role="CUSTOMER">
            <OrderStatusPage />
          </RequireRole>
        ),
      },
      {
        path: '/mijoz/profil',
        element: (
          <RequireRole role="CUSTOMER">
            <ProfilePage />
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
