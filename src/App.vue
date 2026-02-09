<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { EventBus } from './game/EventBus';
import PhaserGame from './PhaserGame.vue';

const sceneRef = ref();

const PIECE_ORDER = ['T', 'J', 'Z', 'O', 'S', 'L', 'I'];

const stats = reactive({
    score: 0,
    level: 0,
    lines: 0,
    status: 'ready',
    pieceCounts: { I: 0, J: 0, L: 0, O: 0, S: 0, T: 0, Z: 0 },
});

const holdInfo = reactive({ piece: null, canHold: true });
const highs = reactive({ score: 0, level: 0 });
const gameOver = reactive({ show: false, score: 0, level: 0, lines: 0, highScore: 0, highLevel: 0 });

const totalPieces = () => PIECE_ORDER.reduce((s, p) => s + stats.pieceCounts[p], 0);

const onSceneReady = (scene) => { sceneRef.value = scene; };

const reset = () => { EventBus.emit('tetris:restart'); gameOver.show = false; };

const start = () => {
    EventBus.emit('tetris:start');
    gameOver.show = false;
    stats.status = 'playing';
};

const onStats = (payload) => {
    stats.score = payload.score;
    stats.level = payload.level;
    stats.lines = payload.lines;
    stats.pieceCounts = payload.pieceCounts ?? stats.pieceCounts;
    holdInfo.piece = payload.hold;
    holdInfo.canHold = payload.canHold;
    highs.score = payload.highScore ?? highs.score;
};

const onState = (state) => { stats.status = state; };

const unpause = () => { EventBus.emit('tetris:unpause'); };

const onHighScore = (payload) => { highs.score = payload.score; highs.level = payload.level; };

const onGameOver = (payload) => {
    gameOver.show = true;
    gameOver.score = payload.score;
    gameOver.level = payload.level;
    gameOver.lines = payload.lines;
    gameOver.highScore = payload.highScore;
    gameOver.highLevel = payload.highLevel;
};

let keyListener;

onMounted(() => {
    EventBus.on('tetris:stats', onStats);
    EventBus.on('tetris:state', onState);
    EventBus.on('tetris:highscore', onHighScore);
    EventBus.on('tetris:gameover', onGameOver);
    keyListener = (e) => {
        if (stats.status === 'ready' && (e.code === 'Space' || e.code === 'Enter')) start();
        if (stats.status === 'paused' && (e.code === 'KeyP' || e.code === 'Escape')) unpause();
    };
    window.addEventListener('keydown', keyListener);
});

onBeforeUnmount(() => {
    EventBus.off('tetris:stats', onStats);
    EventBus.off('tetris:state', onState);
    EventBus.off('tetris:highscore', onHighScore);
    EventBus.off('tetris:gameover', onGameOver);
    if (keyListener) window.removeEventListener('keydown', keyListener);
});
</script>

<template>
    <div class="shell">
        <header class="top">
            <div>
                <p class="eyebrow">LINES-{{ String(stats.lines).padStart(3, '0') }}</p>
            </div>
            <div class="status" :data-state="stats.status">
                <span v-if="stats.status === 'playing'">Playing</span>
                <span v-else-if="stats.status === 'paused'">Paused</span>
                <span v-else-if="stats.status === 'topout'">Top Out</span>
                <span v-else>Ready</span>
            </div>
        </header>

        <main class="layout">
            <section class="board">
                <PhaserGame @current-active-scene="onSceneReady" />
            </section>

            <aside class="hud">
                <!-- SCORE / TOP -->
                <div class="card metrics">
                    <div>
                        <p class="label">TOP</p>
                        <p class="value">{{ String(highs.score).padStart(6, '0') }}</p>
                    </div>
                    <div>
                        <p class="label">SCORE</p>
                        <p class="value">{{ String(stats.score).padStart(6, '0') }}</p>
                    </div>
                </div>

                <!-- LEVEL / LINES -->
                <div class="card metrics">
                    <div>
                        <p class="label">LEVEL</p>
                        <p class="value">{{ String(stats.level).padStart(2, '0') }}</p>
                    </div>
                    <div>
                        <p class="label">LINES</p>
                        <p class="value">{{ String(stats.lines).padStart(3, '0') }}</p>
                    </div>
                </div>

                <!-- STATISTICS -->
                <div class="card statistics">
                    <p class="label">STATISTICS</p>
                    <div class="stat-list">
                        <div class="stat-row" v-for="p in PIECE_ORDER" :key="p">
                            <span class="stat-piece">{{ p }}</span>
                            <span class="stat-count">{{ String(stats.pieceCounts[p]).padStart(3, '0') }}</span>
                        </div>
                    </div>
                    <p class="note">Total: {{ totalPieces() }}</p>
                </div>

                <div class="card">
                    <p class="label">HOLD</p>
                    <div class="mini-grid" :data-empty="!holdInfo.piece">
                        <span v-if="!holdInfo.piece">--</span>
                        <span v-else>{{ holdInfo.piece }}</span>
                    </div>
                    <p class="note">{{ holdInfo.canHold ? 'Ready' : 'Used' }}</p>
                </div>

                <div class="card actions">
                    <button class="ghost" @click="reset">Restart</button>
                </div>

                <div class="card help">
                    <p class="label">CONTROLS</p>
                    <ul>
                        <li>←/→ Move</li>
                        <li>↑/X Rotate CW</li>
                        <li>Z Rotate CCW</li>
                        <li>↓ Soft Drop</li>
                        <li>Space Hard Drop</li>
                        <li>Shift/C Hold</li>
                        <li>P/Esc Pause</li>
                    </ul>
                </div>
            </aside>
        </main>

        <div class="overlay" v-if="stats.status === 'ready' && !gameOver.show">
            <div class="overlay-card">
                <p class="eyebrow">TOP {{ String(highs.score).padStart(6, '0') }}</p>
                <h2>READY?</h2>
                <p>Press Space / Enter</p>
                <button class="ghost" @click="start">START</button>
            </div>
        </div>

        <div class="overlay" v-if="stats.status === 'paused'">
            <div class="overlay-card">
                <h2>PAUSED</h2>
                <p>Press P / Esc to resume</p>
                <button class="ghost" @click="unpause">RESUME</button>
            </div>
        </div>

        <div class="overlay" v-if="gameOver.show">
            <div class="overlay-card">
                <p class="eyebrow">GAME OVER</p>
                <h2>{{ String(gameOver.score).padStart(6, '0') }}</h2>
                <p>Level {{ gameOver.level }}  &middot;  Lines {{ gameOver.lines }}</p>
                <p class="note">TOP {{ String(gameOver.highScore).padStart(6, '0') }}</p>
                <div class="actions">
                    <button class="ghost" @click="reset">PLAY AGAIN</button>
                </div>
            </div>
        </div>
    </div>
</template>
