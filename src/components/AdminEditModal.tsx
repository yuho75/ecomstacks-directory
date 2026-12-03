'use client';

import React, { useState } from 'react';
import { updateItemAdmin } from '@/app/actions';
import { getHybridDetails } from '@/lib/utils';

interface Item {
  id: string;
  title: string;
  url: string;
  description: string;
  image_url: string;
  category: string;
  email: string;
  status: string;
  created_at: string;
  tier?: string;

  detailed_overview?: string;
  key_features?: string[];
  key_features_descriptions?: string[];
  rating?: number;
  rating_count?: number;
  customer_review?: string;
  customer_review_author?: string;
  customer_review_2?: string;
  customer_review_2_author?: string;
  integration_guide_1_label?: string;
  integration_guide_1_url?: string;
  integration_guide_2_label?: string;
  integration_guide_2_url?: string;
}

interface AdminEditModalProps {
  item: Item;
  secretKey: string | null;
  onClose: () => void;
  onSave: (updatedItem: Item) => void;
}

type Tab = 'core' | 'details' | 'features' | 'reviews';

export default function AdminEditModal({ item, secretKey, onClose, onSave }: AdminEditModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>('core');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(item.title || '');
  const [url, setUrl] = useState(item.url || '');
  const [description, setDescription] = useState(item.description || '');
  const [category, setCategory] = useState(item.category || 'Visual & Design');
  const [imageUrl, setImageUrl] = useState(item.image_url || '');
  const [email, setEmail] = useState(item.email || '');

  const [detailedOverview, setDetailedOverview] = useState(() => {
    const raw = item.detailed_overview || '';
    if (raw.trim().startsWith('{')) {
      try {
        return JSON.parse(raw).overview || '';
      } catch {
        return raw;
      }
    }
    return raw;
  });

  const [hybridTitle1, setHybridTitle1] = useState(() => {
    const raw = item.detailed_overview || '';
    if (raw.trim().startsWith('{')) {
      try {
        return JSON.parse(raw).title1 || '';
      } catch {}
    }
    return getHybridDetails(item.category, item.title).title1;
  });

  const [hybridDesc1, setHybridDesc1] = useState(() => {
    const raw = item.detailed_overview || '';
    if (raw.trim().startsWith('{')) {
      try {
        return JSON.parse(raw).desc1 || '';
      } catch {}
    }
    return getHybridDetails(item.category, item.title).desc1;
  });

  const [hybridTitle2, setHybridTitle2] = useState(() => {
    const raw = item.detailed_overview || '';
    if (raw.trim().startsWith('{')) {
      try {
        return JSON.parse(raw).title2 || '';
      } catch {}
    }
    return getHybridDetails(item.category, item.title).title2;
  });

  const [hybridDesc2, setHybridDesc2] = useState(() => {
    const raw = item.detailed_overview || '';
    if (raw.trim().startsWith('{')) {
      try {
        return JSON.parse(raw).desc2 || '';
      } catch {}
    }
    return getHybridDetails(item.category, item.title).desc2;
  });

  const [rating, setRating] = useState<string>(String(item.rating || '4.9'));
  const [ratingCount, setRatingCount] = useState<string>(String(item.rating_count || '120'));

  const [feat1, setFeat1] = useState(item.key_features?.[0] || '');
  const [feat1Desc, setFeat1Desc] = useState(item.key_features_descriptions?.[0] || '');
  const [feat2, setFeat2] = useState(item.key_features?.[1] || '');
  const [feat2Desc, setFeat2Desc] = useState(item.key_features_descriptions?.[1] || '');
  const [feat3, setFeat3] = useState(item.key_features?.[2] || '');
  const [feat3Desc, setFeat3Desc] = useState(item.key_features_descriptions?.[2] || '');

  const [guideLabel, setGuideLabel] = useState(item.integration_guide_1_label || '');
  const [guideUrl, setGuideUrl] = useState(item.integration_guide_1_url || '');

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const parsedRating = parseFloat(rating);
    const parsedRatingCount = parseInt(ratingCount, 10);

    if (isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      setError('Rating must be a valid number between 0.0 and 5.0.');
      setSaving(false);
      return;
    }

    if (isNaN(parsedRatingCount) || parsedRatingCount < 0) {
      setError('Review count must be a non-negative integer.');
      setSaving(false);
      return;
    }

    // Preserve extra structured JSON fields (pros, cons, pricing, deep_dive, etc.) if present
    let existingJson: Record<string, any> = {};
    const raw = (item.detailed_overview || '').trim();
    if (raw.startsWith('{')) {
      try {
        existingJson = JSON.parse(raw);
      } catch {}
    }

    const serializedOverview = JSON.stringify({
      ...existingJson,
      overview: detailedOverview,
      title1: hybridTitle1,
      desc1: hybridDesc1,
      title2: hybridTitle2,
      desc2: hybridDesc2,
    });

    const updates = {
      title,
      url,
      description,
      category,
      image_url: imageUrl,
      email,
      detailed_overview: serializedOverview,
      rating: parsedRating,
      rating_count: parsedRatingCount,
      key_features: [feat1, feat2, feat3].filter(Boolean).length > 0 ? [feat1, feat2, feat3] : undefined,
      key_features_descriptions:
        [feat1Desc, feat2Desc, feat3Desc].filter(Boolean).length > 0
          ? [feat1Desc, feat2Desc, feat3Desc]
          : undefined,
      integration_guide_1_label: guideLabel || undefined,
      integration_guide_1_url: guideUrl || undefined,
    };

    try {
      const res = await updateItemAdmin(item.id, updates, secretKey);
      if (res && res.success) {
        onSave({ ...item, ...updates });
      } else {
        throw new Error('Update returned non-success result.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to update tool details. Please verify your admin privileges.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'core', label: '기본 정보 (Core)', icon: 'info' },
    { id: 'details', label: '상세 개요 (Copy)', icon: 'article' },
    { id: 'features', label: '핵심 기능 (Features)', icon: 'featured_play_list' },
    { id: 'reviews', label: '가이드 & 문서 (Docs)', icon: 'menu_book' },
  ];

  const inputCls =
    'w-full bg-[#070709] border border-white/[0.12] rounded-[2px] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#e85d2a] focus:outline-none transition-colors';
  const labelCls = 'font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400 font-semibold';

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative bg-[#0c0c0e] w-full max-w-3xl rounded-[3px] shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col border border-white/[0.14]">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-white/[0.09] shrink-0 bg-[#111114]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#e85d2a] text-[20px]">edit_note</span>
            <div>
              <h2 className="font-mono text-sm font-bold uppercase tracking-[0.12em] text-white">
                EDIT TOOL DETAILS
              </h2>
              <p className="font-mono text-[10px] text-zinc-500">{item.title} · 수동 편집기</p>
            </div>
          </div>
          <button
            type="button"
            className="text-zinc-500 hover:text-white transition-colors focus:outline-none disabled:opacity-50 cursor-pointer"
            onClick={onClose}
            disabled={saving}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/[0.09] bg-[#0c0c0e] overflow-x-auto shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3 px-4 text-center font-mono text-[11px] transition-all flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-[#e85d2a] text-white font-bold bg-white/[0.03]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.02]'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleFormSubmit} className="flex-grow flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto flex-grow space-y-4">
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3 py-2.5 rounded-[2px] font-mono text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">error</span>
                <span>{error}</span>
              </div>
            )}

            {activeTab === 'core' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>Tool Name (서비스명)</label>
                    <input className={inputCls} type="text" value={title} onChange={(e) => setTitle(e.target.value)} required disabled={saving} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>Website URL (공식 주소)</label>
                    <input className={inputCls} type="url" value={url} onChange={(e) => setUrl(e.target.value)} required disabled={saving} />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>One-line Pitch (한 줄 슬로건)</label>
                  <input className={inputCls} type="text" value={description} onChange={(e) => setDescription(e.target.value)} required disabled={saving} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>Category (카테고리)</label>
                    <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} disabled={saving}>
                      <option value="Visual & Design">Visual &amp; Design</option>
                      <option value="Copywriting & Marketing">Copywriting &amp; Marketing</option>
                      <option value="Store Optimization">Store Optimization</option>
                      <option value="Automation">Automation</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>Creator Email (등록자 이메일)</label>
                    <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={saving} />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>Thumbnail Image URL (썸네일 주소)</label>
                  <input className={`${inputCls} font-mono text-xs`} type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} required disabled={saving} />
                </div>
              </div>
            )}

            {activeTab === 'details' && (
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>Detailed Overview (상세 소개글)</label>
                  <textarea
                    className={`${inputCls} min-h-[140px] leading-relaxed`}
                    value={detailedOverview}
                    onChange={(e) => setDetailedOverview(e.target.value)}
                    disabled={saving}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>Average Rating (0.0 ~ 5.0)</label>
                    <input className={inputCls} type="number" step="0.1" min="0" max="5" value={rating} onChange={(e) => setRating(e.target.value)} required disabled={saving} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>Verified Reviews Count</label>
                    <input className={inputCls} type="number" min="0" value={ratingCount} onChange={(e) => setRatingCount(e.target.value)} required disabled={saving} />
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <h4 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#e85d2a] font-bold">
                    Category Features (카테고리 상세 특징 2종)
                  </h4>

                  <div className="p-3.5 bg-[#111114] rounded-[2px] border border-white/[0.08] space-y-2.5">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>특징 1 제목</label>
                      <input className={inputCls} type="text" value={hybridTitle1} onChange={(e) => setHybridTitle1(e.target.value)} disabled={saving} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>특징 1 내용</label>
                      <textarea className={`${inputCls} min-h-[60px]`} value={hybridDesc1} onChange={(e) => setHybridDesc1(e.target.value)} disabled={saving} />
                    </div>
                  </div>

                  <div className="p-3.5 bg-[#111114] rounded-[2px] border border-white/[0.08] space-y-2.5">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>특징 2 제목</label>
                      <input className={inputCls} type="text" value={hybridTitle2} onChange={(e) => setHybridTitle2(e.target.value)} disabled={saving} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>특징 2 내용</label>
                      <textarea className={`${inputCls} min-h-[60px]`} value={hybridDesc2} onChange={(e) => setHybridDesc2(e.target.value)} disabled={saving} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'features' && (
              <div className="space-y-4">
                <p className="font-mono text-[11px] text-zinc-400 bg-[#111114] p-3 rounded-[2px] border border-white/[0.08]">
                  상세 페이지의 중간 영역에 배치될 3가지 핵심 기능의 제목과 세부 설명문입니다.
                </p>

                {[
                  { num: 1, titleVal: feat1, setTitle: setFeat1, descVal: feat1Desc, setDesc: setFeat1Desc, border: 'border-[#e85d2a]' },
                  { num: 2, titleVal: feat2, setTitle: setFeat2, descVal: feat2Desc, setDesc: setFeat2Desc, border: 'border-zinc-400' },
                  { num: 3, titleVal: feat3, setTitle: setFeat3, descVal: feat3Desc, setDesc: setFeat3Desc, border: 'border-zinc-600' },
                ].map((f) => (
                  <div key={f.num} className={`space-y-2.5 border-l-2 ${f.border} pl-4`}>
                    <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-zinc-200">
                      Feature {f.num}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className={labelCls}>기능명</label>
                        <input className={inputCls} type="text" value={f.titleVal} onChange={(e) => f.setTitle(e.target.value)} disabled={saving} />
                      </div>
                      <div className="md:col-span-2 flex flex-col gap-1">
                        <label className={labelCls}>설명 (Description)</label>
                        <input className={inputCls} type="text" value={f.descVal} onChange={(e) => f.setDesc(e.target.value)} disabled={saving} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="p-4 bg-[#111114] rounded-[2px] border border-white/[0.08] space-y-3">
                <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-zinc-200">
                  Integration Guide &amp; Docs
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>문서 노출 명칭 (Label)</label>
                    <input className={inputCls} type="text" value={guideLabel} onChange={(e) => setGuideLabel(e.target.value)} placeholder="e.g. Setup Guide for Shopify" disabled={saving} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>문서 웹 링크 (URL)</label>
                    <input className={inputCls} type="url" value={guideUrl} onChange={(e) => setGuideUrl(e.target.value)} placeholder="https://example.com/docs" disabled={saving} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="px-6 py-4 border-t border-white/[0.09] flex justify-end gap-2.5 bg-[#111114] shrink-0">
            <button
              type="button"
              className="border border-white/[0.14] text-zinc-300 hover:text-white hover:bg-white/[0.05] px-4 py-2 rounded-[2px] font-mono text-[11px] uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
              onClick={onClose}
              disabled={saving}
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="bg-white text-black hover:bg-zinc-200 active:scale-[0.98] transition-all px-5 py-2 rounded-[2px] font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              disabled={saving || !title || !url || !description || !imageUrl}
            >
              {saving ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5 text-black" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>SAVING...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[15px]">save</span>
                  <span>SAVE MANUAL EDITS</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
