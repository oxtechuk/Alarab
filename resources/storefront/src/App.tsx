import { lazy, Suspense } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import { PageSkeleton } from '@/components/ui/Skeleton';
import Home from '@/pages/Home';

// Lazy-load the remaining pages to keep the first load small
const Cars = lazy(() => import('@/pages/Cars'));
const CarDetails = lazy(() => import('@/pages/CarDetails'));
const Compare = lazy(() => import('@/pages/Compare'));
const Offers = lazy(() => import('@/pages/Offers'));
const Contact = lazy(() => import('@/pages/Contact'));
const Blog = lazy(() => import('@/pages/Blog'));
const ArticlePage = lazy(() => import('@/pages/ArticlePage'));
const About = lazy(() => import('@/pages/About'));
const FinanceCalculator = lazy(() => import('@/pages/FinanceCalculator'));
const CustomRequest = lazy(() => import('@/pages/CustomRequest'));
const NotFound = lazy(() => import('@/pages/NotFound'));

// Static demo hosting has no server-side rewrites, so it uses hash URLs
const Router = import.meta.env.VITE_HASH_ROUTER === 'true' ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <Router>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="cars" element={<Cars />} />
            <Route path="cars/:slug" element={<CarDetails />} />
            <Route path="compare" element={<Compare />} />
            <Route path="offers" element={<Offers />} />
            <Route path="finance-calculator" element={<FinanceCalculator />} />
            <Route path="calculator" element={<Navigate to="/finance-calculator" replace />} />
            <Route path="request-car" element={<CustomRequest />} />
            <Route path="custom-request" element={<Navigate to="/request-car" replace />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:slug" element={<ArticlePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </Router>
  );
}
