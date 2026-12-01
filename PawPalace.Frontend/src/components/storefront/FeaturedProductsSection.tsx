'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import {
  FadeInUp,
  FloatingOrb,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { ProductCard } from '@/components/storefront/ProductCard';
import { SEED_PRODUCTS } from '@/data/seedData';
import { productService } from '@/services/productService';
import type { ProductDto } from '@/types';

export function FeaturedProductsSection() {
  const [products, setProducts] = useState<ProductDto[]>(() =>
    SEED_PRODUCTS.filter((p) => p.isPublished).slice(0, 4)
  );

  const loadProducts = useCallback(async () => {
    const res = await productService.getPublished();
    if (res.success) {
      setProducts(res.data.slice(0, 4));
    }
  }, []);

  useEffect(() => {
    void loadProducts();
    return productService.subscribe(() => {
      void loadProducts();
    });
  }, [loadProducts]);

  return (
    <section
      aria-labelledby="featured-products-heading"
      className="bg-cool-mesh-mint relative overflow-hidden py-16 lg:py-20"
    >
      {/* Subtle Cool Ambient Floating Orbs */}
      <FloatingOrb
        delay={0.3}
        duration={10}
        yRange={16}
        xRange={12}
        className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl"
      />
      <FloatingOrb
        delay={1.2}
        duration={9.5}
        yRange={14}
        xRange={14}
        className="absolute -right-24 bottom-12 h-72 w-72 rounded-full bg-sky-300/25 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeInUp className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-sky-700 shadow-sm shadow-sky-900/5">
              <ShoppingBag className="h-3.5 w-3.5 text-teal-600" />
              <span>Cửa hàng PawPalace</span>
            </span>
            <h2
              id="featured-products-heading"
              className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
            >
              Sản phẩm nổi bật 100% chính hãng
            </h2>
            <p className="mt-2 max-w-2xl text-base text-slate-600">
              Tuyển chọn hạt dinh dưỡng, pate tươi, sữa tắm thảo mộc hữu cơ và
              phụ kiện an toàn được đồng bộ trực tiếp từ kho PawPalace.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-sky-200 bg-white/95 px-5 py-2.5 text-sm font-bold text-sky-700 shadow-sm shadow-sky-900/5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-50"
          >
            <span>Xem tất cả sản phẩm</span>
            <ArrowRight className="h-4 w-4 text-teal-600" />
          </Link>
        </FadeInUp>

        {products.length === 0 ? (
          <div className="home-card-surface rounded-2xl border-dashed p-12 text-center">
            <p className="text-sm text-slate-500">
              Hiện chưa có sản phẩm nào đang mở bán. Quản trị viên có thể bật
              hiển thị trong trang Quản trị sản phẩm.
            </p>
          </div>
        ) : (
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <StaggerItem key={product.id}>
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </div>
    </section>
  );
}
