import { defineExtensionMessaging } from '@webext-core/messaging';

export interface ProtocolMap {
  navigateToEditor(data: { url: string }): { success: boolean };
}

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>();
