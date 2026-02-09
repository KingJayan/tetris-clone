import Phaser from 'phaser';
import { EventBus } from '../EventBus';

//board geom
const COLS = 10;
const VISIBLE_ROWS = 20;
const BUFFER_ROWS = 0;
const ROWS = VISIBLE_ROWS + BUFFER_ROWS;

// 16 frames init ~260ms, 6 frames repeat ~100ms
const DAS = 267;
const ARR = 100;

const SOFT_DROP_INTERVAL = 100;

// appearance+entry delay ~14 frames ~= 233 ms
const ARE_DELAY = 233;

// q length
const QUEUE_LENGTH = 5;

// level cycling
const LEVEL_PALETTES = [
    ['#0058F8', '#3CBCFC', '#FCFCFC'], // 0  blue
    ['#00A800', '#B8F818', '#FCFCFC'], // 1  green
    ['#D800CC', '#F878F8', '#FCFCFC'], // 2  purple
    ['#0058F8', '#58D854', '#FCFCFC'], // 3  blue / green
    ['#E40058', '#58D854', '#FCFCFC'], // 4  red / green
    ['#58D854', '#6888FC', '#FCFCFC'], // 5  green / blue
    ['#F83800', '#A4E4FC', '#FCFCFC'], // 6  red / cyan
    ['#6644FC', '#E40058', '#FCFCFC'], // 7  purple / red
    ['#0058F8', '#E40058', '#FCFCFC'], // 8  blue / red
    ['#F83800', '#F87858', '#FCFCFC'], // 9  red / salmon
];

//piece to color spot dict
const PIECE_SLOT = { T: 0, J: 0, Z: 0, O: 1, S: 1, L: 1, I: 2 };

function getPieceColor(type, level) {
    return LEVEL_PALETTES[level % 10][PIECE_SLOT[type]];
}

// shapes and rotations, spawning
const SHAPES = {
    I: [
        [[-1, 0], [0, 0], [1, 0], [2, 0]],
        [[0, -1], [0, 0], [0, 1], [0, 2]],
        [[-1, 0], [0, 0], [1, 0], [2, 0]],
        [[0, -1], [0, 0], [0, 1], [0, 2]],
    ],
    J: [
        [[-1, -1], [-1, 0], [0, 0], [1, 0]],
        [[0, -1], [1, -1], [0, 0], [0, 1]],
        [[-1, 0], [0, 0], [1, 0], [1, 1]],
        [[0, -1], [0, 0], [-1, 1], [0, 1]],
    ],
    L: [
        [[-1, 0], [0, 0], [1, 0], [1, -1]],
        [[0, -1], [0, 0], [0, 1], [1, 1]],
        [[-1, 1], [-1, 0], [0, 0], [1, 0]],
        [[-1, -1], [0, -1], [0, 0], [0, 1]],
    ],
    O: [
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
    ],
    S: [
        [[0, 0], [1, 0], [-1, 1], [0, 1]],
        [[0, -1], [0, 0], [1, 0], [1, 1]],
        [[0, 0], [1, 0], [-1, 1], [0, 1]],
        [[0, -1], [0, 0], [1, 0], [1, 1]],
    ],
    Z: [
        [[-1, 0], [0, 0], [0, 1], [1, 1]],
        [[1, -1], [1, 0], [0, 0], [0, 1]],
        [[-1, 0], [0, 0], [0, 1], [1, 1]],
        [[1, -1], [1, 0], [0, 0], [0, 1]],
    ],
    T: [
        [[-1, 0], [0, 0], [1, 0], [0, -1]],
        [[0, -1], [0, 0], [0, 1], [1, 0]],
        [[-1, 0], [0, 0], [1, 0], [0, 1]],
        [[0, -1], [0, 0], [0, 1], [-1, 0]],
    ],
};

// gravity
const NES_GRAVITY = [
    800, 717, 633, 550, 467, 383, 300, 217, 133, 100,  // 0-9
    83, 83, 83, 67, 67, 67, 50, 50, 50, 33,            // 10-19
    33, 33, 33, 33, 33, 33, 33, 33, 33, 17,            // 20-29 (29 = killscreen)
];

