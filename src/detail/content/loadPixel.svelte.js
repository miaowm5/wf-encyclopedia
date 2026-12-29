
import { onDestroy } from 'svelte'
import generateGif from './generateGif.js'
import { api, spriteSheet, cdn } from '../../common'

let configCache = null
const promiseCache = {}

const loadConfig = async ()=>{
  if (configCache){ return configCache }
  const url = cdn('cdn2', 'pixel.json')
  let promise = promiseCache[url]
  if (!promise){
    promise = new Promise((resolve)=>{
      api(url, {
        success: (data)=>{ resolve(data) },
        fail: (err)=>{ console.error(err), resolve(null) },
        after: ()=>{ promiseCache[url] = undefined },
        cors: true,
      })
    })
    promiseCache[url] = promise
  }
  const result = await promise
  if (result){ configCache = result }
  return configCache
}

const createFrame = (frames, image, offset = 0)=>{
  let imageList = []
  frames.forEach((frame)=>{
    let canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    canvas.width = frame.w
    canvas.height = frame.h
    ctx.drawImage(image.canvas,
      frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h,
    )
    if (frame.r){
      const dstCanvas = document.createElement('canvas')
      const dstCtx = dstCanvas.getContext('2d')
      dstCanvas.width = frame.h
      dstCanvas.height = frame.w
      dstCtx.imageSmoothingEnabled = false
      dstCtx.save()
      dstCtx.translate(0, dstCanvas.height)
      dstCtx.rotate(-Math.PI / 2)
      dstCtx.drawImage(canvas, 0, 0)
      dstCtx.restore()
      canvas = dstCanvas
    }
    let name = frame.n + offset
    let width = frame.r ? frame.h : frame.w
    let height = frame.r ? frame.w : frame.h
    imageList.push([name, canvas, -frame.fx, -frame.fy, width, height])
  })
  return imageList
}
const createTimeline = (config, imageList)=>{
  let [begin, end] = [config.begin, config.end]
  let list = imageList.filter((item)=>item[0] >= begin && item[0] <= end)
  if (list.length === 0){
    const index = imageList.findIndex((item)=>item[0] > end)
    if (index >= 0){
      let item = [...imageList[index]]
      item[0] = end
      list = [item]
    }
  }
  let size = [256,256,0,0]
  let timeline = []
  let timeline2 = []
  list.forEach((frame)=>{
    let name = frame[0]
    timeline2.push([name, 0])
    while (timeline.length <= name - begin){
      timeline.push(name)
      timeline2[timeline2.length - 1][1] += 1
    }
    let [x, y, width, height] = [frame[2], frame[3], frame[4], frame[5]]
    if (width !== 1 && height !== 1){
      if (x < size[0]){ size[0] = x }
      if (y < size[1]){ size[1] = y }
      if (x + width > size[2]){ size[2] = x + width }
      if (y + height > size[3]){ size[3] = y + height }
    }else{ console.log('need check pixel size') }
  })
  size[2] = size[2] - size[0]
  size[3] = size[3] - size[1]
  let result = {}
  list.forEach(([name, canvas, x, y])=>{
    const finalCanvas = document.createElement("canvas")
    const finalCtx = finalCanvas.getContext("2d")
    finalCanvas.width = size[2]
    finalCanvas.height = size[3]
    finalCtx.imageSmoothingEnabled = false
    finalCtx.drawImage(canvas, x - size[0], y - size[1])
    result[name] = finalCanvas
  })
  return {
    movie: {
      name: config.name, timeline, frame: timeline.length, timeline2,
      width: size[2], height: size[3],
    },
    frame: result
  }
}

