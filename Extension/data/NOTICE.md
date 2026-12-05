# Word levels

The CEFR levels of words come from these datasets, taken from
https://github.com/openlanguageprofiles/olp-en-cefrj on 2026-12-04.
`npm run cefr` turns them into `src/background/dictionary/cefrLevels.json`.

- `cefrj-vocabulary-profile-1.5.csv`: The CEFR-J Wordlist Version 1.5. Compiled by
  Yukio Tono, Tokyo University of Foreign Studies. Retrieved from
  http://www.cefr-j.org/download.html. Copyright: Tono Laboratory, TUFS. Free for
  research and commercial use with this citation.
- `octanove-vocabulary-profile-c1c2-1.0.csv`: Octanove Vocabulary Profile C1/C2
  (ver 1.0), created by Octanove Labs (http://www.octanove.com/). Licensed under
  Creative Commons Attribution-ShareAlike 4.0 International
  (https://creativecommons.org/licenses/by-sa/4.0/); the levels taken from it in
  `cefrLevels.json` are shared under the same license.

# Definitions

When the Free Dictionary API lacks a word, its definition, examples and
transcription are taken from Wiktionary (https://en.wiktionary.org), whose texts
are available under Creative Commons Attribution-ShareAlike 4.0
(https://creativecommons.org/licenses/by-sa/4.0/).

# Verbs

`irregular-verbs.csv` (base, past, participle; "/" separates variants) and
`phrasal-verbs.csv` are lists of this project. The extension reads them as
they are (`src/language/datasets.ts`): a new row works after `npm run build`.
