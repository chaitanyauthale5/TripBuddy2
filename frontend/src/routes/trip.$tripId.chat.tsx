import { createFileRoute } from "@tanstack/react-router";
import { Chat } from "@/components/Chat";

export const Route = createFileRoute("/trip/$tripId/chat")({
  component: ChatRoute,
});

function ChatRoute() {
  const { tripId } = Route.useParams();
  return (
    <div className="mx-auto max-w-3xl">
      <Chat tripId={tripId} />
    </div>
  );
}
