import { describe, expect, it } from "vitest";
import { positionSpeech } from "./speech";

const rect = (x: number,y: number,w: number,h: number) => ({left:x,top:y,right:x+w,bottom:y+h});

describe("Pip’s speech", () => {
  it.each([
    [rect(0,0,1366,768),rect(1273,118,78,81),rect(805,207,444,56)],
    [rect(0,0,390,844),rect(159,8,50,52),rect(185,212,160,56)],
    [rect(0,150,320,370),rect(118,321,50,52),rect(52,391,165,56)],
    [rect(20,0,1024,550),rect(25,6,60,62),rect(324,331,266,54)],
  ])("avoids a highlighted control without leaving the visual viewport", (viewport,pet,target) => {
    const w = Math.min(318,viewport.right-viewport.left-18), h = 170;
    const pos = positionSpeech(pet,w,h,viewport,target);
    expect(pos.x).toBeGreaterThanOrEqual(viewport.left);
    expect(pos.y).toBeGreaterThanOrEqual(viewport.top);
    expect(pos.x+w).toBeLessThanOrEqual(viewport.right);
    expect(pos.y+h).toBeLessThanOrEqual(viewport.bottom);
    expect(pos.x+w<=target.left || pos.x>=target.right || pos.y+h<=target.top || pos.y>=target.bottom).toBe(true);
  });

  it("points the tail back at Pip, even near an edge", () => {
    const pos = positionSpeech(rect(2,480,60,60),280,172,rect(0,0,320,640));
    expect(pos.tail).toBe("bottom");
    expect(pos.x+pos.offset).toBe(32);
  });
});