function getGravity(level) {
    if (level >= NES_GRAVITY.length) return 17;
    return NES_GRAVITY[level];
}

// NES scoring (base × (level + 1))
const NES_LINE_SCORE = { 1: 40, 2: 100, 3: 300, 4: 1200 };

//main game scene


export class Game extends Phaser.Scene {
    constructor() {
        super('Game');
    }

    /*bootstrap */

    init() {
        this.highScore = this.loadHighScore();
        this.fxTexts = [];
        this.resetGame(true);
    }

    create() {
        this.cameras.main.setBackgroundColor('#0a0e1a');
        this.boardGraphics = this.add.graphics();
        this.gridGraphics = this.add.graphics();
        this.uiGraphics = this.add.graphics();
        this.fxTexts = [];

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys({
            Z: Phaser.Input.Keyboard.KeyCodes.Z,
            X: Phaser.Input.Keyboard.KeyCodes.X,
            C: Phaser.Input.Keyboard.KeyCodes.C,
            SHIFT: Phaser.Input.Keyboard.KeyCodes.SHIFT,
            SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
            ENTER: Phaser.Input.Keyboard.KeyCodes.ENTER,
        });

        this.input.keyboard.on('keydown', this.handleKeyDown, this);

        // Auto-pause on window blur
        this._onBlur = () => { if (this.state === 'playing') this.pauseGame(); };
        window.addEventListener('blur', this._onBlur);

        EventBus.emit('current-scene-ready', this);
        EventBus.on('tetris:restart', this.resetGame, this);
        EventBus.on('tetris:start', this.startGame, this);
        EventBus.on('tetris:unpause', this.unpauseGame, this);
        this.events.on('shutdown', () => {
            EventBus.off('tetris:restart', this.resetGame, this);
            EventBus.off('tetris:start', this.startGame, this);
            EventBus.off('tetris:unpause', this.unpauseGame, this);
            window.removeEventListener('blur', this._onBlur);
        });
    }

    /*state and persistence */

    createEmptyBoard() {
        return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    }

    loadHighScore() {
        const stored =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem('tetris:highscore')
                : null;
        if (!stored) return { score: 0, level: 0 };
        try {
            const p = JSON.parse(stored);
            return { score: p.score || 0, level: p.level || 0 };
        } catch {
            return { score: 0, level: 0 };
        }
    }

    saveHighScore(score, level) {
        this.highScore.score = Math.max(this.highScore.score, score);
        this.highScore.level = Math.max(this.highScore.level, level);
        if (typeof localStorage !== 'undefined')
            localStorage.setItem(
                'tetris:highscore',
                JSON.stringify(this.highScore)
            );
        EventBus.emit('tetris:highscore', this.highScore);
    }

    resetGame = (cold = false) => {
        this.board = this.createEmptyBoard();
        this.queue = [];
        this.lastPiece = null; //randomiser history
        this.hold = null;
        this.holdUsed = false;
        this.active = null;
        this.ghostY = 0;
        this.gravityTimer = 0;
        this.dropInterval = getGravity(0);
        this.lineClearAnim = null;
        this.pendingClear = null;
        this.areTimer = 0;
        this.areActive = false;
        this.state = 'ready';

        if (!this.fxTexts) this.fxTexts = [];
        this.fxTexts.forEach((t) => t.destroy());
        this.fxTexts = [];

        this.stats = {
            score: 0,
            level: 0, //lvl 0 start
            lines: 0,
            pieceCounts: { I: 0, J: 0, L: 0, O: 0, S: 0, T: 0, Z: 0 },
        };

        this.inputState = { shiftDir: 0, das: 0, arr: 0 };

        this.ensureQueue();
        this.emitStats();
        this.emitState();
        EventBus.emit('tetris:highscore', this.highScore);
        if (!cold) this.draw();
    };

    startGame = () => {
        if (this.state === 'playing') return;
        this.state = 'playing';
        this.spawnPiece();
        this.gravityTimer = this.dropInterval; //immediat first tick
        this.emitState();
    };
    pauseGame = () => {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        this.emitState();
    };

