import { defineAuth } from '@aws-amplify/backend';

export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  // Campus security staff are added to this group in the Cognito console.
  groups: ['SECURITY'],
});
