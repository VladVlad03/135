import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeTasks,Plan,clean,equal,extract} from '../src/taskMerge'
import {blank,empty,Task} from '../src/types'
import {expand} from '../src/engine'
const task=(id:string)=>({...blank('2026-12-19'),id,title:id})
const plan=(...tasks:Task[]):Plan=>({tasks,history:[]})
test('два исходных плана сохраняют независимые задачи',()=>{
 const a=task('A'),b=task('B')
 const m=mergeTasks(clean,plan(a),plan(b),1)
 assert.equal(m.plan.tasks.length,2)
 assert.equal(m.conflicts.length,0)
 assert.equal(m.overflow,'')
})
test('изменения разных задач объединяются, повторный обмен ничего не меняет',()=>{
 const a=task('A'),b=task('B')
 const merged=mergeTasks(plan(a,b),plan({...a,deleted:true},b),plan(a,{...b,status:2}),1)
 assert.deepEqual(merged.conflicts,[])
 assert.equal(merged.plan.tasks[0].deleted,true)
 assert.equal(merged.plan.tasks[1].status,2)
 assert.ok(equal(merged.plan,mergeTasks(merged.plan,merged.plan,merged.plan,1).plan))
})
test('конфликт требует выбора версии, другие записи сохраняются',()=>{
 const a=task('A'),b=task('B')
 const versions=[plan(a),plan({...a,status:1}),plan({...a,status:2},b)] as const
 assert.equal(mergeTasks(...versions,1).conflicts.length,1)
 assert.equal(mergeTasks(...versions,1,'local').plan.tasks[0].status,1)
 assert.equal(mergeTasks(...versions,1,'remote').plan.tasks[0].status,2)
 assert.equal(mergeTasks(...versions,1,'local').plan.tasks.length,2)
})
test('слияние не позволяет молча превысить лимит',()=>{
 const a=Array.from('ABCDEF',task)
 assert.ok(mergeTasks(clean,plan(...a.slice(0,4)),plan(...a.slice(4)),1).overflow)
})
test('повторения на разных устройствах получают одинаковые идентификаторы',()=>{
 const root={...task('q'),repeat:1}
 const make=()=>{const d=empty(root.day);d.tasks.push(root);expand(d,'2026-12-22');return extract(d)}
 const m=mergeTasks(clean,make(),make(),1)
 assert.equal(m.plan.tasks.length,4)
 assert.equal(m.conflicts.length,0)
 assert.equal(m.overflow,'')
})
test('изменение порядка ключей после PostgreSQL jsonb не считается изменением',()=>{
 assert.ok(equal({a:5,b:[{c:7,d:1}]},{b:[{d:1,c:7}],a:5}))
})
test('тексты заметок и отчётов не входят в пакет',()=>{
 const d=empty()
 d.daily[d.created]={texts:['private'],mood:3}
 assert.deepEqual(extract(d),clean)
})
