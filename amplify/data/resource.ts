import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { subscribeEmail } from '../functions/subscribe-email/resource';

const schema = a.schema({
  // One per user. Only the owner can see or change it.
  Profile: a
    .model({
      name: a.string().required(),
      phone: a.string(),
      isWatcher: a.boolean(),
    })
    .authorization((allow) => [allow.owner()]),

  // People the student wants told when they raise an alert.
  TrustedContact: a
    .model({
      name: a.string().required(),
      phone: a.string(),
      email: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  // An emergency alert. Signed-in users can read it and update it to respond.
  Alert: a
    .model({
      studentId: a.string().required(),
      studentName: a.string().required(),
      studentPhone: a.string(),
      lat: a.float(),
      lng: a.float(),
      accuracy: a.float(),
      status: a.enum(['ACTIVE', 'RESPONDING', 'SAFE', 'RESOLVED']),
      source: a.enum(['SOS', 'SAFE_WALK']),
      raisedAt: a.datetime(),
      responderId: a.string(),
      responderName: a.string(),
      responderPhone: a.string(),
      respondedAt: a.datetime(),
      closedAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read', 'update']),
    ]),

  subscribeEmail: a
    .mutation()
    .arguments({ email: a.string().required(), kind: a.string() })
    .returns(a.boolean())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(subscribeEmail)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
