import type { DynamoDBStreamHandler } from 'aws-lambda';
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';

const sns = new SNSClient();
const topicArn = process.env.ALERT_TOPIC_ARN;

export const handler: DynamoDBStreamHandler = async (event) => {
  for (const record of event.Records) {
    if (record.eventName !== 'INSERT') continue;
    const row = record.dynamodb?.NewImage;
    if (!row) continue;

    const name = row.studentName?.S ?? 'A student';
    const studentId = row.studentId?.S;
    const lat = row.lat?.N;
    const lng = row.lng?.N;
    const where =
      lat && lng
        ? `Location: https://www.google.com/maps?q=${lat},${lng}`
        : 'No location was shared. Call them to find out where they are.';
    const subject = `Vigil alert: ${name} needs help`;

    // One message for the watcher community, one for this student's own trusted contacts.
    const messages = [
      {
        audience: 'watchers',
        body: `${name} has raised an emergency alert on Vigil.\n\n${where}\n\nOpen Vigil to respond, or call campus security.`,
      },
    ];
    if (studentId) {
      messages.push({
        audience: studentId,
        body: `${name} listed you as a trusted contact and has raised an emergency alert on Vigil.\n\n${where}\n\nCall them now. If you cannot reach them, call campus security.`,
      });
    }

    await Promise.all(
      messages.map((m) =>
        sns.send(
          new PublishCommand({
            TopicArn: topicArn,
            Subject: subject.slice(0, 100),
            Message: m.body,
            MessageAttributes: { audience: { DataType: 'String', StringValue: m.audience } },
          }),
        ),
      ),
    );
  }
  return { batchItemFailures: [] };
};
