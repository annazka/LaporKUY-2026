import { requireViewer } from "@/lib/backend";
import { PageTitle } from "@/components/ui";
import { AiTest } from "@/components/ai-test";
export default async function AiTestPage() {
  await requireViewer();
  return (
    <div className="container page">
      <PageTitle
        eyebrow="GEMINI TEST"
        title="Test damage photo analysis."
        description="Select a photo of a pothole or a comparison photo to review Gemini’s results."
      />
      <AiTest />
    </div>
  );
}
