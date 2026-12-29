
import { cdn } from '../../common'
import { getInfo as getCDNInfo } from '../../common/cdn'
import isSafeRelativePath from '../../common/filePath.js'

const getCdnTarget = (cdnType, path)=>{
  if (!getCDNInfo().list.includes(cdnType)){
    throw new Error(`Invalid CDN type: ${cdnType}`)
  }
  if (!isSafeRelativePath(path)){
    throw new Error(`Invalid CDN path: ${path}`)
  }
  const root = `${NL_PATH}/cdn/${cdnType}`
  const target = `${root}/${path}`
  if (!target.startsWith(`${root}/`)){
    throw new Error(`CDN path escapes root: ${path}`)
  }
  return target
}

const removeFile = async (cdnType, path)=>{
  const target = getCdnTarget(cdnType, path)
  try{
    await Neutralino.filesystem.remove(target)
  }catch(e){
    console.error(e)
  }
}
const downloadFile = async (cdnType, path)=>{
  const target = getCdnTarget(cdnType, path)
  const url = cdn(cdnType, path, true)
  const response = await fetch(url)
  if (!response.ok){ throw new Error(`HTTP error! status: ${response.status}`) }
  const buffer = await response.arrayBuffer()
  const targetInfo = await Neutralino.filesystem.getPathParts(target)
  try{
    await Neutralino.filesystem.getStats(`${targetInfo.parentPath}`)
  }catch(e){
    await Neutralino.filesystem.createDirectory(targetInfo.parentPath)
  }
  await Neutralino.filesystem.writeBinaryFile(target, buffer)
}

export default {
  getCDNInfo,
  removeFile,
  downloadFile,
}
