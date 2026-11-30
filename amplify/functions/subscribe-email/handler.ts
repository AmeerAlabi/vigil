import type { AppSyncResolverHandler } from 'aws-lambda';
import { SNSClient, SubscribeCommand } from '@aws-sdk/client-sns';

const sns = new SNSClient();
const topicArn = process.env.ALERT_TOPIC_ARN;

type Args = { email: string; kind?: string | null };

export const handler: AppSyncResolverHandler<Args, boolean> = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  const email = event.arguments.email?.trim().toLowerCase();
  if (!sub || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return false;

  // Watchers hear about every alert. A trusted contact only hears about the student who added them.
  const audience = event.arguments.kind === 'WATCHER' ? 'watchers' : sub;

  await sns.send(
    new SubscribeCommand({
      TopicArn: topicArn,
      Protocol: 'email',
      Endpoint: email,
      Attributes: { FilterPolicy: JSON.stringify({ audience: [audience] }) },
    }),
  );
  return true;
};
