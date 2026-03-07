# CLAUDE.md

## Import Rules

- Relative imports (`./`, `../`) are prohibited. Always use the `~/*` path alias.

  ```typescript
  // Good
  import { Sentence } from "~/domain/sentence";

  // Bad
  import { Sentence } from "../domain/sentence.js";
  import { Sentence } from "./sentence.js";
  ```
