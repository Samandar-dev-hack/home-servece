export abstract class SmsSender {
  abstract send(phone: string, text: string): Promise<void>;
}
