import React, { useState } from 'react';
import { BookOpen, Flame, Play, ShieldAlert, Trophy, Waves, Warehouse } from 'lucide-react';
import { DIFFICULTY_CONFIG } from '../data/marketData';
import { DifficultyMode, HighScoreRecord } from '../types/game';
import { CulturalGuideModal } from './CulturalGuideModal';

interface TitleScreenProps {
  difficulty: DifficultyMode;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStartGame: () => void;
  highScore: HighScoreRecord;
}

const HERO_IMG_PATH = '/src/assets/images/floating_market_hero_1797486757966.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  onSelectDifficulty,
  onStartGame,
  highScore,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [showCulture, setShowCulture] = useState(false);

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col justify-between relative overflow-hidden">
      {/* Atmospheric Hero Backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        {!imgFailed ? (
          <img
            src={HERO_IMG_PATH}
            alt="บรรยากาศตลาดน้ำยามเย็น เรือพายขายอาหารไทยริมคลอง"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover opacity-35"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-teal-950 via-stone-950 to-amber-950 opacity-70" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/88 to-stone-950/65" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-stone-950/75" />
      </div>

      {/* Top Strip */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-6 border-b border-stone-800/80">
        <div className="font-display font-bold text-lg tracking-tight text-amber-400 whitespace-nowrap shrink-0">
          ตลาดน้ำมหาสนุก
        </div>
        <div className="hidden sm:flex items-center gap-3 text-xs text-stone-300 font-mono-num">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>สถิติสูงสุด: {highScore.bestScore.toLocaleString()} คะแนน</span>
          <span aria-hidden="true">·</span>
          <span>รายได้สูงสุด: {highScore.bestEarnings.toLocaleString()} บาท</span>
        </div>
        <button
          type="button"
          onClick={() => setShowCulture(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-900/90 hover:bg-stone-800 border border-stone-700 text-stone-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4 text-amber-400" />
          <span>ตำราตลาดน้ำ</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Title + Difficulty + Start CTA */}
        <div className="lg:col-span-6 space-y-6">
          <div className="text-xs font-medium text-amber-400 tracking-wide">
            แอ็กชันบริหารเวลา · พายเรือปรุงอาหารสู้คลื่น
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-bold text-stone-50 leading-tight text-balance">
            พายเสิร์ฟสู้คลื่นกลางตลาดน้ำสุดปั่น
          </h1>

          <p className="text-base text-stone-300 leading-relaxed max-w-xl">
            บังคับเรือพายฝ่ากระแสน้ำเชี่ยว ปรุงก๋วยเตี๋ยวเรือ ผัดไทย ข้าวเหนียวมะม่วง และชาไทย
            เสิร์ฟให้ทันก่อนเรือลูกค้าจะลอยพ้นคลอง พร้อมรับมือคลื่นเรือหางยาวและช่วงทัวร์ลง 20 วินาทีสุดท้าย!
          </p>

          {/* Difficulty Selector */}
          <div className="space-y-2.5">
            <div className="text-xs text-stone-400 font-medium">เลือกระดับความเชี่ยวของสายน้ำ</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['standard', 'hardcore'] as DifficultyMode[]).map((mode) => {
                const cfg = DIFFICULTY_CONFIG[mode];
                const active = difficulty === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectDifficulty(mode)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-stone-50 shadow-sm'
                        : 'bg-stone-900/75 border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    <div className="font-display font-semibold text-sm flex items-center justify-between gap-2">
                      <span>{cfg.labelTh}</span>
                      {active && <span className="text-xs text-amber-400 font-medium">เลือกอยู่</span>}
                    </div>
                    <p className="text-xs text-stone-400 mt-1 leading-relaxed">{cfg.subtitleTh}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onStartGame}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-base transition-transform active:scale-95 whitespace-nowrap shadow-lg shadow-amber-500/20"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>เริ่มพายเรือขายของ</span>
            </button>

            <div className="text-xs text-stone-400 leading-relaxed">
              ควบคุม: <span className="text-stone-200 font-medium">WASD / ลูกศร / คลิกบนน้ำ</span> · ปรุง{' '}
              <span className="text-stone-200 font-medium">1-4</span> · เสิร์ฟ{' '}
              <span className="text-stone-200 font-medium">E</span>
            </div>
          </div>
        </div>

        {/* Right Column: 4 Chaos Mechanics Briefing */}
        <div className="lg:col-span-6 bg-stone-900/85 border border-stone-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <h2 className="font-display font-semibold text-lg text-stone-50">
              4 กติกาความปั่นกลางคลอง
            </h2>
            <span className="text-xs text-stone-400">รอบละ 90 วินาที</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-stone-950/75 border border-stone-800/90 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-semibold text-sm text-cyan-300">
                <Waves className="w-4 h-4 shrink-0" />
                <span>1. เรือลูกค้าไม่จอดนิ่ง</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                เรือลูกค้าฝั่งซ้าย-ขวาจะลอยตามกระแสน้ำตลอดเวลา ถ้าเสิร์ฟไม่ทันก่อนพ้นจอ = ออเดอร์หลุด เสียหัวใจ!
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-950/75 border border-stone-800/90 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-semibold text-sm text-rose-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>2. เรือหางยาว & ลูกค้า VIP</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                คลื่นเรือหางยาวซัดต้องกด <strong className="text-stone-100">Spacebar</strong> ทรงตัวใน 1.5 วิ ไม่งั้นของตกน้ำ! VIP สั่งสูตรพิเศษ ทิป x3 แต่เสิร์ฟผิดหัก 10 วิ!
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-950/75 border border-stone-800/90 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-semibold text-sm text-emerald-400">
                <Warehouse className="w-4 h-4 shrink-0" />
                <span>3. ของหมดต้องแวะเติม</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                วัตถุดิบในเรือมีจำกัด พายแวะ <strong className="text-stone-100">ท่าน้ำร้านขายส่ง</strong> ด้านบนคลองแล้วกด <strong className="text-stone-100">F</strong> เติมสต็อก!
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-950/75 border border-stone-800/90 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-semibold text-sm text-amber-400">
                <Flame className="w-4 h-4 shrink-0" />
                <span>4. ช่วงทัวร์ลง (20 วิสุดท้าย)</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                ท้องฟ้าเปลี่ยนสีส้มยามเย็น ดนตรีเร่งจังหวะ คะแนนคูณ 2 เท่า! แต่ถ้าพลาดออเดอร์หลุดแม้แต่ครั้งเดียว จบเกมทันที!
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-4 border-t border-stone-900 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
        <span>ฝึกทักษะการตัดสินใจภายใต้ความกดดันและการบริหารทรัพยากรทางน้ำ</span>
        <span>สถิติทั้งหมดบันทึกในเบราว์เซอร์ของคุณ</span>
      </footer>

      <CulturalGuideModal isOpen={showCulture} onClose={() => setShowCulture(false)} />
    </div>
  );
};
