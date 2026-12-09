// Pictures of words: a painted scene that shows the meaning of the word, drawn
// once, brought to one size and uploaded to the backend as a file. The neural
// network of the user's OpenAI or Gemini key draws it; without such a key, or
// when the key cannot draw, the painter of the backend does. A word keeps only
// the link (/pictures/...); the backend deletes the file with the word.
//
//   config.ts       sizes, models, limits
//   prompts.ts      the prompts, from Prompts/ at the root (shared with the backend)
//   scene.ts        the scene: the key, the free model of the backend, or the code
//   painters.ts     who draws: OpenAI, Gemini, the painter of the backend
//   pictureFile.ts  the drawn picture cut to the size of the site
//   problem.ts      a key that cannot draw, and why
//   draw.ts         one picture from the word to its uploaded link
//   queue.ts        the words waiting, one after another

export { shownPicture } from "./shownPicture";
export { clearPictureProblem, getPictureProblem } from "./problem";
export { drawMissingPictures, isDrawing, onDrawingChange, redrawPicture } from "./queue";