    unpauseGame = () => {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        this.emitState();
    };
    endGame() {
        if (this.state === 'topout') return;
        this.state = 'topout';
        this.saveHighScore(this.stats.score, this.stats.level);
        this.emitState();
        EventBus.emit('tetris:gameover', {
            score: this.stats.score,
            level: this.stats.level,
            lines: this.stats.lines,
            highScore: this.highScore.score,
            highLevel: this.highScore.level,
        });
    }

    emitState() {
        EventBus.emit('tetris:state', this.state);
    }

    emitStats() {
        EventBus.emit('tetris:stats', {
            score: this.stats.score,
            level: this.stats.level,
            lines: this.stats.lines,
            hold: this.hold,
            canHold: !this.holdUsed,
            queue: this.queue.slice(0, QUEUE_LENGTH),
            pieceCounts: { ...this.stats.pieceCounts },
            highScore: this.highScore.score,
        });
    }

    /*randomiser (history-1, single re-roll) */

    nesRandom() {
        const pieces = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
        let pick = pieces[Math.floor(Math.random() * pieces.length)];
        if (pick === this.lastPiece) {
            pick = pieces[Math.floor(Math.random() * pieces.length)];
        }
        this.lastPiece = pick;
        return pick;
    }

    ensureQueue() {
        while (this.queue.length < QUEUE_LENGTH) {
            this.queue.push(this.nesRandom());
        }
    }

    /*spawn and hold */

    spawnPiece() {
        this.ensureQueue();
        const type = this.queue.shift();
        this.ensureQueue();
        this.stats.pieceCounts[type]++;
        this.active = { type, rotation: 0, x: 4, y: 0 };
        this.holdUsed = false;
        this.updateGhost();
        if (!this.canOccupy(this.active, 0, 0, 0)) {
            this.endGame();
        }
    }

    holdPiece() {
        if (this.holdUsed || !this.active || this.state !== 'playing') return;
        const cur = this.active.type;
        if (this.hold) {
            this.active = { type: this.hold, rotation: 0, x: 4, y: 0 };
            if (!this.canOccupy(this.active, 0, 0, 0)) {
                this.endGame();
                return;
            }
        } else {
            this.active = null;
            this.spawnPiece();
        }
        this.hold = cur;
        this.holdUsed = true;
        if (this.state !== 'topout') {
            this.updateGhost();
            this.emitStats();
        }
    }

    /*input */

    handleKeyDown(event) {
        if (
            this.state === 'ready' &&
            (event.code === 'Space' || event.code === 'Enter')
        ) {
            this.startGame();
            return;
        }
        // Pause / unpause
        if (event.code === 'KeyP' || event.code === 'Escape') {
            if (this.state === 'playing') { this.pauseGame(); return; }
            if (this.state === 'paused') { this.unpauseGame(); return; }
        }
        if (this.state !== 'playing' || !this.active) return;
        switch (event.code) {
            case 'ArrowUp':
            case 'KeyX':
                this.rotate(1);
                break;
            case 'KeyZ':
                this.rotate(-1);
                break;
            case 'Space':
                event.preventDefault();
                this.hardDrop();
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
            case 'KeyC':
                this.holdPiece();
                break;
        }
    }

    /*movement and rotation */

    rotate(dir) {
        if (!this.active) return;
        const next = (this.active.rotation + dir + 4) % 4;
        // if the new orientation collides, rot fails
        if (this.canOccupy(this.active, next, 0, 0)) {
            this.active.rotation = next;
            this.updateGhost();
        }
    }

    tryMove(dx, dy) {
        if (!this.active) return false;
        if (this.canOccupy(this.active, this.active.rotation, dx, dy)) {
            this.active.x += dx;
            this.active.y += dy;
            this.updateGhost();
            return true;
        }
        return false;
    }

    canOccupy(piece, rotation, ox, oy) {
        for (const [bx, by] of SHAPES[piece.type][rotation]) {
            const x = piece.x + bx + ox;
            const y = piece.y + by + oy;
            if (x < 0 || x >= COLS || y >= ROWS) return false;
            if (y >= 0 && this.board[y][x]) return false;
        }
        return true;
    }

