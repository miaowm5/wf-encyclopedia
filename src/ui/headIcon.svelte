<script>
  import { spriteSheetAsync, cdn } from '../common'
  import TextImage from './textImage.svelte'
  import LazyLoad from './lazyLoad.svelte'
  import headIconCache from './spritesheetCache.js'

  let {
    file,
    name,
    rarity = null,
    element = null,
    showName = false,
    lazyLoad = true,
  } = $props()

  let lazyLoadStatus = $state((()=>!lazyLoad)())

  let spriteHead = $state(null)
  let spriteRarity = $state(null)
  let spriteRarityFrame = $state(null)
  let spriteElement = $state(null)
  let spriteElementFrame = $state(null)
  const loadSprite = ()=>{
    spriteHead = spriteSheetAsync('head', ()=>file, 'cdn2')
    spriteRarity = spriteSheetAsync('res/icon', ()=>{
      return {
        '5': 'rarity_five',
        '4': 'rarity_four',
        '3': 'rarity_three',
        '2': 'rarity_two',
        '1': 'rarity_one',
      }[rarity]
    }, 'cdn', headIconCache)
    spriteRarityFrame = spriteSheetAsync('res/icon', ()=>rarity ? `rarity_background${rarity}` : null, 'cdn', headIconCache)
    spriteElement = spriteSheetAsync('res/icon', ()=> {
      return {
        '0': 'element_red_medium',
        '1': 'element_blue_medium',
        '2': 'element_yellow_medium',
        '3': 'element_green_medium',
        '4': 'element_white_medium',
        '5': 'element_black_medium',
      }[element]
    }, 'cdn', headIconCache)
    spriteElementFrame = spriteSheetAsync(
      'res/icon', ()=>`character_face_${element ? 'frame' : 'empty_frame'}`,
      'cdn', headIconCache,
    )
  }
  $effect(()=>{
    if (!lazyLoadStatus){ return }
    loadSprite()
  })
  let finalHead = $derived.by(()=>{
    if (!lazyLoadStatus){ return null }
    if (!spriteHead?.canvas){ return null }
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    canvas.width = 212
    canvas.height = 212
    ctx.drawImage(spriteHead.canvas,
      0, 0, 212, 212,
      14, 14, 184, 184
    )
    if (spriteElementFrame?.canvas){
      ctx.drawImage(spriteElementFrame.canvas, 0, 0)
    }
    if (spriteElement?.canvas){
      ctx.drawImage(spriteElement.canvas,
        0, 0, 61, 61,
        154, 10, 48, 48
      )
    }
    if (spriteRarityFrame?.canvas){
      ctx.drawImage(spriteRarityFrame.canvas, 0, 177)
    }
    if (spriteRarity?.canvas){
      ctx.drawImage(spriteRarity.canvas, 4, 180)
    }
    return canvas
  })
  const draw = (finalHead)=>{
    return (canvas)=>{
      const ctx = canvas.getContext('2d')
      canvas.width = finalHead.width
      canvas.height = finalHead.height
      ctx.drawImage(finalHead, 0, 0)
    }
  }
  let finalHeadSrc = $state(null)
  $effect(()=>{
    if (!finalHead){ return }
    if (!spriteElementFrame?.canvas){ return }
    if (element && !spriteElement?.canvas){ return }
    if (rarity && !spriteRarityFrame?.canvas){ return }
    if (rarity && !spriteRarity?.canvas){ return }
    let url = null
    let cancel = false
    finalHead.toBlob((blob) => {
      if (cancel){ return }
      url = URL.createObjectURL(blob)
      finalHeadSrc = url
    })
    return ()=>{
      finalHeadSrc = null
      cancel = true
      URL.revokeObjectURL(url)
    }
  })
  $effect(()=>{
    return ()=>{
      spriteHead?.destroy()
      spriteRarity?.destroy()
      spriteRarityFrame?.destroy()
      spriteElement?.destroy()
      spriteElementFrame?.destroy()
    }
  })
</script>

{#if !lazyLoadStatus}
  <LazyLoad lazy={lazyLoad} load={()=>{ lazyLoadStatus = true }} lazyTime={200}>
    <img class="frame" alt={name}
      src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
      style:aspect-ratio={showName ? "212/252" : "1/1"} />
  </LazyLoad>
{:else}
<div class="main"
  style:background-image={`url(${cdn('cdn', 'ui/party_thumbnail_tile_bg_old.png')})`}>
  {#if finalHead}
    <div class="head">
      <canvas {@attach draw(finalHead)} aria-label={name}></canvas>
      {#if finalHeadSrc}<img src={finalHeadSrc} alt={name}>{/if}
    </div>
  {:else}
    <TextImage
      text={name}
      width={212}
      height={showName ? 252 : 212}
      style={{ color: 'white', background: '#000000', size: '36px' }}
      lazyLoad={false}
    />
  {/if}
  {#if showName && finalHead}
    <TextImage
      text={name}
      width={212}
      height={40}
      style={{ color: 'white', background: '#333333', size: '28px' }}
      lazyLoad={false}
    />
  {/if}
</div>
{/if}

<style>
  .main, .frame{
    background-color: #232223;
    border-radius: 5px;
    line-height: 0;
  }
  .frame{
    width: 212px;
    max-width: 100%;
    border: 1px solid #aaa;
  }
  .main{
    overflow: hidden;
    max-width: 212px;
  }
  .main :global img, .main :global canvas{ width: 100% }
  .head{
    width: 100%;
    display: block;
    position: relative;
  }
  .head img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    z-index: 10;
  }
</style>
