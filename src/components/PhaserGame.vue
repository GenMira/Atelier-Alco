<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import Phaser from 'phaser';

const containerRef = ref(null);
let game = null;

class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  create() {
    this.add.text(50, 50, 'Phaser + Vue + Vite Ready!', {
      fontSize: '24px',
      color: '#ffffff',
    });
  }
}

onMounted(() => {
  game = new Phaser.Game({
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: containerRef.value,
    backgroundColor: '#1d2b53',
    scene: MainScene,
  });
});

onBeforeUnmount(() => {
  if (game) {
    game.destroy(true);
    game = null;
  }
});
</script>

<template>
  <div ref="containerRef" class="phaser-container"></div>
</template>

<style scoped>
.phaser-container {
  display: inline-block;
}
</style>