    /*upd loop */

    update(_, delta) {
        if (this.state !== 'playing') {
            this.draw();
            return;
        }

        //appearance adn entry delay ARE
        if (this.areActive) {
            this.areTimer += delta;
            this.chargeDAS(delta); // DAS charges during ARE
            if (this.areTimer >= ARE_DELAY) {
                this.areActive = false;
                this.areTimer = 0;
                this.spawnPiece();
                this.applyDASShift();
                this.emitStats();
            }
            this.updateFx(delta);
            this.draw();
            return;
        }

        //anim for line clear
        if (this.lineClearAnim) {
            this.lineClearAnim.timer += delta;
            if (
                this.lineClearAnim.phase === 'flash' &&
                this.lineClearAnim.timer >= 120
            ) {
                this.lineClearAnim.phase = 'wipe';
                this.lineClearAnim.timer = 0;
            } else if (
                this.lineClearAnim.phase === 'wipe' &&
                this.lineClearAnim.timer >= 160
            ) {
                this.finishLineClear();
            }
            this.chargeDAS(delta); // DAS charges during line clear
            this.updateFx(delta);
            this.draw();
            return;
        }

        this.handleHorizontal(delta);
        this.applyGravity(delta);
        this.updateFx(delta);
        this.draw();
    }

    /** Charge DAS without moving */
    chargeDAS(delta) {
        const left = this.cursors.left.isDown;
        const right = this.cursors.right.isDown;
        let desired = 0;
        if (left && !right) desired = -1;
        if (right && !left) desired = 1;

        if (desired === 0) {
            this.inputState = { shiftDir: 0, das: 0, arr: 0 };
            return;
        }
        if (this.inputState.shiftDir !== desired) {
            this.inputState.shiftDir = desired;
            this.inputState.das = 0;
            this.inputState.arr = 0;
        }
        this.inputState.das += delta;
    }

    // apply any pre-charged DAS shift to the newly spawned pioece
    applyDASShift() {
        if (!this.active || this.inputState.shiftDir === 0) return;
        if (this.inputState.das >= DAS) {
            this.tryMove(this.inputState.shiftDir, 0);
        }
    }

    handleHorizontal(delta) {
        const left = this.cursors.left.isDown;
        const right = this.cursors.right.isDown;
        let desired = 0;
        if (left && !right) desired = -1;
        if (right && !left) desired = 1;

        if (desired === 0) {
            this.inputState = { shiftDir: 0, das: 0, arr: 0 };
            return;
        }

        if (!this.inputState || this.inputState.shiftDir === 0) {
            this.inputState = { shiftDir: desired, das: 0, arr: 0 };
            this.tryMove(desired, 0);
            return;
        }

        if (this.inputState.shiftDir !== desired) {
            this.inputState.shiftDir = desired;
            this.inputState.das = 0;
            this.inputState.arr = 0;
            this.tryMove(desired, 0);
            return;
        }

        this.inputState.das += delta;
        if (this.inputState.das >= DAS) {
            this.inputState.arr += delta;
            while (this.inputState.arr >= ARR) {
                if (!this.tryMove(desired, 0)) break;
                this.inputState.arr -= ARR;
            }
        }
    }

    applyGravity(delta) {
        if (!this.active) return;
        const soft = this.cursors.down.isDown;

        const interval = soft ? SOFT_DROP_INTERVAL : this.dropInterval;

        this.gravityTimer += delta;
        if (this.gravityTimer >= interval) {
            const steps = Math.floor(this.gravityTimer / interval);
            this.gravityTimer -= steps * interval;
            for (let i = 0; i < steps; i++) {
                if (!this.tryMove(0, 1)) {
                    this.lockPiece();
                    return;
                } else if (soft) {
                    this.stats.score += 1; 
                }
            }
        }
    }

    hardDrop() {
        if (!this.active) return;
        let dist = 0;
        while (this.canOccupy(this.active, this.active.rotation, 0, dist + 1))
            dist++;
        if (dist > 0) {
            this.active.y += dist;
            this.stats.score += dist * 2;
        }
        this.lockPiece();
    }

