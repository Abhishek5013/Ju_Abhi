import { NextResponse } from 'next/server';
import { generateResponse } from '@/ai/flows/generate-response';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      messageHistory?: string;
      currentMessage?: string;
    };

    if (!body?.messageHistory || !body?.currentMessage) {
      return NextResponse.json(
        { error: 'Invalid request.' },
        { status: 400 }
      );
    }

    const result = await generateResponse({
      messageHistory: body.messageHistory,
      currentMessage: body.currentMessage,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Failed to get AI response.' },
      { status: 500 }
    );
  }
}
