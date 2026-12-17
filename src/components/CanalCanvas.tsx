import React, { useEffect, useRef } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DISHES, WHOLESALE_DOCK_ZONE } from '../data/marketData';
import {
  CookingTask,
  CustomerBoat,
  DishId,
  FloatingText,
  TrayItem,
  WaterRipple,
  WaveHazard,
} from '../types/game';

export interface RenderWorldState {
  timeElapsed: number;
  timeLeft: number;
  isRushHour: boolean;
  rushMix: number; // 0 to 1 smooth sunset transition
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    paddlePhase: number;
    tiltAngle: number;
    inWholesaleZone: boolean;
    targetPoint: { x: number; y: number } | null;
  };
  tray: TrayItem[];
  cooking: CookingTask | null;
  customers: CustomerBoat[];
  nearestServableId: string | null;
  waveHazard: WaveHazard;
  ripples: WaterRipple[];
  floatingTexts: FloatingText[];
}

interface CanalCanvasProps {
  worldRef: React.MutableRefObject<RenderWorldState>;
  isPaused: boolean;
  onCanvasPointerDown: (canalX: number, canalY: number) => void;
  onCanvasPointerMove: (canalX: number, canalY: number, isDown: boolean) => void;
  onCanvasPointerUp: () => void;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r1 = (a >> 16) & 255;
  const g1 = (a >> 8) & 255;
  const b1 = a & 255;
  const r2 = (b >> 16) & 255;
  const g2 = (b >> 8) & 255;
  const b2 = b & 255;
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const bl = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

function drawDishEmblem(ctx: CanvasRenderingContext2D, dishId: DishId, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  if (dishId === 'noodles') {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, 0);
    ctx.quadraticCurveTo(0, -r * 0.45, r * 0.55, 0);
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.18, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(r * 0.25, r * 0.15, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (dishId === 'padthai') {
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#BBF7D0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = '#FDBA74';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.15);
    ctx.quadraticCurveTo(0, -r * 0.4, r * 0.55, r * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(r * 0.22, -r * 0.15, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (dishId === 'mango') {
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#DCFCE7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FAFAF9';
    ctx.beginPath();
    ctx.arc(-r * 0.24, r * 0.08, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.ellipse(r * 0.24, 0, r * 0.35, r * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Thai iced tea cup
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.roundRect(-r * 0.5, -r * 0.65, r, r * 1.3, 3);
    ctx.fill();
    ctx.strokeStyle = '#FFEDD5';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFF7ED';
    ctx.fillRect(-r * 0.42, -r * 0.45, r * 0.84, r * 0.28);
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 0.25, -r * 0.9);
    ctx.lineTo(r * 0.05, r * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}

export const CanalCanvas: React.FC<CanalCanvasProps> = ({
  worldRef,
  isPaused,
  onCanvasPointerDown,
  onCanvasPointerMove,
  onCanvasPointerUp,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerDownRef = useRef(false);

  const getCanalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
    return { x, y };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const renderFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = CANVAS_WIDTH * dpr;
      const targetH = CANVAS_HEIGHT * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const w = worldRef.current;
      const t = w.timeElapsed;
      const rush = w.rushMix;

      // 1. Water gradient (shifts to golden-orange sunset during Rush Hour)
      const topColor = lerpColor('#0F5261', '#7C2D12', rush);
      const midColor = lerpColor('#0B3F4C', '#9A3412', rush);
      const botColor = lerpColor('#082F3A', '#451A03', rush);
      const waterGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      waterGrad.addColorStop(0, topColor);
      waterGrad.addColorStop(0.55, midColor);
      waterGrad.addColorStop(1, botColor);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Sunset shimmering reflection down the middle during Rush Hour
      if (rush > 0.05) {
        const sunGrad = ctx.createLinearGradient(CANVAS_WIDTH / 2 - 120, 0, CANVAS_WIDTH / 2 + 120, 0);
        sunGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
        sunGrad.addColorStop(0.5, `rgba(251, 191, 36, ${0.22 * rush})`);
        sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(100, 0, CANVAS_WIDTH - 200, CANVAS_HEIGHT);
      }

      // 2. Animated water current lines
      ctx.strokeStyle = rush > 0.4 ? 'rgba(254, 215, 170, 0.14)' : 'rgba(165, 243, 252, 0.11)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 18; i++) {
        const laneX = 115 + ((i * 33) % (CANVAS_WIDTH - 230));
        const speed = 42 + (i % 4) * 14;
        const offset = ((t * speed + i * 77) % (CANVAS_HEIGHT + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(laneX, offset);
        ctx.lineTo(laneX + Math.sin(t * 2 + i) * 3, offset + 28);
        ctx.stroke();
      }

      // 3. Left & Right Wooden Market Banks
      const bankW = 84;
      // Left bank
      ctx.fillStyle = '#3E2723';
      ctx.fillRect(0, 0, bankW, CANVAS_HEIGHT);
      ctx.fillStyle = '#5D4037';
      ctx.fillRect(bankW - 14, 0, 14, CANVAS_HEIGHT);
      // Right bank
      ctx.fillStyle = '#3E2723';
      ctx.fillRect(CANVAS_WIDTH - bankW, 0, bankW, CANVAS_HEIGHT);
      ctx.fillStyle = '#5D4037';
      ctx.fillRect(CANVAS_WIDTH - bankW, 0, 14, CANVAS_HEIGHT);

      // Wooden plank seams & warm lanterns
      for (let y = 20; y < CANVAS_HEIGHT; y += 44) {
        ctx.strokeStyle = 'rgba(28, 25, 23, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(bankW, y);
        ctx.moveTo(CANVAS_WIDTH - bankW, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }

      // Market awnings & lanterns along both banks
      for (let y = 45; y < CANVAS_HEIGHT - 30; y += 115) {
        // Left stall awning
        ctx.fillStyle = y % 230 === 45 ? '#B91C1C' : '#D97706';
        ctx.fillRect(8, y - 24, 54, 48);
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 1;
        ctx.strokeRect(8, y - 24, 54, 48);

        // Right stall awning
        ctx.fillStyle = y % 230 === 45 ? '#0F766E' : '#B45309';
        ctx.fillRect(CANVAS_WIDTH - 62, y - 24, 54, 48);
        ctx.strokeRect(CANVAS_WIDTH - 62, y - 24, 54, 48);

        // Hanging warm paper lanterns
        const lanternGlow = 0.5 + 0.35 * rush + 0.15 * Math.sin(t * 4 + y);
        ctx.fillStyle = `rgba(251, 191, 36, ${lanternGlow})`;
        ctx.beginPath();
        ctx.arc(bankW - 6, y + 32, 6.5, 0, Math.PI * 2);
        ctx.arc(CANVAS_WIDTH - bankW + 6, y + 32, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Wholesale Pier (ท่าน้ำร้านขายส่ง) at Top Center
      const pierX = WHOLESALE_DOCK_ZONE.xMin;
      const pierW = WHOLESALE_DOCK_ZONE.xMax - WHOLESALE_DOCK_ZONE.xMin;
      // Docking water zone highlight
      ctx.save();
      ctx.fillStyle = w.player.inWholesaleZone
        ? 'rgba(16, 185, 129, 0.25)'
        : 'rgba(16, 185, 129, 0.1)';
      ctx.strokeStyle = w.player.inWholesaleZone ? '#34D399' : 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = w.player.inWholesaleZone ? 2.5 : 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.roundRect(pierX, 46, pierW, WHOLESALE_DOCK_ZONE.yMax - 46, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Pier wooden structure
      ctx.fillStyle = '#451A03';
      ctx.fillRect(pierX + 16, 0, pierW - 32, 50);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(pierX + 20, 4, pierW - 40, 40);
      // Supply crates on pier
      ctx.fillStyle = '#D97706';
      ctx.fillRect(pierX + 34, 10, 26, 22);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(pierX + pierW - 60, 10, 26, 22);

      // Pier signage
      ctx.fillStyle = '#FEF3C7';
      ctx.font = '600 13px "Prompt", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ท่าน้ำร้านขายส่ง', CANVAS_WIDTH / 2, 23);
      ctx.fillStyle = w.player.inWholesaleZone ? '#6EE7B7' : '#A7F3D0';
      ctx.font = '500 11px "Sarabun", sans-serif';
      ctx.fillText(
        w.player.inWholesaleZone ? 'เทียบท่าแล้ว! กด [F] หรือปุ่มเติมของ' : 'พายมาเทียบท่าเพื่อเติมวัตถุดิบ',
        CANVAS_WIDTH / 2,
        40
      );

      // 5. Water Ripples & Click Waypoint
      for (const rp of w.ripples) {
        ctx.save();
        ctx.strokeStyle = rp.color || `rgba(186, 230, 253, ${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (w.player.targetPoint) {
        const tp = w.player.targetPoint;
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 10 + Math.sin(t * 8) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Wave Hazard Corridor & Long-tail Boat
      if (w.waveHazard.phase !== 'IDLE') {
        const centerX = CANVAS_WIDTH / 2;
        if (w.waveHazard.phase === 'WARNING') {
          const pulse = 0.2 + 0.15 * Math.sin(t * 16);
          ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
          ctx.fillRect(centerX - 48, 0, 96, CANVAS_HEIGHT);
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.7)';
          ctx.setLineDash([12, 10]);
          ctx.lineWidth = 2;
          ctx.strokeRect(centerX - 48, 4, 96, CANVAS_HEIGHT - 8);
          ctx.setLineDash([]);
        }

        // Long-tail boat sprite zooming down/up center lane
        const lbY = w.waveHazard.boatY;
        if (lbY > -110 && lbY < CANVAS_HEIGHT + 110) {
          ctx.save();
          ctx.translate(centerX, lbY);
          if (w.waveHazard.boatDir === -1) ctx.rotate(Math.PI);

          // Huge V-shaped wake waves
          ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-16, -24);
          ctx.lineTo(-140, -130);
          ctx.moveTo(16, -24);
          ctx.lineTo(140, -130);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(-22, -45);
          ctx.lineTo(-185, -170);
          ctx.moveTo(22, -45);
          ctx.lineTo(185, -170);
          ctx.stroke();

          // Long-tail hull
          ctx.fillStyle = '#0284C7';
          ctx.beginPath();
          ctx.moveTo(0, 48);
          ctx.quadraticCurveTo(18, 12, 12, -44);
          ctx.lineTo(-12, -44);
          ctx.quadraticCurveTo(-18, 12, 0, 48);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Colorful bow ribbons
          ctx.fillStyle = '#EC4899';
          ctx.fillRect(-5, 34, 4, 10);
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(1, 34, 4, 10);

          // Propeller shaft at back
          ctx.strokeStyle = '#E5E7EB';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -42);
          ctx.lineTo(0, -68);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 7. Drifting Customer Boats (Left & Right Lanes)
      for (const c of w.customers) {
        const bobY = Math.sin(t * 3.2 + c.bobPhase) * 2.5;
        const cx = c.x;
        const cy = c.y + bobY;
        const isNearest = w.nearestServableId === c.id;

        ctx.save();
        ctx.translate(cx, cy);

        // Proximity Serve Highlight Ring
        if (isNearest) {
          ctx.strokeStyle = c.isVip ? '#FBBF24' : '#34D399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 44, 56, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Boat shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(3, 5, 22, 40, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wooden boat hull
        ctx.fillStyle = c.isVip ? '#581C87' : c.boatHue;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.quadraticCurveTo(23, -15, 20, 28);
        ctx.quadraticCurveTo(0, 42, 0, 42);
        ctx.quadraticCurveTo(-20, 28, -23, -15);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c.isVip ? '#FBBF24' : '#D6D3D1';
        ctx.lineWidth = c.isVip ? 2.5 : 1.4;
        ctx.stroke();

        // Inner deck
        ctx.fillStyle = c.isVip ? '#7E22CE' : '#78350F';
        ctx.beginPath();
        ctx.ellipse(0, 2, 13, 25, 0, 0, Math.PI * 2);
        ctx.fill();

        // Customer figure (head + traditional hat / VIP crown)
        ctx.fillStyle = c.isVip ? '#FDE047' : '#F5D0A9';
        ctx.beginPath();
        ctx.arc(0, -8, 8.5, 0, Math.PI * 2);
        ctx.fill();
        if (c.isVip) {
          // Gold VIP Crown
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(-7, -14);
          ctx.lineTo(-4, -22);
          ctx.lineTo(0, -16);
          ctx.lineTo(4, -22);
          ctx.lineTo(7, -14);
          ctx.closePath();
          ctx.fill();
        } else {
          // Bamboo Ngob hat
          ctx.fillStyle = '#D6B88D';
          ctx.beginPath();
          ctx.ellipse(0, -11, 11, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Patience bar at bottom of boat
        const ratio = Math.max(0, Math.min(1, c.patience / c.maxPatience));
        ctx.fillStyle = 'rgba(28, 25, 23, 0.85)';
        ctx.fillRect(-20, 44, 40, 6);
        ctx.fillStyle = ratio > 0.5 ? '#10B981' : ratio > 0.25 ? '#F59E0B' : '#EF4444';
        ctx.fillRect(-19, 45, 38 * ratio, 4);

        ctx.restore();

        // Order Bubble positioned toward center canal so never clipped
        const bubbleOffsetX = c.side === 'left' ? 76 : -76;
        const bx = cx + bubbleOffsetX;
        const by = cy - 6;
        const dish = DISHES[c.dishId];
        const hasMod = c.modifiers.noGarnish || c.modifiers.extraTopping;
        const bw = hasMod ? 106 : 92;
        const bh = hasMod ? 52 : 38;

        ctx.save();
        ctx.fillStyle = c.isVip ? '#2E1065' : '#FFFBF2';
        ctx.strokeStyle = c.isVip ? '#FBBF24' : '#78350F';
        ctx.lineWidth = c.isVip ? 2 : 1.5;
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
        ctx.fill();
        ctx.stroke();

        drawDishEmblem(ctx, c.dishId, bx - bw / 2 + 18, by - (hasMod ? 6 : 0), 12);

        ctx.fillStyle = c.isVip ? '#FEF08A' : '#1C1917';
        ctx.font = '600 11.5px "Prompt", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(dish.shortNameTh, bx - bw / 2 + 34, by - (hasMod ? 3 : -4));

        if (c.isVip) {
          ctx.fillStyle = '#FBBF24';
          ctx.font = '700 9.5px "Prompt", sans-serif';
          ctx.fillText('VIP x3', bx - bw / 2 + 34, by - 14);
        }

        if (hasMod) {
          const modParts: string[] = [];
          if (c.modifiers.noGarnish) modParts.push(dish.noGarnishLabel);
          if (c.modifiers.extraTopping) modParts.push(dish.extraToppingLabel);
          ctx.fillStyle = c.isVip ? '#FDBA74' : '#B45309';
          ctx.font = '600 9.5px "Sarabun", sans-serif';
          ctx.fillText(modParts.join(' · '), bx - bw / 2 + 8, by + 17);
        }
        ctx.restore();
      }

      // 8. Player Sampan Boat
      {
        const p = w.player;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle + p.tiltAngle);

        // Boat shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(3, 5, 22, 42, 0, 0, Math.PI * 2);
        ctx.fill();

        // Animated paddles left & right
        const paddleSwing = Math.sin(p.paddlePhase) * 10;
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-16, 4);
        ctx.lineTo(-32, 10 + paddleSwing);
        ctx.moveTo(16, 4);
        ctx.lineTo(32, 10 - paddleSwing);
        ctx.stroke();

        // Paddle blades
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.ellipse(-34, 11 + paddleSwing, 4, 7, 0.2, 0, Math.PI * 2);
        ctx.ellipse(34, 11 - paddleSwing, 4, 7, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Main teak hull
        ctx.fillStyle = '#92400E';
        ctx.beginPath();
        ctx.moveTo(0, -42);
        ctx.quadraticCurveTo(22, -16, 18, 32);
        ctx.quadraticCurveTo(0, 44, 0, 44);
        ctx.quadraticCurveTo(-18, 32, -22, -16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner wood deck
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.ellipse(0, 2, 12, 26, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cooking soup pot at stern
        ctx.fillStyle = '#A8A29E';
        ctx.beginPath();
        ctx.arc(0, 18, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = w.cooking ? '#F97316' : '#57534E';
        ctx.beginPath();
        ctx.arc(0, 18, 6, 0, Math.PI * 2);
        ctx.fill();

        // Vendor figure wearing traditional Ngob hat
        ctx.fillStyle = '#14B8A6';
        ctx.beginPath();
        ctx.arc(0, 3, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.ellipse(0, 2, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Tray dishes visible at bow of boat!
        if (w.tray.length > 0) {
          drawDishEmblem(ctx, w.tray[0].dishId, w.tray.length === 2 ? -7 : 0, -18, 8);
        }
        if (w.tray.length > 1) {
          drawDishEmblem(ctx, w.tray[1].dishId, 7, -18, 8);
        }

        ctx.restore();

        // Cooking Progress Arc above player boat
        if (w.cooking) {
          const pct = Math.min(1, w.cooking.elapsed / w.cooking.duration);
          ctx.save();
          ctx.fillStyle = 'rgba(28, 25, 23, 0.85)';
          ctx.beginPath();
          ctx.roundRect(p.x - 28, p.y - 58, 56, 10, 5);
          ctx.fill();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.roundRect(p.x - 26, p.y - 56, 52 * pct, 6, 3);
          ctx.fill();
          ctx.restore();
        }
      }

      // 9. Floating Score & Feedback Texts
      for (const ft of w.floatingTexts) {
        const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 14px "Prompt", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(12, 10, 9, 0.9)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 10. Paused veil
      if (isPaused) {
        ctx.fillStyle = 'rgba(12, 10, 9, 0.55)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      ctx.restore();
      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [worldRef, isPaused]);

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        pointerDownRef.current = true;
        const { x, y } = getCanalCoords(e);
        onCanvasPointerDown(x, y);
      }}
      onPointerMove={(e) => {
        const { x, y } = getCanalCoords(e);
        onCanvasPointerMove(x, y, pointerDownRef.current);
      }}
      onPointerUp={() => {
        pointerDownRef.current = false;
        onCanvasPointerUp();
      }}
      onPointerLeave={() => {
        pointerDownRef.current = false;
        onCanvasPointerUp();
      }}
      className="w-full h-full object-contain rounded-xl border border-stone-800 shadow-2xl cursor-pointer touch-none select-none bg-stone-950"
      aria-label="พื้นที่คลองตลาดน้ำ ใช้ลูกศรหรือคลิกเพื่อพายเรือ"
    />
  );
};
