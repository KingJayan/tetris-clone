<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { EventBus } from './game/EventBus';
import StartGame from './game/main';

// Save the current scene instance
const scene = ref();
const game = ref();

const emit = defineEmits(['current-active-scene']);

const onReady = (currentScene) => {
    emit('current-active-scene', currentScene);
    scene.value = currentScene;
};

onMounted(() => {

    game.value = StartGame('game-container');
    EventBus.on('current-scene-ready', onReady);

});

onUnmounted(() => {

    EventBus.off('current-scene-ready', onReady);
    if (game.value)
    {
        game.value.destroy(true);
        game.value = null;
    }
    
});

defineExpose({ scene, game });
</script>

<template>
    <div id="game-container"></div>
</template>