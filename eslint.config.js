import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

export default tseslint.config(
  {
    // Files copied from meguri (guidelines 04 and 05), as in .prettierignore.
    ignores: [
      'node_modules/',
      'out/',
      'dist/',
      'release/',
      'src/renderer/themes/',
      'src/renderer/public/theme-boot.js',
      'src/renderer/hooks/useAppearanceAttribute.ts',
      'tests/unit/themes/',
      'src/main/watch-directory.ts',
      'src/main/css-themes.ts',
      'src/main/custom-css.ts',
      'tests/unit/main/css-themes.test.ts',
      'tests/unit/main/custom-css.test.ts',
      'tests/unit/main/watch-directory.test.ts',
      'src/renderer/components/ui/',
      'src/renderer/hooks/useModalFocus.ts',
      'src/renderer/routes/Settings/SettingsModal.tsx'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Node scripts that drive the built app. Playwright serialises some of the
    // callbacks in them into the app, so browser globals appear here too.
    files: ['tools/**/*.mjs'],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        console: 'readonly',
        document: 'readonly',
        process: 'readonly',
        setTimeout: 'readonly'
      }
    }
  },
  prettier
)
