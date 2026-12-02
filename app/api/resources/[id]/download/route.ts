import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createServerSupabaseClient();

    // Get resource details
    const { data: resource, error } = await supabase
      .from('resources')
      .select('id, title, file_url, download_count')
      .eq('id', id)
      .eq('status', 'published')
      .single();

    if (error || !resource) {
      return NextResponse.json(
        { error: 'Resource not found' },
        { status: 404 }
      );
    }

    // Increment download count
    await supabase.rpc('increment_download_count', {
      resource_id: id,
    });

    // Redirect to file URL (Google Drive)
    return NextResponse.redirect(resource.file_url);
  } catch (error) {
    console.error('Error handling download:', error);
    return NextResponse.json(
      { error: 'Failed to process download' },
      { status: 500 }
    );
  }
}
