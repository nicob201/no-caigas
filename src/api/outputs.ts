import type { Amplify } from 'aws-amplify'

// amplify_outputs.json is generated per environment and kept out of git. Where it is missing,
// as in GitHub Actions, the glob is empty and the game runs on the prepared answers.
const files = import.meta.glob<{ default: Parameters<typeof Amplify.configure>[0] }>('/amplify_outputs.json', {
  eager: true,
})

export const outputs = Object.values(files)[0]?.default
