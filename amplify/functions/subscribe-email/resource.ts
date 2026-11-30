import { defineFunction } from '@aws-amplify/backend';

// Signs an email address up for alert emails. AWS sends the address a one-time confirmation link.
export const subscribeEmail = defineFunction({
  name: 'subscribe-email',
  entry: './handler.ts',
  resourceGroupName: 'data',
});
