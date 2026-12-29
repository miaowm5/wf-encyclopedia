import { encodeGif } from './generateGif.js'

self.onmessage = (event)=>{
  const { frames, width, height, speed } = event.data
  try{
    const gifFrames = []
    for (const frame of frames){
      const canvas = new OffscreenCanvas(width, height)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(frame.bitmap, 0, 0, width, height)
      gifFrames.push({
        data: ctx.getImageData(0, 0, width, height).data,
        duration: frame.duration,
      })
      frame.bitmap.close()
    }
    const blob = encodeGif(gifFrames, width, height, speed)
    self.postMessage({ blob })
  }catch(e){
    self.postMessage({ error: e?.message || String(e) })
  }
}
