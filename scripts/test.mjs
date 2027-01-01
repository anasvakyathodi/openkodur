import {ask,names} from '../docs/engine.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const D=Object.fromEntries(names.map(n=>[n,JSON.parse(fs.readFileSync('docs/data/'+n+'.json'))]))
const test=(a,b,n)=>{let r=ask(D,a),s=ask(D,b);assert.equal(r.kind,s.kind,a);assert.deepEqual(r.rows,s.rows,a);if(n!=null)assert.equal(r.rows.length,n,a)}
for(let x of D.wards){
 test(x.Ward_Name+' voters',x.WardMal+' വോട്ടർമാർ',1)
 test(x.Ward_Name+' projects',x.WardMal+' പദ്ധതികൾ')
}
test('Valiyad road projects','വലിയാട്ടിലെ റോഡ് പദ്ധതികൾ',10)
test('Projects with zero spending','ചെലവ് രേഖപ്പെടുത്താത്ത പദ്ധതികൾ',80)
test('Ward 10','വാർഡ് 10',2)
test('Widow pension documents','വിധവാ പെൻഷൻ രേഖകൾ',1)
test('Valiyad zero spending','വലിയാട് ചെലവ് പൂജ്യം',2)
test('Project 145','പദ്ധതി 145',1)
test('District schemes','ജില്ലാ പദ്ധതികൾ',10)
assert.equal(ask(D,'My ward projects').rows.length,0)
assert.equal(ask(D,'2026-27 projects').kind,'evidence')
assert.equal(D.projects.length,295)
assert.equal(new Set(D.projects.map(r=>r.project)).size,295)
test('How many wards','എത്ര വാർഡുകൾ',23)
test('Who is president','പ്രസിഡന്റ് ആരാണ്',1)
test('School near Valiyad','വലിയാട് സമീപം സ്കൂൾ',2)
test('district plans','ജില്ലാ പദ്ധതി',10)
test('Budget','ബജറ്റ്',1)
test('Why zero expenses?','ചെലവ് പൂജ്യം എന്തുകൊണ്ട്?',80)
test('Valiyad why zero expenses?','വലിയാട് ചെലവ് പൂജ്യം എന്തുകൊണ്ട്?',2)
console.log('60 paired Malayalam and English questions passed')
