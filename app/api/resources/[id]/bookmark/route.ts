import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const session = await getSession();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = await createServerSupabaseClient();

    // Check if bookmark already exists
    const { data: existing } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('resource_id', id)
      .eq('user_id', session.user.id)
      .single();

    if (existing) {
      // Remove bookmark
      await supabase
        .from('bookmarks')
        .delete()
        .eq('id', existing.id);

      return NextResponse.json({ bookmarked: false });
    } else {
      // Add bookmark
      const { error } = await supabase
        .from('bookmarks')
        .insert({
          resource_id: id,
          user_id: session.user.id,
        });

      if (error) {
        throw error;
      }

      return NextResponse.json({ bookmarked: true });
    }
  } catch (error) {
    console.error('Error toggling bookmark:', error);
    return NextResponse.json(
      { error: 'Failed to toggle bookmark' },
      { status: 500 }
    );
  }
}
