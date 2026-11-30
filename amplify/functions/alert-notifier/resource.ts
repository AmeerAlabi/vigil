import { defineFunction } from '@aws-amplify/backend';

// Runs whenever a new alert lands in the database and emails watchers and trusted contacts.
export const alertNotifier = defineFunction({
  name: 'alert-notifier',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
});
