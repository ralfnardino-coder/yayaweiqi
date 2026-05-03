/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Stone {
  Empty = 0,
  Black = 1,
  White = 2,
}

export type Point = { x: number; y: number };

export class GoGame {
  size: number;
  board: Stone[][];
  currentTurn: Stone;
  captures: { [key in Stone]: number };
  history: { board: Stone[][]; captures: { [key in Stone]: number }; currentTurn: Stone; koPoint: Point | null; forbiddenEaten: boolean[][] }[];
  moveRecord: { x: number; y: number; color: Stone }[]; // For serializing to local storage
  lastMove: Point | null;
  koPoint: Point | null; 
  forbiddenEaten: boolean[][]; 
  passCount: number;
  totalPlaced: number;
  gameOver: boolean;
  winner: Stone | null;

  constructor(size: number = 9) {
    this.size = size;
    this.board = Array(size).fill(0).map(() => Array(size).fill(Stone.Empty));
    this.currentTurn = Stone.Black;
    this.captures = { [Stone.Black]: 0, [Stone.White]: 0, [Stone.Empty]: 0 };
    this.history = [];
    this.moveRecord = [];
    this.lastMove = null;
    this.koPoint = null;
    this.forbiddenEaten = Array(size).fill(false).map(() => Array(size).fill(false));
    this.passCount = 0;
    this.totalPlaced = 0;
    this.gameOver = false;
    this.winner = null;
  }

