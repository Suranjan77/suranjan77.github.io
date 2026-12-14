import {test,expect} from "vitest";
import {attention,keys,values} from "./experiment";

test("the two halves move independently",()=>{
  expect(attention(1,true,keys,values).output).toEqual([1,1]);
  expect(attention(1,true,keys,[[4,0],...values.slice(1)]).output).toEqual([2,1]);
  const mixed=attention(1,true,[[1+Math.SQRT2*Math.log(3),0],...keys.slice(1)],values);
  expect(mixed.output[0]).toBeCloseTo(1.5);
  expect(mixed.output[1]).toBeCloseTo(.5);
  expect(attention(0,true,keys,values).output).toEqual([2,0]);
});
test("all rows normalise and exclude future tokens when masked",()=>{
  for(const mask of [false,true]) for(let i=0;i<4;i++){
    const {weights}=attention(i,mask,keys,values);
    expect(weights.reduce((sum,w)=>sum+w,0)).toBeCloseTo(1,12);
    if(mask)expect(weights.slice(i+1).every(a=>a===0)).toBe(true);
  }
});
