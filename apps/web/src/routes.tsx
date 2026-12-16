import { Outlet, type RouteObject } from 'react-router';
import { AppProviders } from './AppProviders';
import { HomeRedirect, RedirectIfLoggedIn, RequireRole, RequireSession } from './auth/RequireRole';
import { MasterLocationProvider } from './master/location';
import AdminHome from './pages/AdminHome';
import AdminMastersPage from './pages/AdminMastersPage';
import CategoryPage from './pages/CategoryPage';
import CustomerHome from './pages/CustomerHome';
import Login from './pages/Login';
import MasterApplicationPage from './pages/MasterApplicationPage';
import MasterAvailableOrderPage from './pages/MasterAvailableOrderPage';
import MasterHome, { RequireApproved } from './pages/MasterHome';
import MasterOrderPage from './pages/MasterOrderPage';
import MasterOrdersPage from './pages/MasterOrdersPage';
import MasterProfilePage from './pages/MasterProfilePage';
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
            <MasterLocationProvider>
              <Outlet />
            </MasterLocationProvider>
          </RequireRole>
        ),
        children: [
          { index: true, element: <MasterHome /> },
          { path: 'ariza', element: <MasterApplicationPage /> },
          {
            path: 'yangi/:id',
            element: (
              <RequireApproved>
                <MasterAvailableOrderPage />
              </RequireApproved>
            ),
          },
          { path: 'buyurtmalar', element: <MasterOrdersPage /> },
          { path: 'buyurtmalar/:id', element: <MasterOrderPage /> },
          { path: 'profil', element: <MasterProfilePage /> },
        ],
      },
      {
        path: '/admin',
        element: (
          <RequireRole role="ADMIN">
            <AdminHome />
          </RequireRole>
        ),
      },
      {
        path: '/admin/ustalar',
        element: (
          <RequireRole role="ADMIN">
            <AdminMastersPage />
          </RequireRole>
        ),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
];