  getGroups(color: Stone): Point[][] {
    const visited = Array(this.size).fill(false).map(() => Array(this.size).fill(false));
    const groups: Point[][] = [];
    for (let i = 0; i < this.size; i++) {
      for (let j = 0; j < this.size; j++) {
        if (this.board[i][j] === color && !visited[i][j]) {
          const group: Point[] = [];
          const queue: Point[] = [{ x: i, y: j }];
          visited[i][j] = true;
          while (queue.length > 0) {
            const { x, y } = queue.shift()!;
            group.push({ x, y });
            const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            for (const [dx, dy] of dirs) {
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && nx < this.size && ny >= 0 && ny < this.size &&
                  this.board[nx][ny] === color && !visited[nx][ny]) {
                visited[nx][ny] = true;
                queue.push({ x: nx, y: ny });
              }
            }
          }
          groups.push(group);
        }
      }
    }
    return groups;
  }

  getGroupLiberties(group: Point[]): Point[] {
    const libertySet = new Set<string>();
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const { x, y } of group) {
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < this.size && ny >= 0 && ny < this.size && this.board[nx][ny] === Stone.Empty) {
          libertySet.add(`${nx},${ny}`);
        }
      }
    }
    return Array.from(libertySet).map(s => {
      const [nx, ny] = s.split(',').map(Number);
      return { x: nx, y: ny };
    });
  }

  pass() {
    this.history.push({
      board: this.board.map(row => [...row]),
      captures: { ...this.captures },
      currentTurn: this.currentTurn,
      koPoint: this.koPoint,
      forbiddenEaten: this.forbiddenEaten.map(row => [...row])
    });
    this.passCount++;
    this.currentTurn = this.currentTurn === Stone.Black ? Stone.White : Stone.Black;
    this.lastMove = null;
    this.koPoint = null;
    if (this.passCount >= 2) {
      this.gameOver = true;
    }
  }

  isOccupancyReached(): boolean {
    const filled = this.board.flat().filter(s => s !== Stone.Empty).length;
    return (filled / (this.size * this.size)) >= 0.75;
  }

  placeStone(x: number, y: number, color: Stone, isSimulation = false): boolean {
    if (this.gameOver && !isSimulation) return false;
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return false;
    if (this.board[x][y] !== Stone.Empty) return false;
    if (this.forbiddenEaten[x][y]) return false; // RULE: cannot play on eaten points
    
    // Check Ko Rule
    if (this.koPoint && this.koPoint.x === x && this.koPoint.y === y) return false;

    const opponent = color === Stone.Black ? Stone.White : Stone.Black;
    const testBoard = this.board.map(row => [...row]);
    testBoard[x][y] = color;

    // Resolve Captures
    const capturedStones: Point[] = [];
    const oppGroups = this.getGroupsFromBoard(testBoard, opponent);
    for (const group of oppGroups) {
      if (this.getGroupLibertiesFromBoard(testBoard, group).length === 0) {
        capturedStones.push(...group);
      }
    }

    // Resolve captures on test board
    for (const p of capturedStones) testBoard[p.x][p.y] = Stone.Empty;

    // Check Suicide
    const myGroup = this.getGroupFromBoard(testBoard, x, y, color);
    if (myGroup && this.getGroupLibertiesFromBoard(testBoard, myGroup).length === 0) {
      return false; // Impossible unless capturing
    }

    if (!isSimulation) {
      this.history.push({
        board: this.board.map(row => [...row]),
        captures: { ...this.captures },
        currentTurn: this.currentTurn,
        koPoint: this.koPoint,
        forbiddenEaten: this.forbiddenEaten.map(row => [...row])
      });

      this.board[x][y] = color;
      this.moveRecord.push({ x, y, color }); // Record the move
      for (const p of capturedStones) {
        this.board[p.x][p.y] = Stone.Empty;
        this.forbiddenEaten[p.x][p.y] = true; // Mark as forbidden
        this.captures[color]++;
      }

      // Determine Ko Point
      if (capturedStones.length === 1) {
        const myGroupAfter = this.getGroupFromBoard(this.board, x, y, color);
        if (myGroupAfter?.length === 1 && this.getGroupLibertiesFromBoard(this.board, myGroupAfter).length === 1) {
          this.koPoint = capturedStones[0];
        } else {
          this.koPoint = null;
        }
      } else {
        this.koPoint = null;
      }

      this.lastMove = { x, y };
      this.totalPlaced++;
      this.passCount = 0;
      this.currentTurn = opponent;
    }

    return true;
  }

  // Private helpers to avoid side effects during simulation
  private getGroupsFromBoard(board: Stone[][], color: Stone): Point[][] {
    const visited = Array(this.size).fill(false).map(() => Array(this.size).fill(false));
    const groups: Point[][] = [];
    for (let i = 0; i < this.size; i++) {
      for (let j = 0; j < this.size; j++) {
        if (board[i][j] === color && !visited[i][j]) {
          const group: Point[] = [];
          const queue = [{x:i, y:j}];
          visited[i][j]=true;
          while(queue.length > 0){
            const {x, y} = queue.shift()!;
            group.push({x,y});
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            for(const [dx,dy] of dirs){
              const nx=x+dx,ny=y+dy;
              if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size&&board[nx][ny]===color&&!visited[nx][ny]){
                visited[nx][ny]=true;
                queue.push({x:nx,y:ny});
              }
            }
          }
          groups.push(group);
        }
      }
    }
    return groups;
  }

  private getGroupFromBoard(board: Stone[][], x: number, y: number, color: Stone) {
    const visited = Array(this.size).fill(false).map(() => Array(this.size).fill(false));
    const queue = [{x,y}];
    const group: Point[] = [];
    visited[x][y] = true;
    while(queue.length > 0){
      const curr = queue.shift()!;
      group.push(curr);
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for(const [dx,dy] of dirs){
        const nx=curr.x+dx,ny=curr.y+dy;
        if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size&&board[nx][ny]===color&&!visited[nx][ny]){
          visited[nx][ny]=true;
          queue.push({x:nx,y:ny});
        }
      }
    }
    return group;
  }

  private getGroupLibertiesFromBoard(board: Stone[][], group: Point[]) {
    const libs = new Set<string>();
    for(const {x,y} of group) {
      const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
      for(const [dx,dy] of dirs){
        const nx=x+dx,ny=y+dy;
        if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size&&board[nx][ny]===Stone.Empty) libs.add(`${nx},${ny}`);
      }
    }
    return Array.from(libs);
  }

  isBoardFull(): boolean {
    return this.board.flat().every(s => s !== Stone.Empty);
  }

  getStoneCounts(): { black: number; white: number } {
    const counts = { black: 0, white: 0 };
    this.board.flat().forEach(s => {
      if (s === Stone.Black) counts.black++;
      if (s === Stone.White) counts.white++;
    });
    return counts;
  }

  calculateChineseScore(): { black: number; white: number } {
    // Chinese Rule (子空皆地): Territory = Stones + Empty points surrounded by the color
    const visited = Array(this.size).fill(false).map(() => Array(this.size).fill(false));
    let blackScore = 0;
    let whiteScore = 3.75; // Pre-applied Komi for standard display if needed, but we'll return raw counts

    // We distinguish between the internal threshold and the raw count for display
    let bCount = 0;
    let wCount = 0;

    for (let i = 0; i < this.size; i++) {
        for (let j = 0; j < this.size; j++) {
            if (this.board[i][j] === Stone.Black) bCount++;
            else if (this.board[i][j] === Stone.White) wCount++;
            else if (!visited[i][j]) {
                // Find empty region
                const region: Point[] = [];
                const queue: Point[] = [{ x: i, y: j }];
                visited[i][j] = true;
                const boundaryColors = new Set<Stone>();

                while (queue.length > 0) {
                    const curr = queue.shift()!;
                    region.push(curr);
                    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
                    for(const [dx,dy] of dirs){
                        const nx=curr.x+dx,ny=curr.y+dy;
                        if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size){
                            if(this.board[nx][ny] === Stone.Empty && !visited[nx][ny]){
                                visited[nx][ny] = true;
                                queue.push({x:nx, y:ny});
                            } else if (this.board[nx][ny] !== Stone.Empty) {
                                boundaryColors.add(this.board[nx][ny]);
                            }
                        }
                    }
                }

                if (boundaryColors.size === 1) {
                    if (boundaryColors.has(Stone.Black)) bCount += region.length;
                    else if (boundaryColors.has(Stone.White)) wCount += region.length;
                }
            }
        }
    }
    return { black: bCount, white: wCount };
  }

  undo() {
    if (this.history.length === 0) return;
    const last = this.history.pop()!;
    this.moveRecord.pop();
    this.board = last.board.map(row => [...row]);
    this.captures = last.captures;
    this.currentTurn = last.currentTurn;
    this.koPoint = last.koPoint;
    this.forbiddenEaten = last.forbiddenEaten;
    this.lastMove = null;
    this.gameOver = false;
    this.passCount = 0;
  }

  getAllLegalMoves(color: Stone): Point[] {
    const moves: Point[] = [];
    for (let i = 0; i < this.size; i++) {
        for (let j = 0; j < this.size; j++) {
            if (this.placeStone(i, j, color, true)) moves.push({ x: i, y: j });
        }
    }
    return moves;
  }

  clone(): GoGame {
    const fresh = new GoGame(this.size);
    fresh.board = this.board.map(row => [...row]);
    fresh.currentTurn = this.currentTurn;
    fresh.captures = { ...this.captures };
    fresh.history = this.history.map(h => ({
      board: h.board.map(row => [...row]),
      captures: { ...h.captures },
      currentTurn: h.currentTurn,
      koPoint: h.koPoint ? { ...h.koPoint } : null,
      forbiddenEaten: h.forbiddenEaten.map(row => [...row])
    }));
    fresh.moveRecord = [...this.moveRecord];
    fresh.lastMove = this.lastMove ? { ...this.lastMove } : null;
    fresh.koPoint = this.koPoint ? { ...this.koPoint } : null;
    fresh.forbiddenEaten = this.forbiddenEaten.map(row => [...row]);
    fresh.passCount = this.passCount;
    fresh.totalPlaced = this.totalPlaced;
    fresh.gameOver = this.gameOver;
    fresh.winner = this.winner;
    return fresh;
  }
}
