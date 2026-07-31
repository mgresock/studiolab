import { PageHeader } from '@/components/ui';
import { getQuestions } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { QuestionWall } from './question-wall';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Question Wall' };

export default async function QuestionsPage() {
  const [questions, profile] = await Promise.all([getQuestions(), getProfile()]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Community"
        title="Question Wall"
        description="Post questions, ideas, and discussion prompts. Threads can be opened to outside collaborators or kept to lab members."
      />
      {/*
        `questions` already excludes members-only threads for signed-out and guest
        visitors — that filtering happens in the questions_read policy, not here,
        so the private threads never reach this process in the first place.
      */}
      <QuestionWall
        questions={questions}
        signedIn={!!profile}
        isMember={profile?.role === 'admin' || profile?.role === 'member'}
      />
    </div>
  );
}
