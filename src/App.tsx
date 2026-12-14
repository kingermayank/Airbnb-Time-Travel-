import { useMemo } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Agentation } from 'agentation';
import { Container, Theme } from './settings/types';
import { AirbnbUi } from './components/generated/Component';
import { ListingDetailPage } from './components/ListingDetailPage';
import { ConfirmationPage } from './components/ConfirmationPage';
import { ImmersivePage } from './components/immersive/ImmersivePage';
import { FaqPage } from './components/FaqPage';
import { FeedbackPage } from './components/FeedbackPage';
import { SupportPage } from './components/SupportPage';
import { TeaserVideoPage } from './components/TeaserVideoPage';
import { NotFoundPage } from './components/NotFoundPage';
import { HostOnboardingComingSoonPage } from './components/HostOnboardingComingSoonPage';
import { AppLayout } from './components/AppLayout';
import { ScrollToTop } from './components/ScrollToTop';
import { HideHeaderProvider } from './contexts/HideHeaderContext';

const theme: Theme = 'light';
// only use 'centered' container for standalone components, never for full page apps or websites.
const container: Container = 'none';

function App() {
  function setTheme(theme: Theme) {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  setTheme(theme);

  const generatedComponent = useMemo(() => {
    // THIS IS WHERE THE TOP LEVEL GENRATED COMPONENT WILL BE RETURNED!
    return <AirbnbUi hideHeader />; // %EXPORT_STATEMENT%
  }, []);

  const routes = (
    <HideHeaderProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={generatedComponent} />
          <Route path="/listing/:slug" element={<ListingDetailPage hideHeader />} />
          <Route path="/listing/:slug/confirm" element={<ConfirmationPage />} />
          <Route path="/listing/:slug/3d" element={<ImmersivePage />} />
          <Route path="/faq" element={<FaqPage hideHeader />} />
          <Route path="/feedback" element={<FeedbackPage hideHeader />} />
          <Route path="/support" element={<SupportPage hideHeader />} />
          <Route path="/teaser-video" element={<TeaserVideoPage hideHeader />} />
          <Route path="/host/onboarding" element={<HostOnboardingComingSoonPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HideHeaderProvider>
  );

  if (container === 'centered') {
    return (
      <>
        <div className="h-full w-full flex flex-col items-center justify-center">
          {routes}
        </div>
        {process.env.NODE_ENV === 'development' && <Agentation />}
      </>
    );
  } else {
    return (
      <>
        {routes}
        {process.env.NODE_ENV === 'development' && <Agentation />}
      </>
    );
  }
}

export default App;
