import { GoGame, Stone, Point } from './goEngine';

export class WeiqiAI {
  game: GoGame;
  color: Stone;

  constructor(game: GoGame, color: Stone = Stone.White) {
    this.game = game;
    this.color = color;
  }

  getMove(): Point | null {
    const moves = this.game.getAllLegalMoves(this.color);
    if (moves.length === 0) return null;

    const opponent = this.color === Stone.Black ? Stone.White : Stone.Black;

    // 1. Capture priority
    for (const move of moves) {
      if (this.wouldCapture(move, this.color)) {
        return move;
      }
    }

    // 2. Defense priority (prevent own capture)
    for (const move of moves) {
      if (this.wouldSaveSelf(move, this.color)) {
        return move;
      }
    }

    // 3. Heuristic: Proximity to opponent (Aggressive play)
    let bestMove = moves[0];
    let maxAggression = -1;

    for (const move of moves) {
      let score = 0;
      const neighbors = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      
      for (const [dx, dy] of neighbors) {
        const nx = move.x + dx, ny = move.y + dy;
        if (nx >= 0 && nx < this.game.size && ny >= 0 && ny < this.game.size) {
          const adj = this.game.board[nx][ny];
          if (adj === opponent) score += 10; // Attack
          if (adj === this.color) score += 5; // Connect
        }
      }

      // Randomness to keep player interested
      score += Math.random() * 5;

      if (score > maxAggression) {
        maxAggression = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  private wouldCapture(move: Point, color: Stone): boolean {
    const opp = color === Stone.Black ? Stone.White : Stone.Black;
    const originalBoard = this.game.board.map(row => [...row]);
    
    // Simple simulation check
    this.game.board[move.x][move.y] = color;
    const oppGroups = this.game.getGroups(opp);
    let captured = false;
    for (const group of oppGroups) {
      if (this.game.getGroupLiberties(group).length === 0) {
        captured = true;
        break;
      }
    }
    
    this.game.board = originalBoard; // Revert
    return captured;
  }

  private wouldSaveSelf(move: Point, color: Stone): boolean {
    // Check if any currently vulnerable group would gain liberties
    const myGroups = this.game.getGroups(color);
    const atRisk = myGroups.find(g => this.game.getGroupLiberties(g).length === 1);
    
    if (!atRisk) return false;

    const originalBoard = this.game.board.map(row => [...row]);
    this.game.board[move.x][move.y] = color;
    const newGroup = this.game.getGroups(color).find(g => g.some(p => p.x === move.x && p.y === move.y));
    const saved = newGroup && this.game.getGroupLiberties(newGroup).length > 1;
    
    this.game.board = originalBoard;
    return !!saved;
  }
}
