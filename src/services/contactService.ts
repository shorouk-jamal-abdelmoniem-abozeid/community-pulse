
import type { ContactMessage } from '../types';
import { client } from './needsService';

export interface ContactInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const COLUMNS = 'id, user_id, name, email, subject, message, is_read, created_at';

// Send a contact message and save it in Supabase
export async function sendContactMessage(input: ContactInput): Promise<void> {
  const { error } = await client()
    .from('contact_messages')
    .insert(input);

  if (error) throw error;
}

// Get contact messages (admin only through RLS)
export async function fetchContactMessages(limit = 100): Promise<ContactMessage[]> {
  const { data, error } = await client()
    .from('contact_messages')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data ?? []) as unknown as ContactMessage[];
}

// Mark a message as read or unread
export async function setContactMessageRead(id: string, isRead: boolean): Promise<void> {
  const { data, error } = await client()
    .from('contact_messages')
    .update({ is_read: isRead })
    .eq('id', id)
    .select('id');

  if (error) throw error;

  if (!data || data.length === 0) {
    throw Object.assign(new Error('Message not updated'), { code: '42501' });
  }
}

// Delete a contact message
export async function deleteContactMessage(id: string): Promise<void> {
  const { data, error } = await client()
    .from('contact_messages')
    .delete()
    .eq('id', id)
    .select('id');

  if (error) throw error;

  if (!data || data.length === 0) {
    throw Object.assign(new Error('Message not deleted'), { code: '42501' });
  }
}
