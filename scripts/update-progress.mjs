import { readFileSync, copyFileSync } from 'node:fs'
import { validate } from '../public/progress/validate.js'

const source = 'public/progress/progress.json'
validate(JSON.parse(readFileSync(source, 'utf8')))
copyFileSync(source, 'docs/progress/progress.json')
console.log('已校驗並同步公開進度資料')