    isGrounded() {
        return (
            this.active &&
            !this.canOccupy(this.active, this.active.rotation, 0, 1)
        );
    }

    /* locking / clearing /scorin g */

    lockPiece() {
        this.mergeActive();
        if (this.state === 'topout') {
            this.active = null;
            this.emitStats();
            this.endGame();
            return;
        }

        const fullRows = this.findFullRows();
        this.scoreLines(fullRows.length);
        this.active = null;

        if (fullRows.length > 0) {
            this.lineClearAnim = {
                rows: fullRows,
                timer: 0,
                isTetris: fullRows.length === 4,
                phase: 'flash',
            };
            this.pendingClear = fullRows;
            if (fullRows.length === 4)
                this.spawnFxText('TETRIS!', '#FCFCFC');
        } else {
            this.areActive = true;
            this.areTimer = 0;
        }

        this.emitStats();
    }

    mergeActive() {
        const offsets = SHAPES[this.active.type][this.active.rotation];
        for (const [ox, oy] of offsets) {
            const x = this.active.x + ox;
            const y = this.active.y + oy;
            if (y >= 0 && y < ROWS && x >= 0 && x < COLS)
                this.board[y][x] = this.active.type;
        }
        if (offsets.some(([ox, oy]) => this.active.y + oy < 0))
            this.state = 'topout';
    }

    findFullRows() {
        const rows = [];
        for (let y = 0; y < ROWS; y++)
            if (this.board[y].every(Boolean)) rows.push(y);
        return rows;
    }

    finishLineClear() {
        if (!this.pendingClear) return;
        const sorted = [...this.pendingClear].sort((a, b) => a - b);
        for (const row of sorted) {
            this.board.splice(row, 1);
            this.board.unshift(Array(COLS).fill(null));
        }
        this.pendingClear = null;
        this.lineClearAnim = null;
        if (this.state !== 'topout') {
            this.areActive = true;
            this.areTimer = 0;
            this.emitStats();
        }
    }

    scoreLines(count) {
        if (count === 0) return;

        // NES scoring: base × (level + 1)
        const base = NES_LINE_SCORE[count] || 0;
        this.stats.score += base * (this.stats.level + 1);
        this.stats.lines += count;

        const newLevel = Math.floor(this.stats.lines / 10);
        this.stats.level = newLevel;
        this.dropInterval = getGravity(this.stats.level);
    }

    /* rendering */

    getTileSize() {
        const aw = this.scale.width - 64;
        const ah = this.scale.height - 64;
        const byH = ah / VISIBLE_ROWS;
        const byW = aw / (COLS + 5);
        return Math.floor(Math.max(18, Math.min(byH, byW)));
    }

