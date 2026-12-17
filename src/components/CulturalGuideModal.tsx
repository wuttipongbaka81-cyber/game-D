import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { DISH_LIST, MARKET_CULTURE_TIPS } from '../data/marketData';
import { DishIcon } from './DishIcon';

interface CulturalGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CulturalGuideModal: React.FC<CulturalGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cultural-guide-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-stone-900 border border-stone-700/80 rounded-xl shadow-2xl p-6 md:p-8 text-stone-100">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium mb-1">
              <BookOpen className="w-4 h-4" />
              <span>วัฒนธรรมการค้าขายทางน้ำ · อาหารไทยดั้งเดิม</span>
            </div>
            <h2 id="cultural-guide-title" className="font-display text-2xl font-bold text-stone-50">
              ตำราตลาดน้ำและภูมิปัญญาสองฝั่งคลอง
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors shrink-0"
            aria-label="ปิดหน้าต่างตำราตลาดน้ำ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <h3 className="font-display text-base font-semibold text-amber-300 mb-3">
              01. เมนูเด็ดประจำเรือพาย
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DISH_LIST.map((dish) => (
                <div
                  key={dish.id}
                  className="bg-stone-950/70 border border-stone-800 rounded-lg p-4 flex gap-3.5 items-start"
                >
                  <div className="p-2 bg-stone-900 border border-stone-800 rounded-lg shrink-0">
                    <DishIcon dishId={dish.id} size={40} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-stone-100 text-base">
                      {dish.cultureTitle}
                    </div>
                    <div className="text-xs text-amber-400/90 mt-0.5 mb-2">
                      {dish.cultureOrigin} · {dish.basePrice} บาท
                    </div>
                    <p className="text-sm text-stone-300 leading-relaxed">{dish.cultureFact}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-stone-800">
            <h3 className="font-display text-base font-semibold text-amber-300 mb-3">
              02. ทักษะชีวิตแม่ค้าตลาดน้ำและการตัดสินใจภายใต้ความกดดัน
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {MARKET_CULTURE_TIPS.map((tip) => (
                <div key={tip.title} className="bg-stone-950/60 border border-stone-800 rounded-lg p-4">
                  <h4 className="font-display font-semibold text-stone-100 text-sm mb-1.5">
                    {tip.title}
                  </h4>
                  <p className="text-xs text-stone-300 leading-relaxed">{tip.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-stone-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-semibold text-sm transition-colors whitespace-nowrap"
          >
            เข้าใจแล้ว กลับไปเตรียมตัว
          </button>
        </div>
      </div>
    </div>
  );
};
