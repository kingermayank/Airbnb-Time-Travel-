import { Suspense, lazy } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { HOMEPAGE_LISTINGS } from '../../data/homepage-listings';
import { slugifyListingTitle } from '../../lib/listing-slug';
import { hasImmersiveScene } from './registry';
import { NotFoundPage } from '../NotFoundPage';

const ImmersiveViewer = lazy(() => import('./ImmersiveViewer'));

/** Shareable link straight into a stay's 3D view: /listing/:slug/3d */
export function ImmersivePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const listing = HOMEPAGE_LISTINGS.find((l) => slugifyListingTitle(l.title) === slug);
  if (!listing || !hasImmersiveScene(listing.id)) return <NotFoundPage />;
  const back = () => navigate(`/listing/${slug}`);
  return (
    <Suspense fallback={<div style={{ position: 'fixed', inset: 0, background: '#111' }} />}>
      <ImmersiveViewer listingId={listing.id} title={listing.title} onClose={back} onShowPhotos={back} />
    </Suspense>
  );
}