    draw() {
        const tile = this.getTileSize();
        const boardW = tile * COLS;
        const boardH = tile * VISIBLE_ROWS;
        const laneW = tile * 5;
        const totalW = boardW + laneW + 32;
        const ox = Math.floor((this.scale.width - totalW) / 2);
        const oy = Math.floor((this.scale.height - boardH) / 2);
        const level = this.stats.level;

        this.boardGraphics.clear();
        this.gridGraphics.clear();
        this.uiGraphics.clear();

        //bev border
        this.boardGraphics.fillStyle(0x111728, 1);
        this.boardGraphics.fillRect(ox - 6, oy - 6, boardW + 12, boardH + 12);
        this.boardGraphics.lineStyle(2, 0x3d4e7a, 1);
        this.boardGraphics.strokeRect(ox - 6, oy - 6, boardW + 12, boardH + 12);

        //board bg
        this.boardGraphics.fillStyle(0x060810, 1);
        this.boardGraphics.fillRect(ox, oy, boardW, boardH);

        //gridlines
        this.gridGraphics.lineStyle(1, 0x1a2240, 0.35);
        for (let c = 1; c < COLS; c++)
            this.gridGraphics.lineBetween(
                ox + c * tile,
                oy,
                ox + c * tile,
                oy + boardH
            );
        for (let r = 1; r < VISIBLE_ROWS; r++)
            this.gridGraphics.lineBetween(
                ox,
                oy + r * tile,
                ox + boardW,
                oy + r * tile
            );

        const drawBlock = (x, y, color, alpha = 1) => {
            if (y < BUFFER_ROWS) return;
            const px = ox + x * tile;
            const py = oy + (y - BUFFER_ROWS) * tile;
            const c = Phaser.Display.Color.HexStringToColor(color);
            const main = c.color;
            const light = Phaser.Display.Color.GetColor(
                Math.min(255, c.red + 55),
                Math.min(255, c.green + 55),
                Math.min(255, c.blue + 55)
            );
            const dark = Phaser.Display.Color.GetColor(
                Math.max(0, c.red - 55),
                Math.max(0, c.green - 55),
                Math.max(0, c.blue - 55)
            );
            this.boardGraphics.fillStyle(main, alpha);
            this.boardGraphics.fillRect(px + 1, py + 1, tile - 2, tile - 2);
            // top + left edges
            this.boardGraphics.fillStyle(light, alpha);
            this.boardGraphics.fillRect(px + 1, py + 1, tile - 2, 2);
            this.boardGraphics.fillRect(px + 1, py + 1, 2, tile - 2);
            // bottom + right edges
            this.boardGraphics.fillStyle(dark, alpha);
            this.boardGraphics.fillRect(px + 1, py + tile - 3, tile - 2, 2);
            this.boardGraphics.fillRect(px + tile - 3, py + 1, 2, tile - 2);
        };

        // locked pieces
        for (let y = BUFFER_ROWS; y < ROWS; y++) {
            const clearing = this.lineClearAnim?.rows?.includes(y);
            for (let x = 0; x < COLS; x++) {
                const cell = this.board[y][x];
                if (!cell) continue;
                if (clearing) {
                    if (this.lineClearAnim.phase === 'flash') {
                        drawBlock(x, y, '#ffffff', 1);
                        continue;
                    }
                    if (this.lineClearAnim.phase === 'wipe') {
                        const center = (COLS - 1) / 2;
                        const dist = Math.abs(x - center);
                        const threshold = Math.floor(
                            (this.lineClearAnim.timer / 160) * (COLS / 2 + 1)
                        );
                        if (dist <= threshold) continue;
                    }
                }
                drawBlock(x, y, getPieceColor(cell, level), 1);
            }
        }

        // ghost piece)
        if (this.active && this.state === 'playing' && !this.areActive) {
            for (const [bx, by] of SHAPES[this.active.type][
                this.active.rotation
            ]) {
                drawBlock(
                    this.active.x + bx,
                    this.ghostY + by,
                    getPieceColor(this.active.type, level),
                    0.16
                );
            }
        }

        //curr piece
        if (this.active && this.state !== 'topout') {
            for (const [bx, by] of SHAPES[this.active.type][
                this.active.rotation
            ]) {
                drawBlock(
                    this.active.x + bx,
                    this.active.y + by,
                    getPieceColor(this.active.type, level),
                    1
                );
            }
        }

        // preview + hold lane
        const previewX = ox + boardW + 16;
        const previewY = oy + tile * 0.5;
        this.drawQueue(previewX, previewY, tile * 0.58, level);
        this.drawHold(previewX, previewY + tile * 14, tile * 0.62, level);

        // FX depth
        this.fxTexts.forEach((t) => t.setDepth(2000));

        //end overlay
        if (this.state === 'topout') {
            this.boardGraphics.fillStyle(0xe04858, 0.08);
            this.boardGraphics.fillRect(ox, oy, boardW, boardH);
        }
    }

