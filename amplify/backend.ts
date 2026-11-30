import { defineBackend } from '@aws-amplify/backend';
import { Stack } from 'aws-cdk-lib';
import { Effect, Policy, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { EventSourceMapping, StartingPosition } from 'aws-cdk-lib/aws-lambda';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { alertNotifier } from './functions/alert-notifier/resource';
import { subscribeEmail } from './functions/subscribe-email/resource';

const backend = defineBackend({
  auth,
  data,
  alertNotifier,
  subscribeEmail,
});

const alertTable = backend.data.resources.tables['Alert'];
// The Alert table lives in its own nested stack. The stream wiring below goes there too.
const dataStack = Stack.of(alertTable);

// The email topic. Watchers and trusted contacts subscribe to it; the notifier publishes to it.
// It must live in its own stack: the functions need the topic, and the Alert table's stack
// needs the notifier function, so putting the topic beside the table creates a dependency loop.
const alertTopic = new Topic(backend.createStack('notifications'), 'VigilAlertTopic', {
  displayName: 'Vigil',
});

const notifier = backend.alertNotifier.resources.lambda;
const subscriber = backend.subscribeEmail.resources.lambda;

backend.alertNotifier.addEnvironment('ALERT_TOPIC_ARN', alertTopic.topicArn);
backend.subscribeEmail.addEnvironment('ALERT_TOPIC_ARN', alertTopic.topicArn);

alertTopic.grantPublish(notifier);
subscriber.addToRolePolicy(
  new PolicyStatement({
    effect: Effect.ALLOW,
    actions: ['sns:Subscribe'],
    resources: [alertTopic.topicArn],
  }),
);

// Run the notifier every time a new alert is written to the Alert table.
const streamPolicy = new Policy(dataStack, 'AlertStreamPolicy', {
  statements: [
    new PolicyStatement({
      effect: Effect.ALLOW,
      actions: [
        'dynamodb:DescribeStream',
        'dynamodb:GetRecords',
        'dynamodb:GetShardIterator',
        'dynamodb:ListStreams',
      ],
      resources: ['*'],
    }),
  ],
});
notifier.role?.attachInlinePolicy(streamPolicy);

const mapping = new EventSourceMapping(dataStack, 'AlertStreamMapping', {
  target: notifier,
  eventSourceArn: alertTable.tableStreamArn,
  startingPosition: StartingPosition.LATEST,
});
mapping.node.addDependency(streamPolicy);
