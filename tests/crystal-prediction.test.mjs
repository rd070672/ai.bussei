import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {networks,parse,predict,examples,methods,mae,training,validation} from '../.vitepress/theme/crystal/predict.mjs'
const nets=await networks(name=>readFileSync(new URL('../.vitepress/theme/crystal/'+name+'.bin',import.meta.url)))
test('All model choices evaluate the same POSCAR with comparable metrics',()=>{
  const cell=parse(examples.NaCl)
  assert.ok(Math.abs(cell.v-2.82**3)<1e-8)
  assert.deepEqual(validation,[3088,2248,3088,6824,6824,2383,2383,2383])
  assert.deepEqual(training,[38626,28554,38626,36183,36183,9625,9625,9625])
  const predicted=methods.map(m=>predict(cell,m,nets))
  assert.equal(new Set(predicted.map(v=>v[0])).size,3)
  for(const [i,m] of methods.entries()){
    const values=predicted[i]
    assert.equal(values.length,8)
    assert.ok(values.every(Number.isFinite))
    assert.ok(mae(m).every(x=>x>=0))
    assert.ok(Math.abs(values[6]-2*values[5]*(1+values[7]))<1e-9)
  }
  assert.ok(Math.abs(predicted[0][0]-3.78892194)<1e-5)
  const unary=predict(parse(examples.Fe),'nn',nets)
  assert.equal(unary[3],unary[4]/1000)
})
test('Reject invalid positions, unsupported sites, overlap, and oversized cells',()=>{
  for(const bad of ['bad','Na Cl\n',examples.NaCl.replace('Na Cl','X Cl'),examples.NaCl.replace('1 1','1 20'),examples.NaCl.replace('Direct','Cartesian'),examples.NaCl.replace('0.5 0.5 0.5','0 0 0')])
    assert.throws(()=>parse(bad))
})
