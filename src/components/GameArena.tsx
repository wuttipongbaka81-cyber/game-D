import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Utensils,
  Volume2,
  VolumeX,
  Warehouse,
} from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIFFICULTY_CONFIG,
  DISH_LIST,
  DISHES,
  REGULAR_NAMES,
  VIP_NAMES,
  WHOLESALE_DOCK_ZONE,
} from '../data/marketData';
import {
  CookingTask,
  CustomerBoat,
  DifficultyMode,
  DishId,
  DishModifiers,
  GameStats,
  StockMap,
  TrayItem,
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { CanalCanvas, RenderWorldState } from './CanalCanvas';
import { DishIcon } from './DishIcon';

interface GameArenaProps {
  difficulty: DifficultyMode;
  isPaused: boolean;
  onTogglePause: () => void;
  onGameOver: (stats: GameStats) => void;
  onQuitToMenu: () => void;
}

interface HudSnapshot {
  timeLeft: number;
  score: number;
  earnings: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  isRushHour: boolean;
  stock: StockMap;
  tray: TrayItem[];
  cooking: CookingTask | null;
  customers: CustomerBoat[];
  nearestServableId: string | null;
  inWholesaleZone: boolean;
  wavePhase: 'IDLE' | 'WARNING' | 'IMPACT_WINDOW';
  waveTimer: number;
  waveMaxTimer: number;
  bannerAlert: string | null;
}

const BOAT_HUES = ['#7C2D12', '#78350F', '#9A3412', '#57534E', '#3F6212'];

function createInitialStock(): StockMap {
  return {
    noodles: DISHES.noodles.initialStock,
    padthai: DISHES.padthai.initialStock,
    mango: DISHES.mango.initialStock,
    tea: DISHES.tea.initialStock,
  };
}

export const GameArena: React.FC<GameArenaProps> = ({
  difficulty,
  isPaused,
  onTogglePause,
  onGameOver,
  onQuitToMenu,
}) => {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [prepModifiers, setPrepModifiers] = useState<DishModifiers>({
    noGarnish: false,
    extraTopping: false,
  });

  const prepModifiersRef = useRef<DishModifiers>({ noGarnish: false, extraTopping: false });
  const keysPressedRef = useRef<Set<string>>(new Set());
  const pointerSteerRef = useRef<{ x: number; y: number } | null>(null);
  const gameEndedRef = useRef(false);

  const worldRef = useRef<RenderWorldState>({
    timeElapsed: 0,
    timeLeft: cfg.roundSeconds,
    isRushHour: false,
    rushMix: 0,
    player: {
      x: CANVAS_WIDTH / 2,
      y: 300,
      vx: 0,
      vy: 0,
      angle: 0,
      paddlePhase: 0,
      tiltAngle: 0,
      inWholesaleZone: false,
      targetPoint: null,
    },
    tray: [],
    cooking: null,
    customers: [],
    nearestServableId: null,
    waveHazard: {
      phase: 'IDLE',
      timer: 0,
      maxTimer: 1.5,
      boatY: -120,
      boatDir: 1,
    },
    ripples: [],
    floatingTexts: [],
  });

  const simRef = useRef({
    score: 0,
    earnings: 0,
    hearts: cfg.hearts,
    maxHearts: cfg.hearts,
    combo: 0,
    maxCombo: 0,
    ordersServed: 0,
    vipServed: 0,
    ordersMissed: 0,
    vipWrong: 0,
    wavesSurvived: 0,
    wavesSpilled: 0,
    restockCount: 0,
    rushHourTriggered: false,
    spawnTimer: 0.7,
    hazardTimer: 12,
    stock: createInitialStock(),
    bannerAlert: null as string | null,
    bannerTimer: 0,
    tiltVel: 0,
  });

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    timeLeft: cfg.roundSeconds,
    score: 0,
    earnings: 0,
    hearts: cfg.hearts,
    maxHearts: cfg.hearts,
    combo: 0,
    isRushHour: false,
    stock: createInitialStock(),
    tray: [],
    cooking: null,
    customers: [],
    nearestServableId: null,
    inWholesaleZone: false,
    wavePhase: 'IDLE',
    waveTimer: 0,
    waveMaxTimer: 1.5,
    bannerAlert: null,
  }));

  const addFloatingText = useCallback((x: number, y: number, text: string, color: string) => {
    worldRef.current.floatingTexts.push({
      id: `${Date.now()}-${Math.random()}`,
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }, []);

  const showBanner = useCallback((msg: string, duration = 2.4) => {
    simRef.current.bannerAlert = msg;
    simRef.current.bannerTimer = duration;
  }, []);

  const syncHudImmediate = useCallback(() => {
    const w = worldRef.current;
    const s = simRef.current;
    setHud({
      timeLeft: w.timeLeft,
      score: s.score,
      earnings: s.earnings,
      hearts: s.hearts,
      maxHearts: s.maxHearts,
      combo: s.combo,
      isRushHour: w.isRushHour,
      stock: { ...s.stock },
      tray: [...w.tray],
      cooking: w.cooking ? { ...w.cooking } : null,
      customers: [...w.customers],
      nearestServableId: w.nearestServableId,
      inWholesaleZone: w.player.inWholesaleZone,
      wavePhase: w.waveHazard.phase,
      waveTimer: w.waveHazard.timer,
      waveMaxTimer: w.waveHazard.maxTimer,
      bannerAlert: s.bannerAlert,
    });
  }, []);

  const finishGame = useCallback(
    (endReason: GameStats['endReason']) => {
      if (gameEndedRef.current) return;
      gameEndedRef.current = true;
      soundEngine.stopBgm();
      const s = simRef.current;
      onGameOver({
        score: s.score,
        earnings: s.earnings,
        hearts: Math.max(0, s.hearts),
        maxHearts: s.maxHearts,
        combo: s.combo,
        maxCombo: s.maxCombo,
        ordersServed: s.ordersServed,
        vipServed: s.vipServed,
        ordersMissed: s.ordersMissed,
        vipWrong: s.vipWrong,
        wavesSurvived: s.wavesSurvived,
        wavesSpilled: s.wavesSpilled,
        restockCount: s.restockCount,
        rushHourReached: s.rushHourTriggered,
        endReason,
        difficulty,
      });
    },
    [difficulty, onGameOver]
  );

  // Start / pause BGM
  useEffect(() => {
    if (isPaused || gameEndedRef.current) {
      soundEngine.stopBgm();
    } else if (!muted) {
      soundEngine.startBgm(worldRef.current.isRushHour);
    }
    return () => soundEngine.stopBgm();
  }, [isPaused, muted]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next && !isPaused && !gameEndedRef.current) {
      soundEngine.startBgm(worldRef.current.isRushHour);
    }
  }, [muted, isPaused]);

  const toggleModifier = useCallback(
    (key: keyof DishModifiers) => {
      if (isPaused || gameEndedRef.current) return;
      const next: DishModifiers = {
        ...prepModifiersRef.current,
        [key]: !prepModifiersRef.current[key],
      };
      prepModifiersRef.current = next;
      setPrepModifiers(next);
      if (worldRef.current.cooking) {
        worldRef.current.cooking.modifiers = { ...next };
      }
      syncHudImmediate();
    },
    [isPaused, syncHudImmediate]
  );

  const startCooking = useCallback(
    (dishId: DishId) => {
      if (isPaused || gameEndedRef.current) return;
      const w = worldRef.current;
      const s = simRef.current;

      if (w.cooking) {
        addFloatingText(w.player.x, w.player.y - 46, 'เตากำลังปรุงอยู่!', '#FBBF24');
        return;
      }
      if (w.tray.length >= 2) {
        addFloatingText(w.player.x, w.player.y - 46, 'ถาดเต็ม 2 ที่แล้ว!', '#F87171');
        soundEngine.playError();
        return;
      }
      if (s.stock[dishId] <= 0) {
        addFloatingText(w.player.x, w.player.y - 46, 'ของหมด! แวะท่าน้ำขายส่ง', '#F87171');
        showBanner('วัตถุดิบหมด! พายไปท่าน้ำด้านบนแล้วกด [F] เติมของ', 2.2);
        soundEngine.playError();
        return;
      }

      s.stock[dishId] -= 1;
      w.cooking = {
        dishId,
        modifiers: { ...prepModifiersRef.current },
        elapsed: 0,
        duration: DISHES[dishId].prepTime,
      };
      soundEngine.playCookStart();
      syncHudImmediate();
    },
    [addFloatingText, isPaused, showBanner, syncHudImmediate]
  );

  const clearTray = useCallback(() => {
    if (isPaused || gameEndedRef.current) return;
    const w = worldRef.current;
    if (w.tray.length === 0 && !w.cooking) return;
    w.tray = [];
    w.cooking = null;
    addFloatingText(w.player.x, w.player.y - 40, 'ล้างถาดแล้ว', '#A8A29E');
    syncHudImmediate();
  }, [addFloatingText, isPaused, syncHudImmediate]);

  const handleRestock = useCallback(() => {
    if (isPaused || gameEndedRef.current) return;
    const w = worldRef.current;
    const s = simRef.current;
    if (!w.player.inWholesaleZone) {
      addFloatingText(w.player.x, w.player.y - 46, 'พายไปที่ท่าน้ำด้านบนก่อน!', '#34D399');
      // Auto-steer toward wholesale pier to assist player
      w.player.targetPoint = { x: CANVAS_WIDTH / 2, y: 84 };
      return;
    }
    s.stock = {
      noodles: DISHES.noodles.maxStock,
      padthai: DISHES.padthai.maxStock,
      mango: DISHES.mango.maxStock,
      tea: DISHES.tea.maxStock,
    };
    s.restockCount += 1;
    soundEngine.playRestock();
    addFloatingText(w.player.x, w.player.y + 38, 'เติมวัตถุดิบเต็มลำ!', '#34D399');
    syncHudImmediate();
  }, [addFloatingText, isPaused, syncHudImmediate]);

  const handleBraceWave = useCallback(() => {
    if (isPaused || gameEndedRef.current) return;
    const w = worldRef.current;
    const s = simRef.current;
    if (w.waveHazard.phase === 'IMPACT_WINDOW') {
      w.waveHazard.phase = 'IDLE';
      w.waveHazard.timer = 0;
      s.wavesSurvived += 1;
      s.score += 50;
      w.player.tiltAngle = 0;
      soundEngine.playWaveBraceSuccess();
      addFloatingText(w.player.x, w.player.y - 52, 'ทรงตัวสำเร็จ! +50', '#38BDF8');
      syncHudImmediate();
    }
  }, [addFloatingText, isPaused, syncHudImmediate]);

  const serveCustomer = useCallback(
    (targetId?: string) => {
      if (isPaused || gameEndedRef.current) return;
      const w = worldRef.current;
      const s = simRef.current;
      const cid = targetId || w.nearestServableId;
      if (!cid) {
        addFloatingText(w.player.x, w.player.y - 45, 'พายเข้าใกล้เรือลูกค้าก่อน!', '#FBBF24');
        return;
      }

      const idx = w.customers.findIndex((c) => c.id === cid);
      if (idx === -1) return;
      const cust = w.customers[idx];

      const dist = Math.hypot(cust.x - w.player.x, cust.y - w.player.y);
      if (dist > 135) {
        // Too far: steer player toward that customer boat
        w.player.targetPoint = {
          x: cust.side === 'left' ? cust.x + 68 : cust.x - 68,
          y: cust.y,
        };
        return;
      }

      if (w.tray.length === 0) {
        addFloatingText(w.player.x, w.player.y - 45, 'ถาดยังว่าง กด 1-4 เพื่อปรุง!', '#FBBF24');
        return;
      }

      // Look for exact dish + modifier match
      const exactIdx = w.tray.findIndex(
        (item) =>
          item.dishId === cust.dishId &&
          item.modifiers.noGarnish === cust.modifiers.noGarnish &&
          item.modifiers.extraTopping === cust.modifiers.extraTopping
      );

      if (exactIdx !== -1) {
        w.tray.splice(exactIdx, 1);
        w.customers.splice(idx, 1);

        const dish = DISHES[cust.dishId];
        s.combo += 1;
        if (s.combo > s.maxCombo) s.maxCombo = s.combo;
        s.ordersServed += 1;
        if (cust.isVip) s.vipServed += 1;

        const vipMult = cust.isVip ? 3 : 1;
        const rushMult = w.isRushHour ? 2 : 1;
        const comboBonus = Math.min(s.combo - 1, 5) * 15;
        const gainedScore = (dish.baseScore + comboBonus) * vipMult * rushMult;
        const gainedMoney = dish.basePrice * vipMult;

        s.score += gainedScore;
        s.earnings += gainedMoney;

        soundEngine.playServe(cust.isVip);
        const tag = cust.isVip
          ? `VIP x3! +${gainedScore} (+${gainedMoney}฿)`
          : w.isRushHour
          ? `ทัวร์ลง x2! +${gainedScore}`
          : `เสิร์ฟ! +${gainedScore} (+${gainedMoney}฿)`;
        addFloatingText(cust.x, cust.y - 26, tag, cust.isVip ? '#FDE047' : '#34D399');
        syncHudImmediate();
        return;
      }

      // Dish didn't match!
      if (cust.isVip) {
        // VIP strict penalty: -10 seconds immediately!
        w.tray.shift();
        s.combo = 0;
        s.vipWrong += 1;
        w.timeLeft = Math.max(0, w.timeLeft - 10);
        soundEngine.playError();
        addFloatingText(cust.x, cust.y - 30, 'VIP ไม่พอใจ! หักเวลา -10 วิ!', '#F43F5E');
        showBanner('เสิร์ฟผิดสูตรให้ลูกค้า VIP! โดนหักเวลาทันที 10 วินาที', 2.5);
        if (w.timeLeft <= 0) {
          finishGame(w.isRushHour ? 'RUSH_FAIL' : 'TIME_UP');
        }
        syncHudImmediate();
      } else {
        soundEngine.playError();
        addFloatingText(cust.x, cust.y - 26, 'เมนู/สูตรไม่ตรงออเดอร์!', '#FB923C');
      }
    },
    [addFloatingText, finishGame, isPaused, showBanner, syncHudImmediate]
  );

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'Escape') {
        onTogglePause();
        return;
      }
      if (isPaused || gameEndedRef.current) return;

      const lower = e.key.toLowerCase();
      keysPressedRef.current.add(lower);

      // Stop pointer click-to-paddle if player uses keyboard
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(lower)) {
        worldRef.current.player.targetPoint = null;
      }

      if (e.key === '1') startCooking('noodles');
      else if (e.key === '2') startCooking('padthai');
      else if (e.key === '3') startCooking('mango');
      else if (e.key === '4') startCooking('tea');
      else if (lower === 'q') toggleModifier('noGarnish');
      else if (lower === 'r') toggleModifier('extraTopping');
      else if (lower === 'e' || e.key === 'Enter') serveCustomer();
      else if (lower === 'f') handleRestock();
      else if (lower === 'c') clearTray();
      else if (e.key === ' ') handleBraceWave();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    clearTray,
    handleBraceWave,
    handleRestock,
    isPaused,
    onTogglePause,
    serveCustomer,
    startCooking,
    toggleModifier,
  ]);

  // Main 60fps simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let rippleAccum = 0;

    const spawnCustomer = () => {
      const w = worldRef.current;
      const side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
      const laneX = side === 'left' ? 148 : CANVAS_WIDTH - 148;

      // Avoid stacking right on top of another boat at the spawn top
      const blocked = w.customers.some((c) => c.side === side && c.y < 175);
      if (blocked) return;

      const isVip = Math.random() < cfg.vipChance;
      const dish = DISH_LIST[Math.floor(Math.random() * DISH_LIST.length)];
      const modifiers: DishModifiers = isVip
        ? {
            noGarnish: Math.random() < 0.65,
            extraTopping: Math.random() < 0.75 || Math.random() < 0.5,
          }
        : { noGarnish: false, extraTopping: false };

      // Ensure VIP always has at least 1 special modifier!
      if (isVip && !modifiers.noGarnish && !modifiers.extraTopping) {
        modifiers.extraTopping = true;
      }

      const driftSpeed = cfg.driftSpeedBase * (w.isRushHour ? 1.18 : 1) + Math.random() * 6;
      const travelDist = 595 - 92;
      const baseTime = travelDist / driftSpeed;
      // VIP patience drops 2x faster!
      const maxPatience = isVip ? baseTime * 0.52 : baseTime * 0.95;

      w.customers.push({
        id: `${Date.now()}-${Math.random()}`,
        side,
        x: laneX,
        y: 92,
        speed: driftSpeed,
        isVip,
        customerTitle: isVip
          ? VIP_NAMES[Math.floor(Math.random() * VIP_NAMES.length)]
          : REGULAR_NAMES[Math.floor(Math.random() * REGULAR_NAMES.length)],
        dishId: dish.id,
        modifiers,
        patience: maxPatience,
        maxPatience,
        bobPhase: Math.random() * Math.PI * 2,
        boatHue: BOAT_HUES[Math.floor(Math.random() * BOAT_HUES.length)],
        servedFlash: 0,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPaused && !gameEndedRef.current) {
        const w = worldRef.current;
        const s = simRef.current;

        w.timeElapsed += dt;
        w.timeLeft = Math.max(0, w.timeLeft - dt);

        if (s.bannerTimer > 0) {
          s.bannerTimer -= dt;
          if (s.bannerTimer <= 0) {
            s.bannerAlert = null;
          }
        }

        // Check Rush Hour (final 20 seconds!)
        if (w.timeLeft <= 20 && !s.rushHourTriggered) {
          s.rushHourTriggered = true;
          w.isRushHour = true;
          soundEngine.playRushHourTrigger();
          if (!muted) soundEngine.startBgm(true);
          showBanner('ช่วงทัวร์ลง 20 วิสุดท้าย! คะแนน x2 · ห้ามทำออเดอร์หลุดเด็ดขาด!', 4.0);
        }

        if (w.isRushHour) {
          w.rushMix = Math.min(1, w.rushMix + dt * 0.85);
        }

        if (w.timeLeft <= 0) {
          syncHudImmediate();
          finishGame('TIME_UP');
          return;
        }

        // 1. Player Boat Physics
        const p = w.player;
        let ax = 0;
        let ay = 0;
        const keys = keysPressedRef.current;
        if (keys.has('w') || keys.has('arrowup')) ay -= 1;
        if (keys.has('s') || keys.has('arrowdown')) ay += 1;
        if (keys.has('a') || keys.has('arrowleft')) ax -= 1;
        if (keys.has('d') || keys.has('arrowright')) ax += 1;

        if (ax === 0 && ay === 0 && p.targetPoint) {
          const dx = p.targetPoint.x - p.x;
          const dy = p.targetPoint.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            p.targetPoint = null;
          } else {
            ax = dx / dist;
            ay = dy / dist;
          }
        }

        const mag = Math.hypot(ax, ay);
        if (mag > 0) {
          ax /= mag;
          ay /= mag;
          p.paddlePhase += dt * 13;
          const targetAngle = Math.atan2(ay, ax) + Math.PI / 2;
          let diff = targetAngle - p.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.angle += diff * Math.min(1, dt * 10);
        }

        const accel = 920;
        p.vx += ax * accel * dt;
        p.vy += ay * accel * dt;

        // Water drag + mild canal current pushing gently downward
        const drag = Math.exp(-4.2 * dt);
        p.vx *= drag;
        p.vy *= drag;
        const currentPush = w.isRushHour ? 24 : 16;

        p.x += p.vx * dt;
        p.y += (p.vy + currentPush) * dt;

        // Keep player within navigable center canal (between left/right customer boat lanes)
        p.x = Math.max(195, Math.min(CANVAS_WIDTH - 195, p.x));
        p.y = Math.max(76, Math.min(CANVAS_HEIGHT - 56, p.y));

        p.inWholesaleZone =
          p.x >= WHOLESALE_DOCK_ZONE.xMin &&
          p.x <= WHOLESALE_DOCK_ZONE.xMax &&
          p.y >= WHOLESALE_DOCK_ZONE.yMin &&
          p.y <= WHOLESALE_DOCK_ZONE.yMax;

        // Boat tilt animation during wave impact
        if (w.waveHazard.phase === 'IMPACT_WINDOW') {
          p.tiltAngle = Math.sin(w.timeElapsed * 28) * 0.24;
        } else {
          p.tiltAngle *= Math.exp(-8 * dt);
        }

        // Wake ripples behind player boat
        rippleAccum += dt;
        if (rippleAccum > 0.16 && Math.hypot(p.vx, p.vy) > 45) {
          rippleAccum = 0;
          w.ripples.push({
            x: p.x,
            y: p.y + 18,
            radius: 6,
            maxRadius: 28,
            alpha: 0.45,
          });
        }

        // 2. Cooking Progress
        if (w.cooking) {
          w.cooking.elapsed += dt;
          if (w.cooking.elapsed >= w.cooking.duration) {
            const done = w.cooking;
            w.tray.push({
              id: `${Date.now()}-${Math.random()}`,
              dishId: done.dishId,
              modifiers: { ...done.modifiers },
            });
            w.cooking = null;
            // Reset prep modifiers cleanly for next order
            const resetMod = { noGarnish: false, extraTopping: false };
            prepModifiersRef.current = resetMod;
            setPrepModifiers(resetMod);
            soundEngine.playCookDone();
            addFloatingText(p.x, p.y - 44, `${DISHES[done.dishId].shortNameTh} เสร็จ!`, '#FBBF24');
          }
        }

        // 3. Customer Spawning & Drifting
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          spawnCustomer();
          if (w.isRushHour && Math.random() < 0.55) {
            spawnCustomer();
          }
          s.spawnTimer = w.isRushHour
            ? cfg.rushSpawnInterval
            : cfg.spawnIntervalBase * (0.85 + Math.random() * 0.3);
        }

        let nearestId: string | null = null;
        let nearestDist = 135;

        for (let i = w.customers.length - 1; i >= 0; i--) {
          const c = w.customers[i];
          c.y += c.speed * dt;
          c.patience -= dt;

          const d = Math.hypot(c.x - p.x, c.y - p.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearestId = c.id;
          }

          if (c.y > CANVAS_HEIGHT - 12 || c.patience <= 0) {
            // Order missed!
            w.customers.splice(i, 1);
            s.ordersMissed += 1;
            s.combo = 0;
            s.hearts -= 1;
            soundEngine.playError();
            addFloatingText(c.x, Math.min(c.y, CANVAS_HEIGHT - 40), 'ออเดอร์หลุด! -1 หัวใจ', '#F43F5E');

            if (w.isRushHour) {
              // Sudden Death edge in Rush Hour!
              syncHudImmediate();
              finishGame('RUSH_FAIL');
              return;
            }
            if (s.hearts <= 0) {
              syncHudImmediate();
              finishGame('NO_HEARTS');
              return;
            }
          }
        }
        w.nearestServableId = nearestId;

        // 4. Random Hazard: Long-tail Boat & 1.5s Wave Brace
        if (w.waveHazard.phase === 'IDLE') {
          s.hazardTimer -= dt;
          if (s.hazardTimer <= 0) {
            const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
            w.waveHazard = {
              phase: 'WARNING',
              timer: 1.35,
              maxTimer: 1.35,
              boatDir: dir,
              boatY: dir === 1 ? -90 : CANVAS_HEIGHT + 90,
            };
            soundEngine.playWaveWarning();
            s.hazardTimer =
              cfg.hazardMinInterval +
              Math.random() * (cfg.hazardMaxInterval - cfg.hazardMinInterval);
          }
        } else if (w.waveHazard.phase === 'WARNING') {
          w.waveHazard.timer -= dt;
          w.waveHazard.boatY += w.waveHazard.boatDir * 280 * dt;
          if (w.waveHazard.timer <= 0) {
            w.waveHazard.phase = 'IMPACT_WINDOW';
            w.waveHazard.timer = 1.5;
            w.waveHazard.maxTimer = 1.5;
            syncHudImmediate();
          }
        } else if (w.waveHazard.phase === 'IMPACT_WINDOW') {
          w.waveHazard.timer -= dt;
          w.waveHazard.boatY += w.waveHazard.boatDir * 360 * dt;
          if (w.waveHazard.timer <= 0) {
            // Failed to brace within 1.5 seconds -> food spills!
            w.waveHazard.phase = 'IDLE';
            w.waveHazard.timer = 0;
            const lostAnything = w.tray.length > 0 || w.cooking !== null;
            w.tray = [];
            w.cooking = null;
            s.wavesSpilled += 1;
            s.combo = 0;
            soundEngine.playError();
            addFloatingText(
              p.x,
              p.y - 46,
              lostAnything ? 'คลื่นซัด! อาหารตกน้ำหมด!' : 'คลื่นซัดเรือโคลง!',
              '#F43F5E'
            );
            showBanner('พลาดทรงตัว! ของในถาดกระเด็นตกน้ำต้องทำใหม่', 2.2);
            syncHudImmediate();
          }
        }

        // 5. Update Ripples & Floating Texts
        for (let i = w.ripples.length - 1; i >= 0; i--) {
          const rp = w.ripples[i];
          rp.radius += dt * 36;
          rp.alpha -= dt * 0.65;
          if (rp.alpha <= 0 || rp.radius >= rp.maxRadius) {
            w.ripples.splice(i, 1);
          }
        }
        for (let i = w.floatingTexts.length - 1; i >= 0; i--) {
          const ft = w.floatingTexts[i];
          ft.y -= dt * 28;
          ft.life -= dt;
          if (ft.life <= 0) {
            w.floatingTexts.splice(i, 1);
          }
        }

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          syncHudImmediate();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [addFloatingText, cfg, finishGame, isPaused, muted, showBanner, syncHudImmediate]);

  const handleCanvasPointerDown = useCallback(
    (canalX: number, canalY: number) => {
      if (isPaused || gameEndedRef.current) return;
      const w = worldRef.current;

      // Check if player clicked on a customer boat (or its order bubble)
      const clickedCustomer = w.customers.find((c) => {
        const bubbleX = c.side === 'left' ? c.x + 76 : c.x - 76;
        const nearBoat = Math.hypot(c.x - canalX, c.y - canalY) < 46;
        const nearBubble = Math.abs(bubbleX - canalX) < 58 && Math.abs(c.y - 6 - canalY) < 30;
        return nearBoat || nearBubble;
      });

      if (clickedCustomer) {
        serveCustomer(clickedCustomer.id);
        return;
      }

      // Check if player clicked Wholesale Pier
      if (
        canalX >= WHOLESALE_DOCK_ZONE.xMin &&
        canalX <= WHOLESALE_DOCK_ZONE.xMax &&
        canalY <= WHOLESALE_DOCK_ZONE.yMax
      ) {
        if (w.player.inWholesaleZone) {
          handleRestock();
        } else {
          w.player.targetPoint = { x: CANVAS_WIDTH / 2, y: 84 };
        }
        return;
      }

      pointerSteerRef.current = { x: canalX, y: canalY };
      w.player.targetPoint = { x: canalX, y: canalY };
      w.ripples.push({
        x: canalX,
        y: canalY,
        radius: 4,
        maxRadius: 24,
        alpha: 0.65,
        color: 'rgba(251, 191, 36, 0.7)',
      });
    },
    [handleRestock, isPaused, serveCustomer]
  );

  const handleCanvasPointerMove = useCallback((canalX: number, canalY: number, isDown: boolean) => {
    if (!isDown) return;
    worldRef.current.player.targetPoint = { x: canalX, y: canalY };
  }, []);

  const handleCanvasPointerUp = useCallback(() => {
    pointerSteerRef.current = null;
  }, []);

  const nearestCustomer = hud.customers.find((c) => c.id === hud.nearestServableId) || null;
  const formattedTime = `${Math.floor(hud.timeLeft / 60)}:${Math.floor(hud.timeLeft % 60)
    .toString()
    .padStart(2, '0')}`;

  return (
    <div
      className={`h-screen w-full flex flex-col overflow-hidden transition-colors duration-700 ${
        hud.isRushHour ? 'bg-orange-950/95' : 'bg-stone-950'
      } text-stone-100`}
    >
      {/* Top Compact HUD Bar */}
      <header
        className={`shrink-0 px-4 lg:px-6 py-2.5 border-b flex items-center justify-between gap-4 ${
          hud.isRushHour
            ? 'bg-orange-950/90 border-orange-700/60'
            : 'bg-stone-900/95 border-stone-800'
        }`}
      >
        {/* Left: Reputation Hearts */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="font-display font-bold text-base text-amber-400 whitespace-nowrap hidden sm:block">
            ตลาดน้ำมหาสนุก
          </div>
          <div className="flex items-center gap-1.5" aria-label={`ชื่อเสียง ${hud.hearts} จาก ${hud.maxHearts}`}>
            {Array.from({ length: hud.maxHearts }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-5 h-5 transition-transform ${
                  idx < hud.hearts ? 'text-rose-500 fill-rose-500' : 'text-stone-700'
                }`}
              />
            ))}
            <span className="text-xs font-mono-num text-stone-300 ml-1 whitespace-nowrap">
              ชื่อเสียง {hud.hearts}/{hud.maxHearts}
            </span>
          </div>
        </div>

        {/* Center: Countdown Clock & Rush Hour Indicator */}
        <div className="flex items-center gap-3">
          {hud.isRushHour && (
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-300 whitespace-nowrap">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>ทัวร์ลง! คะแนน x2</span>
            </div>
          )}
          <div
            className={`font-mono-num text-2xl font-bold tracking-tight px-3 py-0.5 rounded-lg border ${
              hud.isRushHour
                ? 'bg-orange-900/80 border-orange-400 text-amber-200'
                : 'bg-stone-950 border-stone-800 text-stone-50'
            }`}
          >
            {formattedTime}
          </div>
        </div>

        {/* Right: Score, Earnings, Audio, Pause */}
        <div className="flex items-center gap-3">
          <div className="text-right font-mono-num whitespace-nowrap">
            <span className="text-lg font-bold text-amber-400">{hud.score.toLocaleString()}</span>
            <span className="text-xs text-stone-400 ml-1">คะแนน</span>
            <span className="text-stone-600 mx-2 hidden md:inline">·</span>
            <span className="text-sm font-semibold text-emerald-400 hidden md:inline">
              {hud.earnings.toLocaleString()} ฿
            </span>
            {hud.combo > 1 && (
              <span className="text-xs text-cyan-300 ml-2 font-bold">x{hud.combo}</span>
            )}
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors"
            aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-medium transition-colors whitespace-nowrap"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPaused ? 'เล่นต่อ' : 'พักเกม'}</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Tactical Playfield */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 max-w-[1440px] w-full mx-auto">
        {/* Left Column: Wholesale Stock & Active Order Queue */}
        <aside className="lg:col-span-3 flex flex-col gap-3 min-h-0 overflow-hidden">
          {/* Stock Inventory */}
          <div className="bg-stone-900/90 border border-stone-800 rounded-xl p-3.5 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-display font-semibold text-sm text-stone-100">
                <Warehouse className="w-4 h-4 text-emerald-400" />
                <span>วัตถุดิบบนเรือ</span>
              </div>
              <button
                type="button"
                onClick={handleRestock}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  hud.inWholesaleZone
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                    : 'bg-stone-800 hover:bg-stone-700 text-emerald-300'
                }`}
              >
                {hud.inWholesaleZone ? '[F] เติมของเลย' : 'ไปท่าน้ำเติมของ'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DISH_LIST.map((d) => {
                const qty = hud.stock[d.id];
                const low = qty <= 1;
                return (
                  <div
                    key={d.id}
                    className={`px-2.5 py-2 rounded-lg border text-xs ${
                      low
                        ? 'bg-rose-950/50 border-rose-700/70 text-rose-200'
                        : 'bg-stone-950/70 border-stone-800 text-stone-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-medium">{d.shortNameTh}</span>
                      <span
                        className={`font-mono-num font-bold ${
                          qty === 0 ? 'text-rose-400' : low ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {qty}/{d.maxStock}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Drifting Orders Manifest */}
          <div className="flex-1 min-h-0 bg-stone-900/90 border border-stone-800 rounded-xl p-3.5 flex flex-col">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-800 shrink-0">
              <span className="font-display font-semibold text-sm text-stone-100">
                ออเดอร์ในคลอง ({hud.customers.length})
              </span>
              <span className="text-xs text-stone-400">ลอยจากบนลงล่าง</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {hud.customers.length === 0 ? (
                <div className="text-xs text-stone-500 text-center py-6">
                  กำลังรอเรือลูกค้าลอยเข้ามา...
                </div>
              ) : (
                hud.customers.map((c) => {
                  const dish = DISHES[c.dishId];
                  const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
                  const mods: string[] = [];
                  if (c.modifiers.noGarnish) mods.push(dish.noGarnishLabel);
                  if (c.modifiers.extraTopping) mods.push(dish.extraToppingLabel);

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => serveCustomer(c.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center gap-2.5 ${
                        c.id === hud.nearestServableId
                          ? 'bg-emerald-950/60 border-emerald-500'
                          : c.isVip
                          ? 'bg-purple-950/50 border-amber-500/60 hover:border-amber-400'
                          : 'bg-stone-950/70 border-stone-800 hover:border-stone-700'
                      }`}
                    >
                      <DishIcon dishId={c.dishId} size={32} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-xs">
                          <span className="font-display font-semibold text-stone-100 truncate">
                            {c.isVip ? `VIP · ${dish.shortNameTh}` : dish.shortNameTh}
                          </span>
                          <span className="text-stone-400 shrink-0">
                            {c.side === 'left' ? 'ฝั่งซ้าย' : 'ฝั่งขวา'}
                          </span>
                        </div>
                        {mods.length > 0 && (
                          <div className="text-xs text-amber-300 font-medium truncate mt-0.5">
                            {mods.join(' · ')}
                          </div>
                        )}
                        <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden mt-1.5">
                          <div
                            className={`h-full ${
                              pct > 50 ? 'bg-emerald-500' : pct > 25 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        {/* Center Column: Interactive 60fps Canal Canvas */}
        <main className="lg:col-span-6 relative min-h-[340px] flex items-center justify-center">
          <CanalCanvas
            worldRef={worldRef}
            isPaused={isPaused}
            onCanvasPointerDown={handleCanvasPointerDown}
            onCanvasPointerMove={handleCanvasPointerMove}
            onCanvasPointerUp={handleCanvasPointerUp}
          />

          {/* Top Floating Banner Alert (Rush Hour / VIP Error / Stock Warning) */}
          {hud.bannerAlert && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl bg-stone-950/92 border border-amber-400/80 text-amber-200 font-display font-semibold text-xs sm:text-sm shadow-xl text-center max-w-[90%]">
              {hud.bannerAlert}
            </div>
          )}

          {/* Long-tail Boat Warning Banner */}
          {hud.wavePhase === 'WARNING' && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-xl bg-rose-950/95 border border-rose-500 text-rose-100 font-display font-bold text-sm flex items-center gap-2 shadow-xl">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>ระวัง! เรือหางยาวกำลังแล่นผ่าน เตรียมกด [SPACE] ทรงตัว!</span>
            </div>
          )}

          {/* 1.5s Emergency Wave Brace Prompt */}
          {hud.wavePhase === 'IMPACT_WINDOW' && (
            <div className="absolute inset-x-0 bottom-6 z-30 flex justify-center px-4">
              <button
                type="button"
                onClick={handleBraceWave}
                className="w-full max-w-md bg-rose-600 hover:bg-rose-500 active:scale-95 text-white border-2 border-amber-300 rounded-2xl p-4 shadow-2xl transition-transform"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="font-display font-bold text-lg">
                    คลื่นซัด! กด [SPACE] ทรงตัว / จับหม้อ!
                  </span>
                  <span className="font-mono-num font-bold text-base text-amber-200">
                    {hud.waveTimer.toFixed(1)}s
                  </span>
                </div>
                <div className="w-full h-2.5 bg-rose-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-300"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.waveTimer / hud.waveMaxTimer) * 100))}%`,
                    }}
                  />
                </div>
              </button>
            </div>
          )}

          {/* Pause Overlay */}
          {isPaused && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-stone-950/75 backdrop-blur-xs rounded-xl">
              <div className="bg-stone-900 border border-stone-700 rounded-2xl p-6 text-center space-y-4 max-w-xs w-full mx-4 shadow-2xl">
                <h3 className="font-display text-2xl font-bold text-stone-50">พักการพายเรือ</h3>
                <p className="text-xs text-stone-400">
                  กด [Esc] หรือปุ่มเล่นต่อเพื่อกลับสู่คลองตลาดน้ำ
                </p>
                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-sm transition-colors"
                  >
                    เล่นต่อ
                  </button>
                  <button
                    type="button"
                    onClick={onQuitToMenu}
                    className="w-full py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-medium transition-colors"
                  >
                    กลับหน้าหลัก
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Column: Boat Kitchen, Tray & VIP Custom Modifiers */}
        <aside className="lg:col-span-3 flex flex-col gap-3 min-h-0">
          {/* Tray & Serve Action */}
          <div className="bg-stone-900/90 border border-stone-800 rounded-xl p-3.5 space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-display font-semibold text-sm text-stone-100">
                <Utensils className="w-4 h-4 text-amber-400" />
                <span>ถาดเสิร์ฟบนเรือ ({hud.tray.length}/2)</span>
              </div>
              <button
                type="button"
                onClick={clearTray}
                className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-rose-400 transition-colors"
                title="ล้างถาด [C]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>[C] เททิ้ง</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[0, 1].map((slotIdx) => {
                const item = hud.tray[slotIdx];
                if (!item) {
                  return (
                    <div
                      key={slotIdx}
                      className="h-16 rounded-lg border border-dashed border-stone-700 bg-stone-950/40 flex items-center justify-center text-xs text-stone-600"
                    >
                      ช่องว่าง {slotIdx + 1}
                    </div>
                  );
                }
                const dish = DISHES[item.dishId];
                const mods: string[] = [];
                if (item.modifiers.noGarnish) mods.push(dish.noGarnishLabel);
                if (item.modifiers.extraTopping) mods.push(dish.extraToppingLabel);

                return (
                  <div
                    key={item.id}
                    className="h-16 rounded-lg border border-amber-500/50 bg-stone-950/85 p-2 flex items-center gap-2"
                  >
                    <DishIcon dishId={item.dishId} size={30} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-display font-semibold text-stone-100 truncate">
                        {dish.shortNameTh}
                      </div>
                      <div className="text-[11px] text-amber-300 truncate">
                        {mods.length > 0 ? mods.join(' · ') : 'สูตรปกติ'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => serveCustomer()}
              disabled={!nearestCustomer || hud.tray.length === 0}
              className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm transition-all whitespace-nowrap ${
                nearestCustomer && hud.tray.length > 0
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-stone-800 text-stone-500 cursor-not-allowed'
              }`}
            >
              {nearestCustomer
                ? `[E] เสิร์ฟให้ ${nearestCustomer.customerTitle}`
                : 'พายเข้าใกล้ลูกค้าเพื่อเสิร์ฟ [E]'}
            </button>
          </div>

          {/* Kitchen Cooking Buttons + VIP Modifiers */}
          <div className="flex-1 min-h-0 bg-stone-900/90 border border-stone-800 rounded-xl p-3.5 flex flex-col justify-between gap-3 overflow-y-auto">
            <div className="space-y-2.5">
              <div className="text-xs font-display font-semibold text-stone-300">
                1. ปรับสูตรพิเศษ VIP (ก่อนหรือระหว่างปรุง)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleModifier('noGarnish')}
                  className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors text-left ${
                    prepModifiers.noGarnish
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-stone-950/70 border-stone-800 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <div className="font-mono-num text-[11px] text-amber-400">[Q] สูตรไม่ใส่</div>
                  <div className="truncate">ไม่ใส่ผัก/ถั่ว/หวานน้อย</div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleModifier('extraTopping')}
                  className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors text-left ${
                    prepModifiers.extraTopping
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-stone-950/70 border-stone-800 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <div className="font-mono-num text-[11px] text-amber-400">[R] สูตรเพิ่ม</div>
                  <div className="truncate">เพิ่มลูกชิ้น/ไข่/กะทิ</div>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-semibold text-stone-300">2. กดปรุงอาหาร (1-4)</span>
                {hud.cooking && (
                  <span className="text-amber-400 font-medium">
                    กำลังปรุง {DISHES[hud.cooking.dishId].shortNameTh}...
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {DISH_LIST.map((dish) => {
                  const stockLeft = hud.stock[dish.id];
                  const isDisabled = stockLeft <= 0 || hud.tray.length >= 2 || hud.cooking !== null;
                  return (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() => startCooking(dish.id)}
                      disabled={isDisabled}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-all ${
                        stockLeft <= 0
                          ? 'bg-rose-950/30 border-rose-900/60 text-stone-500 cursor-not-allowed'
                          : isDisabled
                          ? 'bg-stone-950/50 border-stone-800 text-stone-500 cursor-not-allowed'
                          : 'bg-stone-950/80 border-stone-700 hover:border-amber-400 hover:bg-stone-900 text-stone-100 active:scale-[0.98]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DishIcon dishId={dish.id} size={32} className="shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-semibold text-sm truncate">
                            [{dish.hotkey}] {dish.nameTh}
                          </div>
                          <div className="text-[11px] text-stone-400 truncate">
                            {dish.noGarnishLabel} · {dish.extraToppingLabel}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono-num shrink-0">
                        <div className="text-xs font-bold text-amber-400">{dish.basePrice}฿</div>
                        <div
                          className={`text-[11px] ${
                            stockLeft <= 1 ? 'text-rose-400 font-bold' : 'text-stone-400'
                          }`}
                        >
                          เหลือ {stockLeft}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-stone-800 text-[11px] text-stone-400 flex items-center justify-between gap-2">
              <span>พายเรือ: WASD / ลูกศร / คลิกน้ำ</span>
              <button
                type="button"
                onClick={onQuitToMenu}
                className="inline-flex items-center gap-1 text-stone-400 hover:text-stone-200 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>ออก</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
