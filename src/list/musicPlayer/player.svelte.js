
import { onDestroy } from 'svelte'
import { loadHowler, cdn } from '../../common'
import playListLogic from './playlist.svelte'
import store from '../../store'

const playerLogic = (playList)=>{

  let current = $derived(store.state.jukebox.current)
  let playing = $derived(store.state.jukebox.playing)

  let seek = $state(0)
  let updateSeekTimer = null
  const getSoundSeek = ()=>{
    if (!sound){ return 0 }
    let current = sound.seek() || 0
    let duration = sound.duration()
    if (!Number.isFinite(duration) || duration <= 0){ return 0 }
    let value = Math.max(0, Math.min(100, ((current) / duration ) * 100))
    return value
  }
  const updateSeek = ()=>{
    updateSeekTimer = requestAnimationFrame(updateSeek)
    seek = getSoundSeek()
  }
  const registerSeek = (register = true)=>{
    if (updateSeekTimer){ cancelAnimationFrame(updateSeekTimer) }
    if (register){ updateSeek() }
  }
  let initSeek = 0
  const changeSeek = (value)=>{
    if (!Number.isFinite(value)){ return }
    if (!sound){ initSeek = value; return }
    const duration = sound.duration()
    if (!Number.isFinite(duration) || duration <= 0){ return }
    sound.seek(Math.max(0, Math.min(duration, value * duration)))
    initSeek = 0
  }

  let cancelFunc = false
  let sound = null
  let loadVersion = 0
  let currentPlay = $state(null)
  let howler = loadHowler(null)
  $effect(()=>{
    if (!playing){ return }
    if (currentPlay === current){ return }
    howler.destroy()
    sound = null
    currentPlay = current
    seek = 0
    initSeek = 0
    const version = ++loadVersion
    if (!currentPlay){ return }
    howler = loadHowler(cdn('cdn4', current), (howl)=>{
      if (cancelFunc || version !== loadVersion){ return }
      if (!howl){
        sound = null
        currentPlay = null
        seek = 0
        initSeek = 0
        howler.destroy()
        store.jukebox.pause()
        return
      }
      sound = howl
      sound.on('play', ()=>{ registerSeek(true) })
      sound.on('pause', ()=>{ registerSeek(false) })
      sound.on('stop', ()=>{ registerSeek(false) })
      sound.on('end', ()=>{
        howler.destroy()
        sound = null
        seek = 0
        registerSeek(false)
        setTimeout(()=>{
          playList.playNext()
          currentPlay = null
        }, 1)
      })
      if (playing){ sound.play() }
      if (initSeek){ changeSeek(initSeek) }
    })
  })
  $effect(()=>{
    if (playing){
      if (!sound){ return }
      sound.play()
    }else{
      if (!sound){ return }
      sound.pause()
    }
  })
  onDestroy(()=>{
    howler.destroy()
    if (updateSeekTimer){ cancelAnimationFrame(updateSeekTimer) }
    cancelFunc = true
  })
  return {
    get seek(){ return seek },
    setSeek(value){ changeSeek(value) },
  }
}

const main = ()=>{
  const playList = playListLogic()
  const player = playerLogic(playList)

  return {
    nextSong: playList.nextSong,
    lastSong: playList.lastSong,
    get seek(){ return player.seek },
    setSeek(value){ player.setSeek(value) },
  }
}

export default main
