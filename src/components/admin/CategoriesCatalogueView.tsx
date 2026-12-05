import React, { useState } from 'react';
import { FolderPlus, Layers, Plus, Trash2, Upload } from 'lucide-react';
import type { CategoryGroup, HomeSection } from '../../types/zavra';
import { WHOLESALE_CATEGORIES, WHOLESALE_DEF_IMGS } from '../../data/zavraCatalog';
import { slugify, withBase } from '../../utils/zavraLogic';

interface CategoriesCatalogueViewProps {
  categories: CategoryGroup[];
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

  const handleCreateMainCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMainCatName.trim();
    if (!clean) return;
    onAddMainCategory({ name: clean, img: newMainCatImg.trim() || undefined });
    setNewMainCatName('');
    setNewMainCatImg('');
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
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#151311]">
            Catalogue, Unlimited Categories &amp; Subcategory Upload
          </h1>
          <p className="text-xs text-[#6E655B]">
            Create unlimited categories, upload subcategories with photos, import CSV batches, and manage storefront catalogue tiles.
          </p>
        </div>

        <div className="inline-flex border border-[#E5DEC9] bg-[#FFFFFF]">
          {[
            ['departments', `Categories (${categories.length})`],
            ['home', 'Catalogue Sections & Tiles'],
            ['wholesaleCats', 'Wholesale Covers (36)'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                setCatTabMode(id as 'departments' | 'home' | 'wholesaleCats')
              }
              className={`px-3 py-2 text-xs font-medium whitespace-nowrap ${
                catTabMode === id
                  ? 'bg-[#151311] text-[#FAF8F4]'
                  : 'text-[#6E655B] hover:text-[#151311]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {catTabMode === 'departments' && (
        <div className="space-y-4">
          {/* Create Unlimited Main Category */}
          <form
            onSubmit={handleCreateMainCategory}
            className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-[#B08B45]" />
                <h2 className="font-serif text-lg font-medium text-[#151311]">
                  Create New Main Category (Unlimited)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen((v) => !v)}
                className="text-xs font-semibold text-[#B08B45] hover:underline"
              >
                {bulkOpen ? 'Close Bulk CSV Upload' : 'Bulk CSV Subcategory Upload'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={newMainCatName}
                  onChange={(e) => setNewMainCatName(e.target.value)}
                  placeholder="e.g. Bridal Jewellery, Luxury Footwear, Perfumes"
                  className="w-full h-9 px-3 border border-[#E5DEC9]"
                />
              </div>
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                  Category Cover Image URL / Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMainCatImg}
                    onChange={(e) => setNewMainCatImg(e.target.value)}
                    placeholder="Optional image URL"
                    className="flex-1 h-9 px-3 border border-[#E5DEC9]"
                  />
                  <label className="h-9 px-3 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">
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
                  className="w-full h-9 px-3 bg-[#151311] text-[#FAF8F4] font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </div>
            </div>
          </form>

          {/* Optional Bulk CSV Subcategory Upload */}
          {bulkOpen && (
            <form
              onSubmit={handleBulkSubmit}
              className="bg-[#FAF8F4] border border-[#B08B45] p-4 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#151311]">
                  Bulk Subcategory Upload (One per line: department, subcategory, description)
                </p>
                <label className="px-3 py-1 border border-[#151311] bg-[#FFFFFF] cursor-pointer inline-flex items-center gap-1.5">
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
                placeholder={'women, Organza Sarees, Handpainted floral organza\nwomen, Velvet Shawls, Kashmiri embroidered winter shawls\nmen, Jodhpuri Suits, Royal tailored bandhgala'}
                className="w-full p-3 border border-[#E5DEC9] bg-[#FFFFFF] font-mono"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
                  className="h-8 px-4 border border-[#E5DEC9] bg-[#FFFFFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-8 px-4 bg-[#151311] text-[#FAF8F4] font-semibold uppercase"
                >
                  Upload Subcategories
                </button>
              </div>
            </form>
          )}

          {/* Upload / Add Individual Subcategory */}
          <form
            onSubmit={handleCreateSubCategory}
            className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs"
          >
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                Parent Category
              </label>
              <select
                value={newSubDept}
                onChange={(e) => setNewSubDept(e.target.value)}
                className="w-full h-9 px-2.5 border border-[#E5DEC9] bg-[#FFFFFF]"
              >
                {categories.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.n}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                New Subcategory Name *
              </label>
              <input
                type="text"
                required
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="e.g. Organza Sarees"
                className="w-full h-9 px-3 border border-[#E5DEC9]"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6E655B] mb-1">
                Subcategory Image / Description
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSubDesc}
                  onChange={(e) => setNewSubDesc(e.target.value)}
                  placeholder="Optional note or image"
                  className="flex-1 h-9 px-3 border border-[#E5DEC9]"
                />
                <label className="h-9 px-2.5 border border-[#151311] bg-[#FAF8F4] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">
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
                className="w-full h-9 px-3 bg-[#B08B45] text-[#151311] font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Subcat</span>
              </button>
            </div>
          </form>

          {/* Category Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((grp) => {
              const isCore = ['women', 'men', 'kids', 'kitchen'].includes(grp.id);
              return (
                <div key={grp.id} className="bg-[#FFFFFF] border border-[#E5DEC9] p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {grp.img && (
                        <img
                          src={withBase(grp.img)}
                          alt={grp.n}
                          className="w-8 h-8 object-cover border border-[#E5DEC9] shrink-0"
                        />
                      )}
                      <h3 className="font-serif text-lg font-medium text-[#151311] truncate">
                        {grp.n}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-[#6E655B]">
                        {grp.subs.length} subcats
                      </span>
                      {!isCore && (
                        <button
                          type="button"
                          aria-label={`Delete category ${grp.n}`}
                          onClick={() => onRemoveMainCategory(grp.id)}
                          className="text-[#6E655B] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {grp.subs.length === 0 ? (
                    <p className="text-xs text-[#6E655B] py-4 text-center">
                      No subcategories yet. Add one above.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5DEC9]">
                      {grp.subs.map((sub) => {
                        const meta = grp.subMeta?.[sub];
                        return (
                          <div key={sub} className="py-2 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              {meta?.img && (
                                <img
                                  src={withBase(meta.img)}
                                  alt={sub}
                                  className="w-6 h-6 object-cover border border-[#E5DEC9] shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <span className="font-medium text-[#151311] block truncate">{sub}</span>
                                {meta?.desc && (
                                  <span className="text-[11px] text-[#6E655B] block truncate">
                                    {meta.desc}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onNavigate(`s-${grp.id}-${slugify(sub)}`)}
                                className="text-[11px] text-[#B08B45] hover:underline"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove ${sub}`}
                                onClick={() => onRemoveSubCategory(grp.id, sub)}
                                className="text-[#6E655B] hover:text-[#DC2626]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {catTabMode === 'home' && currentHomeSection && (
        <div className="bg-[#FFFFFF] border border-[#E5DEC9] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-4">
            <div className="flex items-center gap-3">
              <Layers className="w-4 h-4 text-[#B08B45]" />
              <select
                aria-label="Select homepage section"
                value={currentHomeSection.id}
                onChange={(e) => onSelectHomeSectionId(e.target.value)}
                className="h-9 px-3 border border-[#E5DEC9] text-xs font-medium bg-[#FFFFFF]"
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
              className="h-9 px-3.5 bg-[#151311] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload / Add Section Tile</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {currentHomeSection.tiles.map((t, idx) => (
              <div
                key={`${t.n}-${idx}`}
                className="border border-[#E5DEC9] bg-[#FAF8F4]/50 flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F4EFE6] overflow-hidden border-b border-[#E5DEC9]">
                  <img
                    src={withBase(t.img)}
                    alt={t.n}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="font-medium text-xs text-[#151311]">{t.n}</p>
                    {t.subtitle && (
                      <p className="text-[11px] text-[#6E655B] mt-0.5 line-clamp-2">
                        {t.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E5DEC9]">
                    <button
                      type="button"
                      onClick={() => onOpenTileEditor(idx)}
                      className="text-[11px] font-semibold text-[#151311] hover:text-[#B08B45]"
                    >
                      Edit Tile
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete tile ${t.n}`}
                      onClick={() => onDeleteHomeTile(currentHomeSection.id, idx)}
                      className="text-[#6E655B] hover:text-[#DC2626]"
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
        <div className="bg-[#FFFFFF] border border-[#E5DEC9] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DEC9] bg-[#FAF8F4] text-[#6E655B] uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 font-semibold">Category Cover</th>
                <th className="py-2.5 px-3 font-semibold">ID</th>
                <th className="py-2.5 px-3 font-semibold">Group</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {WHOLESALE_CATEGORIES.map((c) => {
                const cover = wholesaleCatImages[c.id] || WHOLESALE_DEF_IMGS[c.id] || '';
                return (
                  <tr key={c.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={withBase(cover)}
                          alt={c.displayName || c.name}
                          className="w-10 h-10 object-cover border border-[#E5DEC9]"
                        />
                        <span className="font-medium text-[#151311]">
                          {c.displayName || c.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-[#6E655B]">{c.id}</td>
                    <td className="py-2 px-3 uppercase text-[11px] text-[#6E655B]">{c.group}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenWsCatEditor(c.id, c.displayName || c.name, cover)}
                        className="px-2.5 py-1 border border-[#E5DEC9] hover:border-[#151311]"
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
