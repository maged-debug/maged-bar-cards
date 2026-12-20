# California Bar Exam Cards

A calm, simple flashcard app for your California Bar Exam study.

## Open the app

The app uses plain HTML, CSS, and JavaScript. It has no build step.

## Add a card

Open `cards.json` and copy one card object inside the `"cards"` list. Give it a new `id` and fill in:

- `subject`, `area`, and `ruleName` (the short name shown on the front)
- `rule` (one or two sentences)
- `goal`
- `arabic` (Arabic text)
- `mnemonic`
- `exceptions` (a list; use `[]` if there are none)
- `example` (`true` for examples that need checking, `false` for your own cards)

Use valid JSON: put quotation marks around text, separate fields with commas, and do not add a comma after the last item. The three included cards are examples, not study advice. Check them against your outline.

## Turn on GitHub Pages

1. Open the repository on GitHub.
2. Select **Settings**, then **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the `main` branch and `/ (root)` folder, then select **Save**.
5. Wait for GitHub Pages to publish. Open the link shown on the Pages settings screen.

Your cards and study progress stay in this browser. Progress is saved in local storage on your device.
