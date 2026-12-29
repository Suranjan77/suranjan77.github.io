# Lesson kit

`Lesson` is the shared frame: the first instruction, Reset, a ready mark and "See the working". It does not place
the picture or the controls. Decide the composition from the lesson's row in [lesson-designs.md](../../../docs/lesson-designs.md)
and put its styles in a CSS module beside `Explorer.tsx`.

| Piece | Use |
| --- | --- |
| `useExperiment(spec, presets)` | Numbers kept in the address. Keep the existing keys and presets so old links still open the same example. |
| `Figure`, `useNarrow` | An SVG 1000 units wide on a desktop and 360 on a phone, with readable text in both. |
| `Handle` | Something to drag that also works with arrow keys. |
| `Press` | Something in the picture to press. |
| `Says` | One or two short sentences about what just happened, under the picture. |
| `More` | Controls beyond the main idea. |
| `Range`, `Choices` | A slider or a row of buttons, when direct handling is not clearer. |
| `Ask` | The task line with Reset and the tips. `Lesson` draws it. The tips are the `steps` of the lesson. |
| `Thopa` | A drawing of Thopa inside a picture, only where a drawing is what the lesson works on. |
