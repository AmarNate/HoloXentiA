The tools' versions these rules were run with: ESLint 9, Prettier 3, Stylelint 16 with stylelint-config-standard 36, globals. Install them in /tmp/lint
(`npm i eslint@9 prettier@3 stylelint@16 stylelint-config-standard@36 globals`), then from the repo:
`eslint -c tools/lint/eslint.config.js js/*.js`, `prettier --config tools/lint/prettierrc.json --check js/*.js css/*.css`, `stylelint --config tools/lint/stylelintrc.json css/hxa.css`.
