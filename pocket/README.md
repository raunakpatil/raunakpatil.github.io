# Ronie Pocket: how it's made

A playable guide to [Ronie Pocket](https://github.com/raunakpatil/ronie-pocket-offline-mobile-ai), an AI assistant that runs
entirely inside a phone. It's for people who have never heard the word "token". It starts with one question (where does
your message go?), follows one example message through every step of the project, and teaches each step with a half-minute
film, small games, three pictures and three quick questions.

Every number comes from the project itself: the real brain file, the real prompt, and real answers from Ronie's brain
(Gemma 4 E2B, the same file the app uses), run on a computer with the app's own prompt. Anything made up for the site, like
the example message, says so on the page.

| Station | Games | What you learn |
|---|---|---|
| 1 · The problem | Send a message in 3D, with flight mode on or off; which file does this job?; the flight-mode test | Why a cloud AI needs the internet, and what's inside the phone instead |
| 2 · How an AI writes | Cut a sentence into tokens; be the model; turn the temperature dial | Tokens, next-token scores and temperature, with Ronie's real numbers |
| 3 · Choose the brain | Read the bake-off; which brain for this phone? | Testing candidates on your own tasks and on the real device |
| 4 · Fit it in a phone | Squeeze the brain; play with the bits; CPU or GPU? | Quantization, memory bandwidth, heat |
| 5 · Wake up fast | Fix the slow start; fast or slow? | Measuring startup, caching, prefix reuse |
| 6 · Who Ronie is | Which one is Ronie?; set the swear slider | Persona prompts, tests, steering, limits in code |
| 7 · Using tools | Write the tool call; be the gate | Tool calls, safety gates, prompt injection |
| 8 · Memory | Beat the memory finder (real scores); pick the memory model | Embeddings, retrieval, measuring use |
| 9 · Web search | Search or not?; scrub the search | Grounding, citations, privacy |
| 10 · Voice | When can Ronie start talking?; say it like Ronie | Streaming speech, text normalisation |
| 11 · Eyes | Guess the vision score; fit the photos in memory | Image tokens, evals by group, context budget |
| 12 · Drawing | Make the drawing faster; pick the drawing model | Diffusion, profiling stages, honest choices |
| 13 · The interview | An ML engineer interview, new questions each round, linked to lessons | Explaining trade-offs with numbers |

## How it's built

A static site: plain HTML, CSS and JavaScript modules, with no build step. Open `index.html` through any web server.

- **3D**: [three.js](https://threejs.org) 0.188 (MIT), in `vendor/three/`. The robot host is in `js/scenes/robot.js`.
- **Physics**: [cannon-es](https://github.com/pmndrs/cannon-es) (MIT), in `vendor/cannon-es.js`.
- **Sound**: [Tone.js](https://tonejs.github.io) (MIT), in `vendor/tone/`. Off until you turn it on.
- **Fonts**: Barlow and Overpass Mono (SIL Open Font License), in `fonts/`.
- **Films**: made with code (three.js scenes, a Kokoro narrator, rendered with HyperFrames). They load only when you press play, and each has captions and a
  "read it instead" text.
- **Data**: `data/pocket.json`, written by small scripts in the Ronie Pocket project: real tokenizer and next-token
  output from the brain file (run in `llama-server`), file sizes and phone facts, and real memory-finder scores from the app's
  own embedding model on the project’s retrieval test set. Other numbers come from the project's results files.

Progress and the sound setting are saved only in your browser (`pocket-learn-v1`, `pocket-sound`).

The site's framework, film tools and game frame started from the
[Warehouse Explorer](https://raunakpatil.com/warehouse) and were restyled and rewritten for this project.
