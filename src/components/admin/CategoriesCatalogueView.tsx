import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FolderKanban,
  FolderPlus,
  Layers,
  Package,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CategoryGroup, HomeSection, Product } from '../../types/zavra';
import { WHOLESALE_CATEGORIES, WHOLESALE_DEF_IMGS } from '../../data/zavraCatalog';
import { slugify, withBase } from '../../utils/zavraLogic';
import { AdminKpiStrip } from './AdminKpiStrip';

interface CategoriesCatalogueViewProps {
  categories: CategoryGroup[];
  products?: Product[];
  homeSections: HomeSection[];
  wholesaleCatImages: Record<string, string>;
  selectedHomeSectionId: string;
  onSelectHomeSectionId: (id: string) => void;
  onAddMainCategory: (input: { name: string; img?: string }) => void;
  onRemoveMainCategory: (grpId: string) => void;
  onAddSubCategory: (input: { grpId: string; name: string; img?: string; desc?: string }) => void;
  onBulkAddSubCategories: (rows: { grpId: string; name: string; desc?: string }[]) => void;
  onRemoveSubCategory: (grpId: string, subName: string) => void;
  onOpenTileEditor: (idx: number | null) => void;
  onDeleteHomeTile: (secId: string, tileIdx: number) => void;
  onOpenWsCatEditor: (catId: string, displayName: string, cover: string) => void;
  onCompressImage: (file: File) => Promise<string>;
  onNavigate: (hash: string) => void;
  onToast: (msg: string) => void;
}

