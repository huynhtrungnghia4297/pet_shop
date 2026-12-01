'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/CustomSelect';
import { SEED_PRODUCTS } from '@/data/seedData';
import { CATEGORY_LABELS, cn } from '@/lib/utils';
import { productService } from '@/services/productService';
import type { PetTarget, ProductCategory, ProductDto } from '@/types';

type PriceRangeKey = 'all' | 'under200' | '200to400' | 'over400';
type SortOption = 'newest' | 'price_asc' | 'price_desc';
type PageSizeOption = 8 | 12 | 16;

const CATEGORY_OPTIONS: CustomSelectOption<ProductCategory | 'all'>[] = [
  { value: 'all', label: 'Tất cả danh mục' },
  ...(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((key) => ({
    value: key,
    label: CATEGORY_LABELS[key],
  })),
];

const PET_TARGET_OPTIONS: CustomSelectOption<PetTarget | 'any'>[] = [
  { value: 'any', label: 'Mọi thú cưng' },
  { value: 'dog', label: 'Dành cho Chó' },
  { value: 'cat', label: 'Dành cho Mèo' },
  { value: 'all', label: 'Dùng chung Chó & Mèo' },
];

const PRICE_RANGE_OPTIONS: CustomSelectOption<PriceRangeKey>[] = [
  { value: 'all', label: 'Mọi mức giá' },
  { value: 'under200', label: 'Dưới 200.000₫' },
  { value: '200to400', label: '200.000₫ – 400.000₫' },
  { value: 'over400', label: 'Trên 400.000₫' },
];

const SORT_OPTIONS: CustomSelectOption<SortOption>[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
];

const PAGE_SIZE_SELECT_OPTIONS: CustomSelectOption<string>[] = [
  { value: '8', label: '8 / trang' },
  { value: '12', label: '12 / trang' },
  { value: '16', label: '16 / trang' },
];

type PaginationToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPaginationTokens(
  currentPage: number,
  totalPages: number
): PaginationToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const tokens: PaginationToken[] = [1];

  const leftSibling = Math.max(2, currentPage - 1);
  const rightSibling = Math.min(totalPages - 1, currentPage + 1);

  if (leftSibling > 2) {
    tokens.push('ellipsis-left');
  }

  for (let p = leftSibling; p <= rightSibling; p += 1) {
    tokens.push(p);
  }

  if (rightSibling < totalPages - 1) {
    tokens.push('ellipsis-right');
  }

  tokens.push(totalPages);
  return tokens;
}