    drawQueue(px, py, tile, level) {
        const box = tile * 4.2;
        // "NEXT" label above first preview
        if (!this._nextLabel) {
            this._nextLabel = this.add.text(px, py - 14, 'NEXT', {
                fontFamily: '"Press Start 2P", monospace',
                fontSize: '8px',
                color: '#7b839a',
            });
        }
        this._nextLabel.setPosition(px, py - 14);

        for (let i = 0; i < QUEUE_LENGTH; i++) {
            const piece = this.queue[i];
            const y = py + i * (box + tile * 0.6);
            //pane; bg
            this.uiGraphics.fillStyle(0x111728, 1);
            this.uiGraphics.fillRect(px, y, box, box);
            this.uiGraphics.lineStyle(2, 0x3d4e7a, 0.9);
            this.uiGraphics.strokeRect(px, y, box, box);
            if (!piece) continue;
            const shape = SHAPES[piece][0];
            const { cx, cy } = this.getCenteredOffsets(shape, tile, px, y, box);
            const color = Phaser.Display.Color.HexStringToColor(
                getPieceColor(piece, level)
            ).color;
            for (const [bx, by] of shape) {
                const rx = cx + bx * tile;
                const ry = cy + by * tile;
                this.uiGraphics.fillStyle(color, 1);
                this.uiGraphics.fillRect(
                    rx - tile / 2 + 1,
                    ry - tile / 2 + 1,
                    tile - 2,
                    tile - 2
                );
                this.uiGraphics.lineStyle(1, 0xffffff, 0.25);
                this.uiGraphics.strokeRect(
                    rx - tile / 2 + 1,
                    ry - tile / 2 + 1,
                    tile - 2,
                    tile - 2
                );
            }
        }
    }

    drawHold(px, py, tile, level) {
        const box = tile * 4.2;
        //panel bg
        this.uiGraphics.fillStyle(0x111728, 1);
        this.uiGraphics.fillRect(px, py, box, box);
        this.uiGraphics.lineStyle(2, 0x3d4e7a, 0.9);
        this.uiGraphics.strokeRect(px, py, box, box);
        // Label
        if (!this._holdLabel) {
            this._holdLabel = this.add.text(px, py - 14, 'HOLD', {
                fontFamily: '"Press Start 2P", monospace',
                fontSize: '8px',
                color: '#7b839a',
            });
        }
        this._holdLabel.setPosition(px, py - 14);
        if (!this.hold) return;
        const shape = SHAPES[this.hold][0];
        const { cx, cy } = this.getCenteredOffsets(shape, tile, px, py, box);
        const color = Phaser.Display.Color.HexStringToColor(
            getPieceColor(this.hold, level)
        ).color;
        for (const [bx, by] of shape) {
            const rx = cx + bx * tile;
            const ry = cy + by * tile;
            this.uiGraphics.fillStyle(color, 0.9);
            this.uiGraphics.fillRect(
                rx - tile / 2 + 1,
                ry - tile / 2 + 1,
                tile - 2,
                tile - 2
            );
            this.uiGraphics.lineStyle(1, 0xffffff, 0.25);
            this.uiGraphics.strokeRect(
                rx - tile / 2 + 1,
                ry - tile / 2 + 1,
                tile - 2,
                tile - 2
            );
        }
    }

    getCenteredOffsets(shape, tile, px, py, box) {
        const xs = shape.map(([x]) => x);
        const ys = shape.map(([, y]) => y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        const w = (maxX - minX + 1) * tile;
        const h = (maxY - minY + 1) * tile;
        return {
            cx: px + (box - w) / 2 + tile / 2 - minX * tile,
            cy: py + (box - h) / 2 + tile / 2 - minY * tile,
        };
    }

    /* ghost fx */

    updateGhost() {
        if (!this.active) return;
        let off = 0;
        while (this.canOccupy(this.active, this.active.rotation, 0, off + 1))
            off++;
        this.ghostY = this.active.y + off;
    }

    spawnFxText(label, color) {
        const t = this.add
            .text(this.scale.width / 2, this.scale.height * 0.18, label, {
                fontFamily: '"Press Start 2P", monospace',
                fontSize: '20px',
                color: '#e8a83e',
                stroke: '#0a0e1a',
                strokeThickness: 5,
            })
            .setOrigin(0.5);
        t.life = 1200;
        this.fxTexts.push(t);
    }

    updateFx(delta) {
        this.fxTexts = this.fxTexts.filter((t) => {
            t.life -= delta;
            const r = Math.max(t.life, 0);
            t.setAlpha(r / 1200);
            t.y -= delta * 0.02;
            if (r <= 0) {
                t.destroy();
                return false;
            }
            return true;
        });
    }
}
