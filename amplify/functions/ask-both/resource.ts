import { defineFunction } from '@aws-amplify/backend'

export const askBoth = defineFunction({
  name: 'ask-both',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 20,
})
