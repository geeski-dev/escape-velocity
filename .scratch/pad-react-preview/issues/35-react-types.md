# 35: React types in the editor and the type rows

**What to build:** A correct React component shows no false underlines in the editor, and React problems can have type rows.

**Blocked by:** 30 (Type rows in Test output); 32 (Editor tabs and the Files tab); 34 (React in the test sandbox)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Type checker (What it checks, The editor). User stories: 70. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] For `react-ts` problems, the type checker and Monaco both get the installed `@types/react`, `@types/react-dom` and `csstype`. `csstype` is read from where `@types/react` resolves it, and no package is added.
- [ ] A made-up `react-ts` problem that requires `typecheck` and uses JSX gives "Types check" passed.
- [ ] A wrong value in React's `style` prop fails "Types check", which needs `csstype`.
- [ ] A mounted-pad test shows no error underline in MADE-UP-REACT-1's files once Monaco has checked them, with imports between `.tsx` files resolved.
- [ ] A `ts` problem gets no React types.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
