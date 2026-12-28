# CLAUDE.md

This file gives Claude Code instructions for working in this repository.

## Code Style — Keep It Junior-Level Simple

Always write code as if a junior developer will need to read and maintain it next week.

- Prefer clear, verbose variable/function names over clever short ones.
- Avoid one-liners, nested ternaries, and "clever" abstractions when a simple `if/else` or a few extra lines would be easier to follow.
- Add short comments explaining *why*, not just *what*, especially around business logic or anything non-obvious.
- Break large functions into small, named steps instead of one dense block.
- Don't introduce a new pattern, library, or abstraction just because it's "better" — introduce it only if it's already used in the project or genuinely needed.
- Favor readability over performance micro-optimizations unless performance is the actual problem being solved.

## Is This a New Project or an Existing Project?

Check first — this changes how you should behave.

### If it's a NEW project (empty repo / just scaffolded / no existing conventions yet)

**Always follow the company guidelines below.** These are the defaults — don't deviate unless the user explicitly asks you to.

- Use the **base services** pattern for all data access — no direct DB/API calls scattered in controllers or components. Business logic goes in a service layer.
- **If it's Strapi**: always query through `strapi.documents(...)`, not the older `strapi.entityService` or raw `strapi.db.query`. Example:

  ```js
  // ✅ correct
  const articles = await strapi.documents('api::article.article').findMany({
    filters: { published: true },
  });

  // ❌ avoid (deprecated pattern)
  const articles = await strapi.entityService.findMany('api::article.article', { ... });
  ```

- **Follow the official documentation conventions of the framework being used** (Strapi, Next.js, Nuxt, Payload, Laravel, etc.): its recommended folder structure, file naming, APIs, and project layout. Check the framework's current docs before writing code, and don't use deprecated APIs or invent a custom structure when the docs already define one. Where the docs and the company guidelines overlap, the company guidelines win; where the docs are silent, use the company guidelines.
- Set up the standard folder structure: `services/`, `controllers/`, `utils/`, `types/` (or the language-appropriate equivalent), unless the framework docs define its own structure — then use the framework's structure.
- Add environment variables to `.env.example` whenever you add a new one to `.env`.
- Write basic error handling on every service call — never let a raw exception bubble up unhandled.

> Fill in more company-specific rules here as they come up: naming conventions, folder structure, testing requirements, preferred libraries, API response shape, etc.

### If it's an EXISTING project (already has code, patterns, conventions)

**Match the existing format and conventions already in the codebase** — file structure, naming style, how services/controllers are organized, how errors are handled, etc. Consistency with the current code matters more than "the ideal way."

**But don't follow it blindly.** If something in the existing code is clearly wrong, outdated, insecure, or going to cause a bug — flag it and fix it (or ask before fixing if it's a big change). Use judgment:

- ✅ Match: naming style, folder layout, code formatting, how similar features are already built.
- ❌ Don't copy: security issues, obvious bugs, deprecated APIs that are actively broken, or anti-patterns that would make the current task harder or worse.

When in doubt, do this:
1. Look at 2–3 similar existing files first before writing new code.
2. Follow the pattern you see, unless it's clearly broken or unsafe.
3. If you deviate from the existing pattern, briefly explain why in your response.

## General Rules

- Never introduce a new dependency without checking if the project already has something that does the job.
- Keep pull-request-sized changes — don't refactor unrelated code while doing a task.
- Ask before making architectural changes (new folder structure, new state management, new data layer) — don't just do it silently.

## Standardized Instructions

These apply to every project, new or existing, regardless of stack.

### Git & Commits
- **Never run `git add`, `git commit`, `git push`, or any command that stages/commits/pushes changes.** Only the user commits — this is a hard rule, not a default.
- You can and should generate the commit message for the user to use themselves. Write it in the imperative mood: `Add user login`, not `Added` or `Adds`.
- Suggest one logical commit per change — don't bundle an unrelated fix into a feature commit message.
- Never commit `.env`, secrets, API keys, or credentials. Double-check `.gitignore` covers them.
- Don't force-push to shared branches (`main`, `develop`) — and never push at all without being explicitly asked.

### Testing
- If the project has a test setup, write/update tests for any new logic or bug fix.
- Don't delete or skip failing tests to make a build pass — fix the underlying issue or flag it.
- Run existing tests before saying a task is done, if a test command is available.

### Linting & Formatting
- Run the project's linter/formatter (ESLint, Prettier, etc.) before finishing a task if one is configured.
- Don't turn off lint rules or add ignore comments to silence warnings — fix the actual issue, unless there's a clear, explainable reason not to.

### Documentation
- Update the `README.md` if you add a new setup step, script, or environment variable.
- Add a short comment/docstring to any new function that isn't self-explanatory from its name.
- Keep `.env.example` in sync with `.env`.

### Security & Data Handling

All code you write must be free of known security risks. Treat this as a requirement, not a nice-to-have. This applies to new and existing projects.

**Secrets & config**
- Never hardcode secrets, API keys, tokens, passwords, or connection strings. Use environment variables.
- Never log sensitive data (passwords, tokens, personal user info).
- Never expose secrets to the frontend (e.g. don't put private keys in `NEXT_PUBLIC_*` or `NUXT_PUBLIC_*` variables).

**Input & data**
- Validate and sanitize all user input on the server side — never trust the frontend alone.
- Use parameterized queries or the framework's query API. Never build SQL or database queries by joining strings (prevents SQL injection).
- Never render raw user input as HTML (prevents XSS). Avoid `dangerouslySetInnerHTML` / `v-html` unless the content is sanitized first.
- Validate file uploads: check file type, size limit, and don't trust the original file name.

**Auth & access**
- Check authentication AND authorization on every protected route/endpoint — don't rely on hiding buttons in the UI.
- Hash passwords with a proper algorithm (bcrypt/argon2). Never store or compare plain-text passwords.
- Don't return more data than needed in API responses (no password hashes, internal IDs, or other users' data).
- Keep CORS, cookies (`httpOnly`, `secure`, `sameSite`), and JWT expiry settings strict. Don't use `*` for CORS on private APIs.

**Dependencies & errors**
- Only add well-known, maintained packages. Flag anything suspicious or outdated.
- Don't leak stack traces or internal error details to the user — return a simple message and log the details on the server.

**Before finishing any task**, quickly re-read your code and check: any hardcoded secret? any unvalidated input? any missing permission check? If yes, fix it first. If you find a security problem in existing code, flag it clearly in your response.

### Communication
- If a request is ambiguous, state the assumption you're making and proceed — don't stall on small ambiguity.
- If you deviate from an existing pattern or company guideline, explain why in one or two sentences.
- Flag anything risky (breaking change, security concern, deprecated pattern) before or while making it, not after.
