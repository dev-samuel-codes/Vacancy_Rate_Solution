import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MapPage } from './pages/MapPage';
import { SearchPage } from './pages/SearchPage';
import { StoreDetailPage } from './pages/StoreDetailPage';
import { SimulationPage } from './pages/SimulationPage';
import { PredictionPage } from './pages/PredictionPage';
import { StartupPage } from './pages/StartupPage';
import { LoginPage } from './pages/LoginPage';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: HomePage },
      { path: 'map', Component: MapPage },
      { path: 'search', Component: SearchPage },
      { path: 'search/:id', Component: StoreDetailPage },
      { path: 'simulation', Component: SimulationPage },
      { path: 'prediction', Component: PredictionPage },
      { path: 'startup', Component: StartupPage },
      { path: 'login', Component: LoginPage },
    ],
  },
]);