export const CategoriesCatalogueView: React.FC<CategoriesCatalogueViewProps> = ({
  categories,
  products = [],
  homeSections,
  wholesaleCatImages,
  selectedHomeSectionId,
  onSelectHomeSectionId,
  onAddMainCategory,
  onRemoveMainCategory,
  onAddSubCategory,
  onBulkAddSubCategories,
  onRemoveSubCategory,
  onOpenTileEditor,
  onDeleteHomeTile,
  onOpenWsCatEditor,
  onCompressImage,
  onNavigate,
  onToast,
}) => {
  const [catTabMode, setCatTabMode] = useState<'departments' | 'home' | 'wholesaleCats'>('departments');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddMain, setShowAddMain] = useState(false);

  // New Main Category state
  const [newMainCatName, setNewMainCatName] = useState('');
  const [newMainCatImg, setNewMainCatImg] = useState('');

  // New Subcategory state
  const [newSubDept, setNewSubDept] = useState(categories[0]?.id || 'women');
  const [newSubName, setNewSubName] = useState('');
  const [newSubImg, setNewSubImg] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');

  // Bulk Subcategory CSV state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const currentHomeSection =
    homeSections.find((s) => s.id === selectedHomeSectionId) || homeSections[0];

  const totalSubCount = useMemo(
    () => categories.reduce((sum, g) => sum + g.subs.length, 0),
    [categories],
  );

  const subProductCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const k = `${p.c}|${p.s}`;
      map.set(k, (map.get(k) || 0) + 1);
      map.set(p.c, (map.get(p.c) || 0) + 1);
    }
    return map;
  }, [products]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter((g) => deptFilter === 'all' || g.id === deptFilter)
      .map((g) => ({
        ...g,
        subs: q
          ? g.subs.filter(
              (sub) =>
                sub.toLowerCase().includes(q) || g.n.toLowerCase().includes(q),
            )
          : g.subs,
      }))
      .filter((g) => !q || g.subs.length > 0 || g.n.toLowerCase().includes(q));
  }, [categories, deptFilter, searchQuery]);

  const handleCreateMainCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMainCatName.trim();
    if (!clean) return;
    onAddMainCategory({ name: clean, img: newMainCatImg.trim() || undefined });
    setNewMainCatName('');
    setNewMainCatImg('');
    setShowAddMain(false);
  };

  const handleCreateSubCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSubName.trim();
    if (!clean) return;
    onAddSubCategory({
      grpId: newSubDept,
      name: clean,
      img: newSubImg.trim() || undefined,
      desc: newSubDesc.trim() || undefined,
    });
    setNewSubName('');
    setNewSubImg('');
    setNewSubDesc('');
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed: { grpId: string; name: string; desc?: string }[] = [];
    for (const line of lines) {
      const [rawGrp, rawName, rawDesc] = line.split(',').map((s) => (s || '').trim());
      if (!rawName) continue;
      const matched =
        categories.find(
          (c) =>
            c.id.toLowerCase() === rawGrp.toLowerCase() ||
            c.n.toLowerCase() === rawGrp.toLowerCase(),
        )?.id || newSubDept;
      parsed.push({ grpId: matched, name: rawName, desc: rawDesc || undefined });
    }
    if (parsed.length === 0) {
      onToast('No valid lines found. Format: department, subcategory, optional description');
      return;
    }
    onBulkAddSubCategories(parsed);
    setBulkText('');
    setBulkOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F1638]">Categories Management</h1>
          <p className="text-xs text-[#6B5F86]">
            Manage store departments, unlimited subcategories, homepage catalogue tiles &amp; wholesale covers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#EAE5FA] p-1 rounded-xl">
            {(
              [
                ['departments', `Categories (${categories.length})`],
                ['home', 'Catalogue Tiles'],
                ['wholesaleCats', 'Wholesale Covers (36)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCatTabMode(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  catTabMode === id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#5B21B6] hover:bg-[#F5F0FF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {catTabMode === 'departments' && (
            <button
              type="button"
              onClick={() => setShowAddMain((v) => !v)}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          )}
        </div>
      </div>

      <AdminKpiStrip
        items={[
          { label: 'Main Departments', value: String(categories.length), subtext: 'Storefront synced', tone: 'violet', icon: FolderKanban },
          { label: 'Active Subcategories', value: String(totalSubCount), subtext: 'Live navigation', tone: 'emerald', icon: CheckCircle2 },
          { label: 'Catalogue Sections', value: String(homeSections.length), subtext: 'Homepage grids', tone: 'amber', icon: Layers },
          { label: 'Total Products', value: String(products.length), subtext: 'Across all depts', tone: 'blue', icon: Package },
        ]}
      />

      {catTabMode === 'departments' && (
        <div className="space-y-4">
          {showAddMain && (
            <form
              onSubmit={handleCreateMainCategory}
              className="bg-white border border-[#DDD2FA] rounded-2xl p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#F0EBFC] pb-2.5">
                <div className="flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-[#7C3AED]" />
                  <h2 className="text-sm font-bold text-[#1F1638]">
                    Create New Main Category (Unlimited)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddMain(false)}
                  className="text-xs font-semibold text-[#6B5F86] hover:text-[#1F1638]"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
                <div className="sm:col-span-5">
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newMainCatName}
                    onChange={(e) => setNewMainCatName(e.target.value)}
                    placeholder="e.g. Bridal Jewellery, Luxury Footwear"
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-semibold text-[#4E426B] mb-1">
                    Cover Image URL / Upload
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMainCatImg}
                      onChange={(e) => setNewMainCatImg(e.target.value)}
                      placeholder="Optional image URL"
                      className="flex-1 h-10 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                    />
                    <label className="h-10 px-3 rounded-xl border border-[#DDD6FE] bg-[#F5F0FF] text-[#5B21B6] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const dataUrl = await onCompressImage(file);
                          setNewMainCatImg(dataUrl);
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full h-10 px-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold"
                  >
                    Create
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Add Subcategory Quick Bar */}
          <form
            onSubmit={handleCreateSubCategory}
            className="bg-white border border-[#EAE5FA] rounded-2xl p-4 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1F1638]">Add Subcategory &amp; Upload Photo</p>
              <button
                type="button"
                onClick={() => setBulkOpen((v) => !v)}
                className="text-xs font-semibold text-[#7C3AED] hover:underline"
              >
                {bulkOpen ? 'Close Bulk CSV Upload' : 'Bulk CSV Subcategory Upload'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-[#4E426B] mb-1">
                  Department
                </label>
                <select
                  value={newSubDept}
                  onChange={(e) => setNewSubDept(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                >
                  {categories.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-[#4E426B] mb-1">
                  Subcategory Name *
                </label>
                <input
                  type="text"
                  required
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder="e.g. Organza Sarees"
                  className="w-full h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-[#4E426B] mb-1">
                  Description / Photo
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubDesc}
                    onChange={(e) => setNewSubDesc(e.target.value)}
                    placeholder="Optional subtitle"
                    className="flex-1 h-9 px-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF]"
                  />
                  <label className="h-9 px-3 rounded-xl border border-[#DDD6FE] bg-[#F5F0FF] text-[#5B21B6] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await onCompressImage(file);
                        setNewSubImg(dataUrl);
                        onToast('Subcategory photo attached');
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full h-9 px-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Subcat</span>
                </button>
              </div>
            </div>
          </form>

          {bulkOpen && (
            <form
              onSubmit={handleBulkSubmit}
              className="bg-[#FAF8FF] border border-[#DDD2FA] rounded-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-[#1F1638]">
                  Bulk Subcategory CSV Upload (department, subcategory, optional description)
                </p>
                <label className="px-3 py-1.5 rounded-xl border border-[#DDD6FE] bg-white text-[#5B21B6] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import .CSV File</span>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const txt = await file.text();
                      setBulkText(txt);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'women, Organza Sarees, Handpainted floral organza\nmen, Jodhpuri Suits, Tailored evening wear'}
                className="w-full p-3 rounded-xl border border-[#E5DCFA] bg-white font-mono"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
                  className="h-8 px-4 rounded-xl border border-[#E5DCFA] bg-white font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-8 px-4 rounded-xl bg-[#7C3AED] text-white font-semibold"
                >
                  Upload Subcategories
                </button>
              </div>
            </form>
          )}

          {/* Department Filter Pills + Search */}
          <div className="bg-white border border-[#EAE5FA] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDeptFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  deptFilter === 'all'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white'
                    : 'bg-[#F5F0FF] text-[#5B21B6] hover:bg-[#EDE9FE]'
                }`}
              >
                All Categories ({categories.length})
              </button>
              {categories.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setDeptFilter(g.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    deptFilter === g.id
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white'
                      : 'bg-[#F5F0FF] text-[#5B21B6] hover:bg-[#EDE9FE]'
                  }`}
                >
                  {g.n} ({g.subs.length})
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 text-[#8E82A8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5DCFA] bg-[#FAF8FF] text-xs"
              />
            </div>
          </div>

          {/* Visual Category Grid */}
          {filteredGroups.map((grp) => {
            const isCore = ['women', 'men', 'kids', 'kitchen', 'wholesale'].includes(grp.id);
            const catProducts = products.filter((p) => p.c === grp.id);
            const deptProducts = catProducts.length;
            return (
              <div
                key={grp.id}
                className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EBFC] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {grp.img && (
                      <img
                        src={withBase(grp.img)}
                        alt={grp.n}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover border border-[#EAE5FA]"
                      />
                    )}
                    <div>
                      <h3 className="text-base font-bold text-[#1F1638]">{grp.n}</h3>
                      <p className="text-[11px] text-[#6B5F86] tabular-nums">
                        {grp.subs.length} Subcategories · {deptProducts} Products
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold">
                      Active
                    </span>
                    {!isCore && (
                      <button
                        type="button"
                        aria-label={`Delete category ${grp.n}`}
                        onClick={() => onRemoveMainCategory(grp.id)}
                        className="p-2 rounded-lg bg-rose-500 text-white hover:bg-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {grp.subs.length === 0 ? (
                  <p className="text-xs text-[#6B5F86] py-4 text-center">
                    No subcategories yet. Add one above.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {grp.subs.map((sub) => {
                      const meta = grp.subMeta?.[sub];
                      const count = subProductCounts.get(`${grp.id}|${sub}`) || 0;
                      const previewImg =
                        meta?.img ||
                        products.find((p) => p.c === grp.id && p.s === sub)?.imgs?.[0] ||
                        '/assets/zavra/look_1_sarees.jpg';
                      return (
                        <div
                          key={sub}
                          className="rounded-2xl border border-[#EAE5FA] bg-[#FAF8FF]/60 p-3.5 flex flex-col justify-between gap-3 hover:border-[#C4B5FD] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={withBase(previewImg)}
                              alt={sub}
                              referrerPolicy="no-referrer"
                              className="w-14 h-14 rounded-xl object-cover border border-[#EAE5FA] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-[#1F1638] truncate">{sub}</p>
                              <p className="text-[11px] text-[#5B21B6] font-semibold tabular-nums mt-0.5">
                                {count} Products
                              </p>
                              <span className="inline-block text-[10px] font-semibold text-emerald-700 mt-0.5">
                                ● Active
                              </span>
                            </div>
                          </div>
                          {meta?.desc && (
                            <p className="text-[11px] text-[#6B5F86] line-clamp-1">{meta.desc}</p>
                          )}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFEAFD]">
                            <button
                              type="button"
                              onClick={() =>
                                grp.id === 'wholesale'
                                  ? onNavigate('wholesale')
                                  : onNavigate(`s-${grp.id}-${slugify(sub)}`)
                              }
                              className="flex-1 h-8 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View Live</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${sub}`}
                              onClick={() => onRemoveSubCategory(grp.id, sub)}
                              className="h-8 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {catProducts.length > 0 && (
                  <div className="pt-3 border-t border-[#F0EBFC] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1F1638]">
                        Visible Product List ({catProducts.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate(`c-${grp.id}`)}
                        className="text-[11px] font-semibold text-[#7C3AED] hover:underline"
                      >
                        Open {grp.n} on Storefront →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {catProducts.slice(0, 8).map((p) => (
                        <div
                          key={p.id}
                          className="p-2 rounded-xl bg-[#FAF8FF] border border-[#EAE5FA] flex items-center gap-2.5 text-xs"
                        >
                          <img
                            src={withBase(p.imgs?.[0] || '/assets/zavra/look_1_sarees.jpg')}
                            alt={p.n}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover border border-[#EAE5FA] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#1F1638] truncate">{p.n}</p>
                            <p className="text-[10px] text-[#5B21B6] font-mono tabular-nums">
                              ₹{Number(p.p || 0).toLocaleString('en-IN')} · {p.s}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {catTabMode === 'home' && currentHomeSection && (
        <div className="bg-white border border-[#EAE5FA] rounded-2xl p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBFC] pb-4">
            <div className="flex items-center gap-3">
              <Layers className="w-4 h-4 text-[#7C3AED]" />
              <select
                aria-label="Select homepage section"
                value={currentHomeSection.id}
                onChange={(e) => onSelectHomeSectionId(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E5DCFA] text-xs font-semibold bg-[#FAF8FF]"
              >
                {homeSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.t} ({s.tiles.length} tiles)
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onOpenTileEditor(null)}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload Section Tile</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {currentHomeSection.tiles.map((t, idx) => (
              <div
                key={`${t.n}-${idx}`}
                className="rounded-2xl border border-[#EAE5FA] bg-[#FAF8FF]/60 overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F3EFFC] overflow-hidden border-b border-[#EAE5FA]">
                  <img
                    src={withBase(t.img)}
                    alt={t.n}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="font-bold text-xs text-[#1F1638]">{t.n}</p>
                    {t.subtitle && (
                      <p className="text-[11px] text-[#6B5F86] mt-0.5 line-clamp-2">
                        {t.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#EFEAFD]">
                    <button
                      type="button"
                      onClick={() => onOpenTileEditor(idx)}
                      className="px-3 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold"
                    >
                      Edit Tile
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete tile ${t.n}`}
                      onClick={() => onDeleteHomeTile(currentHomeSection.id, idx)}
                      className="p-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {catTabMode === 'wholesaleCats' && (
        <div className="bg-white border border-[#EAE5FA] rounded-2xl shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#F0EBFC] bg-[#FAF8FF] text-[#6B5F86] text-[11px] font-semibold">
                <th className="py-3 px-4">Category Cover</th>
                <th className="py-3 px-3">ID</th>
                <th className="py-3 px-3">Group</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFFC]">
              {WHOLESALE_CATEGORIES.map((c) => {
                const cover = wholesaleCatImages[c.id] || WHOLESALE_DEF_IMGS[c.id] || '';
                return (
                  <tr key={c.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={withBase(cover)}
                          alt={c.displayName || c.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-[#EAE5FA]"
                        />
                        <span className="font-semibold text-[#1F1638]">
                          {c.displayName || c.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#5B21B6]">{c.id}</td>
                    <td className="py-2.5 px-3 capitalize text-[#6B5F86]">{c.group}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenWsCatEditor(c.id, c.displayName || c.name, cover)}
                        className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white font-semibold"
                      >
                        Edit Cover
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
