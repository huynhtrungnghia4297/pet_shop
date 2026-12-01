import { HomeHeroSection } from '@/components/home/HomeHeroSection';
import { HomeHotelSection } from '@/components/home/HomeHotelSection';
import { HomeProcessAndTrustSection } from '@/components/home/HomeProcessAndTrustSection';
import { HomeSpaServicesSection } from '@/components/home/HomeSpaServicesSection';
import { HomeTestimonialsSection } from '@/components/home/HomeTestimonialsSection';
import { JsonLd } from '@/components/seo/JsonLd';
import { FeaturedProductsSection } from '@/components/storefront/FeaturedProductsSection';
import { buildPageMetadata, buildPetStoreJsonLd } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'PawPalace — Spa Thú Cưng, Khách Sạn 5 Sao 24/7 & Cửa Hàng Dinh Dưỡng',
  description:
    'Hệ thống chăm sóc thú cưng chuẩn y khoa 5 Sao PawPalace: Dịch vụ Spa & Grooming thảo mộc chuẩn Hàn, Khách sạn thú cưng Camera 24/7 và Cửa hàng dinh dưỡng, phụ kiện chính hãng.',
  path: '/',
});

export default function HomePage() {
  return (
    <>
      <JsonLd data={buildPetStoreJsonLd()} />

      {/* 1. Hero Section: 2-Column Layout with 3D Interactive Photo Collage Deck */}
      <HomeHeroSection />

      {/* 2. Spa & Grooming Services (6 Visual Header Photo Cards with Interactive Filter & 3D Tilt) */}
      <HomeSpaServicesSection />

      {/* 3. 5-Star Pet Hotel Showcase (3 Room Tiers + 4 Highlight Amenities) */}
      <HomeHotelSection />

      {/* 4. 4-Step Transparent Care Process, Impressive Stats Strip & Staggered Quality Commitments */}
      <HomeProcessAndTrustSection />

      {/* 5. Featured Products (Synced Live with Storefront & Admin) */}
      <FeaturedProductsSection />

      {/* 6. Customer Testimonials Carousel & Final 3D Gradient CTA Banner */}
      <HomeTestimonialsSection />
    </>
  );
}
