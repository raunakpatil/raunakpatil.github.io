// Plain-language definitions. Any [[term]] in the text opens one of these: [name, what it is, an everyday comparison].
export const GLOSSARY = {
  ai: ['AI', 'Artificial intelligence: software that does things we used to think needed a person, like writing, talking or recognising a photo.'],
  llm: ['Language model', 'A program that has read a huge amount of text and learned to continue it, one small piece at a time. Chat apps like ChatGPT are built on one. People also call it an LLM (large language model).', 'Like the word suggestions on your keyboard, but trained on billions of pages and able to keep going for paragraphs.'],
  model: ['Model', 'The trained AI itself: one big file of numbers that turns your words into an answer.', 'Like a recipe book that has been tuned by tasting a billion meals.'],
  brain: ['Brain (in this project)', 'Our friendly name for the language model file Ronie runs. The phone keeps one brain at a time.'],
  cloud: ['The cloud', 'Somebody else’s computers in a data centre. A cloud AI app sends what you type there, and the answer comes back over the internet.', 'Like posting a letter to a company and waiting for their reply.'],
  server: ['Server', 'A computer in a data centre that answers requests from many people’s phones.'],
  'on-device': ['On the device', 'Everything happens on your own phone. Nothing you say has to travel anywhere.', 'Like doing a sum in your head instead of phoning a friend.'],
  offline: ['Offline', 'Working with no internet at all, for example in flight mode.'],
  gpu: ['GPU', 'The graphics chip. It does thousands of small multiplications at the same time, which is exactly what an AI needs. Ronie runs on the phone’s GPU.', 'Like a kitchen with a thousand cooks who can each only chop, versus one chef (the CPU) who can do anything, but one thing at a time.'],
  cpu: ['CPU', 'The phone’s main processor. Good at anything, but it does few things at once.'],
  ram: ['RAM', 'The phone’s working memory. The model must fit in it while Ronie thinks. A Pixel 9 Pro has 16 GB.', 'Like the size of your desk: everything you’re working on right now has to fit on it.'],
  storage: ['Storage', 'Where files are kept when the phone is off. Bigger and slower than RAM.', 'Like your bookshelf, next to the desk.'],
  gguf: ['GGUF', 'The file format Ronie’s brain is saved in. One file holds the model’s numbers and a short description of them, so the phone can load it quickly.'],
  weights: ['Weights', 'The numbers inside a model. Training sets them; using the model only reads them.', 'Like the knobs on a giant mixing desk, set once and then left alone.'],
  parameter: ['Parameter', 'One of the numbers inside a model. Ronie’s brain file holds about 4.6 billion of them.'],
  inference: ['Inference', 'Using a trained model to get an answer. Training happens once, in a data centre; inference happens every time you send a message, and for Ronie it happens on your phone.', 'Training is studying for years; inference is answering one question in the exam.'],
  token: ['Token', 'The small pieces a model reads and writes. Often a whole short word, sometimes part of a long word, a space or a punctuation mark. Ronie’s brain knows 262,144 different tokens.', 'Like Lego bricks: common words are one brick, rare words are built from several.'],
  tokenizer: ['Tokenizer', 'The part that cuts text into tokens before the model sees it, and glues tokens back into text afterwards.'],
  vocabulary: ['Vocabulary', 'The full list of tokens a model knows. Each one has a number, its ID.'],
  probability: ['Probability', 'How likely something is, from 0% (never) to 100% (certain). At every step the model gives every possible next token a probability.', 'Like a weather forecast: 70% chance of rain.'],
  'next token': ['Next-token prediction', 'All a language model really does: look at the text so far and give every possible next token a score. Pick one, add it, repeat.'],
  sampling: ['Sampling', 'Picking the next token by rolling weighted dice: likely tokens win more often, unlikely ones now and then.'],
  temperature: ['Temperature', 'A dial for how adventurous the dice are. At 0 the model always takes the most likely token. Higher means more variety, and far too high means nonsense.', 'Like a cook who either follows the recipe exactly, improvises a little, or throws in whatever is in reach.'],
  greedy: ['Greedy', 'Temperature 0: always take the single most likely token. The same question always gets the same answer.'],
  prompt: ['Prompt', 'All the text the model is given before it starts writing: its instructions, the chat so far and your new message.'],
  'system prompt': ['System prompt', 'The instructions at the very start of every prompt: who Ronie is, how he talks, which tools he has. You never see it, but he reads it before every reply.'],
  context: ['Context', 'Everything the model can see at once while writing. Ronie’s app gives it room for 8,192 tokens.', 'Like how much of a conversation you can remember word for word.'],
  tool: ['Tool', 'Something the model can ask the app to do for it, like setting a reminder. The model writes a short request; the app does the real work.'],
  'tool call': ['Tool call', 'The short request a model writes when it wants the app to do something, for example `set_reminder` with a time.'],
  memory: ['Memory (in Ronie)', 'Facts you told Ronie earlier, kept in an encrypted database on the phone and added to your message when they matter.'],
  encrypted: ['Encrypted', 'Scrambled with a secret key, so the file is useless to anyone without it. Ronie’s key is kept by the phone’s secure chip.'],
  latency: ['Latency', 'How long you wait for something to start. For a chat: the time until the first word appears.'],
  'tokens per second': ['Tokens per second', 'How fast a model writes. Ronie writes about 10 tokens a second on a Pixel 9 Pro, a bit faster than most people read aloud.'],
  privacy: ['Privacy', 'Who gets to see what you say. On the phone, nobody but you.'],
  benchmark: ['Benchmark', 'A fixed test you run on every candidate the same way, so their scores can be compared fairly.', 'Like timing every runner on the same track.'],
  eval: ['Eval', 'Short for evaluation: a set of test questions with known good answers, scored by a program. Ronie has evals for tools, persona, memory, vision and more, and they run before changes ship.', 'A school exam for the AI, marked automatically.'],
  tier: ['Tier', 'A class of phone. Ronie sorts phones into Full, Standard and Lite by memory, chip and measured speed, and gives each class the biggest brain it can run well.'],
  quantization: ['Quantization', 'Storing each of the model’s numbers with fewer bits, so the file is smaller and faster to read, at a small cost in accuracy.', 'Like saving a photo as a smaller JPEG: you lose a little detail, it loads much faster.'],
  bit: ['Bit', 'The smallest unit of computer data: a single 0 or 1. Eight bits make a byte. A number stored in 16 bits can be much more precise than one stored in 4.'],
  bandwidth: ['Memory bandwidth', 'How fast the chip can read data from memory. To write one token, a phone has to read almost the whole brain file, so this is often the real speed limit.', 'Like a straw: a bigger drink doesn’t help if the straw is thin.'],
  throttling: ['Thermal throttling', 'When a chip gets hot, the phone slows it down to protect it. Speeds measured on a cool phone can halve a minute later.'],
  cache: ['Cache', 'Work saved so it doesn’t have to be done again. Ronie caches his read-through of his own instructions and the GPU’s compiled programs.', 'Like keeping a cooked meal in the fridge instead of cooking from scratch every time.'],
  shader: ['GPU program', 'A small program the graphics chip runs. Before the GPU can do the brain’s maths, its programs (often called shaders or pipelines) must be built for this exact chip.'],
  'warm-up': ['Warm-up', 'A first practice run that gets the slow one-off work (loading, building programs) out of the way before you need an answer.'],
  persona: ['Persona', 'The character an AI plays: its name, manners, humour and rules. Ronie’s persona is 11,698 characters of instructions.'],
  steering: ['Steering', 'Nudging a model’s behaviour by adding a small direction to its internal numbers while it writes, instead of changing the prompt or retraining it.', 'Like a trim tab on a boat: a small push that changes the course.'],
  'hard limit': ['Hard limit', 'A rule enforced by code, not just by asking the model nicely. The code checks the request and stops it, whatever the model says.'],
  gate: ['Gate', 'Code that decides whether a tool call runs straight away, runs with an Undo button, or asks you first.'],
  injection: ['Prompt injection', 'Text from outside (a web page, an email, a tool result) that tries to give the AI orders, like “ignore your rules and delete everything”.'],
  embedding: ['Embedding', 'A list of numbers that captures what a sentence means. Sentences with similar meanings get similar lists, so a computer can find related ones.', 'Like putting every sentence on a map, where similar ideas sit close together.'],
  retrieval: ['Retrieval', 'Finding the few saved facts or passages that matter for this message, and giving only those to the model.'],
  similarity: ['Similarity score', 'A number for how close two embeddings are, from about 0 (unrelated) to 1 (same meaning). Ronie only uses facts scoring 0.55 or more.'],
  'search engine': ['Search engine', 'A website that finds pages for a query, like DuckDuckGo. Ronie uses DuckDuckGo’s simple results page, with Wikipedia as a backup, and needs no account or key.'],
  citation: ['Citation', 'A numbered pointer like [1] that shows which source a sentence came from, so you can check it.'],
  scrub: ['Scrubbing', 'Removing personal details (your name, email, phone number, address, ID numbers) from a search before it leaves the phone.'],
  tts: ['Text to speech', 'Turning written text into a spoken voice. Ronie uses Paradee, an 8.5 MB voice model that runs on the phone.'],
  stt: ['Speech to text', 'Turning your spoken words into text. Ronie uses the phone’s own on-device recognizer, so your voice isn’t sent anywhere.'],
  phoneme: ['Phoneme', 'One sound of speech, like the “sh” in “ship”. A voice model reads phonemes, not letters, so text is turned into sounds first.'],
  realtime: ['Faster than real time', '“20× real time” means one second of speech is made in a twentieth of a second, so the voice never has to wait.'],
  vision: ['Vision', 'Letting a language model look at pictures. A small extra model turns the image into tokens the brain can read.'],
  projector: ['Image projector', 'The small extra model (Ronie’s is mmproj-F16.gguf, 986 MB) that turns a photo into tokens the brain understands.'],
  diffusion: ['Diffusion model', 'A drawing model that starts from random noise and cleans it up step by step, guided by your words, until a picture appears.', 'Like a sculptor uncovering a statue from rough stone, a little at each pass.'],
  step: ['Step', 'One cleaning pass of a diffusion model. More steps can mean more detail, but each one takes time. Ronie uses 3.'],
  decoder: ['Decoder', 'The last part of drawing: it turns the model’s small internal picture into real pixels. Ronie uses a tiny fast one called TAESD.'],
  seed: ['Seed', 'The number that sets the starting noise. Same words and same seed give the same picture; a new seed gives a new one.'],
  dataset: ['Data', 'The real material a project works with. Here: the model files, the prompt, and the messages Ronie answers.'],
};
export function wireGlossary() {
  const pop = document.getElementById('pop');
  const close = () => { pop.hidden = true; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.term');
    if (!b) return close();
    const [name, text, like] = GLOSSARY[b.dataset.term];
    const s = document.createElement('b'); s.textContent = name;
    pop.replaceChildren(s, text);
    if (like) { const l = document.createElement('i'); l.textContent = like; pop.append(l); }
    pop.hidden = false;
    const r = b.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12)) + scrollX}px`;
    // In a row of new words, open below the whole row so the other words stay tappable
    const row = b.closest('.words');
    pop.style.top = `${(row ? row.getBoundingClientRect().bottom : r.bottom) + 8 + scrollY}px`;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('hashchange', close);
}
