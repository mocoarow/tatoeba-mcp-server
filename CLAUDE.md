# CLAUDE.md

## Import Rules

- Use relative imports with `.js` extension (ESM requirement).

  ```typescript
  // Good
  import { Sentence } from "../domain/sentence.js";
  import { Sentence } from "./sentence.js";

  // Bad (no extension)
  import { Sentence } from "../domain/sentence";
  ```
