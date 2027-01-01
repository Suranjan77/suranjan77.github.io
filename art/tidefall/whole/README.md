# The Great Tree

The six runtime WebPs are 1200 × 1125, numbered left to right across the top and then across the bottom. The painting measures 3600 × 2250. The full-size originals and the guide PNGs used with [the prompts](prompts.md) are local files ignored by Git. Back them up with the other Tidefall paintings.

## Map sampling

Use plate coordinates from the upper left, with y increasing down. The four PNG maps are 1800 × 1125. Sample at floor(x / 2), floor(y / 2). Keep data bytes in linear space without colour conversion. Use nearest sampling for all except shade.

| File | Meaning |
| --- | --- |
| walk.png | White for feet, black for obstacles. Includes ground behind foreground objects. The seven stone tops are separate islands with real gaps. |
| foot.png | Read unsigned bytes as `256 * R + G` in full plate pixels. Zero is ground. Paint the scenery in front when the walker’s foot y is less than the decoded value. Check the arch opening and both sides of the front parapet. |
| shade.png | Smooth estimate of incident sunlight. Zero is shaded, 255 is sunlit. Keep a contribution from ambient light even at zero. |
| water.png | B is 255 on visible water and zero elsewhere. Use `normalize(vec2(R,G) - 128)` for the downstream direction in image coordinates. The millrace runs toward the wheel, the stream runs down the page. |
| marks.json | All positions in full plate pixels. The work positions are feet. N is up, E is right. |

The door is at (1810, 874), the start at (314, 2186). The walk map alone does not connect the stepping stones across the gaps. Their centres in order are (2550, 1966), (2680, 1966), (2802, 1966), (2944, 1966), (3088, 1966), (3214, 1966) and (3350, 1966).

## Painting and inspection

From the repo root use an existing proof folder containing today.png and point Orison at the full-resolution reference.

```powershell
node art/tidefall/whole/plate.mjs $proof
node art/tidefall/whole/maps.mjs $proof
node art/tidefall/whole/proof.mjs $proof $orison
```

The centre, west and east share 81 columns. The two rows share 144 lines. The court, winding stair, bend, bank and span were painted from their neighbours at native resolution. The assembly follows minimum-difference cuts within those overlaps. The crops named crop-* show the uncompressed plate. The webp-* crops and camera comparisons come from the decoded WebPs. The comparison order is Orison, Great Tree, previous view. The wide view includes the road start. The 1x views assume a camera clamped to the plate at its southwest corner and a second camera at the library. These are art proofs without game overlays.

The 50% overlays show walkable pixels in mint, depth by hue, sunlight as greyscale, and water with arrows. The half-size contours approximate small leaves, rope gaps and rocky edges. A 112 × 56 px projected footprint can pass from the entrance to the door, reading terrace, stone bridge and rope span. A circular 112 px footprint catches at the diagonal western stair. The tighter side steps and individual stepping stones have only point checks. Live character occlusion and crossing behaviour remain untested.
