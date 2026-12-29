const isSafeRelativePath = (path)=>{
  if (typeof path !== 'string' || path.length === 0){ return false }
  if (path.startsWith('/') || path.includes('\\') || /[\x00-\x1f]/.test(path)){ return false }
  if (/^[A-Za-z]:/.test(path)){ return false }
  return path.split('/').every((part)=>{
    return part.length > 0 && part !== '.' && part !== '..' && !part.includes(':')
  })
}

export default isSafeRelativePath
