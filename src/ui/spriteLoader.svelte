<script>
  import { spriteSheetAsync } from '../common'
  import LazyLoad from './lazyLoad.svelte'
  import spritesheetCache from './spritesheetCache.js'

  let {
    spritesheet,
    file,
    alt,
    children,
    lazyLoad = true,
    cdn = 'cdn',
    cache = false,
  } = $props()

  let lazyLoadStatus = $state((()=>!lazyLoad)())
  let sprite = $state(null)
  const load = ()=>{
    if (sprite){ return }
    sprite = spriteSheetAsync(()=>spritesheet, ()=>file, ()=>cdn, cache ? spritesheetCache : null)
  }
  $effect(()=>{
    if (!lazyLoadStatus){ return }
    load()
  })
  $effect(()=>{ return ()=>sprite?.destroy() })
  const draw = (canvas)=>{
    const ctx = canvas.getContext('2d')
    canvas.width = sprite.canvas.width
    canvas.height = sprite.canvas.height
    ctx.drawImage(sprite.canvas, 0, 0)
  }
</script>

{#if sprite && sprite.canvas}
  <canvas {@attach draw} aria-label={alt ? alt : file}></canvas>
{:else}
  <LazyLoad lazy={lazyLoad} load={()=>{ lazyLoadStatus = true }}>
    {@render children?.()}
  </LazyLoad>
{/if}

<style>
  canvas{
    max-width: 100%;
    max-height: 100%;
  }
</style>
