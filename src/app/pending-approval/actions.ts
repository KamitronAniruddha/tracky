'use server';

import { getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { cookies } from 'next/headers';

export async function switchToDemoMode(): Promise<{ success: boolean; error?: string }> {
  const sessionCookie = cookies().get('__session')?.value;
  if (!sessionCookie) {
    return { success: false, error: 'User is not authenticated.' };
  }

  try {
    const decodedIdToken = await getAuth(getApp()).verifySessionCookie(sessionCookie);
    const userId = decodedIdToken.uid;
    
    await getFirestore(getApp()).collection('users').doc(userId).update({
      accountStatus: 'demo',
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error switching to demo mode:', error);
    return { success: false, error: error.message || 'An unexpected error occurred.' };
  }
}
