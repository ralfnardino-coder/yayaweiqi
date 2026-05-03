import React, { useEffect, useRef } from 'react';
import { GoGame, Stone } from '../lib/goEngine';

interface BoardProps {
  game: GoGame;
  onMove: (x: number, y: number) => void;
  disabled?: boolean;
  highlightPoint?: { x: number, y: number } | null;
}

export const WeiqiBoard: React.FC<BoardProps> = ({ game, onMove, disabled, highlightPoint }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    draw();
  }, [game]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = game.size;
    const padding = 40;
    const width = canvas.width;
    const cellSize = (width - padding * 2) / (size - 1);

    ctx.clearRect(0, 0, width, width);

    // Board Background with texture feel
    ctx.fillStyle = '#fceeca';
    ctx.roundRect(0, 0, width, width, 16);
    ctx.fill();
    ctx.strokeStyle = '#d4b483';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Grid
    ctx.strokeStyle = '#b58b5b';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < size; i++) {
      // Horizontal
      ctx.beginPath();
      ctx.moveTo(padding, padding + i * cellSize);
      ctx.lineTo(width - padding, padding + i * cellSize);
      ctx.stroke();

      // Vertical
      ctx.beginPath();
      ctx.moveTo(padding + i * cellSize, padding);
      ctx.lineTo(padding + i * cellSize, width - padding);
      ctx.stroke();
    }

    // Star points for 9/13/19
    const starPoints = size === 9 ? [[2, 2], [6, 6], [2, 6], [6, 2], [4, 4]] : 
                      size === 13 ? [[3, 3], [9, 9], [3, 9], [9, 3], [6, 6]] : 
                      size === 19 ? [[3, 3], [3, 9], [3, 15], [9, 3], [9, 9], [9, 15], [15, 3], [15, 9], [15, 15]] : [];
    
    ctx.fillStyle = '#b58b5b';
    starPoints.forEach(([r, c]) => {
      ctx.beginPath();
      ctx.arc(padding + c * cellSize, padding + r * cellSize, size === 19 ? 3 : 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Stones
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const stone = game.board[i][j];
        if (stone !== Stone.Empty) {
          // Highlight winner stones
          const isWinner = game.winner === stone;
          drawStone(ctx, i, j, stone, padding, cellSize, isWinner);
        }

        // Forbidden marker (Captured points)
        if (game.forbiddenEaten[i][j]) {
          ctx.strokeStyle = 'rgba(255, 100, 100, 0.4)';
          ctx.lineWidth = 2;
          const px = padding + j * cellSize;
          const py = padding + i * cellSize;
          const s = 6;
          ctx.beginPath();
          ctx.moveTo(px - s, py - s);
          ctx.lineTo(px + s, py + s);
          ctx.moveTo(px + s, py - s);
          ctx.lineTo(px - s, py + s);
          ctx.stroke();
        }

        // Ko point marker
        if (game.koPoint && game.koPoint.x === i && game.koPoint.y === j) {
          ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
          ctx.lineWidth = 1;
          ctx.strokeRect(padding + j * cellSize - 4, padding + i * cellSize - 4, 8, 8);
        }
      }
    }

    // Last move marker
    if (game.lastMove) {
      ctx.strokeStyle = game.board[game.lastMove.x][game.lastMove.y] === Stone.Black ? '#fff' : '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(padding + game.lastMove.y * cellSize, padding + game.lastMove.x * cellSize, cellSize * 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Success Highlight
    if (highlightPoint) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(padding + highlightPoint.y * cellSize, padding + highlightPoint.x * cellSize, cellSize * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.3)'; // Emerald-500 with opacity
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.restore();
    }
  };

  const drawStone = (ctx: CanvasRenderingContext2D, r: number, c: number, stone: Stone, padding: number, cellSize: number, highlight?: boolean) => {
    const x = padding + c * cellSize;
    const y = padding + r * cellSize;
    const radius = cellSize * 0.45;

    // Shadow
    ctx.shadowBlur = highlight ? 25 : 10;
    ctx.shadowColor = highlight ? 'rgba(255, 215, 0, 0.8)' : 'rgba(0,0,0,0.3)';
    ctx.shadowOffsetY = highlight ? 0 : 4;

    const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.1, x, y, radius);
    if (stone === Stone.Black) {
      gradient.addColorStop(0, '#444');
      gradient.addColorStop(1, '#111');
    } else {
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(1, '#ddd');
    }

    if (highlight) {
        ctx.beginPath();
        ctx.arc(x, y, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd700'; // Gold glow for winner
        ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Reset shadow
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  };

  const handleClick = (e: React.MouseEvent) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;

    const padding = 40;
    const cellSize = (canvas.width - padding * 2) / (game.size - 1);

    const col = Math.round((x - padding) / cellSize);
    const row = Math.round((y - padding) / cellSize);

    if (row >= 0 && row < game.size && col >= 0 && col < game.size) {
      onMove(row, col);
    }
  };

  return (
    <div className="relative group cursor-pointer overflow-hidden rounded-2xl paper-shadow border-4 border-[#ffefc0]">
      <canvas
        ref={canvasRef}
        width={600}
        height={600}
        onClick={handleClick}
        className="w-full h-auto aspect-square"
      />
    </div>
  );
};
