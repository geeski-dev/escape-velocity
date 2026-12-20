# Design tokens

Values for the eleven theme tokens the app UI uses (`pad-run-ts`, Q23). Components use the token names only, so changing a value here and in the theme file changes it everywhere.

**Source:** the Nebula Drift scene, the default background until the app has navigation (open decision O9 in `docs/product.md`). Values marked *proposed* are not in any of the background designs and are there to be changed.

## Values

| Token | Value | Where it comes from |
|---|---|---|
| `surface` | `#020103` | Nebula Drift: page background |
| `panel` | `#070918` | Nebula Drift: the editor frame's colour. The design uses it at 60% opacity with a 10px blur over the scene; with no scene behind it yet, use it solid. |
| `border` | `rgba(160, 175, 255, 0.35)` | Nebula Drift: editor frame border |
| `text` | `#E6E9F5` | Nebula Drift: main text and title |
| `muted` | `#A9B3DA` | Nebula Drift: frame label. The mode label uses a close `#B4BCDF`. |
| `accent` | `#A0AFFF` | Derived: the border's tint at full opacity. Nebula Drift has no accent of its own. |
| `pass` | `#6EE7B7` | *Proposed.* A soft green that reads on the near-black surface. |
| `fail` | `#FF8A8A` | *Proposed.* A soft red that reads on the near-black surface. |
| `warn` | `#F1CF7A` | Orrery scene: the timer's gold |
| `font-ui` | `Inter, system-ui, sans-serif` | All four scenes |
| `font-code` | `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` | All four scenes (used for the timer) |

## Notes

- **Fonts.** The designs load Inter, JetBrains Mono and Space Grotesk from Google Fonts. The app loads nothing from a CDN, so until font files are added the browser falls back to the system fonts later in each stack. Adding the font files belongs to `base-theme` (feature 7).
- **Headings.** The designs set the "ESCAPE VELOCITY" title in Space Grotesk, weight 600, with wide letter spacing (0.32em). There is no heading token yet; add one in `base-theme` if it is needed.
- **Shape.** The editor frame has a 14px corner radius and a 1.5px border.
- **Ascension.** The Orrery scene swaps the palette to gold: text `#F3E3B5`, accent `#E8C46A`, timer `#F1CF7A`, frame border `rgba(232, 196, 106, 0.75)`, frame fill `rgba(8, 6, 4, 0.55)`. That is for `base-theme` and the modes, not for feature 1.

## Sketch of the theme block

Check the variable names against the installed Tailwind version before using this; the values above are the part to trust.

```css
@theme {
  --color-surface: #020103;
  --color-panel: #070918;
  --color-border: rgba(160, 175, 255, 0.35);
  --color-text: #E6E9F5;
  --color-muted: #A9B3DA;
  --color-accent: #A0AFFF;
  --color-pass: #6EE7B7;
  --color-fail: #FF8A8A;
  --color-warn: #F1CF7A;
  --font-ui: Inter, system-ui, sans-serif;
  --font-code: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
}
```
