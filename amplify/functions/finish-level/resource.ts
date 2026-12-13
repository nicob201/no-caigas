import { defineFunction } from '@aws-amplify/backend'

export const finishLevel = defineFunction({
  name: 'finish-level',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 10,
})
