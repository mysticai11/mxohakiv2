const fs = require('node:fs');
const path = require('node:path');
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const unusedImports = require('eslint-plugin-unused-imports');

function findReanimatedFiles(rootDir) {
  const matched = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.expo' || entry.name === 'dist') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (text.includes('react-native-reanimated')) {
          matched.push(path.relative(rootDir, full).replace(/\\/g, '/'));
        }
      }
    }
  };
  walk(path.join(rootDir, 'src'));
  const appFile = path.join(rootDir, 'App.tsx');
  if (fs.existsSync(appFile) && fs.readFileSync(appFile, 'utf8').includes('react-native-reanimated')) {
    matched.push('App.tsx');
  }
  return matched.sort();
}

const reanimatedFiles = findReanimatedFiles(__dirname);

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['node_modules/**', '.expo/**', 'dist/**', 'android/**', 'ios/**'],
  },
  {
    files: ['eslint.config.js', 'metro.config.js'],
    languageOptions: {
      globals: {
        __dirname: 'readonly',
        require: 'readonly',
        module: 'readonly',
      },
    },
  },
  {
    plugins: {
      'unused-imports': unusedImports,
    },
    rules: {
      // Correctness rules -> errors
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/set-state-in-effect': 'error',
      'react-hooks/purity': 'error',

      // Style / cleanup / hook-deps -> warnings (no mass autofix)
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-unused-vars': 'off',
      'no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'warn',
      'unused-imports/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_',
        },
      ],
    },
  },
  // Downgrade React Compiler immutability/refs ONLY in files importing react-native-reanimated
  // (SharedValue `.value` mutations trigger false positives when React Compiler is disabled).
  ...(reanimatedFiles.length > 0
    ? [
        {
          files: reanimatedFiles,
          rules: {
            'react-hooks/immutability': 'warn',
            'react-hooks/refs': 'warn',
          },
        },
      ]
    : []),
]);