export function ShopCatalogClient() {
  const [products, setProducts] = useState<ProductDto[]>(() =>
    SEED_PRODUCTS.filter((p) => p.isPublished)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    ProductCategory | 'all'
  >('all');
  const [selectedPet, setSelectedPet] = useState<PetTarget | 'any'>('any');
  const [priceRange, setPriceRange] = useState<PriceRangeKey>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [pageSize, setPageSize] = useState<PageSizeOption>(8);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const catalogTopRef = useRef<HTMLDivElement>(null);

  const loadPublishedProducts = useCallback(async () => {
    const res = await productService.getPublished();
    if (res.success) {
      setProducts(res.data);
    }
  }, []);

  useEffect(() => {
    void loadPublishedProducts();
    return productService.subscribe(() => {
      void loadPublishedProducts();
    });
  }, [loadPublishedProducts]);

  const filteredProducts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    const list = products.filter((item) => {
      if (keyword) {
        const hay =
          `${item.name} ${item.brand} ${item.shortDescription}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }

      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }

      if (selectedPet !== 'any') {
        if (selectedPet === 'all') {
          if (item.petTarget !== 'all') return false;
        } else if (item.petTarget !== selectedPet && item.petTarget !== 'all') {
          return false;
        }
      }

      if (priceRange === 'under200' && item.price >= 200000) return false;
      if (
        priceRange === '200to400' &&
        (item.price < 200000 || item.price > 400000)
      ) {
        return false;
      }
      if (priceRange === 'over400' && item.price <= 400000) return false;

      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedPet,
    priceRange,
    sortBy,
  ]);

  // Auto-reset to page 1 whenever any filter, sort, or pageSize changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedPet, priceRange, sortBy, pageSize]);

  const totalProducts = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return filteredProducts.slice(startIdx, startIdx + pageSize);
  }, [filteredProducts, safePage, pageSize]);

  const startItemNumber =
    totalProducts === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItemNumber = Math.min(safePage * pageSize, totalProducts);

  const paginationTokens = useMemo(
    () => buildPaginationTokens(safePage, totalPages),
    [safePage, totalPages]
  );

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    window.requestAnimationFrame(() => {
      catalogTopRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedPet('any');
    setPriceRange('all');
    setSortBy('newest');
    setCurrentPage(1);
  };

  return (
    <div
      ref={catalogTopRef}
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8 lg:py-14"
    >
      {/* Elevated Glass Filter Bar (z-30 ensures floating dropdown panels layer cleanly above 3D ProductCards) */}
      <div className="relative z-30 rounded-3xl border border-teal-500/15 bg-white/90 p-5 ring-1 ring-white/80 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.10)] backdrop-blur-md sm:p-6">
        <div className="grid gap-4 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-teal-600/70" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm thức ăn, sữa tắm, áo hoodie..."
              aria-label="Tìm kiếm sản phẩm theo tên"
              className="w-full rounded-2xl border border-teal-500/20 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            />
          </div>

          {/* Category Filter (CustomSelect) */}
          <div className="md:col-span-3">
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={CATEGORY_OPTIONS}
              ariaLabel="Lọc theo danh mục"
              size="md"
            />
          </div>

          {/* Pet Target (CustomSelect) */}
          <div className="md:col-span-2">
            <CustomSelect
              value={selectedPet}
              onChange={setSelectedPet}
              options={PET_TARGET_OPTIONS}
              ariaLabel="Lọc theo đối tượng thú cưng"
              size="md"
            />
          </div>

          {/* Price Range (CustomSelect) */}
          <div className="md:col-span-3">
            <CustomSelect
              value={priceRange}
              onChange={setPriceRange}
              options={PRICE_RANGE_OPTIONS}
              ariaLabel="Lọc theo khoảng giá"
              size="md"
            />
          </div>
        </div>

        {/* Bottom Filter Bar: Live Range Status + Page Size + Sort + Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-teal-100/80 pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <Filter className="h-3.5 w-3.5 text-teal-600" />
            {totalProducts === 0 ? (
              <span>Hiển thị 0 sản phẩm phù hợp</span>
            ) : (
              <span>
                Hiển thị{' '}
                <strong className="font-bold text-slate-900">
                  {startItemNumber}–{endItemNumber}
                </strong>{' '}
                trên tổng số{' '}
                <strong className="font-bold text-teal-700">
                  {totalProducts}
                </strong>{' '}
                sản phẩm
                <span className="ml-1.5 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 ring-1 ring-teal-200/70">
                  Trang {safePage} / {totalPages}
                </span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Compact Page Size Selector (8 / 12 / 16) */}
            <CustomSelect
              value={String(pageSize)}
              onChange={(val) => setPageSize(Number(val) as PageSizeOption)}
              options={PAGE_SIZE_SELECT_OPTIONS}
              ariaLabel="Số sản phẩm mỗi trang"
              size="sm"
              align="right"
              icon={<LayoutGrid className="h-3.5 w-3.5" />}
              className="w-[126px]"
              menuClassName="min-w-[136px]"
            />

            {/* Compact Sort Selector */}
            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              options={SORT_OPTIONS}
              ariaLabel="Sắp xếp sản phẩm"
              size="sm"
              align="right"
              icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              className="w-[148px]"
              menuClassName="min-w-[160px]"
            />

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-transparent px-3 py-1.5 text-xs font-bold text-teal-700 transition-colors hover:border-teal-200 hover:bg-teal-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Đặt lại</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3D Tilt Product Grid with Ambient Depth */}
      <div className="relative z-10 mt-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 top-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-16 h-72 w-72 rounded-full bg-indigo-500/12 blur-3xl"
        />

        {totalProducts === 0 ? (
          <div className="relative z-10 rounded-3xl border border-dashed border-teal-300/80 bg-white/90 p-14 text-center shadow-[0_16px_40px_-12px_rgba(13,148,136,0.08)] backdrop-blur-md">
            <p className="text-base font-extrabold text-slate-800">
              Không tìm thấy sản phẩm phù hợp
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              Thử đổi bộ lọc danh mục, khoảng giá hoặc từ khóa tìm kiếm khác.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition-all hover:from-teal-700 hover:to-emerald-700"
            >
              Xem tất cả sản phẩm
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${safePage}-${pageSize}-${selectedCategory}-${selectedPet}-${priceRange}-${sortBy}-${searchQuery}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
            >
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Glass Pill Pagination Bar */}
      {totalProducts > 0 && (
        <nav
          aria-label="Phân trang danh sách sản phẩm"
          className="relative z-10 mt-12 flex flex-col items-center justify-between gap-4 sm:flex-row"
        >
          <p className="text-xs font-medium text-slate-500">
            Hiển thị{' '}
            <strong className="font-bold text-slate-800">
              {startItemNumber}–{endItemNumber}
            </strong>{' '}
            / {totalProducts} sản phẩm • Trang{' '}
            <strong className="font-bold text-teal-700">{safePage}</strong> /{' '}
            {totalPages}
          </p>

          <div className="inline-flex items-center gap-1.5 rounded-2xl border border-teal-500/15 bg-white/80 p-1.5 shadow-lg shadow-teal-900/5 ring-1 ring-white/80 backdrop-blur-md">
            {/* Previous Page Button */}
            <motion.button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              disabled={safePage <= 1}
              whileTap={safePage <= 1 ? undefined : { scale: 0.94 }}
              aria-label="Trang trước"
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-teal-500/15 bg-white/80 px-3 text-xs font-bold text-slate-700 transition-all hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-teal-500/15 disabled:hover:bg-white/80 disabled:hover:text-slate-700"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Trước</span>
            </motion.button>

            {/* Page Numbers & Smart Ellipsis */}
            <div className="flex items-center gap-1">
              {paginationTokens.map((token) => {
                if (typeof token !== 'number') {
                  return (
                    <span
                      key={token}
                      aria-hidden="true"
                      className="flex h-10 w-8 items-center justify-center text-xs font-bold text-slate-400"
                    >
                      …
                    </span>
                  );
                }

                const isActive = token === safePage;
                return (
                  <motion.button
                    key={token}
                    type="button"
                    onClick={() => handlePageChange(token)}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={`Trang ${token}`}
                    whileTap={{ scale: 0.92 }}
                    className={cn(
                      'flex h-10 min-w-10 items-center justify-center rounded-xl px-2.5 text-xs font-extrabold transition-all',
                      isActive
                        ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-500/25'
                        : 'border border-teal-500/15 bg-white/80 text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700'
                    )}
                  >
                    {token}
                  </motion.button>
                );
              })}
            </div>

            {/* Next Page Button */}
            <motion.button
              type="button"
              onClick={() => handlePageChange(safePage + 1)}
              disabled={safePage >= totalPages}
              whileTap={safePage >= totalPages ? undefined : { scale: 0.94 }}
              aria-label="Trang sau"
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-teal-500/15 bg-white/80 px-3 text-xs font-bold text-slate-700 transition-all hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-teal-500/15 disabled:hover:bg-white/80 disabled:hover:text-slate-700"
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        </nav>
      )}
    </div>
  );
}
