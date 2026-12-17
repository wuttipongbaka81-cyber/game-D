import React, { useMemo } from 'react';
import { Award, BookOpen, Home, RotateCcw, ShieldAlert, TrendingUp } from 'lucide-react';
import { DISH_LIST, MARKET_CULTURE_TIPS } from '../data/marketData';
import { GameStats, HighScoreRecord } from '../types/game';

interface GameOverModalProps {
  stats: GameStats;
  highScore: HighScoreRecord;
  isNewRecord: boolean;
  onRestart: () => void;
  onBackToMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  highScore,
  isNewRecord,
  onRestart,
  onBackToMenu,
}) => {
  const isVictory = stats.endReason === 'TIME_UP';

  const randomFact = useMemo(() => {
    const allFacts = [
      ...DISH_LIST.map((d) => ({ title: d.cultureTitle, body: d.cultureFact })),
      ...MARKET_CULTURE_TIPS,
    ];
    return allFacts[(stats.ordersServed + stats.score) % allFacts.length];
  }, [stats.ordersServed, stats.score]);

  const decisionFeedback = useMemo(() => {
    if (stats.endReason === 'RUSH_FAIL') {
      return 'ช่วงทัวร์ลง 20 วินาทีสุดท้ายมีความกดดันสูงสุด ควรเตรียมสต็อกให้เต็มและเคลียร์คิวเรือก่อนเข้าช่วงนาทีทอง';
    }
    if (stats.endReason === 'NO_HEARTS') {
      return 'หัวใจชื่อเสียงหมดลงจากการปล่อยเรือลอยหลุด ลองโฟกัสลูกค้าที่อยู่ใกล้ขอบล่างคลองและเติมวัตถุดิบล่วงหน้า';
    }
    if (stats.vipWrong > 0) {
      return 'การอ่านเงื่อนไข VIP ให้ชัวร์ก่อนเสิร์ฟช่วยป้องกันการเสียเวลา 10 วินาที และรักษาโบนัสทิป x3 ได้ดีมาก';
    }
    if (stats.wavesSpilled > 0) {
      return 'เมื่อเห็นสัญญาณเรือหางยาว เตรียมนิ้วไว้ที่ Spacebar เพื่อทรงตัวภายใน 1.5 วินาที จะช่วยไม่ให้เสียจังหวะทำอาหารใหม่';
    }
    return 'คุณตัดสินใจลำดับความสำคัญได้อย่างเฉียบขาด บริหารเวลา เติมของ และรับมือคลื่นได้อย่างยอดเยี่ยม!';
  }, [stats]);

  const titleText =
    stats.endReason === 'TIME_UP'
      ? 'ปิดตลาดอย่างยิ่งใหญ่!'
      : stats.endReason === 'RUSH_FAIL'
      ? 'พลาดท่าช่วงทัวร์ลง!'
      : 'ชื่อเสียงตลาดหมดลง!';

  const subtitleText =
    stats.endReason === 'TIME_UP'
      ? 'คุณพายเรือฝ่าคลื่นลมและช่วงทัวร์ลงจนครบ 90 วินาทีสำเร็จ'
      : stats.endReason === 'RUSH_FAIL'
      ? 'ช่วงทัวร์ลง 20 วินาทีสุดท้ายพลาดไม่ได้เลยแม้แต่ครั้งเดียว'
      : 'เรือลูกค้าลอยหลุดออเดอร์จนหัวใจชื่อเสียงหมดเกลี้ยง';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/85 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-stone-900 border border-stone-700 rounded-2xl shadow-2xl p-6 md:p-8 text-stone-100 space-y-6 my-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-medium mb-1.5 ${
                isVictory ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isVictory ? <Award className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              <span>
                {isVictory ? 'ภารกิจตลาดน้ำสำเร็จ' : 'จบการเดินเรือ'}
                {isNewRecord ? ' · สถิติใหม่!' : ''}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-50">
              {titleText}
            </h2>
            <p className="text-sm text-stone-400 mt-1">{subtitleText}</p>
          </div>

          <div className="text-right">
            <div className="text-xs text-stone-400">คะแนนสุทธิ</div>
            <div className="font-mono-num text-3xl font-bold text-amber-400">
              {stats.score.toLocaleString()}
            </div>
            <div className="text-xs text-stone-400 font-mono-num mt-0.5">
              สูงสุดตลอดกาล: {highScore.bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-stone-950/75 border border-stone-800 rounded-xl p-3.5">
            <div className="text-xs text-stone-400">รายได้ตลาดน้ำ</div>
            <div className="font-mono-num text-xl font-bold text-emerald-400 mt-1">
              {stats.earnings.toLocaleString()} ฿
            </div>
          </div>
          <div className="bg-stone-950/75 border border-stone-800 rounded-xl p-3.5">
            <div className="text-xs text-stone-400">เสิร์ฟสำเร็จ / VIP</div>
            <div className="font-mono-num text-xl font-bold text-stone-100 mt-1">
              {stats.ordersServed} / {stats.vipServed}
            </div>
          </div>
          <div className="bg-stone-950/75 border border-stone-800 rounded-xl p-3.5">
            <div className="text-xs text-stone-400">ทรงตัวรอด / คอมโบ</div>
            <div className="font-mono-num text-xl font-bold text-cyan-300 mt-1">
              {stats.wavesSurvived} / x{stats.maxCombo}
            </div>
          </div>
          <div className="bg-stone-950/75 border border-stone-800 rounded-xl p-3.5">
            <div className="text-xs text-stone-400">แวะเติมของ</div>
            <div className="font-mono-num text-xl font-bold text-amber-300 mt-1">
              {stats.restockCount} ครั้ง
            </div>
          </div>
        </div>

        {/* Learning & Decision Feedback */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 font-display">
              <TrendingUp className="w-4 h-4" />
              <span>บทวิเคราะห์การตัดสินใจ</span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{decisionFeedback}</p>
          </div>

          <div className="bg-stone-950/60 border border-stone-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 font-display">
              <BookOpen className="w-4 h-4" />
              <span>เกร็ดวัฒนธรรม: {randomFact.title}</span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{randomFact.body}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-stone-800">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>กลับหน้าหลัก</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-sm transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>เล่นใหม่อีกครั้ง</span>
          </button>
        </div>
      </div>
    </div>
  );
};
