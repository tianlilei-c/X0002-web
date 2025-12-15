<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>

<style>
#app {
  min-height: 100vh;
  background: linear-gradient(135deg, rgba(186, 143, 255, 0.08) 0%, rgba(255, 153, 204, 0.08) 100%);
}
</style>