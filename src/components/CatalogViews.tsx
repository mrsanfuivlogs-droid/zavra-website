import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type {
  CatalogueItemDoc,
  CatalogueTile,
  CategoryGroup,
  CurrencyCode,
  HomeSection,
  Product,
} from '../types/zavra';
import {
  DRESSPICS,
  IM_MAP,
  LUXURY_WOMEN_COLLECTIONS,
} from '../data/zavraCatalog';
import { loadCatalogueItemDoc } from '../services/firebaseService';
import {
  filterAndSortProducts,
  matchProductToTileName,
  normalizeCatalogueKey,
  slugify,
  type ProductSortOption,
} from '../utils/zavraLogic';
import { ProductCard } from './ProductCard';

interface CatalogViewsProps {
  hash: string;
  products: Product[];
  categories: CategoryGroup[];
  homeSections: HomeSection[];
  currency: CurrencyCode;
  wishlist: string[];
  searchQuery: string;
  onToggleWishlist: (id: string) => void;
  onBuyNow?: (product: Product) => void;
  onNavigate: (hash: string) => void;
  onBack: () => void;
}

export const CatalogViews: React.FC<CatalogViewsProps> = ({
  hash,
  products,
  categories,
  homeSections,
  currency,
  wishlist,
  searchQuery,
  onToggleWishlist,
  onBuyNow,
  onNavigate,
  onBack,
}) => {
  const [sort, setSort] = useState<ProductSortOption>('featured');
  const [citDoc, setCitDoc] = useState<CatalogueItemDoc | null>(null);

  // Find tile across homeSections recursively
  const findAllTiles = (): CatalogueTile[] => {
    const out: CatalogueTile[] = [];
    const walk = (t: CatalogueTile) => {
      out.push(t);
      t.sub?.forEach(walk);
    };
    homeSections.forEach((s) => s.tiles.forEach(walk));
    return out;
  };

  useEffect(() => {
    setCitDoc(null);
    if (hash.startsWith('t-')) {
      const target = hash.slice(2);
      loadCatalogueItemDoc(target).then((doc) => {
        if (doc) setCitDoc(doc);
      });
    }
  }, [hash]);

  const PageHeader = ({
    kicker,
    title,
    subtitle,
  }: {
    kicker?: string;
    title: string;
    subtitle?: string;
  }) => (
    <div className="mb-8 pb-6 border-b border-[#E5DEC9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#6E655B] hover:text-[#151311] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        {kicker && (
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#B08B45] font-semibold mb-1.5">
            {kicker}
          </p>
        )}
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#151311] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 text-sm text-[#6E655B]">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="catalog-sort" className="text-xs text-[#6E655B] uppercase tracking-wider">
          Sort
        </label>
        <select
          id="catalog-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as ProductSortOption)}
          className="bg-[#FFFFFF] border border-[#E5DEC9] px-3 py-2 text-xs font-medium text-[#151311] focus:outline-none focus:border-[#B08B45]"
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="discount">Highest Savings</option>
        </select>
      </div>
    </div>
  );

  // 1. All Departments (#cats)
  if (hash === 'cats') {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
        <PageHeader
          kicker="Maison Zavra"
          title="All Departments & Catalogues"
          subtitle="Browse ladies couture, menswear, kids, and home collections."
        />
        <div className="space-y-12">
          {categories.map((cat) => (
            <section key={cat.id}>
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#E5DEC9]">
                <h2 className="font-serif text-2xl font-medium text-[#151311]">{cat.n}</h2>
                <button
                  type="button"
                  onClick={() => onNavigate(cat.id === 'wholesale' ? 'wholesale' : `c-${cat.id}`)}
                  className="text-xs uppercase tracking-[0.16em] font-semibold text-[#B08B45] hover:text-[#151311]"
                >
                  View Department →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {cat.subs.map((sub) => {
                  const img = IM_MAP[`${cat.id}|${sub}`]?.[0];
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() =>
                        onNavigate(
                          cat.id === 'wholesale'
                            ? 'wholesale'
                            : `s-${cat.id}-${slugify(sub)}`,
                        )
                      }
                      className="group bg-[#FFFFFF] border border-[#E5DEC9] hover:border-[#B08B45] text-left transition-colors"
                    >
                      <div className="aspect-[3/4] bg-[#F4EFE6] overflow-hidden">
                        {img ? (
                          <img
                            src={img}
                            alt={sub}
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-[#B08B45]">
                            {sub[0]}
                          </div>
                        )}
                      </div>
                      <p className="p-3 font-serif text-base font-semibold text-[#151311] truncate">
                        {sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  }

  // 2. Category Page (#c-women, #c-men, etc.)
  if (hash.startsWith('c-')) {
    const cid = hash.slice(2);
    if (cid === 'wholesale') {
      return (
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-12 text-center space-y-4">
          <h1 className="font-serif text-3xl text-[#151311]">Wholesale and Bulk Orders</h1>
          <p className="text-sm text-[#6E655B]">
            Explore factory-direct bulk lots, MOQ boxes, and B2B export pricing.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('wholesale')}
            className="px-6 py-3 bg-[#151311] text-white text-xs font-semibold uppercase tracking-[0.16em]"
          >
            Open Wholesale &amp; Bulk Catalogue →
          </button>
        </div>
      );
    }
    const cat = categories.find((c) => c.id === cid);
    const catProducts = filterAndSortProducts(products, { category: cid, sort });
    const title = cat?.n || cid.toUpperCase();

    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
        <PageHeader
          kicker="Department"
          title={title}
          subtitle={`${catProducts.length} creations available`}
        />

        {cat && cid === 'kitchen' && (
          <div className="mb-8 rounded-2xl overflow-hidden bg-gradient-to-r from-[#FFF1F2] via-[#FFFBEB] to-[#ECFDF5] border border-[#FECDD3] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] font-bold text-[#BE185D] mb-1">
                Trending Now · Kitchen Catalogue
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#151311]">
                Viral Kitchen Gadgets &amp; Smart Equipment
              </h2>
              <p className="text-xs sm:text-sm text-[#6B6259] mt-1">
                Electric garlic choppers, 12-in-1 vegetable dicers, 360° rotating spice racks &amp; USB smoothie blenders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('s-kitchen-viral-gadgets')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#BE185D] to-[#B83B22] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-95 transition-opacity shrink-0 whitespace-nowrap w-fit"
            >
              <span>View Viral Products</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {cat && (
          <div className="mb-12">
            <h2 className="font-serif text-xl font-medium text-[#151311] mb-4">
              Shop by Category
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {cat.subs.map((sub, idx) => {
                const img = IM_MAP[`${cat.id}|${sub}`]?.[0];
                const tintBorders = [
                  'border-[#FBCFE8] bg-[#FFF5F9]',
                  'border-[#FED7AA] bg-[#FFF7ED]',
                  'border-[#BAE6FD] bg-[#F0F9FF]',
                  'border-[#BBF7D0] bg-[#F0FDF4]',
                  'border-[#E9D5FF] bg-[#FAF5FF]',
                  'border-[#FDE68A] bg-[#FFFBEB]',
                ];
                const cardCls = tintBorders[idx % tintBorders.length];
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => onNavigate(`s-${cat.id}-${slugify(sub)}`)}
                    className={`group rounded-xl overflow-hidden border ${cardCls} hover:shadow-md text-left transition-all`}
                  >
                    <div
                      className={`${
                        cat.id === 'kitchen' ? 'aspect-[4/3]' : 'aspect-[3/4]'
                      } bg-[#F4EFE6] overflow-hidden`}
                    >
                      {img ? (
                        <img
                          src={img}
                          alt={sub}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-[#B08B45]">
                          {sub[0]}
                        </div>
                      )}
                    </div>
                    <p className="p-3 font-serif text-base font-semibold text-[#151311] truncate">
                      {sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7">
          {catProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={currency}
              isWishlisted={wishlist.includes(p.id)}
              onToggleWishlist={onToggleWishlist}
              onBuyNow={onBuyNow}
              onOpen={(id) => onNavigate(`p-${id}`)}
            />
          ))}
        </div>

        {/* Lookbook gallery for Women */}
        {cid === 'women' && (
          <section className="mt-16 pt-10 border-t border-[#E5DEC9]">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#B08B45] font-semibold mb-1.5">
              Atelier Lookbook
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311] mb-6">
              Ladies Editorial Gallery
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {DRESSPICS.map(([src, label], i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => onNavigate(`s-women-${slugify(label)}`)}
                  className="group bg-[#FFFFFF] border border-[#E5DEC9] hover:border-[#B08B45] overflow-hidden text-left"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-[#F4EFE6]">
                    <img
                      src={src}
                      alt={label}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <span className="block p-2.5 text-xs font-medium text-[#151311]">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // 3. Subcategory Page (#s-women-kurtis, etc.)
  if (hash.startsWith('s-')) {
    const rest = hash.slice(2);
    const matchedCat = categories.find((c) => rest.startsWith(c.id + '-'));
    const cid = matchedCat ? matchedCat.id : rest.split('-')[0];
    const subSlug = matchedCat ? rest.slice(cid.length + 1) : rest.slice(cid.length + 1);
    const subName =
      matchedCat?.subs.find((s) => slugify(s) === subSlug) ||
      subSlug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

    const subProducts = filterAndSortProducts(products, {
      category: cid,
      subCategory: subName,
      sort,
    });
    const lookbookPics =
      cid === 'women'
        ? DRESSPICS.filter(
            ([, lbl]) => normalizeCatalogueKey(lbl) === normalizeCatalogueKey(subName),
          )
        : [];

    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
        <PageHeader
          kicker={matchedCat?.n || 'Collection'}
          title={subName}
          subtitle={`${subProducts.length} pieces`}
        />

        {matchedCat && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-7">
            <button
              type="button"
              onClick={() => onNavigate(`c-${matchedCat.id}`)}
              className="px-3.5 py-1.5 rounded-full border border-[#E8E1D9] bg-[#FAF7F4] text-xs font-medium text-[#6B6259] hover:text-[#151311] whitespace-nowrap shrink-0"
            >
              All {matchedCat.n}
            </button>
            {matchedCat.subs.map((sub) => {
              const isCurrent = slugify(sub) === slugify(subName);
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => onNavigate(`s-${matchedCat.id}-${slugify(sub)}`)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-[#B83B22] text-white'
                      : 'border border-[#E8E1D9] bg-white text-[#6B6259] hover:text-[#151311]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {subProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7">
            {subProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={currency}
                isWishlisted={wishlist.includes(p.id)}
                onToggleWishlist={onToggleWishlist}
                onBuyNow={onBuyNow}
                onOpen={(id) => onNavigate(`p-${id}`)}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#6E655B] py-8">
            New {subName} pieces are being curated in our atelier. Explore our lookbook below or check back soon.
          </p>
        )}

        {lookbookPics.length > 0 && (
          <section className="mt-12 pt-8 border-t border-[#E5DEC9]">
            <h2 className="font-serif text-2xl font-medium text-[#151311] mb-5">
              {subName} Lookbook
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {lookbookPics.map(([src, lbl], idx) => (
                <div key={src + idx} className="border border-[#E5DEC9] bg-[#FFFFFF] overflow-hidden">
                  <img
                    src={src}
                    alt={lbl}
                    loading="lazy"
                    className="w-full aspect-[3/4] object-cover object-top"
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // 4. Catalogue Group (#g-kurtis) or Tile (#t-saree-collection)
  if (hash.startsWith('g-') || hash.startsWith('t-')) {
    const isGroup = hash.startsWith('g-');
    const targetSlug = hash.slice(2);
    const tile = findAllTiles().find((t) => slugify(t.n) === targetSlug);
    const title =
      tile?.n ||
      targetSlug.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

    if (isGroup && tile?.sub) {
      return (
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
          <PageHeader
            kicker="Ladies Atelier · Silhouettes"
            title={title}
            subtitle={`Select a ${title.toLowerCase()} silhouette`}
          />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {tile.sub.map((st) => (
              <button
                key={st.n}
                type="button"
                onClick={() => onNavigate(`t-${slugify(st.n)}`)}
                className="group bg-[#FFFFFF] border border-[#E5DEC9] hover:border-[#B08B45] text-left transition-colors"
              >
                <div className="aspect-[3/4] bg-[#F4EFE6] overflow-hidden">
                  <img
                    src={st.img}
                    alt={st.n}
                    loading="lazy"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-serif text-lg font-semibold text-[#151311]">{st.n}</h3>
                  {st.subtitle && (
                    <p className="text-xs text-[#6E655B] mt-0.5">{st.subtitle}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    const matchedProds = filterAndSortProducts(
      products.filter((p) => matchProductToTileName(p.s, title)),
      { sort },
    );

    const lookbookPics = DRESSPICS.filter(([, lbl]) =>
      matchProductToTileName(lbl, title),
    );

    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
        <PageHeader
          kicker="Ladies Catalogue"
          title={title}
          subtitle={tile?.subtitle || 'Curated ZAVRA Atelier Collection'}
        />

        {citDoc && (citDoc.photos?.length > 0 || citDoc.desc) && (
          <div className="mb-10 space-y-6">
            {citDoc.photos?.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {citDoc.photos.map((ph, i) => (
                  <img
                    key={ph.url + i}
                    src={ph.url}
                    alt={`${title} ${i + 1}`}
                    className="w-full aspect-[4/5] object-cover border border-[#E5DEC9]"
                  />
                ))}
              </div>
            )}
            {citDoc.desc && (
              <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-6 text-sm text-[#2A2520] leading-relaxed">
                {citDoc.desc}
              </div>
            )}
          </div>
        )}

        {matchedProds.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7 mb-12">
            {matchedProds.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={currency}
                isWishlisted={wishlist.includes(p.id)}
                onToggleWishlist={onToggleWishlist}
                onBuyNow={onBuyNow}
                onOpen={(id) => onNavigate(`p-${id}`)}
              />
            ))}
          </div>
        )}

        {lookbookPics.length > 0 && (
          <section className="pt-6 border-t border-[#E5DEC9]">
            <h2 className="font-serif text-2xl font-medium text-[#151311] mb-5">
              Atelier Lookbook — {title}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {lookbookPics.map(([src, lbl], i) => (
                <div key={src + i} className="border border-[#E5DEC9] bg-[#FFFFFF] overflow-hidden">
                  <img
                    src={src}
                    alt={lbl}
                    loading="lazy"
                    className="w-full aspect-[3/4] object-cover object-top"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {matchedProds.length === 0 && lookbookPics.length === 0 && (
          <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-10 text-center space-y-4">
            {tile?.img && (
              <img
                src={tile.img}
                alt={title}
                className="w-56 aspect-[3/4] object-cover mx-auto border border-[#E5DEC9]"
              />
            )}
            <p className="text-sm text-[#6E655B]">
              {title} pieces are available on direct enquiry or via our Ladies Fashion department.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('c-women')}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#151311] text-[#FAF8F4] text-xs uppercase tracking-[0.16em] font-semibold"
            >
              <span>Browse Ladies Fashion</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // 5. Luxury Women's Edit (#lx or #lx-*)
  if (hash === 'lx' || hash.startsWith('lx-')) {
    const key = hash.startsWith('lx-') ? hash.slice(3) : '';
    const col = LUXURY_WOMEN_COLLECTIONS.find((c) => c.key === key);
    const items = filterAndSortProducts(
      products.filter((p) => (key ? p.lx === key : p.c === 'women')),
      { sort },
    );

    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
        <PageHeader
          kicker="Luxury Women's Edit"
          title={col ? col.name : "ZAVRA Luxury Women's Collections"}
          subtitle="Handcrafted couture pieces curated for international wardrobes."
        />

        {!key && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-12">
            {LUXURY_WOMEN_COLLECTIONS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => onNavigate(`lx-${c.key}`)}
                className="group relative aspect-[3/4] overflow-hidden bg-[#151311] text-left"
              >
                <img
                  src={c.img}
                  alt={c.name}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#151311]/90 via-transparent to-transparent" />
                <span className="absolute bottom-4 left-4 right-4 font-serif text-lg font-medium text-[#FAF8F4]">
                  {c.name}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7">
          {items.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={currency}
              isWishlisted={wishlist.includes(p.id)}
              onToggleWishlist={onToggleWishlist}
              onBuyNow={onBuyNow}
              onOpen={(id) => onNavigate(`p-${id}`)}
            />
          ))}
        </div>
      </div>
    );
  }

  // 6. Wishlist (#wishlist)
  if (hash === 'wishlist') {
    const wlProducts = products.filter((p) => wishlist.includes(p.id));
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
        <PageHeader
          kicker="Personal Selection"
          title="Saved Wishlist"
          subtitle={`${wlProducts.length} saved piece${wlProducts.length === 1 ? '' : 's'}`}
        />
        {wlProducts.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-12 text-center space-y-4">
            <p className="text-sm text-[#6E655B]">Your wishlist is currently empty.</p>
            <button
              type="button"
              onClick={() => onNavigate('c-women')}
              className="px-6 py-3 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Explore Ladies Couture
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7">
            {wlProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                currency={currency}
                isWishlisted={true}
                onToggleWishlist={onToggleWishlist}
                onBuyNow={onBuyNow}
                onOpen={(id) => onNavigate(`p-${id}`)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // 7. Search (#search) or All Products (#all)
  const listProducts = filterAndSortProducts(products, {
    query: hash === 'search' ? searchQuery : undefined,
    sort,
  });

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10">
      <PageHeader
        kicker={hash === 'search' ? 'Search Results' : 'Complete Catalog'}
        title={hash === 'search' ? `Results for "${searchQuery}"` : 'All Creations'}
        subtitle={`${listProducts.length} item${listProducts.length === 1 ? '' : 's'} found`}
      />
      {listProducts.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-12 text-center space-y-4">
          <p className="text-sm text-[#6E655B]">
            No creations matched your search. Try browsing our Ladies or Menswear collections.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('c-women')}
            className="px-6 py-3 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-[0.16em]"
          >
            Browse Ladies Fashion
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7">
          {listProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={currency}
              isWishlisted={wishlist.includes(p.id)}
              onToggleWishlist={onToggleWishlist}
              onBuyNow={onBuyNow}
              onOpen={(id) => onNavigate(`p-${id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