const main = (characterParam, hasSpecialParam)=>{
  const character = $derived.by(characterParam)
  const hasSpecial = $derived.by(hasSpecialParam)

  let pixelData = $state(null)

  let image = spriteSheet('pixel_special', ()=>hasSpecial ? character : null, 'cdn2')
  let image2 = spriteSheet('pixel_normal', ()=>character, 'cdn2')
  $effect(()=>{
    if (!character || pixelData){ return }
    let cancelled = false
    loadConfig().then((config)=>{
      if (cancelled || !config){ return }
      pixelData = config
    })
    return ()=>{ cancelled = true }
  })

  let config = $derived.by(()=>{
    if (!character || !pixelData || !pixelData[character]){ return null }
    if (hasSpecial && !image.canvas){ return null }
    if (!image2.canvas){ return null }
    let config = pixelData[character]
    if (!config){ return null }

    let timeline = [...config.timeline]

    let imageList = []
    imageList = imageList.concat(createFrame(config.normal, image2, 0))
    if (hasSpecial){
      let specialList = createFrame(config.special, image, 10000)
      timeline.push({
        name: "special",
        begin: 10000,
        end: specialList[specialList.length - 1][0]
      })
      imageList = imageList.concat(specialList)
    }
    const movie = {}
    let frame = {}
    timeline.forEach((config)=>{
      const result = createTimeline(config, imageList)
      movie[config.name] = result.movie
      frame = { ...frame, ...result.frame }
    })
    return { movie, frame, list: Object.keys(movie) }
  })

  let src = $state(null)
  let play = $state(true)
  let action = $state((()=>hasSpecial ? 'special' : 'skill_ready')())
  let scale = $state(2)
  let speed = $state(20)
  let currentFrame = 0

  let imageCache = {}
  const getImageCache = (movie, id)=>{
    if (imageCache[id]){ return imageCache[id] }
    let origin = config.frame[id]
    if (!origin){
      console.log(config)
      return null
    }
    const finalCanvas = document.createElement("canvas")
    const finalCtx = finalCanvas.getContext("2d")
    const dw = movie.width * scale
    const dh = movie.height * scale
    finalCanvas.width = dw
    finalCanvas.height = dh
    finalCtx.imageSmoothingEnabled = false
    finalCtx.drawImage(origin,
      0, 0, movie.width, movie.height,
      0, 0, dw, dh
    )
    imageCache[id] = { canvas: finalCanvas }
    return imageCache[id]
  }
  const refreshImage = ()=>{
    const movie = config.movie[action]
    const id = movie.timeline[currentFrame]
    const image = getImageCache(movie, id)
    if (!image){ return }
    if (!image.src){ image.src = image.canvas.toDataURL("image/png") }
    src = image.src
  }
  let timer = null
  let gifWorker = null
  let gifAbort = null
  let gifBusy = false

  const clearTimer = ()=>{
    if (timer){
      clearTimeout(timer)
      timer = null
    }
  }
  const updateFrame = ()=>{
    clearTimer()
    if (!config || !play){ return }
    timer = setTimeout(()=>{
      timer = null
      if (!config || !play){ return }
      currentFrame += 1
      if (currentFrame >= config.movie[action].frame){ currentFrame = 0 }
      refreshImage()
      updateFrame()
    }, speed)
  }
  $effect(()=>{
    if (!config || !play){
      clearTimer()
      return
    }
    updateFrame()
    return clearTimer
  })

  onDestroy(()=>{
    clearTimer()
    if (gifAbort){ gifAbort() }
    if (gifWorker){ gifWorker.terminate(); gifWorker = null }
  })

  const canUseGifWorker = ()=>{
    return typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined' &&
      typeof createImageBitmap !== 'undefined'
  }
  const encodeGifInWorker = async (movie, gifScale, gifSpeed)=>{
    const width = Math.round(movie.width * gifScale)
    const height = Math.round(movie.height * gifScale)
    const captures = movie.timeline2
      .map(([id, duration])=>{
        const image = getImageCache(movie, id)
        return image ? { canvas: image.canvas, duration } : null
      })
      .filter(Boolean)
    const frames = await Promise.all(captures.map(async (frame)=>{
      return {
        bitmap: await createImageBitmap(frame.canvas),
        duration: frame.duration,
      }
    }))
    return await new Promise((resolve, reject)=>{
      const worker = new Worker(new URL('./generateGif.worker.js', import.meta.url), { type: 'module' })
      gifWorker = worker
      let settled = false
      const finish = ()=>{
        if (settled){ return false }
        settled = true
        gifAbort = null
        if (gifWorker === worker){ gifWorker = null }
        worker.terminate()
        return true
      }
      gifAbort = ()=>{
        if (!finish()){ return }
        reject(new Error('GIF generation aborted'))
      }
      worker.onmessage = (event)=>{
        if (!finish()){ return }
        if (event.data?.error){
          reject(new Error(event.data.error))
        }else{
          resolve(event.data.blob)
        }
      }
      worker.onerror = (event)=>{
        if (!finish()){ return }
        reject(new Error(event.message || 'GIF worker failed'))
      }
      try{
        worker.postMessage(
          { frames, width, height, speed: gifSpeed },
          frames.map((frame)=>frame.bitmap),
        )
      }catch(e){
        finish()
        reject(e)
      }
    })
  }
  const downloadGif = async ()=>{
    if (gifBusy || !config){ return }
    let movie = config.movie[action]
    if (!movie){ return }
    const gifScale = scale
    const gifSpeed = speed
    gifBusy = true
    try{
      let blob
      if (canUseGifWorker()){
        try{
          blob = await encodeGifInWorker(movie, gifScale, gifSpeed)
        }catch(e){
          if (e.message === 'GIF generation aborted'){ throw e }
          console.error(e)
          blob = generateGif(movie, gifScale, gifSpeed, getImageCache)
        }
      }else{
        blob = generateGif(movie, gifScale, gifSpeed, getImageCache)
      }
      let url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url;
      a.download = `${character}-${action}.gif`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(()=>{ URL.revokeObjectURL(url) }, 1000)
    }catch(e){
      if (e.message !== 'GIF generation aborted'){ console.error(e) }
    }finally{
      gifBusy = false
    }
  }

  return {
    get src(){
      if (!config){ return null }
      return src
    },
    get list(){
      if (!config){ return null }
      return config.list
    },
    get config(){
      if (!config){ return {} }
      return config.movie[action]
    },
    get playing(){ return play },
    get scaleRate(){ return scale },
    get speedRate(){ return speed },
    play(){ play = true },
    pause(){ play = false },
    action(name){
      action = name
      play = true
      currentFrame = 0
    },
    scale(rate){
      scale = rate
      imageCache = {}
      if (!play){ refreshImage() }
    },
    speed(rate){
      play = true
      speed = rate
    },
    changeFrame(offset){
      play = false
      let findBreak = false
      let movie = config.movie[action]
      let currentID = movie.timeline[currentFrame]
      let nextID = currentID
      while (nextID === currentID){
        currentFrame += offset
        if (currentFrame >= movie.frame){
          if (findBreak){ break }
          currentFrame = 0
          findBreak = true
        }
        if (currentFrame < 0){
          if (findBreak){ break }
          currentFrame = movie.frame - 1
          findBreak = true
        }
        nextID = movie.timeline[currentFrame]
      }
      refreshImage()
    },
    downloadGif,
  }
}

export default main
