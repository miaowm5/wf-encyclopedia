
import { mount } from 'svelte'
import App from './src/index.svelte'
import store from './src/store'
import { appInit } from './src/common/cdn'

if (import.meta.env.VITE_APPMODE === 'app'){
  (async ()=>{
    Neutralino.init()
    await Neutralino.server.mount('/cdn', NL_PATH + '/cdn');
    await appInit((target)=>{
      store.setDialog('appAssetsCheck', { target, force: true }, false)
    })
    mount(App, { target: document.body })
  })()
}else{
  mount(App, { target: document.body })
}
