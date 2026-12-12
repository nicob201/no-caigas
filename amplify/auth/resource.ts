import { defineAuth } from '@aws-amplify/backend'

// Nobody signs in. Amplify requires a login method, and guests get their
// temporary credentials from the identity pool that comes with it.
export const auth = defineAuth({
  loginWith: { email: true },
})
