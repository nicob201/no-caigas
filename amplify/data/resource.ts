import { a, type ClientSchema, defineData } from '@aws-amplify/backend'
import { askBoth } from '../functions/ask-both/resource'
import { finishLevel } from '../functions/finish-level/resource'
import { speak } from '../functions/speak/resource'

const schema = a.schema({
  AskBothResult: a.customType({
    status: a.string().required(),
    grandson: a.string(),
    scammer: a.string(),
    usedFallback: a.boolean(),
  }),
  // A query although it also counts usage: a schema without any query does not deploy.
  askBoth: a
    .query()
    .arguments({ levelId: a.string().required(), question: a.string().required() })
    .returns(a.ref('AskBothResult').required())
    .authorization((allow) => [allow.guest()])
    .handler(a.handler.function(askBoth)),
  FinishLevelResult: a.customType({
    plays: a.integer().required(),
    fellForIt: a.integer().required(),
  }),
  finishLevel: a
    .mutation()
    .arguments({ levelId: a.string().required(), ending: a.string().required() })
    .returns(a.ref('FinishLevelResult').required())
    .authorization((allow) => [allow.guest()])
    .handler(a.handler.function(finishLevel)),
  // Without audio when the usage limit is reached.
  SpeakResult: a.customType({
    audioBase64: a.string(),
  }),
  speak: a
    .query()
    .arguments({ text: a.string().required() })
    .returns(a.ref('SpeakResult').required())
    .authorization((allow) => [allow.guest()])
    .handler(a.handler.function(speak)),
})

export type Schema = ClientSchema<typeof schema>

// The default is the user pool, which would refuse every guest.
export const data = defineData({ schema, authorizationModes: { defaultAuthorizationMode: 'identityPool' } })
