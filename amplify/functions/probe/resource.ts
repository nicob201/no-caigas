import { defineFunction } from '@aws-amplify/backend'

// Not part of the API: it is run with the Test button of the Lambda console.
export const probe = defineFunction({
  name: 'probe',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 30,
})
