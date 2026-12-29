
import { appInit } from '../common/cdn'
import route from './initRoute'
import state from './initState.svelte.js'
import customTag from './customTag.js'
import dbLoader from './db.svelte.js'
import jukebox from './jukebox'
import i18n from '../database/i18n.json'

const setScenario = (scenario)=>{
  if (scenario){
    let path = scenario.path
    let url = ''
    if (path.startsWith('story/character_story_quest/')){
      url = `character/${path.split('/')[2]}`
    }else if (path.startsWith('story/story_quest/')){
      url = `main/${path.split('/')[3]}`
    }else if (path.startsWith('story/story_event_quest/')){
      url = `event/${path.split('/')[2]}-${path.split('/')[3]}`
    }else if (path.startsWith('story/advent_event/')){
      url = `advent/${path.split('/')[2]}-${path.split('/')[3]}`
    }else if (path.startsWith('story/system_quest/')){
      url = `system/${path.split('/')[2]}`
    }
    if (url){
      route.push(`/scenario/${url}`)
      state.ui.page = 'scenario'
    }
  }else{
    if (state.item){ history.go(-1) }
    else{
      state.ui.mobileListHide = false
      route.push(`/`)
    }
  }
  state.scenario = scenario
}
const setListHide = (show)=>{
  state.ui.mobileListHide = show
  if (!show){
    state.item = null
    let category = state.ui.listCategory
    if (category === 'character'){
      route.push('/character')
    }else if (category === 'story'){
      route.push('/story')
    }else if (category === 'all'){
      route.push('/all')
    }else{
      route.push('/')
    }
  }
}
const changeListCategory = (category = null)=>{
  if (!state.item){
    if (category){ store.route.push(`/${category}`, true) }
    else{ store.route.push('/', true) }
  }else{
    state.ui.listCategory = category
  }
}
const changeTab = (tab)=>{
  state.ui.detailTab = tab
}
const changeFilter = (filter)=>{
  state.ui.listFilter = filter
}
const triggerJukebox = (show)=>{
  state.ui.jukeboxOpen = show
}
const setAllFilter = (text)=>{
  state.ui.allListFilter = text
}
const setDialog = (type, data = null, closeable = true)=>{
  let current = state.dialog
  state.dialog = { type, data, closeable }
  if (current.type && !current.closeable && !type){
    // trigger when a non-closeable dialog is closed, update route state.
    // (avoid the user using history back, which makes state not equal URL)
    updateRoute(route.current)
  }
}
const getI18n = (path, format = [])=>{
  const p = path.split('.')
  let result = i18n
  p.forEach((key)=>{
    if (!result){ return }
    result = result[key]
  })
  if (!result){ return path }
  let str = result[0] || path
  if (state.config.language === 'en'){ str = result[1] || path }
  if (state.config.language === 'jp'){ str = result[2] || path }
  if (format.length){
    format.forEach((f, i)=>{
      str = str.replace(`{${i+1}}`, f)
    })
  }
  return str
}
const changeConfig = (key, value)=>{
  if (state.config[key] === value){ return }
  state.config[key] = value
  localStorage.setItem('config', JSON.stringify(state.config))
}
const setAppUpdater = (task)=>{
  if (task){
    document.title = getI18n('main.sitename')
    state.ui.page = 'appUpdater'
    state.extra = task
    setDialog(null)
  }else{
    appInit((target)=>{
      setDialog('appAssetsCheck', { target, force: true }, false)
    }).then(()=>{
      state.ui.page = 'home'
      setDialog(null)
      route.replace(`/config`, true)
    })
  }
}

const updateRoute = (data)=>{
  if (state.ui.page === 'appUpdater'){ return }
  if (state.dialog.type && !state.dialog.closeable){ return }
  if (data.page === 'item'){
    if (state.item !== data.item || state.extra !== data.extra){
      state.ui.mobileListHide = true
      state.item = data.item
      state.extra = data.extra
    }
    state.scenario = null
    state.ui.page = 'item'
  }else if (data.page === 'home'){
    state.item = null
    state.scenario = null
    state.ui.mobileListHide = false
    document.title = getI18n('main.sitename')
    state.ui.listCategory = data.category
    state.ui.page = 'home'
  }else if (data.page === 'scenario'){
    if (!document.title){ document.title = getI18n('main.sitename') }
    if (state.scenario){ return }
    let url = {
      character: 'story/character_story_quest/',
      main: 'story/story_quest/',
      event: 'story/story_event_quest/',
      advent: 'story/advent_event/',
      system: 'story/system_quest/',
    }[data.type] || ''
    if (data.type === 'character'){
      url += data.item
    }else if (data.type === 'main'){
      const chapter = data.item.match(/^main_chapter_\d+/)?.[0]
      if (!chapter){ return }
      url += `${chapter}/${data.item}`
    }else if (data.type === 'event'){
      url += data.item.split('-').join('/')
    }else if (data.type === 'advent'){
      url += data.item.split('-').join('/')
    }else if (data.type === 'system'){
      url += data.item
    }
    url += '/scenario'
    state.scenario = { path: url }
    state.ui.mobileListHide = true
    state.ui.page = 'scenario'
  }else if (data.page === 'config'){
    state.scenario = null
    state.ui.mobileListHide = true
    state.ui.page = 'config'
    document.title = getI18n('main.sitename')
  }else if (data.page === 'music'){
    state.item = null
    state.scenario = null
    state.ui.mobileListHide = true
    state.ui.page = 'music'
    state.extra = data.extra
    document.title = getI18n('main.sitename')
  }
}
route.onUpdate(updateRoute)
updateRoute(route.current)

const store = {
  get state(){ return state },
  route,
  i18n: getI18n,
  setScenario,
  setListHide,
  changeListCategory,
  changeTab,
  changeFilter,
  triggerJukebox,
  setAllFilter,
  setDialog,
  changeConfig,
  setAppUpdater,
  tag: customTag.init(state),
  jukebox: jukebox(state, changeConfig),
  database: dbLoader(state),
}

export default store
