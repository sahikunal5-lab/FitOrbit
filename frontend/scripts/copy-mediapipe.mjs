import {
  cpSync,
  mkdirSync,
  rmSync,
} from "node:fs";

import { resolve } from "node:path";


const source = resolve(
  "node_modules/@mediapipe/tasks-vision/wasm"
);

const destination = resolve(
  "public/wasm"
);


rmSync(destination, {
  recursive: true,
  force: true,
});


mkdirSync(destination, {
  recursive: true,
});


cpSync(source, destination, {
  recursive: true,
});


console.log(
  "MediaPipe WASM files copied successfully."
);