import {readFileSync, writeFileSync} from 'node:fs'
import {names} from '../docs/engine.mjs'
import {projectIndex,mapping,guidance} from '../docs/openkodur.mjs'
const data=Object.fromEntries(names.map(n=>[n,JSON.parse(readFileSync('docs/data/'+n+'.json'))]))
const rows=[...projectIndex(data).values()].map(mapping)
writeFileSync('docs/data/project-mappings.json',JSON.stringify({guidance,total:rows.length,rows},null,1)+'\n')
