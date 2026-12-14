import { defineFunction } from '@aws-amplify/backend'

export const speak = defineFunction({
  name: 'speak',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 10,
})
